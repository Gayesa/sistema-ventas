import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClsService } from 'nestjs-cls';
import { DataSource, In, Not, Repository } from 'typeorm';
import { Empresa } from '../empresas/entities/empresa.entity';
import { Producto } from '../catalogo/entities/producto.entity';
import { StorageService } from '../storage/storage.service';
import { WebConfiguracion } from './entities/web-configuracion.entity';
import { WebMediaItem } from './entities/web-media-item.entity';
import { PedidoWeb } from './entities/pedido-web.entity';
import { MensajeContactoWeb } from './entities/mensaje-contacto-web.entity';
import {
  DEFAULT_CONFIG_ECOMMERCE,
  DEFAULT_DISENO_WEB,
  DEFAULT_HERO_FIJO,
  DEFAULT_INFO_EMPRESA,
  DEFAULT_MENU_NAVEGACION,
  DEFAULT_SEO_CONFIG,
  DEFAULT_TEMA_COLORES,
  PlanWeb,
  WebDisenoConfig,
  WebMediaSeccion,
  WebSeoConfig,
} from './entities/web-store.types';
import { UpdateWebConfigDto } from './dto/update-web-config.dto';
import { UpdatePlanWebDto } from './dto/update-plan-web.dto';
import {
  CreateWebMediaDto,
  ReorderWebMediaDto,
  UpdateWebMediaDto,
} from './dto/web-media.dto';
import { UpdateProductoWebDto } from './dto/web-producto.dto';
import {
  QueryPedidosWebDto,
  UpdateEstadoPedidoWebDto,
} from './dto/pedido-web.dto';
import { WebDomainCacheService } from './web-domain-cache.service';

const DOMAIN_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

@Injectable()
export class WebAdminService {
  constructor(
    @InjectRepository(WebConfiguracion)
    private readonly webConfigRepo: Repository<WebConfiguracion>,
    @InjectRepository(WebMediaItem)
    private readonly webMediaRepo: Repository<WebMediaItem>,
    @InjectRepository(PedidoWeb)
    private readonly pedidoWebRepo: Repository<PedidoWeb>,
    @InjectRepository(MensajeContactoWeb)
    private readonly mensajeContactoRepo: Repository<MensajeContactoWeb>,
    @InjectRepository(Producto)
    private readonly productoRepo: Repository<Producto>,
    @InjectRepository(Empresa)
    private readonly empresaRepo: Repository<Empresa>,
    private readonly storageService: StorageService,
    private readonly domainCacheService: WebDomainCacheService,
    private readonly cls: ClsService,
    private readonly dataSource: DataSource,
  ) {}

  private getEmpresaId(): string {
    const empresaId = this.cls.get<string>('empresa_id');
    if (!empresaId) {
      throw new UnauthorizedException(
        'No se encontró la empresa asociada a la sesión actual.',
      );
    }
    return empresaId;
  }

