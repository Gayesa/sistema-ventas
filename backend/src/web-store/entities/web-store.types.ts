export enum PlanWeb {
  NINGUNO = 'NINGUNO',
  BASICO = 'BASICO',
  AVANZADO = 'AVANZADO',
}

export enum WebMediaSeccion {
  CARRUSEL = 'CARRUSEL',
  GALERIA = 'GALERIA',
}

export enum MetodoPagoWeb {
  CONTRAENTREGA = 'CONTRAENTREGA',
  TRANSFERENCIA = 'TRANSFERENCIA',
  WHATSAPP = 'WHATSAPP',
  PASARELA = 'PASARELA',
}

export enum EstadoPedidoWeb {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADO = 'CONFIRMADO',
  EN_PREPARACION = 'EN_PREPARACION',
  ENVIADO = 'ENVIADO',
  ENTREGADO = 'ENTREGADO',
  CANCELADO = 'CANCELADO',
}

export type WebModoHero = 'CARRUSEL' | 'IMAGEN_FIJA';
export type WebAnimacionCarrusel = 'FADE' | 'SLIDE' | 'ZOOM';
export type WebMenuNavId =
  | 'inicio'
  | 'nosotros'
  | 'galeria'
  | 'productos'
  | 'ubicacion'
  | 'contacto';

export interface WebTemaColores {
  primario: string;
  secundario: string;
  acento: string;
  fondo: string;
  texto: string;
  botonTexto: string;
}

export interface WebRedesSociales {
  instagram?: string | null;
  facebook?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
}

export interface WebInfoEmpresa {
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
  redesSociales?: WebRedesSociales;
}

export interface WebConfigEcommerce {
  costoEnvioBase: number;
  envioGratisDesde: number | null;
  permiteContraentrega: boolean;
  permiteTransferencia: boolean;
  datosTransferencia: string;
  mensajeWhatsappPedido: string;
  mostrarSinStock: boolean;
}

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

export interface WebDisenoConfig {
  modoHero: WebModoHero;
  animacionCarrusel: WebAnimacionCarrusel;
  velocidadCarruselSeg: number;
  heroFijo: WebHeroFijo;
  menuNavegacion: WebMenuNavItem[];
}

export interface WebSeoConfig {
  metaTitle: string | null;
  metaDescription: string | null;
  palabrasClave: string | null;
}

export const DEFAULT_TEMA_COLORES: WebTemaColores = {
  primario: '#2563eb',
  secundario: '#0f172a',
  acento: '#10b981',
  fondo: '#ffffff',
  texto: '#1e293b',
  botonTexto: '#ffffff',
};

export const DEFAULT_INFO_EMPRESA: WebInfoEmpresa = {
  nombreComercial: '',
  slogan: '',
  quienesSomos: '',
  mision: '',
  vision: '',
  direccion: '',
  ciudad: '',
  telefono: '',
  whatsapp: '',
  emailContacto: '',
  horarios: '',
  mapaEmbedUrl: '',
  redesSociales: {
    instagram: '',
    facebook: '',
    tiktok: '',
    youtube: '',
  },
};

export const DEFAULT_CONFIG_ECOMMERCE: WebConfigEcommerce = {
  costoEnvioBase: 0,
  envioGratisDesde: null,
  permiteContraentrega: true,
  permiteTransferencia: false,
  datosTransferencia: '',
  mensajeWhatsappPedido: 'Hola, acabo de realizar un pedido en tu tienda online.',
  mostrarSinStock: false,
};

export const DEFAULT_MENU_NAVEGACION: WebMenuNavItem[] = [
  { id: 'inicio', label: 'Inicio', visible: true },
  { id: 'nosotros', label: 'Nosotros', visible: true },
  { id: 'galeria', label: 'Galería', visible: true },
  { id: 'productos', label: 'Productos', visible: true },
  { id: 'ubicacion', label: 'Ubicación', visible: true },
  { id: 'contacto', label: 'Contacto', visible: true },
];

export const DEFAULT_HERO_FIJO: WebHeroFijo = {
  imagenUrl: null,
  titulo: '',
  subtitulo: '',
  textoBoton: 'Contáctanos',
  enlaceBoton: '#contacto',
  opacidadOverlay: 60,
};

export const DEFAULT_DISENO_WEB: WebDisenoConfig = {
  modoHero: 'CARRUSEL',
  animacionCarrusel: 'ZOOM',
  velocidadCarruselSeg: 5,
  heroFijo: { ...DEFAULT_HERO_FIJO },
  menuNavegacion: DEFAULT_MENU_NAVEGACION.map((item) => ({ ...item })),
};

export const DEFAULT_SEO_CONFIG: WebSeoConfig = {
  metaTitle: null,
  metaDescription: null,
  palabrasClave: null,
};
