import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Empresa } from '../empresas/entities/empresa.entity';
import { Producto } from '../catalogo/entities/producto.entity';
import { ProductoVariante } from '../catalogo/entities/producto-variante.entity';
import { InventarioLote } from '../inventario/entities/inventario-lote.entity';
import { WebConfiguracion } from './entities/web-configuracion.entity';
import { WebMediaItem } from './entities/web-media-item.entity';
import { PedidoWeb } from './entities/pedido-web.entity';
import { PedidoWebDetalle } from './entities/pedido-web-detalle.entity';
import { MensajeContactoWeb } from './entities/mensaje-contacto-web.entity';
import { WebMailService } from './web-mail.service';
import {
  DEFAULT_CONFIG_ECOMMERCE,
  DEFAULT_DISENO_WEB,
  DEFAULT_HERO_FIJO,
  DEFAULT_INFO_EMPRESA,
  DEFAULT_MENU_NAVEGACION,
  DEFAULT_SEO_CONFIG,
  DEFAULT_TEMA_COLORES,
  EstadoPedidoWeb,
  MetodoPagoWeb,
  PlanWeb,
  WebMediaSeccion,
} from './entities/web-store.types';
import { QueryPublicProductosDto } from './dto/web-producto.dto';
import { CreatePedidoWebDto } from './dto/pedido-web.dto';
import { CreateMensajeContactoDto } from './dto/mensaje-contacto.dto';

@Injectable()
export class WebPublicService {
  private readonly logger = new Logger(WebPublicService.name);

  constructor(
    @InjectRepository(WebConfiguracion)
    private readonly webConfigRepo: Repository<WebConfiguracion>,
    @InjectRepository(WebMediaItem)
    private readonly webMediaRepo: Repository<WebMediaItem>,
    @InjectRepository(MensajeContactoWeb)
    private readonly mensajeContactoRepo: Repository<MensajeContactoWeb>,
    @InjectRepository(Empresa)
    private readonly empresaRepo: Repository<Empresa>,
    @InjectRepository(Producto)
    private readonly productoRepo: Repository<Producto>,
    private readonly webMailService: WebMailService,
    private readonly dataSource: DataSource,
  ) {}

