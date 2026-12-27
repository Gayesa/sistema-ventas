import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { WebMediaSeccion } from '../entities/web-store.types';

const toOptionalBoolean = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.toLowerCase() === 'true' || value === '1';
  return Boolean(value);
};

export class QueryWebMediaDto {
  @IsOptional()
  @IsEnum(WebMediaSeccion, {
    message: 'seccion debe ser CARRUSEL o GALERIA',
  })
  seccion?: WebMediaSeccion;
}

export class CreateWebMediaDto {
  @IsEnum(WebMediaSeccion, {
    message: 'seccion debe ser CARRUSEL o GALERIA',
  })
  seccion: WebMediaSeccion;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  subtitulo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  textoBoton?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  enlaceBoton?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orden?: number;

  @IsOptional()
  @Transform(toOptionalBoolean)
  @IsBoolean()
  activo?: boolean;
}

export class UpdateWebMediaDto {
  @IsOptional()
  @IsEnum(WebMediaSeccion, {
    message: 'seccion debe ser CARRUSEL o GALERIA',
  })
  seccion?: WebMediaSeccion;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  subtitulo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  textoBoton?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  enlaceBoton?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orden?: number;

  @IsOptional()
  @Transform(toOptionalBoolean)
  @IsBoolean()
  activo?: boolean;
}

export class MediaOrderItemDto {
  @IsUUID('4')
  id: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  orden: number;
}

export class ReorderWebMediaDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MediaOrderItemDto)
  items: MediaOrderItemDto[];
}
