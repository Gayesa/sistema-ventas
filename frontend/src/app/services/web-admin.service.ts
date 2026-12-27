import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type PlanWeb = 'NINGUNO' | 'BASICO' | 'AVANZADO';
export type WebMediaSeccion = 'CARRUSEL' | 'GALERIA';
export type MetodoPagoWeb = 'CONTRAENTREGA' | 'TRANSFERENCIA' | 'WHATSAPP' | 'PASARELA';
export type EstadoPedidoWeb =
  | 'PENDIENTE'
  | 'CONFIRMADO'
  | 'EN_PREPARACION'
  | 'ENVIADO'
  | 'ENTREGADO'
  | 'CANCELADO';
export type WebModoHero = 'CARRUSEL' | 'IMAGEN_FIJA';
export type WebAnimacionCarrusel = 'FADE' | 'SLIDE' | 'ZOOM';
export type WebMenuNavId =
  | 'inicio'
  | 'nosotros'
  | 'galeria'
  | 'productos'
  | 'ubicacion'
  | 'contacto';

export interface WebHeroFijo {
  imagenUrl: string | null;
  titulo: string;
  subtitulo: string;
  textoBoton: string;
  enlaceBoton: string;
  opacidadOverlay: number;
}

export interface WebMenuNavItem {
  id: WebMenuNavId;
  label: string;
  visible: boolean;
}

export interface DisenoWebConfig {
  modoHero: WebModoHero;
  animacionCarrusel: WebAnimacionCarrusel;
  velocidadCarruselSeg: number;
  heroFijo: WebHeroFijo;
  menuNavegacion: WebMenuNavItem[];
}

export interface SeoConfig {
  metaTitle: string | null;
  metaDescription: string | null;
  palabrasClave: string | null;
}

export interface MensajeContactoWeb {
  id: string;
  empresaId: string;
  nombre: string;
  telefono: string | null;
  email: string | null;
  asunto: string | null;
  mensaje: string;
  leido: boolean;
  createdAt: string;
}

export interface MensajesContactoResponse {
  data: MensajeContactoWeb[];
  total: number;
  unreadCount: number;
}

export interface TemaColores {
  primario: string;
  secundario: string;
  acento: string;
  fondo: string;
  texto: string;
  botonTexto: string;
}

export interface RedesSociales {
  instagram?: string | null;
  facebook?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
}

export interface InfoEmpresa {
  nombreComercial?: string | null;
  slogan?: string | null;
  quienesSomos?: string | null;
  mision?: string | null;
  vision?: string | null;
  direccion?: string | null;
  ciudad?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  emailContacto?: string | null;
  horarios?: string | null;
  mapaEmbedUrl?: string | null;
  redesSociales?: RedesSociales;
}

export interface ConfigEcommerce {
  costoEnvioBase: number;
  envioGratisDesde: number | null;
  permiteContraentrega: boolean;
  permiteTransferencia: boolean;
  datosTransferencia: string;
  mensajeWhatsappPedido: string;
  mostrarSinStock: boolean;
}

