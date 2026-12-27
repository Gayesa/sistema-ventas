export type PlanWeb = 'NINGUNO' | 'BASICO' | 'AVANZADO';
export type WebMediaSeccion = 'CARRUSEL' | 'GALERIA';
export type MetodoPagoWeb = 'CONTRAENTREGA' | 'TRANSFERENCIA' | 'WHATSAPP' | 'PASARELA';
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

export interface CreateMensajeContactoPayload {
  nombre: string;
  telefono?: string | null;
  email?: string | null;
  asunto?: string | null;
  mensaje: string;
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

export interface PublicMediaItem {
  id: string;
  seccion: WebMediaSeccion;
  imagenUrl: string;
  titulo: string | null;
  subtitulo: string | null;
  textoBoton: string | null;
  enlaceBoton: string | null;
  orden: number;
}

export interface PublicSiteConfig {
  slug: string;
  planWeb: PlanWeb;
  temaColores: TemaColores;
  logoUrl: string | null;
  faviconUrl: string | null;
  bannerSuperiorTexto: string | null;
  infoEmpresa: InfoEmpresa;
  configEcommerce: ConfigEcommerce | null;
  disenoWeb?: DisenoWebConfig;
  seoConfig?: SeoConfig;
  carrusel: PublicMediaItem[];
  galeria: PublicMediaItem[];
}

export interface PublicProducto {
  id: string;
  nombre: string;
  descripcion: string | null;
  unidadMedida: string;
  categoria: { id: string; nombre: string } | null;
  precio: number;
  precioOriginal: number | null;
  stockDisponible: number;
  fotos: string[];
}

export interface PublicProductosResponse {
  data: PublicProducto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreatePedidoWebPayload {
  clienteNombre: string;
  clienteDocumento?: string | null;
  clienteTelefono: string;
  clienteEmail?: string | null;
  direccionEntrega: string;
  ciudadEntrega?: string | null;
  notasCliente?: string | null;
  metodoPago: MetodoPagoWeb;
  items: Array<{ productoId: string; cantidad: number }>;
}

export interface PedidoConfirmado {
  id: string;
  numeroPedido: string;
  estado: string;
  metodoPago: MetodoPagoWeb;
  subtotal: number;
  costoEnvio: number;
  total: number;
  detalles: Array<{
    id: string;
    productoId: string;
    nombreProducto: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
  }>;
  createdAt: string;
}

export interface CartItem {
  productoId: string;
  nombre: string;
  precio: number;
  stockDisponible: number;
  foto: string;
  unidadMedida: string;
  cantidad: number;
}
