import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from './multer.options';

export interface OptimizeImageOptions {
  maxWidth?: number;
  quality?: number;
}

export interface UploadedImageResult {
  url: string;
  key: string;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3Client: S3Client | null = null;
  private readonly r2Bucket: string | null = null;
  private readonly r2PublicUrl: string | null = null;
  private readonly localUploadsRoot: string;

  constructor(private readonly configService: ConfigService) {
    this.localUploadsRoot = path.resolve(process.cwd(), 'uploads');

    const endpoint = this.configService.get<string>('R2_ENDPOINT')?.trim();
    const bucket = this.configService.get<string>('R2_BUCKET')?.trim();
    const accessKeyId = this.configService
      .get<string>('R2_ACCESS_KEY_ID')
      ?.trim();
    const secretAccessKey = this.configService
      .get<string>('R2_SECRET_ACCESS_KEY')
      ?.trim();
    const publicUrl = this.configService.get<string>('R2_PUBLIC_URL')?.trim();

    if (endpoint && bucket && accessKeyId && secretAccessKey && publicUrl) {
      this.s3Client = new S3Client({
        region: 'auto',
        endpoint,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
      this.r2Bucket = bucket;
      this.r2PublicUrl = publicUrl.replace(/\/+$/, '');
      this.logger.log(
        `StorageService initialized in Cloudflare R2 mode (bucket: ${bucket})`,
      );
    } else {
      this.logger.log(
        `StorageService initialized in local disk fallback mode (${this.localUploadsRoot})`,
      );
    }
  }

  get isR2Enabled(): boolean {
    return Boolean(this.s3Client && this.r2Bucket && this.r2PublicUrl);
  }

  async subirImagenOptimizada(
    file: Express.Multer.File,
    carpeta: string,
    opciones?: OptimizeImageOptions,
  ): Promise<UploadedImageResult> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Archivo de imagen requerido.');
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Tipo MIME no permitido. Usa image/jpeg, image/png, image/webp o image/avif.',
      );
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES || file.buffer.length > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestException(
        'La imagen excede el tamaño máximo permitido de 8 MB.',
      );
    }

    const sanitizedFolder = this.sanitizeFolder(carpeta);
    const maxWidth =
      opciones?.maxWidth && opciones.maxWidth > 0 ? opciones.maxWidth : 1600;
    const quality =
      opciones?.quality && opciones.quality >= 1 && opciones.quality <= 100
        ? opciones.quality
        : 82;

    let optimizedBuffer: Buffer;
    try {
      optimizedBuffer = await sharp(file.buffer)
        .rotate()
        .resize({
          width: maxWidth,
          withoutEnlargement: true,
        })
        .webp({ quality })
        .toBuffer();
    } catch (error: any) {
      this.logger.error(
        `Error optimizing image with sharp: ${error?.message ?? error}`,
      );
      throw new BadRequestException(
        'No se pudo procesar la imagen. Verifica que el archivo no esté corrupto.',
      );
    }

    const filename = `${randomUUID()}.webp`;
    const key = `${sanitizedFolder}/${filename}`;

    if (this.s3Client && this.r2Bucket && this.r2PublicUrl) {
      try {
        await this.s3Client.send(
          new PutObjectCommand({
            Bucket: this.r2Bucket,
            Key: key,
            Body: optimizedBuffer,
            ContentType: 'image/webp',
            CacheControl: 'public, max-age=31536000, immutable',
          }),
        );
        return {
          url: `${this.r2PublicUrl}/${key}`,
          key,
        };
      } catch (error: any) {
        this.logger.error(
          `Error uploading image to R2 (${key}): ${error?.message ?? error}`,
        );
        throw new InternalServerErrorException(
          'Error al subir la imagen al almacenamiento en la nube.',
        );
      }
    }

    // Local disk fallback mode
    const targetDir = path.resolve(this.localUploadsRoot, sanitizedFolder);
    this.assertInsideUploadsRoot(targetDir);

    const targetPath = path.resolve(targetDir, filename);
    this.assertInsideUploadsRoot(targetPath);

    try {
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(targetPath, optimizedBuffer);
    } catch (error: any) {
      this.logger.error(
        `Error saving local image (${targetPath}): ${error?.message ?? error}`,
      );
      throw new InternalServerErrorException(
        'Error al guardar la imagen en el almacenamiento local.',
      );
    }

    return {
      url: `/uploads/${key}`,
      key,
    };
  }

  async eliminarArchivo(keyOrUrl: string): Promise<void> {
    if (!keyOrUrl || typeof keyOrUrl !== 'string') {
      return;
    }

    const trimmed = keyOrUrl.trim();
    if (!trimmed) {
      return;
    }

    // Check R2 URL match first
    if (this.s3Client && this.r2Bucket && this.r2PublicUrl) {
      let r2Key: string | null = null;
      if (trimmed.startsWith(`${this.r2PublicUrl}/`)) {
        r2Key = trimmed.slice(this.r2PublicUrl.length + 1);
      } else if (
        !trimmed.startsWith('http://') &&
        !trimmed.startsWith('https://') &&
        !trimmed.startsWith('/uploads/') &&
        !trimmed.startsWith('/api/uploads/')
      ) {
        r2Key = trimmed.replace(/^\/+/, '');
      }

      if (r2Key) {
        try {
          await this.s3Client.send(
            new DeleteObjectCommand({
              Bucket: this.r2Bucket,
              Key: r2Key,
            }),
          );
          return;
        } catch (error: any) {
          this.logger.warn(
            `Failed to delete object from R2 (${r2Key}): ${error?.message ?? error}`,
          );
          return;
        }
      }
    }

    // External URL not managed by our local storage
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return;
    }

    // Local disk cleanup
    const relativeKey = trimmed
      .replace(/^\/api\/uploads\//, '')
      .replace(/^\/uploads\//, '')
      .replace(/^\/+/, '');

    if (!relativeKey || relativeKey.includes('..')) {
      return;
    }

    const fullPath = path.resolve(this.localUploadsRoot, relativeKey);
    if (!this.isInsideUploadsRoot(fullPath)) {
      return;
    }

    try {
      await fs.unlink(fullPath);
    } catch (error: any) {
      if (error?.code !== 'ENOENT') {
        this.logger.warn(
          `Failed to delete local file (${fullPath}): ${error?.message ?? error}`,
        );
      }
    }
  }

  private sanitizeFolder(carpeta: string): string {
    const cleaned = (carpeta || 'general')
      .replace(/\\/g, '/')
      .split('/')
      .map((segment) => segment.replace(/[^a-zA-Z0-9_-]/g, ''))
      .filter((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
      .join('/');

    if (!cleaned) {
      throw new BadRequestException('Nombre de carpeta de almacenamiento inválido.');
    }
    return cleaned;
  }

  private isInsideUploadsRoot(targetPath: string): boolean {
    const normalizedRoot = path.resolve(this.localUploadsRoot) + path.sep;
    const normalizedTarget = path.resolve(targetPath);
    return (
      normalizedTarget === path.resolve(this.localUploadsRoot) ||
      normalizedTarget.startsWith(normalizedRoot)
    );
  }

  private assertInsideUploadsRoot(targetPath: string): void {
    if (!this.isInsideUploadsRoot(targetPath)) {
      throw new BadRequestException('Ruta de almacenamiento no permitida.');
    }
  }
}