  private slugify(raw: string): string {
    const normalized = raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90);
    return normalized || 'mi-tienda';
  }

  private normalizeDomain(raw: string | null | undefined): string | null {
    if (raw === null || raw === undefined) {
      return null;
    }
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/.*$/, '')
      .replace(/:\d+$/, '');

    if (!cleaned) {
      return null;
    }

    if (!DOMAIN_REGEX.test(cleaned)) {
      throw new BadRequestException(
        'El dominio propio no tiene un formato válido (ejemplo: miempresa.com).',
      );
    }
    return cleaned;
  }

  private async generateUniqueSlug(baseName: string, empresaId: string): Promise<string> {
    const base = this.slugify(baseName);
    let candidate = base;
    let suffix = 1;

    while (
      await this.webConfigRepo.findOne({
        where: { slug: candidate, empresaId: Not(empresaId) },
        select: { id: true },
      })
    ) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }

    return candidate;
  }

  async getOrCreateConfig(
    empresaId?: string,
  ): Promise<WebConfiguracion & { empresaCorreo?: string | null }> {
    const resolvedEmpresaId = empresaId ?? this.getEmpresaId();
    const empresa = await this.empresaRepo.findOne({
      where: { id: resolvedEmpresaId },
    });
    const empresaCorreo = empresa?.correo?.trim() || null;

    const existing = await this.webConfigRepo.findOne({
      where: { empresaId: resolvedEmpresaId },
    });
    if (existing) {
      if (!existing.infoEmpresa?.emailContacto?.trim() && empresaCorreo) {
        existing.infoEmpresa = {
          ...DEFAULT_INFO_EMPRESA,
          ...(existing.infoEmpresa || {}),
          emailContacto: empresaCorreo,
        };
      }
      return Object.assign(existing, { empresaCorreo });
    }

    if (!empresa) {
      throw new NotFoundException('Empresa no encontrada.');
    }

    const slug = await this.generateUniqueSlug(
      empresa.nombre || `tienda-${resolvedEmpresaId.slice(0, 8)}`,
      resolvedEmpresaId,
    );

    const created = this.webConfigRepo.create({
      empresaId: resolvedEmpresaId,
      slug,
      dominioPropio: null,
      planWeb: PlanWeb.BASICO,
      publicada: false,
      temaColores: { ...DEFAULT_TEMA_COLORES },
      logoUrl: empresa.logo || null,
      faviconUrl: null,
      bannerSuperiorTexto: null,
      infoEmpresa: {
        ...DEFAULT_INFO_EMPRESA,
        redesSociales: { ...DEFAULT_INFO_EMPRESA.redesSociales },
        nombreComercial: empresa.nombre || '',
        direccion: empresa.direccion || '',
        telefono: empresa.telefono || '',
        emailContacto: empresaCorreo || '',
      },
      configEcommerce: { ...DEFAULT_CONFIG_ECOMMERCE },
      disenoWeb: {
        ...DEFAULT_DISENO_WEB,
        heroFijo: { ...DEFAULT_HERO_FIJO },
        menuNavegacion: DEFAULT_MENU_NAVEGACION.map((m) => ({ ...m })),
      },
      seoConfig: { ...DEFAULT_SEO_CONFIG },
    });

    try {
      const saved = await this.webConfigRepo.save(created);
      return Object.assign(saved, { empresaCorreo });
    } catch (error: any) {
      // Handle concurrent first-time initialization gracefully
      if (error?.code === '23505') {
        const retry = await this.webConfigRepo.findOne({
          where: { empresaId: resolvedEmpresaId },
        });
        if (retry) return Object.assign(retry, { empresaCorreo });
      }
      throw error;
    }
  }

  async updateConfig(dto: UpdateWebConfigDto): Promise<WebConfiguracion> {
    const empresaId = this.getEmpresaId();
    const config = await this.getOrCreateConfig(empresaId);
    let domainChanged = false;

    if (dto.slug !== undefined) {
      const normalizedSlug = this.slugify(dto.slug);
      if (normalizedSlug !== config.slug) {
        const duplicateSlug = await this.webConfigRepo.findOne({
          where: { slug: normalizedSlug, empresaId: Not(empresaId) },
          select: { id: true },
        });
        if (duplicateSlug) {
          throw new ConflictException(
            `El slug "${normalizedSlug}" ya está en uso por otra empresa.`,
          );
        }
        config.slug = normalizedSlug;
      }
    }

    if (dto.dominioPropio !== undefined) {
      const normalizedDomain = this.normalizeDomain(dto.dominioPropio);
      if (normalizedDomain !== config.dominioPropio) {
        if (normalizedDomain) {
          const duplicateDomain = await this.webConfigRepo.findOne({
            where: { dominioPropio: normalizedDomain, empresaId: Not(empresaId) },
            select: { id: true },
          });
          if (duplicateDomain) {
            throw new ConflictException(
              `El dominio "${normalizedDomain}" ya se encuentra registrado en otra empresa.`,
            );
          }
        }
        config.dominioPropio = normalizedDomain;
        domainChanged = true;
      }
    }

    if (dto.publicada !== undefined) {
      if (dto.publicada && config.planWeb === PlanWeb.NINGUNO) {
        throw new ForbiddenException(
          'Tu plan web actual (NINGUNO) no permite publicar la página web.',
        );
      }
      config.publicada = dto.publicada;
    }

    if (dto.bannerSuperiorTexto !== undefined) {
      config.bannerSuperiorTexto = dto.bannerSuperiorTexto
        ? dto.bannerSuperiorTexto.trim()
        : null;
    }

    if (dto.temaColores) {
      config.temaColores = {
        ...DEFAULT_TEMA_COLORES,
        ...(config.temaColores || {}),
        ...dto.temaColores,
      };
    }

    if (dto.infoEmpresa) {
      config.infoEmpresa = {
        ...DEFAULT_INFO_EMPRESA,
        ...(config.infoEmpresa || {}),
        ...dto.infoEmpresa,
        redesSociales: {
          ...DEFAULT_INFO_EMPRESA.redesSociales,
          ...(config.infoEmpresa?.redesSociales || {}),
          ...(dto.infoEmpresa.redesSociales || {}),
        },
      };
    }

    if (dto.configEcommerce) {
      config.configEcommerce = {
        ...DEFAULT_CONFIG_ECOMMERCE,
        ...(config.configEcommerce || {}),
        ...dto.configEcommerce,
      };
    }

    if (dto.disenoWeb) {
      const prevDiseno: WebDisenoConfig = {
        ...DEFAULT_DISENO_WEB,
        ...(config.disenoWeb || {}),
        heroFijo: {
          ...DEFAULT_HERO_FIJO,
          ...(config.disenoWeb?.heroFijo || {}),
        },
        menuNavegacion:
          Array.isArray(config.disenoWeb?.menuNavegacion) &&
          config.disenoWeb.menuNavegacion.length > 0
            ? config.disenoWeb.menuNavegacion
            : DEFAULT_MENU_NAVEGACION.map((m) => ({ ...m })),
      };

      config.disenoWeb = {
        ...prevDiseno,
        modoHero: dto.disenoWeb.modoHero ?? prevDiseno.modoHero,
        animacionCarrusel:
          dto.disenoWeb.animacionCarrusel ?? prevDiseno.animacionCarrusel,
        velocidadCarruselSeg:
          dto.disenoWeb.velocidadCarruselSeg ?? prevDiseno.velocidadCarruselSeg,
        heroFijo: {
          ...prevDiseno.heroFijo,
          ...(dto.disenoWeb.heroFijo || {}),
        },
        menuNavegacion: dto.disenoWeb.menuNavegacion
          ? dto.disenoWeb.menuNavegacion.map((m) => ({
              id: m.id,
              label: m.label.trim() || m.id,
              visible: Boolean(m.visible),
            }))
          : prevDiseno.menuNavegacion,
      };
    }

    if (dto.seoConfig) {
      const prevSeo: WebSeoConfig = {
        ...DEFAULT_SEO_CONFIG,
        ...(config.seoConfig || {}),
      };
      config.seoConfig = {
        metaTitle:
          dto.seoConfig.metaTitle !== undefined
            ? dto.seoConfig.metaTitle?.trim() || null
            : prevSeo.metaTitle,
        metaDescription:
          dto.seoConfig.metaDescription !== undefined
            ? dto.seoConfig.metaDescription?.trim() || null
            : prevSeo.metaDescription,
        palabrasClave:
          dto.seoConfig.palabrasClave !== undefined
            ? dto.seoConfig.palabrasClave?.trim() || null
            : prevSeo.palabrasClave,
      };
    }

    const saved = await this.webConfigRepo.save(config);

    if (domainChanged) {
      this.domainCacheService.invalidateCache();
    }

    return saved;
  }

  async listAllPlanesBySuperAdmin() {
    return this.webConfigRepo.find({
      select: {
        empresaId: true,
        planWeb: true,
        slug: true,
        publicada: true,
        dominioPropio: true,
      },
    });
  }

  async updatePlanWebBySuperAdmin(
    targetEmpresaId: string,
    dto: UpdatePlanWebDto,
  ): Promise<WebConfiguracion> {
    const config = await this.getOrCreateConfig(targetEmpresaId);
    config.planWeb = dto.planWeb;
    if (dto.planWeb === PlanWeb.NINGUNO) {
      config.publicada = false;
    }
    return this.webConfigRepo.save(config);
  }

  async uploadLogo(file: Express.Multer.File) {
    const empresaId = this.getEmpresaId();
    const config = await this.getOrCreateConfig(empresaId);
    const previousUrl = config.logoUrl;

    const uploaded = await this.storageService.subirImagenOptimizada(
      file,
      `web/${empresaId}/brand`,
      { maxWidth: 512, quality: 85 },
    );

    config.logoUrl = uploaded.url;
    await this.webConfigRepo.save(config);

    if (previousUrl && previousUrl !== uploaded.url) {
      await this.storageService.eliminarArchivo(previousUrl);
    }

    return {
      url: uploaded.url,
      key: uploaded.key,
      logoUrl: config.logoUrl,
    };
  }

  async uploadFavicon(file: Express.Multer.File) {
    const empresaId = this.getEmpresaId();
    const config = await this.getOrCreateConfig(empresaId);
    const previousUrl = config.faviconUrl;

    const uploaded = await this.storageService.subirImagenOptimizada(
      file,
      `web/${empresaId}/brand`,
      { maxWidth: 128, quality: 85 },
    );

    config.faviconUrl = uploaded.url;
    await this.webConfigRepo.save(config);

    if (previousUrl && previousUrl !== uploaded.url) {
      await this.storageService.eliminarArchivo(previousUrl);
    }

    return {
      url: uploaded.url,
      key: uploaded.key,
      faviconUrl: config.faviconUrl,
    };
  }

  async uploadHeroFijo(file: Express.Multer.File) {
    const empresaId = this.getEmpresaId();
    const config = await this.getOrCreateConfig(empresaId);
    const prevDiseno: WebDisenoConfig = {
      ...DEFAULT_DISENO_WEB,
      ...(config.disenoWeb || {}),
      heroFijo: {
        ...DEFAULT_HERO_FIJO,
        ...(config.disenoWeb?.heroFijo || {}),
      },
      menuNavegacion:
        Array.isArray(config.disenoWeb?.menuNavegacion) &&
        config.disenoWeb.menuNavegacion.length > 0
          ? config.disenoWeb.menuNavegacion
          : DEFAULT_MENU_NAVEGACION.map((m) => ({ ...m })),
    };
    const previousUrl = prevDiseno.heroFijo.imagenUrl;

    const uploaded = await this.storageService.subirImagenOptimizada(
      file,
      `web/${empresaId}/hero`,
      { maxWidth: 1920, quality: 82 },
    );

    config.disenoWeb = {
      ...prevDiseno,
      heroFijo: {
        ...prevDiseno.heroFijo,
        imagenUrl: uploaded.url,
      },
    };
    await this.webConfigRepo.save(config);

    if (previousUrl && previousUrl !== uploaded.url) {
      await this.storageService.eliminarArchivo(previousUrl);
    }

    return {
      url: uploaded.url,
      key: uploaded.key,
      disenoWeb: config.disenoWeb,
    };
  }

  // ── Mensajes de Contacto (Plan Básico y Avanzado) ──

  async listMensajesContacto() {
    const empresaId = this.getEmpresaId();
    const data = await this.mensajeContactoRepo.find({
      where: { empresaId },
      order: { createdAt: 'DESC' },
    });
    const unreadCount = data.filter((m) => !m.leido).length;
    return {
      data,
      total: data.length,
      unreadCount,
    };
  }

  async marcarMensajeLeido(id: string, leido = true) {
    const empresaId = this.getEmpresaId();
    const msg = await this.mensajeContactoRepo.findOne({
      where: { id, empresaId },
    });
    if (!msg) {
      throw new NotFoundException('Mensaje de contacto no encontrado.');
    }
    msg.leido = leido;
    return this.mensajeContactoRepo.save(msg);
  }

  // ── Carrusel y Galería ──

  async listMedia(seccion?: WebMediaSeccion): Promise<WebMediaItem[]> {
    const empresaId = this.getEmpresaId();
    const where: any = { empresaId };
    if (seccion) {
      where.seccion = seccion;
    }
    return this.webMediaRepo.find({
      where,
      order: { orden: 'ASC', createdAt: 'ASC' },
    });
  }

  async createMedia(
    file: Express.Multer.File,
    dto: CreateWebMediaDto,
  ): Promise<WebMediaItem> {
    if (!file) {
      throw new BadRequestException('Debes adjuntar una imagen.');
    }

    const empresaId = this.getEmpresaId();
    const maxWidth = dto.seccion === WebMediaSeccion.CARRUSEL ? 1600 : 800;

    const uploaded = await this.storageService.subirImagenOptimizada(
      file,
      `web/${empresaId}/${dto.seccion.toLowerCase()}`,
      { maxWidth, quality: 82 },
    );

    let orden = dto.orden;
    if (orden === undefined || orden === null) {
      const result = await this.webMediaRepo
        .createQueryBuilder('m')
        .select('COALESCE(MAX(m.orden), -1)', 'maxOrden')
        .where('m.empresa_id = :empresaId', { empresaId })
        .andWhere('m.seccion = :seccion', { seccion: dto.seccion })
        .getRawOne<{ maxOrden: string }>();
      orden = Number(result?.maxOrden ?? -1) + 1;
    }

    const item = this.webMediaRepo.create({
      empresaId,
      seccion: dto.seccion,
      imagenUrl: uploaded.url,
      titulo: dto.titulo?.trim() || null,
      subtitulo: dto.subtitulo?.trim() || null,
      textoBoton: dto.textoBoton?.trim() || null,
      enlaceBoton: dto.enlaceBoton?.trim() || null,
      orden,
      activo: dto.activo !== undefined ? dto.activo : true,
    });

    return this.webMediaRepo.save(item);
  }

  async updateMedia(id: string, dto: UpdateWebMediaDto): Promise<WebMediaItem> {
    const empresaId = this.getEmpresaId();
    const item = await this.webMediaRepo.findOne({
      where: { id, empresaId },
    });
    if (!item) {
      throw new NotFoundException('Elemento multimedia no encontrado.');
    }

    if (dto.seccion !== undefined) item.seccion = dto.seccion;
    if (dto.titulo !== undefined) item.titulo = dto.titulo ? dto.titulo.trim() : null;
    if (dto.subtitulo !== undefined) item.subtitulo = dto.subtitulo ? dto.subtitulo.trim() : null;
    if (dto.textoBoton !== undefined) item.textoBoton = dto.textoBoton ? dto.textoBoton.trim() : null;
    if (dto.enlaceBoton !== undefined) item.enlaceBoton = dto.enlaceBoton ? dto.enlaceBoton.trim() : null;
    if (dto.orden !== undefined) item.orden = dto.orden;
    if (dto.activo !== undefined) item.activo = dto.activo;

    return this.webMediaRepo.save(item);
  }

  async reorderMedia(dto: ReorderWebMediaDto): Promise<{ updated: number }> {
    const empresaId = this.getEmpresaId();
    if (!dto.items || dto.items.length === 0) {
      return { updated: 0 };
    }

    const ids = dto.items.map((i) => i.id);
    const existing = await this.webMediaRepo.find({
      where: { id: In(ids), empresaId },
      select: { id: true },
    });
    const ownedIds = new Set(existing.map((e) => e.id));

    for (const id of ids) {
      if (!ownedIds.has(id)) {
        throw new NotFoundException(
          `El elemento multimedia ${id} no existe o no pertenece a esta empresa.`,
        );
      }
    }

    await this.dataSource.transaction(async (manager) => {
      for (const entry of dto.items) {
        await manager.update(
          WebMediaItem,
          { id: entry.id, empresaId },
          { orden: entry.orden },
        );
      }
    });

    return { updated: dto.items.length };
  }

  async deleteMedia(id: string): Promise<{ deleted: true; id: string }> {
    const empresaId = this.getEmpresaId();
    const item = await this.webMediaRepo.findOne({
      where: { id, empresaId },
    });
    if (!item) {
      throw new NotFoundException('Elemento multimedia no encontrado.');
    }

    const imageUrl = item.imagenUrl;
    await this.webMediaRepo.remove(item);
    await this.storageService.eliminarArchivo(imageUrl);

    return { deleted: true, id };
  }

  // ── Catálogo Web ──

  private formatProductoAdmin(producto: Producto) {
    const precioVentaBase =
      producto.variantes && producto.variantes.length > 0
        ? Number(producto.variantes[0].precio_venta || 0)
        : 0;

    let stockActual = 0;
    if (producto.controla_lotes && producto.lotes && producto.lotes.length > 0) {
      stockActual = producto.lotes.reduce(
        (acc, l) => acc + Math.max(0, Number(l.stock_actual || 0)),
        0,
      );
    } else if (producto.variantes && producto.variantes.length > 0) {
      stockActual = producto.variantes.reduce(
        (acc, v) => acc + Number(v.stock_actual || 0),
        0,
      );
    } else {
      stockActual = Number(producto.stock_total || 0);
    }

    const precioWebNum =
      producto.precioWeb !== null && producto.precioWeb !== undefined
        ? Number(producto.precioWeb)
        : null;

    return {
      id: producto.id,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      unidadMedida: producto.unidad_medida,
      isActive: producto.is_active,
      imagenUrl: producto.imagen_url,
      categoria: producto.categoria
        ? { id: producto.categoria.id, nombre: producto.categoria.nombre }
        : null,
      sku:
        producto.variantes && producto.variantes.length > 0
          ? producto.variantes[0].sku
          : null,
      precioVenta: precioVentaBase,
      mostrarEnWeb: Boolean(producto.mostrarEnWeb),
      precioWeb: precioWebNum,
      precioEfectivoWeb: precioWebNum !== null ? precioWebNum : precioVentaBase,
      descripcionWeb: producto.descripcionWeb ?? null,
      imagenesWeb: Array.isArray(producto.imagenesWeb) ? producto.imagenesWeb : [],
      stockActual,
    };
  }

  async listProductosWeb() {
    const empresaId = this.getEmpresaId();
    const productos = await this.productoRepo.find({
      where: { empresa_id: empresaId },
      relations: {
        categoria: true,
        variantes: true,
        lotes: true,
      },
      order: { created_at: 'DESC' },
    });

    return productos.map((p) => this.formatProductoAdmin(p));
  }

  async updateProductoWeb(productoId: string, dto: UpdateProductoWebDto) {
    const empresaId = this.getEmpresaId();
    const producto = await this.productoRepo.findOne({
      where: { id: productoId, empresa_id: empresaId },
      relations: { categoria: true, variantes: true, lotes: true },
    });
    if (!producto) {
      throw new NotFoundException('Producto no encontrado.');
    }

    if (dto.mostrarEnWeb !== undefined) {
      producto.mostrarEnWeb = dto.mostrarEnWeb;
    }
    if (dto.precioWeb !== undefined) {
      producto.precioWeb = dto.precioWeb;
    }
    if (dto.descripcionWeb !== undefined) {
      producto.descripcionWeb = dto.descripcionWeb
        ? dto.descripcionWeb.trim()
        : null;
    }
    if (dto.imagenesWeb !== undefined) {
      producto.imagenesWeb = dto.imagenesWeb
        .map((url) => url.trim())
        .filter((url) => url.length > 0);
    }

    const saved = await this.productoRepo.save(producto);
    return this.formatProductoAdmin(saved);
  }

  async addProductoImagen(productoId: string, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Debes adjuntar una imagen del producto.');
    }

    const empresaId = this.getEmpresaId();
    const producto = await this.productoRepo.findOne({
      where: { id: productoId, empresa_id: empresaId },
    });
    if (!producto) {
      throw new NotFoundException('Producto no encontrado.');
    }

    const uploaded = await this.storageService.subirImagenOptimizada(
      file,
      `web/${empresaId}/productos`,
      { maxWidth: 800, quality: 82 },
    );

    const currentImages = Array.isArray(producto.imagenesWeb)
      ? [...producto.imagenesWeb]
      : [];
    currentImages.push(uploaded.url);
    producto.imagenesWeb = currentImages;

    await this.productoRepo.save(producto);

    return {
      url: uploaded.url,
      key: uploaded.key,
      imagenesWeb: producto.imagenesWeb,
    };
  }

  async removeProductoImagen(productoId: string, imageUrl: string) {
    const empresaId = this.getEmpresaId();
    const producto = await this.productoRepo.findOne({
      where: { id: productoId, empresa_id: empresaId },
    });
    if (!producto) {
      throw new NotFoundException('Producto no encontrado.');
    }

    const currentImages = Array.isArray(producto.imagenesWeb)
      ? producto.imagenesWeb
      : [];
    const trimmedTarget = imageUrl.trim();
    if (!currentImages.includes(trimmedTarget)) {
      throw new NotFoundException(
        'La imagen especificada no pertenece a este producto.',
      );
    }

    producto.imagenesWeb = currentImages.filter((url) => url !== trimmedTarget);
    await this.productoRepo.save(producto);
    await this.storageService.eliminarArchivo(trimmedTarget);

    return {
      deleted: true,
      imagenesWeb: producto.imagenesWeb,
    };
  }

  // ── Pedidos Online (Plan Avanzado) ──

  private async assertPlanAvanzado(empresaId: string): Promise<void> {
    const config = await this.getOrCreateConfig(empresaId);
    if (config.planWeb !== PlanWeb.AVANZADO) {
      throw new ForbiddenException(
        'La gestión de pedidos online requiere el Plan Web AVANZADO.',
      );
    }
  }

  async listPedidos(query: QueryPedidosWebDto) {
    const empresaId = this.getEmpresaId();
    await this.assertPlanAvanzado(empresaId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: any = { empresaId };
    if (query.estado) {
      where.estado = query.estado;
    }

    const [data, total] = await this.pedidoWebRepo.findAndCount({
      where,
      relations: { detalles: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateEstadoPedido(
    pedidoId: string,
    dto: UpdateEstadoPedidoWebDto,
  ): Promise<PedidoWeb> {
    const empresaId = this.getEmpresaId();
    await this.assertPlanAvanzado(empresaId);

    const pedido = await this.pedidoWebRepo.findOne({
      where: { id: pedidoId, empresaId },
      relations: { detalles: true },
    });
    if (!pedido) {
      throw new NotFoundException('Pedido web no encontrado.');
    }

    pedido.estado = dto.estado;
    return this.pedidoWebRepo.save(pedido);
  }
}