export interface WebConfiguracion {
  id: string;
  empresaId: string;
  slug: string;
  dominioPropio: string | null;
  planWeb: PlanWeb;
  publicada: boolean;
  temaColores: TemaColores;
  logoUrl: string | null;
  faviconUrl: string | null;
  bannerSuperiorTexto: string | null;
  infoEmpresa: InfoEmpresa;
  configEcommerce: ConfigEcommerce;
  disenoWeb?: DisenoWebConfig;
  seoConfig?: SeoConfig;
  empresaCorreo?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateWebConfigDto {
  slug?: string;
  dominioPropio?: string | null;
  publicada?: boolean;
  bannerSuperiorTexto?: string | null;
  temaColores?: Partial<TemaColores>;
  infoEmpresa?: Partial<InfoEmpresa>;
  configEcommerce?: Partial<ConfigEcommerce>;
  disenoWeb?: Partial<DisenoWebConfig>;
  seoConfig?: Partial<SeoConfig>;
}

export interface WebMediaItem {
  id: string;
  empresaId: string;
  seccion: WebMediaSeccion;
  imagenUrl: string;
  titulo: string | null;
  subtitulo: string | null;
  textoBoton: string | null;
  enlaceBoton: string | null;
  orden: number;
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateWebMediaDto {
  seccion?: WebMediaSeccion;
  titulo?: string | null;
  subtitulo?: string | null;
  textoBoton?: string | null;
  enlaceBoton?: string | null;
  orden?: number;
  activo?: boolean;
}

export interface ProductoWebAdmin {
  id: string;
  nombre: string;
  descripcion: string | null;
  unidadMedida: string;
  isActive: boolean;
  imagenUrl: string | null;
  categoria: { id: string; nombre: string } | null;
  sku: string | null;
  precioVenta: number;
  mostrarEnWeb: boolean;
  precioWeb: number | null;
  precioEfectivoWeb: number;
  descripcionWeb: string | null;
  imagenesWeb: string[];
  stockActual: number;
}

export interface UpdateProductoWebDto {
  mostrarEnWeb?: boolean;
  precioWeb?: number | null;
  descripcionWeb?: string | null;
  imagenesWeb?: string[];
}

export interface PedidoWebDetalle {
  id: string;
  pedidoWebId: string;
  productoId: string;
  nombreProductoSnapshot: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface PedidoWeb {
  id: string;
  empresaId: string;
  numeroPedido: string;
  clienteNombre: string;
  clienteDocumento: string | null;
  clienteTelefono: string;
  clienteEmail: string | null;
  direccionEntrega: string;
  ciudadEntrega: string | null;
  notasCliente: string | null;
  metodoPago: MetodoPagoWeb;
  estado: EstadoPedidoWeb;
  subtotal: number;
  costoEnvio: number;
  total: number;
  ventaId: string | null;
  detalles: PedidoWebDetalle[];
  createdAt: string;
  updatedAt: string;
}

export interface PedidosWebPaginados {
  data: PedidoWeb[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface EmpresaPlanResumen {
  empresaId: string;
  planWeb: PlanWeb;
  slug: string;
  publicada: boolean;
  dominioPropio: string | null;
}

export interface UploadImageResponse {
  url: string;
  key: string;
  logoUrl?: string;
  faviconUrl?: string;
  imagenesWeb?: string[];
  disenoWeb?: DisenoWebConfig;
}

/**
 * Resolves full external URLs (Cloudflare R2 / CDN / data URIs) as-is,
 * and prefixes relative local upload paths (`/uploads/...`) with `environment.apiUrl`
 * without ever duplicating domains or `/api`.
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') {
    return '';
  }
  const trimmed = url.trim();
  if (!trimmed) {
    return '';
  }
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const baseApi = environment.apiUrl.replace(/\/+$/, '');
  if (trimmed.startsWith('/api/uploads/')) {
    const withoutApiPrefix = trimmed.slice(4); // '/uploads/...'
    return `${baseApi}${withoutApiPrefix}`;
  }
  if (trimmed.startsWith('/uploads/')) {
    return `${baseApi}${trimmed}`;
  }
  if (trimmed.startsWith('/')) {
    return `${baseApi}${trimmed}`;
  }
  return `${baseApi}/uploads/${trimmed}`;
}

@Injectable({
  providedIn: 'root',
})
export class WebAdminService {
  private readonly baseUrl = `${environment.apiUrl}/web-admin`;

  constructor(private readonly http: HttpClient) {}

  resolveMediaUrl(url?: string | null): string {
    return resolveMediaUrl(url);
  }

  private buildHeaders(empresaIdOverride?: string): HttpHeaders | undefined {
    if (!empresaIdOverride) {
      return undefined;
    }
    return new HttpHeaders({ 'x-empresa-id': empresaIdOverride });
  }

  // ── Configuración Web ──

  getConfig(empresaIdOverride?: string): Observable<WebConfiguracion> {
    return this.http.get<WebConfiguracion>(`${this.baseUrl}/config`, {
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  updateConfig(
    dto: UpdateWebConfigDto,
    empresaIdOverride?: string,
  ): Observable<WebConfiguracion> {
    return this.http.put<WebConfiguracion>(`${this.baseUrl}/config`, dto, {
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  // ── SuperAdmin: Gestión de Planes Web ──

  getPlanesEmpresas(): Observable<EmpresaPlanResumen[]> {
    return this.http.get<EmpresaPlanResumen[]>(`${this.baseUrl}/superadmin/planes`);
  }

  updatePlanEmpresa(
    empresaId: string,
    planWeb: PlanWeb,
  ): Observable<WebConfiguracion> {
    return this.http.patch<WebConfiguracion>(
      `${this.baseUrl}/superadmin/plan/${empresaId}`,
      { planWeb },
    );
  }

  // ── Identidad Visual ──

  uploadLogo(
    file: File,
    empresaIdOverride?: string,
  ): Observable<UploadImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadImageResponse>(
      `${this.baseUrl}/upload/logo`,
      formData,
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  uploadFavicon(
    file: File,
    empresaIdOverride?: string,
  ): Observable<UploadImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadImageResponse>(
      `${this.baseUrl}/upload/favicon`,
      formData,
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  uploadHeroFijo(
    file: File,
    empresaIdOverride?: string,
  ): Observable<UploadImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadImageResponse>(
      `${this.baseUrl}/upload/hero-fijo`,
      formData,
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  // ── Mensajes de Contacto ──

  getMensajes(empresaIdOverride?: string): Observable<MensajesContactoResponse> {
    return this.http.get<MensajesContactoResponse>(`${this.baseUrl}/mensajes`, {
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  marcarMensajeLeido(
    id: string,
    leido = true,
    empresaIdOverride?: string,
  ): Observable<MensajeContactoWeb> {
    return this.http.patch<MensajeContactoWeb>(
      `${this.baseUrl}/mensajes/${id}/leido`,
      { leido },
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  // ── Carrusel y Galería ──

  getMedia(
    seccion?: WebMediaSeccion,
    empresaIdOverride?: string,
  ): Observable<WebMediaItem[]> {
    let params = new HttpParams();
    if (seccion) {
      params = params.set('seccion', seccion);
    }
    return this.http.get<WebMediaItem[]>(`${this.baseUrl}/media`, {
      params,
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  createMedia(
    formData: FormData,
    empresaIdOverride?: string,
  ): Observable<WebMediaItem> {
    return this.http.post<WebMediaItem>(`${this.baseUrl}/media`, formData, {
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  updateMedia(
    id: string,
    dto: UpdateWebMediaDto,
    empresaIdOverride?: string,
  ): Observable<WebMediaItem> {
    return this.http.patch<WebMediaItem>(`${this.baseUrl}/media/${id}`, dto, {
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  reordenarMedia(
    items: Array<{ id: string; orden: number }>,
    empresaIdOverride?: string,
  ): Observable<{ updated: number }> {
    return this.http.patch<{ updated: number }>(
      `${this.baseUrl}/media/reordenar`,
      { items },
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  deleteMedia(
    id: string,
    empresaIdOverride?: string,
  ): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(
      `${this.baseUrl}/media/${id}`,
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  // ── Catálogo Web ──

  getProductosWeb(
    params?: Record<string, string | number | boolean | undefined>,
    empresaIdOverride?: string,
  ): Observable<ProductoWebAdmin[]> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          httpParams = httpParams.set(key, String(value));
        }
      });
    }
    return this.http.get<ProductoWebAdmin[]>(`${this.baseUrl}/productos`, {
      params: httpParams,
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  updateProductoWeb(
    id: string,
    dto: UpdateProductoWebDto,
    empresaIdOverride?: string,
  ): Observable<ProductoWebAdmin> {
    return this.http.patch<ProductoWebAdmin>(
      `${this.baseUrl}/productos/${id}/web`,
      dto,
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  uploadImagenProducto(
    id: string,
    file: File,
    empresaIdOverride?: string,
  ): Observable<UploadImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadImageResponse>(
      `${this.baseUrl}/productos/${id}/imagenes`,
      formData,
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }

  deleteImagenProducto(
    id: string,
    imageUrl: string,
    empresaIdOverride?: string,
  ): Observable<{ deleted: boolean; imagenesWeb: string[] }> {
    const params = new HttpParams().set('imageUrl', imageUrl);
    return this.http.delete<{ deleted: boolean; imagenesWeb: string[] }>(
      `${this.baseUrl}/productos/${id}/imagenes`,
      {
        params,
        body: { imageUrl },
        headers: this.buildHeaders(empresaIdOverride),
      },
    );
  }

  // ── Pedidos Online (Plan Avanzado) ──

  getPedidos(
    params?: { estado?: EstadoPedidoWeb | ''; page?: number; limit?: number },
    empresaIdOverride?: string,
  ): Observable<PedidosWebPaginados> {
    let httpParams = new HttpParams();
    if (params?.estado) {
      httpParams = httpParams.set('estado', params.estado);
    }
    if (params?.page) {
      httpParams = httpParams.set('page', String(params.page));
    }
    if (params?.limit) {
      httpParams = httpParams.set('limit', String(params.limit));
    }
    return this.http.get<PedidosWebPaginados>(`${this.baseUrl}/pedidos`, {
      params: httpParams,
      headers: this.buildHeaders(empresaIdOverride),
    });
  }

  updateEstadoPedido(
    id: string,
    estado: EstadoPedidoWeb,
    empresaIdOverride?: string,
  ): Observable<PedidoWeb> {
    return this.http.patch<PedidoWeb>(
      `${this.baseUrl}/pedidos/${id}/estado`,
      { estado },
      { headers: this.buildHeaders(empresaIdOverride) },
    );
  }
}