  private normalizeHost(rawHost: string): string {
    return rawHost
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/.*$/, '')
      .replace(/:\d+$/, '');
  }

  private normalizeSlug(rawSlug: string): string {
    return rawSlug.trim().toLowerCase();
  }

  private round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  private async findPublishedConfig(params: {
    host?: string;
    slug?: string;
  }): Promise<WebConfiguracion> {
    let config: WebConfiguracion | null = null;

    if (params.host && params.host.trim()) {
      const cleanHost = this.normalizeHost(params.host);
      if (cleanHost) {
        config = await this.webConfigRepo.findOne({
          where: { dominioPropio: cleanHost },
        });
      }
    }

    if (!config && params.slug && params.slug.trim()) {
      const cleanSlug = this.normalizeSlug(params.slug);
      if (cleanSlug) {
        config = await this.webConfigRepo.findOne({
          where: { slug: cleanSlug },
        });
      }
    }

    if (!config || !config.publicada || config.planWeb === PlanWeb.NINGUNO) {
      throw new NotFoundException(
        'Esta página web no existe o aún no se encuentra publicada.',
      );
    }

    return config;
  }

  async resolvePublicSite(params: { host?: string; slug?: string }) {
    if (!params.host?.trim() && !params.slug?.trim()) {
      throw new BadRequestException(
        'Debes proporcionar el parámetro host o slug para resolver la tienda.',
      );
    }

    const config = await this.findPublishedConfig(params);

    const mediaItems = await this.webMediaRepo.find({
      where: { empresaId: config.empresaId, activo: true },
      order: { orden: 'ASC', createdAt: 'ASC' },
    });

    const mapMedia = (item: WebMediaItem) => ({
      id: item.id,
      seccion: item.seccion,
      imagenUrl: item.imagenUrl,
      titulo: item.titulo,
      subtitulo: item.subtitulo,
      textoBoton: item.textoBoton,
      enlaceBoton: item.enlaceBoton,
      orden: item.orden,
    });

    const carrusel = mediaItems
      .filter((m) => m.seccion === WebMediaSeccion.CARRUSEL)
      .map(mapMedia);
    const galeria = mediaItems
      .filter((m) => m.seccion === WebMediaSeccion.GALERIA)
      .map(mapMedia);

    const mergedEcommerce = {
      ...DEFAULT_CONFIG_ECOMMERCE,
      ...(config.configEcommerce || {}),
    };

    const publicEcommerce =
      config.planWeb === PlanWeb.AVANZADO
        ? {
            costoEnvioBase: Number(mergedEcommerce.costoEnvioBase ?? 0),
            envioGratisDesde:
              mergedEcommerce.envioGratisDesde !== null &&
              mergedEcommerce.envioGratisDesde !== undefined
                ? Number(mergedEcommerce.envioGratisDesde)
                : null,
            permiteContraentrega: Boolean(mergedEcommerce.permiteContraentrega),
            permiteTransferencia: Boolean(mergedEcommerce.permiteTransferencia),
            datosTransferencia: mergedEcommerce.permiteTransferencia
              ? mergedEcommerce.datosTransferencia || ''
              : '',
            mensajeWhatsappPedido: mergedEcommerce.mensajeWhatsappPedido || '',
            mostrarSinStock: Boolean(mergedEcommerce.mostrarSinStock),
          }
        : null;

    return {
      slug: config.slug,
      planWeb: config.planWeb,
      temaColores: {
        ...DEFAULT_TEMA_COLORES,
        ...(config.temaColores || {}),
      },
      logoUrl: config.logoUrl,
      faviconUrl: config.faviconUrl,
      bannerSuperiorTexto:
        config.planWeb === PlanWeb.AVANZADO ? config.bannerSuperiorTexto : null,
      infoEmpresa: {
        ...DEFAULT_INFO_EMPRESA,
        ...(config.infoEmpresa || {}),
        redesSociales: {
          ...DEFAULT_INFO_EMPRESA.redesSociales,
          ...(config.infoEmpresa?.redesSociales || {}),
        },
      },
      configEcommerce: publicEcommerce,
      disenoWeb: {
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
      },
      seoConfig: {
        ...DEFAULT_SEO_CONFIG,
        ...(config.seoConfig || {}),
      },
      carrusel,
      galeria,
    };
  }

  async createPublicContacto(slug: string, dto: CreateMensajeContactoDto) {
    const config = await this.findPublishedConfig({ slug });

    const msg = this.mensajeContactoRepo.create({
      empresaId: config.empresaId,
      nombre: dto.nombre.trim(),
      telefono: dto.telefono?.trim() || null,
      email: dto.email?.trim() || null,
      asunto: dto.asunto?.trim() || null,
      mensaje: dto.mensaje.trim(),
      leido: false,
    });

    const saved = await this.mensajeContactoRepo.save(msg);

    // Non-blocking email notification (never blocks or fails visitor 201 Created)
    void this.dispatchContactNotificationSafe(config, saved);

    return {
      success: true,
      id: saved.id,
      createdAt: saved.createdAt,
    };
  }

  private async dispatchContactNotificationSafe(
    config: WebConfiguracion,
    saved: MensajeContactoWeb,
  ): Promise<void> {
    try {
      const empresa = await this.empresaRepo.findOne({
        where: { id: config.empresaId },
      });

      const empresaCorreo = empresa?.correo?.trim() || '';
      const webCorreo = config.infoEmpresa?.emailContacto?.trim() || '';
      const destinatario = empresaCorreo || webCorreo;
      const copia =
        empresaCorreo &&
        webCorreo &&
        empresaCorreo.toLowerCase() !== webCorreo.toLowerCase()
          ? webCorreo
          : null;

      if (!destinatario) {
        this.logger.warn(
          `Mensaje ${saved.id} guardado sin notificación por correo: empresa ${config.empresaId} no tiene correo registrado.`,
        );
        return;
      }

      const empresaNombre =
        config.infoEmpresa?.nombreComercial?.trim() ||
        empresa?.nombre?.trim() ||
        'Tu Empresa';

      await this.webMailService.enviarNotificacionContacto({
        destinatario,
        copia,
        empresaNombre,
        logoUrl: config.logoUrl || empresa?.logo || null,
        colorPrimario: config.temaColores?.primario || DEFAULT_TEMA_COLORES.primario,
        colorSecundario:
          config.temaColores?.secundario || DEFAULT_TEMA_COLORES.secundario,
        mensaje: {
          nombre: saved.nombre,
          telefono: saved.telefono,
          email: saved.email,
          asunto: saved.asunto,
          mensaje: saved.mensaje,
          fecha: saved.createdAt || new Date(),
        },
      });
    } catch (error: any) {
      this.logger.error(
        `Error al enviar notificación de contacto (${saved.id}): ${error?.message ?? error}`,
      );
    }
  }

  async getPublicProductos(slug: string, query: QueryPublicProductosDto) {
    const config = await this.findPublishedConfig({ slug });
    const page = query.page ?? 1;
    const limit = query.limit ?? 24;
    const mostrarSinStock = Boolean(config.configEcommerce?.mostrarSinStock);

    const qb = this.productoRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.categoria', 'categoria')
      .leftJoinAndSelect('p.variantes', 'variantes')
      .leftJoinAndSelect('p.lotes', 'lotes')
      .where('p.empresa_id = :empresaId', { empresaId: config.empresaId })
      .andWhere('p.is_active = :active', { active: true })
      .andWhere('p.mostrar_en_web = :mostrarEnWeb', { mostrarEnWeb: true });

    if (query.categoriaId) {
      qb.andWhere('p.categoria_id = :categoriaId', {
        categoriaId: query.categoriaId,
      });
    }

    if (query.search && query.search.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(p.nombre ILIKE :term OR p.descripcion ILIKE :term OR p.descripcion_web ILIKE :term)',
        { term },
      );
    }

    if (!mostrarSinStock) {
      qb.andWhere(
        `(
          (p.controla_lotes = true AND EXISTS (
            SELECT 1 FROM inventario_lotes il
            WHERE il.producto_id = p.id AND il.empresa_id = p.empresa_id AND il.stock_actual > 0
          ))
          OR
          (p.controla_lotes = false AND (
            p.stock_total > 0 OR EXISTS (
              SELECT 1 FROM producto_variantes pv
              WHERE pv.producto_id = p.id AND pv.empresa_id = p.empresa_id AND pv.stock_actual > 0
            )
          ))
        )`,
      );
    }

    qb.orderBy('p.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [productos, total] = await qb.getManyAndCount();

    const data = productos.map((p) => {
      const precioVentaBase =
        p.variantes && p.variantes.length > 0
          ? Number(p.variantes[0].precio_venta || 0)
          : 0;

      const precioEfectivo =
        p.precioWeb !== null && p.precioWeb !== undefined
          ? Number(p.precioWeb)
          : precioVentaBase;

      let stockDisponible = 0;
      if (p.controla_lotes && p.lotes && p.lotes.length > 0) {
        stockDisponible = p.lotes.reduce(
          (acc, l) => acc + Math.max(0, Number(l.stock_actual || 0)),
          0,
        );
      } else if (p.variantes && p.variantes.length > 0) {
        stockDisponible = p.variantes.reduce(
          (acc, v) => acc + Number(v.stock_actual || 0),
          0,
        );
      } else {
        stockDisponible = Number(p.stock_total || 0);
      }

      const imagenesWeb = Array.isArray(p.imagenesWeb) ? p.imagenesWeb : [];
      const fotos =
        imagenesWeb.length > 0
          ? imagenesWeb
          : p.imagen_url
            ? [p.imagen_url]
            : [];

      return {
        id: p.id,
        nombre: p.nombre,
        descripcion: p.descripcionWeb || p.descripcion || null,
        unidadMedida: p.unidad_medida,
        categoria: p.categoria
          ? { id: p.categoria.id, nombre: p.categoria.nombre }
          : null,
        precio: precioEfectivo,
        precioOriginal:
          p.precioWeb !== null &&
          p.precioWeb !== undefined &&
          Number(p.precioWeb) < precioVentaBase
            ? precioVentaBase
            : null,
        stockDisponible,
        fotos,
      };
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createPublicPedido(slug: string, dto: CreatePedidoWebDto) {
    const config = await this.findPublishedConfig({ slug });

    if (config.planWeb !== PlanWeb.AVANZADO) {
      throw new ForbiddenException(
        'Esta tienda no tiene habilitados los pedidos online.',
      );
    }

    const ecommerceConfig = {
      ...DEFAULT_CONFIG_ECOMMERCE,
      ...(config.configEcommerce || {}),
    };

    if (
      dto.metodoPago === MetodoPagoWeb.CONTRAENTREGA &&
      !ecommerceConfig.permiteContraentrega
    ) {
      throw new BadRequestException(
        'Esta tienda no acepta pagos contraentrega.',
      );
    }

    if (
      dto.metodoPago === MetodoPagoWeb.TRANSFERENCIA &&
      !ecommerceConfig.permiteTransferencia
    ) {
      throw new BadRequestException(
        'Esta tienda no acepta pagos por transferencia.',
      );
    }

    // Aggregate duplicate product lines so stock validation cannot be bypassed
    const aggregatedQuantities = new Map<string, number>();
    for (const item of dto.items) {
      const current = aggregatedQuantities.get(item.productoId) ?? 0;
      aggregatedQuantities.set(
        item.productoId,
        this.round2(current + Number(item.cantidad)),
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Lock tenant web config row to serialize sequential order numbers per company
      const lockedConfig = await queryRunner.manager.findOne(WebConfiguracion, {
        where: { id: config.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (
        !lockedConfig ||
        !lockedConfig.publicada ||
        lockedConfig.planWeb !== PlanWeb.AVANZADO
      ) {
        throw new ForbiddenException(
          'Esta tienda no tiene habilitados los pedidos online.',
        );
      }

      const detalles: PedidoWebDetalle[] = [];
      let subtotalPedido = 0;

      for (const [productoId, cantidad] of aggregatedQuantities.entries()) {
        if (cantidad <= 0) {
          throw new BadRequestException(
            'Todas las cantidades deben ser mayores a cero.',
          );
        }

        const producto = await queryRunner.manager.findOne(Producto, {
          where: {
            id: productoId,
            empresa_id: lockedConfig.empresaId,
            is_active: true,
            mostrarEnWeb: true,
          },
          lock: { mode: 'pessimistic_write' },
        });

        if (!producto) {
          throw new NotFoundException(
            `El producto ${productoId} no existe o no está disponible para la venta web.`,
          );
        }

        const variantes = await queryRunner.manager.find(ProductoVariante, {
          where: {
            producto_id: producto.id,
            empresa_id: lockedConfig.empresaId,
          },
          lock: { mode: 'pessimistic_write' },
        });

        let stockDisponible = 0;
        if (producto.controla_lotes) {
          const lotes = await queryRunner.manager
            .createQueryBuilder(InventarioLote, 'lote')
            .setLock('pessimistic_write')
            .where('lote.empresa_id = :empresaId', {
              empresaId: lockedConfig.empresaId,
            })
            .andWhere('lote.producto_id = :productoId', {
              productoId: producto.id,
            })
            .andWhere('lote.stock_actual > 0')
            .getMany();
          stockDisponible = lotes.reduce(
            (acc, l) => acc + Number(l.stock_actual || 0),
            0,
          );
        } else if (variantes.length > 0) {
          stockDisponible = variantes.reduce(
            (acc, v) => acc + Number(v.stock_actual || 0),
            0,
          );
        } else {
          stockDisponible = Number(producto.stock_total || 0);
        }

        if (stockDisponible < cantidad) {
          throw new BadRequestException(
            `Stock insuficiente para "${producto.nombre}". Solicitado: ${cantidad}, disponible: ${stockDisponible}.`,
          );
        }

        const precioVentaBase =
          variantes.length > 0 ? Number(variantes[0].precio_venta || 0) : 0;
        const precioUnitario =
          producto.precioWeb !== null && producto.precioWeb !== undefined
            ? Number(producto.precioWeb)
            : precioVentaBase;

        if (isNaN(precioUnitario) || precioUnitario < 0) {
          throw new BadRequestException(
            `El producto "${producto.nombre}" no tiene un precio válido configurado.`,
          );
        }

        const lineSubtotal = this.round2(precioUnitario * cantidad);
        subtotalPedido = this.round2(subtotalPedido + lineSubtotal);

        const detalle = new PedidoWebDetalle();
        detalle.productoId = producto.id;
        detalle.nombreProductoSnapshot = producto.nombre;
        detalle.cantidad = cantidad;
        detalle.precioUnitario = precioUnitario;
        detalle.subtotal = lineSubtotal;
        detalles.push(detalle);
      }

      const costoEnvioBase = Math.max(
        0,
        Number(ecommerceConfig.costoEnvioBase ?? 0),
      );
      const envioGratisDesde =
        ecommerceConfig.envioGratisDesde !== null &&
        ecommerceConfig.envioGratisDesde !== undefined
          ? Number(ecommerceConfig.envioGratisDesde)
          : null;

      const costoEnvio =
        envioGratisDesde !== null && subtotalPedido >= envioGratisDesde
          ? 0
          : this.round2(costoEnvioBase);

      const totalPedido = this.round2(subtotalPedido + costoEnvio);

      // Generate sequential numeroPedido: WEB-YYYY-0001 per company & year
      const year = new Date().getFullYear();
      const prefix = `WEB-${year}-`;
      const lastOrder = await queryRunner.manager
        .createQueryBuilder(PedidoWeb, 'pw')
        .where('pw.empresa_id = :empresaId', {
          empresaId: lockedConfig.empresaId,
        })
        .andWhere('pw.numero_pedido LIKE :prefix', { prefix: `${prefix}%` })
        .orderBy('pw.numero_pedido', 'DESC')
        .getOne();

      let nextSeq = 1;
      if (lastOrder?.numeroPedido) {
        const parts = lastOrder.numeroPedido.split('-');
        const lastNum = Number.parseInt(parts[parts.length - 1], 10);
        if (!Number.isNaN(lastNum) && lastNum > 0) {
          nextSeq = lastNum + 1;
        }
      }

      const numeroPedido = `${prefix}${String(nextSeq).padStart(4, '0')}`;

      const pedido = queryRunner.manager.create(PedidoWeb, {
        empresaId: lockedConfig.empresaId,
        numeroPedido,
        clienteNombre: dto.clienteNombre.trim(),
        clienteDocumento: dto.clienteDocumento?.trim() || null,
        clienteTelefono: dto.clienteTelefono.trim(),
        clienteEmail: dto.clienteEmail?.trim() || null,
        direccionEntrega: dto.direccionEntrega.trim(),
        ciudadEntrega: dto.ciudadEntrega?.trim() || null,
        notasCliente: dto.notasCliente?.trim() || null,
        metodoPago: dto.metodoPago,
        estado: EstadoPedidoWeb.PENDIENTE,
        subtotal: subtotalPedido,
        costoEnvio,
        total: totalPedido,
        ventaId: null,
        detalles,
      });

      const savedPedido = await queryRunner.manager.save(PedidoWeb, pedido);
      await queryRunner.commitTransaction();

      return {
        id: savedPedido.id,
        numeroPedido: savedPedido.numeroPedido,
        estado: savedPedido.estado,
        metodoPago: savedPedido.metodoPago,
        subtotal: Number(savedPedido.subtotal),
        costoEnvio: Number(savedPedido.costoEnvio),
        total: Number(savedPedido.total),
        detalles: savedPedido.detalles.map((d) => ({
          id: d.id,
          productoId: d.productoId,
          nombreProducto: d.nombreProductoSnapshot,
          cantidad: Number(d.cantidad),
          precioUnitario: Number(d.precioUnitario),
          subtotal: Number(d.subtotal),
        })),
        createdAt: savedPedido.createdAt,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
