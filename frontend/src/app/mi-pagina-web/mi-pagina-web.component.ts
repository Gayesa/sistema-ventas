import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import {
  ConfigEcommerce,
  DisenoWebConfig,
  EstadoPedidoWeb,
  InfoEmpresa,
  MensajeContactoWeb,
  PedidoWeb,
  PlanWeb,
  ProductoWebAdmin,
  SeoConfig,
  TemaColores,
  UpdateWebConfigDto,
  WebAdminService,
  WebConfiguracion,
  WebMediaItem,
  WebMediaSeccion,
  WebMenuNavItem,
  resolveMediaUrl,
} from '../services/web-admin.service';
import { environment } from '../../environments/environment';

type WebTab = 'identidad' | 'media' | 'empresa' | 'catalogo' | 'mensajes' | 'pedidos';
type CatalogoFiltro = 'todos' | 'publicados' | 'ocultos';
type PedidosSubTab = 'bandeja' | 'ecommerce';

interface ColorPreset {
  nombre: string;
  colores: TemaColores;
}

interface TenantOption {
  id: string;
  nombre: string;
  documento?: string;
}

@Component({
  selector: 'app-mi-pagina-web',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mi-pagina-web.component.html',
})
export class MiPaginaWebComponent implements OnInit {
  // Navigation & role state
  activeTab: WebTab = 'identidad';
  mediaSeccionActiva: WebMediaSeccion = 'CARRUSEL';
  pedidosSubTab: PedidosSubTab = 'bandeja';

  isSuperAdmin = false;
  tenantsList: TenantOption[] = [];
  selectedEmpresaId = '';
  loadingTenants = false;

  // Loading & saving states
  loadingConfig = false;
  savingConfig = false;
  togglingPublicada = false;
  uploadingLogo = false;
  uploadingFavicon = false;
  uploadingHeroFijo = false;
  dragOverLogo = false;
  dragOverFavicon = false;

  // Core web configuration state
  config: WebConfiguracion | null = null;
  formSlug = '';
  formDominioPropio = '';
  formBannerSuperiorTexto = '';
  formTemaColores: TemaColores = {
    primario: '#2563eb',
    secundario: '#0f172a',
    acento: '#10b981',
    fondo: '#ffffff',
    texto: '#1e293b',
    botonTexto: '#ffffff',
  };
  formInfoEmpresa: InfoEmpresa = {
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
  formConfigEcommerce: ConfigEcommerce = {
    costoEnvioBase: 0,
    envioGratisDesde: null,
    permiteContraentrega: true,
    permiteTransferencia: false,
    datosTransferencia: '',
    mensajeWhatsappPedido: 'Hola, acabo de realizar un pedido en tu tienda online.',
    mostrarSinStock: false,
  };

  formDisenoWeb: DisenoWebConfig = {
    modoHero: 'CARRUSEL',
    animacionCarrusel: 'ZOOM',
    velocidadCarruselSeg: 5,
    heroFijo: {
      imagenUrl: null,
      titulo: '',
      subtitulo: '',
      textoBoton: 'Contáctanos',
      enlaceBoton: '#contacto',
      opacidadOverlay: 60,
    },
    menuNavegacion: [
      { id: 'inicio', label: 'Inicio', visible: true },
      { id: 'nosotros', label: 'Nosotros', visible: true },
      { id: 'galeria', label: 'Galería', visible: true },
      { id: 'productos', label: 'Productos', visible: true },
      { id: 'ubicacion', label: 'Ubicación', visible: true },
      { id: 'contacto', label: 'Contacto', visible: true },
    ],
  };

  formSeoConfig: SeoConfig = {
    metaTitle: '',
    metaDescription: '',
    palabrasClave: '',
  };

  // Mensajes de Contacto (Plan Básico y Avanzado)
  mensajes: MensajeContactoWeb[] = [];
  mensajesUnreadCount = 0;
  loadingMensajes = false;
  mensajesLoaded = false;
  togglingMensajeIds = new Set<string>();

  readonly colorPresets: ColorPreset[] = [
    {
      nombre: 'Mercurio Índigo',
      colores: {
        primario: '#2563eb',
        secundario: '#0f172a',
        acento: '#10b981',
        fondo: '#ffffff',
        texto: '#1e293b',
        botonTexto: '#ffffff',
      },
    },
    {
      nombre: 'Esmeralda Fresca',
      colores: {
        primario: '#059669',
        secundario: '#064e3b',
        acento: '#f59e0b',
        fondo: '#f8fafc',
        texto: '#1e293b',
        botonTexto: '#ffffff',
      },
    },
    {
      nombre: 'Editorial Oscuro',
      colores: {
        primario: '#6366f1',
        secundario: '#111827',
        acento: '#ec4899',
        fondo: '#ffffff',
        texto: '#111827',
        botonTexto: '#ffffff',
      },
    },
    {
      nombre: 'Terracota Cálido',
      colores: {
        primario: '#c2410c',
        secundario: '#292524',
        acento: '#d97706',
        fondo: '#fffbeb',
        texto: '#292524',
        botonTexto: '#ffffff',
      },
    },
  ];

  // Media (Carrusel & Galería)
  mediaItems: WebMediaItem[] = [];
  loadingMedia = false;
  reorderingMedia = false;
  showMediaModal = false;
  savingMedia = false;
  editingMedia: WebMediaItem | null = null;
  mediaSelectedFile: File | null = null;
  mediaFilePreview: string | null = null;
  mediaForm = {
    titulo: '',
    subtitulo: '',
    textoBoton: '',
    enlaceBoton: '',
    activo: true,
  };
  mediaToDelete: WebMediaItem | null = null;
  deletingMedia = false;

  // Catálogo Web
  productos: ProductoWebAdmin[] = [];
  loadingProductos = false;
  productosLoaded = false;
  catalogoSearch = '';
  catalogoFiltro: CatalogoFiltro = 'todos';
  savingProductoIds = new Set<string>();
  precioWebDrafts: Record<string, string> = {};

  // Product Web Modal
  selectedProductoModal: ProductoWebAdmin | null = null;
  productoModalForm = {
    mostrarEnWeb: false,
    precioWeb: '' as string,
    descripcionWeb: '',
  };
  savingProductoModal = false;
  uploadingProductoImg = false;
  deletingProductoImgUrl: string | null = null;

  // Pedidos Online (Plan Avanzado)
  pedidos: PedidoWeb[] = [];
  loadingPedidos = false;
  pedidosLoaded = false;
  pedidosFiltroEstado: EstadoPedidoWeb | '' = '';
  pedidosPage = 1;
  pedidosLimit = 15;
  pedidosTotal = 0;
  pedidosTotalPages = 1;
  updatingPedidoIds = new Set<string>();
  selectedPedidoModal: PedidoWeb | null = null;

  readonly estadosPedido: EstadoPedidoWeb[] = [
    'PENDIENTE',
    'CONFIRMADO',
    'EN_PREPARACION',
    'ENVIADO',
    'ENTREGADO',
    'CANCELADO',
  ];

  // Toasts
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly webAdminService: WebAdminService,
    private readonly authService: AuthService,
    private readonly http: HttpClient,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const role = this.authService.getRole();
    this.isSuperAdmin = role === 'SUPER_ADMIN' || role === 'SUPERADMIN';
    const userEmpresaId = this.authService.currentUser()?.empresa_id;

    if (this.isSuperAdmin && !userEmpresaId) {
      this.cargarEmpresasSuperAdmin();
    } else {
      this.cargarConfiguracion();
    }
  }

  get empresaIdOverride(): string | undefined {
    return this.isSuperAdmin && this.selectedEmpresaId
      ? this.selectedEmpresaId
      : undefined;
  }

  get planWeb(): PlanWeb {
    return this.config?.planWeb ?? 'BASICO';
  }

  get isPlanNinguno(): boolean {
    return this.config?.planWeb === 'NINGUNO';
  }

  get isPlanAvanzado(): boolean {
    return this.config?.planWeb === 'AVANZADO';
  }

  get isConfigTab(): boolean {
    return (
      this.activeTab === 'identidad' ||
      this.activeTab === 'media' ||
      this.activeTab === 'empresa' ||
      (this.activeTab === 'pedidos' &&
        this.isPlanAvanzado &&
        this.pedidosSubTab === 'ecommerce')
    );
  }

  get seoPreviewTitle(): string {
    const custom = this.formSeoConfig.metaTitle?.trim();
    if (custom) return custom;
    const nombre = this.formInfoEmpresa.nombreComercial?.trim() || 'Tu Empresa';
    const extra =
      this.formInfoEmpresa.slogan?.trim() ||
      this.formInfoEmpresa.ciudad?.trim() ||
      'Sitio Oficial';
    return `${nombre} | ${extra}`;
  }

  get seoPreviewDescription(): string {
    const custom = this.formSeoConfig.metaDescription?.trim();
    if (custom) return custom;
    const raw =
      this.formInfoEmpresa.quienesSomos?.trim() ||
      this.formInfoEmpresa.slogan?.trim() ||
      'Descubre nuestros productos, servicios y canales de atención directa.';
    return raw.length > 155 ? `${raw.slice(0, 152)}...` : raw;
  }

  get liveSiteUrl(): string {
    if (!this.config) return '#';
    if (this.config.dominioPropio) {
      return `https://${this.config.dominioPropio}`;
    }
    const base = (
      environment.storefrontUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://mercurio.app')
    ).replace(/\/+$/, '');
    return `${base}/t/${this.config.slug}`;
  }

  get previewSlugUrl(): string {
    const base = (
      environment.storefrontUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://mercurio.app')
    ).replace(/\/+$/, '');
    return `${base}/t/${this.formSlug || this.config?.slug || 'mi-tienda'}`;
  }

  resolveUrl(url?: string | null): string {
    return resolveMediaUrl(url);
  }

  // ── SuperAdmin Tenant Picker ──

  private cargarEmpresasSuperAdmin(): void {
    this.loadingTenants = true;
    this.http
      .get<TenantOption[]>(`${environment.apiUrl}/super-admin/empresas`)
      .subscribe({
        next: (empresas) => {
          this.tenantsList = empresas || [];
          this.loadingTenants = false;
          if (this.tenantsList.length > 0) {
            this.selectedEmpresaId = this.tenantsList[0].id;
            this.cargarConfiguracion();
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.loadingTenants = false;
          this.showToast('No se pudieron cargar las empresas para SuperAdmin.', 'error');
          this.cdr.detectChanges();
        },
      });
  }

  onChangeTenant(): void {
    this.config = null;
    this.mediaItems = [];
    this.productos = [];
    this.productosLoaded = false;
    this.pedidos = [];
    this.pedidosLoaded = false;
    this.mensajes = [];
    this.mensajesUnreadCount = 0;
    this.mensajesLoaded = false;
    if (this.selectedEmpresaId) {
      this.cargarConfiguracion();
    }
  }

  // ── Load Configuration ──

  cargarConfiguracion(): void {
    this.loadingConfig = true;
    this.webAdminService.getConfig(this.empresaIdOverride).subscribe({
      next: (cfg) => {
        this.applyConfigToForm(cfg);
        this.loadingConfig = false;
        this.cargarMensajes(true);
        if (this.activeTab === 'media') {
          this.cargarMedia();
        } else if (this.activeTab === 'catalogo') {
          this.cargarProductos();
        } else if (this.activeTab === 'pedidos' && cfg.planWeb === 'AVANZADO') {
          this.cargarPedidos();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingConfig = false;
        this.showToast(
          this.extractError(err, 'Error al cargar la configuración web.'),
          'error',
        );
        this.cdr.detectChanges();
      },
    });
  }

  private applyConfigToForm(cfg: WebConfiguracion): void {
    this.config = cfg;
    this.formSlug = cfg.slug || '';
    this.formDominioPropio = cfg.dominioPropio || '';
    this.formBannerSuperiorTexto = cfg.bannerSuperiorTexto || '';

    this.formTemaColores = {
      primario: cfg.temaColores?.primario || '#2563eb',
      secundario: cfg.temaColores?.secundario || '#0f172a',
      acento: cfg.temaColores?.acento || '#10b981',
      fondo: cfg.temaColores?.fondo || '#ffffff',
      texto: cfg.temaColores?.texto || '#1e293b',
      botonTexto: cfg.temaColores?.botonTexto || '#ffffff',
    };

    this.formInfoEmpresa = {
      nombreComercial: cfg.infoEmpresa?.nombreComercial || '',
      slogan: cfg.infoEmpresa?.slogan || '',
      quienesSomos: cfg.infoEmpresa?.quienesSomos || '',
      mision: cfg.infoEmpresa?.mision || '',
      vision: cfg.infoEmpresa?.vision || '',
      direccion: cfg.infoEmpresa?.direccion || '',
      ciudad: cfg.infoEmpresa?.ciudad || '',
      telefono: cfg.infoEmpresa?.telefono || '',
      whatsapp: cfg.infoEmpresa?.whatsapp || '',
      emailContacto: cfg.infoEmpresa?.emailContacto || '',
      horarios: cfg.infoEmpresa?.horarios || '',
      mapaEmbedUrl: cfg.infoEmpresa?.mapaEmbedUrl || '',
      redesSociales: {
        instagram: cfg.infoEmpresa?.redesSociales?.instagram || '',
        facebook: cfg.infoEmpresa?.redesSociales?.facebook || '',
        tiktok: cfg.infoEmpresa?.redesSociales?.tiktok || '',
        youtube: cfg.infoEmpresa?.redesSociales?.youtube || '',
      },
    };

    this.formConfigEcommerce = {
      costoEnvioBase: Number(cfg.configEcommerce?.costoEnvioBase ?? 0),
      envioGratisDesde:
        cfg.configEcommerce?.envioGratisDesde !== null &&
        cfg.configEcommerce?.envioGratisDesde !== undefined
          ? Number(cfg.configEcommerce.envioGratisDesde)
          : null,
      permiteContraentrega: Boolean(cfg.configEcommerce?.permiteContraentrega ?? true),
      permiteTransferencia: Boolean(cfg.configEcommerce?.permiteTransferencia ?? false),
      datosTransferencia: cfg.configEcommerce?.datosTransferencia || '',
      mensajeWhatsappPedido:
        cfg.configEcommerce?.mensajeWhatsappPedido ||
        'Hola, acabo de realizar un pedido en tu tienda online.',
      mostrarSinStock: Boolean(cfg.configEcommerce?.mostrarSinStock ?? false),
    };

    const defaultMenu: WebMenuNavItem[] = [
      { id: 'inicio', label: 'Inicio', visible: true },
      { id: 'nosotros', label: 'Nosotros', visible: true },
      { id: 'galeria', label: 'Galería', visible: true },
      { id: 'productos', label: 'Productos', visible: true },
      { id: 'ubicacion', label: 'Ubicación', visible: true },
      { id: 'contacto', label: 'Contacto', visible: true },
    ];
    const incomingMenu = cfg.disenoWeb?.menuNavegacion;
    this.formDisenoWeb = {
      modoHero: cfg.disenoWeb?.modoHero || 'CARRUSEL',
      animacionCarrusel: cfg.disenoWeb?.animacionCarrusel || 'ZOOM',
      velocidadCarruselSeg: Number(cfg.disenoWeb?.velocidadCarruselSeg ?? 5),
      heroFijo: {
        imagenUrl: cfg.disenoWeb?.heroFijo?.imagenUrl || null,
        titulo: cfg.disenoWeb?.heroFijo?.titulo || '',
        subtitulo: cfg.disenoWeb?.heroFijo?.subtitulo || '',
        textoBoton: cfg.disenoWeb?.heroFijo?.textoBoton || 'Contáctanos',
        enlaceBoton: cfg.disenoWeb?.heroFijo?.enlaceBoton || '#contacto',
        opacidadOverlay: Number(cfg.disenoWeb?.heroFijo?.opacidadOverlay ?? 60),
      },
      menuNavegacion:
        Array.isArray(incomingMenu) && incomingMenu.length > 0
          ? defaultMenu.map((def) => {
              const found = incomingMenu.find((item) => item.id === def.id);
              return found ? { ...found } : { ...def };
            })
          : defaultMenu,
    };

    this.formSeoConfig = {
      metaTitle: cfg.seoConfig?.metaTitle || '',
      metaDescription: cfg.seoConfig?.metaDescription || '',
      palabrasClave: cfg.seoConfig?.palabrasClave || '',
    };
  }

  // ── Tab Navigation ──

  selectTab(tab: WebTab): void {
    this.activeTab = tab;
    if (tab === 'media') {
      this.cargarMedia();
    } else if (tab === 'catalogo' && !this.productosLoaded) {
      this.cargarProductos();
    } else if (tab === 'mensajes') {
      this.cargarMensajes(false);
    } else if (tab === 'pedidos' && this.isPlanAvanzado && !this.pedidosLoaded) {
      this.cargarPedidos();
    }
  }

  // ── Sticky Header Actions ──

  togglePublicada(): void {
    if (!this.config || this.togglingPublicada || this.isPlanNinguno) return;
    const nextState = !this.config.publicada;
    this.togglingPublicada = true;

    this.webAdminService
      .updateConfig({ publicada: nextState }, this.empresaIdOverride)
      .subscribe({
        next: (updated) => {
          this.config = updated;
          this.togglingPublicada = false;
          this.showToast(
            updated.publicada
              ? 'Tu página web ahora está publicada en vivo.'
              : 'Tu página web pasó a modo borrador.',
            'success',
          );
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.togglingPublicada = false;
          this.showToast(
            this.extractError(err, 'No se pudo cambiar el estado de publicación.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  guardarConfiguracion(): void {
    if (!this.config || this.savingConfig) return;

    const cleanSlug = this.formSlug
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!cleanSlug) {
      this.showToast('El enlace web (slug) es requerido.', 'error');
      return;
    }

    this.formSlug = cleanSlug;
    this.savingConfig = true;

    const payload: UpdateWebConfigDto = {
      slug: cleanSlug,
      dominioPropio: this.formDominioPropio.trim() || null,
      bannerSuperiorTexto: this.formBannerSuperiorTexto.trim() || null,
      temaColores: { ...this.formTemaColores },
      infoEmpresa: {
        ...this.formInfoEmpresa,
        emailContacto: this.formInfoEmpresa.emailContacto?.trim() || null,
        redesSociales: {
          ...(this.formInfoEmpresa.redesSociales || {}),
        },
      },
      configEcommerce: {
        ...this.formConfigEcommerce,
        costoEnvioBase: Math.max(0, Number(this.formConfigEcommerce.costoEnvioBase || 0)),
        envioGratisDesde:
          this.formConfigEcommerce.envioGratisDesde === null ||
          (this.formConfigEcommerce.envioGratisDesde as unknown as string) === ''
            ? null
            : Math.max(0, Number(this.formConfigEcommerce.envioGratisDesde)),
      },
      disenoWeb: {
        modoHero: this.formDisenoWeb.modoHero,
        animacionCarrusel: this.formDisenoWeb.animacionCarrusel,
        velocidadCarruselSeg: Math.min(
          20,
          Math.max(2, Number(this.formDisenoWeb.velocidadCarruselSeg || 5)),
        ),
        heroFijo: {
          ...this.formDisenoWeb.heroFijo,
          opacidadOverlay: Math.min(
            95,
            Math.max(0, Number(this.formDisenoWeb.heroFijo.opacidadOverlay ?? 60)),
          ),
        },
        menuNavegacion: this.formDisenoWeb.menuNavegacion.map((m) => ({
          id: m.id,
          label: m.label.trim() || m.id,
          visible: Boolean(m.visible),
        })),
      },
      seoConfig: {
        metaTitle: this.formSeoConfig.metaTitle?.trim() || null,
        metaDescription: this.formSeoConfig.metaDescription?.trim() || null,
        palabrasClave: this.formSeoConfig.palabrasClave?.trim() || null,
      },
    };

    this.webAdminService.updateConfig(payload, this.empresaIdOverride).subscribe({
      next: (updated) => {
        this.applyConfigToForm(updated);
        this.savingConfig = false;
        this.showToast('Cambios guardados exitosamente.', 'success');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.savingConfig = false;
        this.showToast(
          this.extractError(err, 'Error al guardar la configuración.'),
          'error',
        );
        this.cdr.detectChanges();
      },
    });
  }

  get isEmailSyncedWithMiEmpresa(): boolean {
    const empresaMail = (this.config?.empresaCorreo || '').trim().toLowerCase();
    const webMail = (this.formInfoEmpresa.emailContacto || '').trim().toLowerCase();
    return Boolean(empresaMail && webMail && empresaMail === webMail);
  }

  syncEmailFromMiEmpresa(): void {
    const empresaMail = (this.config?.empresaCorreo || '').trim();
    if (!empresaMail) return;
    this.formInfoEmpresa.emailContacto = empresaMail;
    this.showToast('Correo sincronizado con Mi Empresa. Recuerda guardar los cambios.', 'success');
  }

  applyColorPreset(preset: ColorPreset): void {
    this.formTemaColores = { ...preset.colores };
  }

  // ── Logo & Favicon Uploads ──

  onLogoFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.uploadLogoFile(file);
    }
    input.value = '';
  }

  onLogoDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOverLogo = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.uploadLogoFile(file);
    }
  }

  private uploadLogoFile(file: File): void {
    if (!this.validateImageFile(file)) return;
    this.uploadingLogo = true;
    this.webAdminService.uploadLogo(file, this.empresaIdOverride).subscribe({
      next: (res) => {
        if (this.config) {
          this.config.logoUrl = res.logoUrl || res.url;
        }
        this.uploadingLogo = false;
        this.showToast('Logo actualizado y optimizado a WebP.', 'success');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.uploadingLogo = false;
        this.showToast(this.extractError(err, 'Error al subir el logo.'), 'error');
        this.cdr.detectChanges();
      },
    });
  }

  onFaviconFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.uploadFaviconFile(file);
    }
    input.value = '';
  }

  onFaviconDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOverFavicon = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.uploadFaviconFile(file);
    }
  }

  private uploadFaviconFile(file: File): void {
    if (!this.validateImageFile(file)) return;
    this.uploadingFavicon = true;
    this.webAdminService.uploadFavicon(file, this.empresaIdOverride).subscribe({
      next: (res) => {
        if (this.config) {
          this.config.faviconUrl = res.faviconUrl || res.url;
        }
        this.uploadingFavicon = false;
        this.showToast('Favicon actualizado y optimizado a WebP.', 'success');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.uploadingFavicon = false;
        this.showToast(this.extractError(err, 'Error al subir el favicon.'), 'error');
        this.cdr.detectChanges();
      },
    });
  }

  onHeroFijoFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.validateImageFile(file)) return;

    this.uploadingHeroFijo = true;
    this.webAdminService.uploadHeroFijo(file, this.empresaIdOverride).subscribe({
      next: (res) => {
        this.formDisenoWeb.heroFijo.imagenUrl = res.url;
        if (this.config && res.disenoWeb) {
          this.config.disenoWeb = res.disenoWeb;
        }
        this.uploadingHeroFijo = false;
        this.showToast('Imagen de portada fija optimizada a WebP.', 'success');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.uploadingHeroFijo = false;
        this.showToast(
          this.extractError(err, 'Error al subir la imagen de portada fija.'),
          'error',
        );
        this.cdr.detectChanges();
      },
    });
  }

  // ── Mensajes de Contacto ──

  cargarMensajes(silent = false): void {
    if (!silent) {
      this.loadingMensajes = true;
    }
    this.webAdminService.getMensajes(this.empresaIdOverride).subscribe({
      next: (res) => {
        this.mensajes = res.data || [];
        this.mensajesUnreadCount = res.unreadCount ?? 0;
        this.loadingMensajes = false;
        this.mensajesLoaded = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingMensajes = false;
        if (!silent) {
          this.showToast(
            this.extractError(err, 'Error al cargar los mensajes de contacto.'),
            'error',
          );
        }
        this.cdr.detectChanges();
      },
    });
  }

  toggleMensajeLeido(msg: MensajeContactoWeb): void {
    if (this.togglingMensajeIds.has(msg.id)) return;
    const nextState = !msg.leido;
    this.togglingMensajeIds.add(msg.id);

    this.webAdminService
      .marcarMensajeLeido(msg.id, nextState, this.empresaIdOverride)
      .subscribe({
        next: (updated) => {
          this.mensajes = this.mensajes.map((m) =>
            m.id === updated.id ? updated : m,
          );
          this.mensajesUnreadCount = this.mensajes.filter((m) => !m.leido).length;
          this.togglingMensajeIds.delete(msg.id);
          this.showToast(
            updated.leido ? 'Mensaje marcado como leído.' : 'Mensaje marcado como no leído.',
            'success',
          );
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.togglingMensajeIds.delete(msg.id);
          this.showToast(
            this.extractError(err, 'No se pudo actualizar el estado del mensaje.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  buildReplyWhatsAppUrl(msg: MensajeContactoWeb): string {
    const digits = (msg.telefono || '').replace(/\D+/g, '');
    const subjectPart = msg.asunto ? ` sobre "${msg.asunto}"` : '';
    const text = `Hola ${msg.nombre}, gracias por escribirnos desde nuestra página web${subjectPart}. `;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  // ── Carrusel & Galería ──

  cargarMedia(): void {
    this.loadingMedia = true;
    this.webAdminService
      .getMedia(undefined, this.empresaIdOverride)
      .subscribe({
        next: (items) => {
          this.mediaItems = items || [];
          this.loadingMedia = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loadingMedia = false;
          this.showToast(
            this.extractError(err, 'Error al cargar multimedia.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  get carruselItems(): WebMediaItem[] {
    return this.mediaItems
      .filter((m) => m.seccion === 'CARRUSEL')
      .sort((a, b) => a.orden - b.orden);
  }

  get galeriaItems(): WebMediaItem[] {
    return this.mediaItems
      .filter((m) => m.seccion === 'GALERIA')
      .sort((a, b) => a.orden - b.orden);
  }

  get activeMediaList(): WebMediaItem[] {
    return this.mediaSeccionActiva === 'CARRUSEL'
      ? this.carruselItems
      : this.galeriaItems;
  }

  openNewMediaModal(): void {
    this.editingMedia = null;
    this.mediaSelectedFile = null;
    this.mediaFilePreview = null;
    this.mediaForm = {
      titulo: '',
      subtitulo: '',
      textoBoton: '',
      enlaceBoton: '',
      activo: true,
    };
    this.showMediaModal = true;
  }

  openEditMediaModal(item: WebMediaItem): void {
    this.editingMedia = item;
    this.mediaSelectedFile = null;
    this.mediaFilePreview = this.resolveUrl(item.imagenUrl);
    this.mediaForm = {
      titulo: item.titulo || '',
      subtitulo: item.subtitulo || '',
      textoBoton: item.textoBoton || '',
      enlaceBoton: item.enlaceBoton || '',
      activo: item.activo,
    };
    this.showMediaModal = true;
  }

  closeMediaModal(): void {
    this.showMediaModal = false;
    this.editingMedia = null;
    this.mediaSelectedFile = null;
    this.mediaFilePreview = null;
  }

  onMediaFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!this.validateImageFile(file)) {
      input.value = '';
      return;
    }
    this.mediaSelectedFile = file;
    const reader = new FileReader();
    reader.onload = () => {
      this.mediaFilePreview = reader.result as string;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  saveMediaItem(): void {
    if (this.savingMedia) return;

    if (this.editingMedia) {
      this.savingMedia = true;
      this.webAdminService
        .updateMedia(
          this.editingMedia.id,
          {
            titulo: this.mediaForm.titulo.trim() || null,
            subtitulo: this.mediaForm.subtitulo.trim() || null,
            textoBoton:
              this.editingMedia.seccion === 'CARRUSEL'
                ? this.mediaForm.textoBoton.trim() || null
                : null,
            enlaceBoton:
              this.editingMedia.seccion === 'CARRUSEL'
                ? this.mediaForm.enlaceBoton.trim() || null
                : null,
            activo: this.mediaForm.activo,
          },
          this.empresaIdOverride,
        )
        .subscribe({
          next: (updated) => {
            this.mediaItems = this.mediaItems.map((m) =>
              m.id === updated.id ? updated : m,
            );
            this.savingMedia = false;
            this.closeMediaModal();
            this.showToast('Elemento actualizado.', 'success');
            this.cdr.detectChanges();
          },
          error: (err) => {
            this.savingMedia = false;
            this.showToast(
              this.extractError(err, 'No se pudo actualizar el elemento.'),
              'error',
            );
            this.cdr.detectChanges();
          },
        });
      return;
    }

    if (!this.mediaSelectedFile) {
      this.showToast('Selecciona una imagen antes de subir.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('file', this.mediaSelectedFile);
    formData.append('seccion', this.mediaSeccionActiva);
    if (this.mediaForm.titulo.trim()) {
      formData.append('titulo', this.mediaForm.titulo.trim());
    }
    if (this.mediaForm.subtitulo.trim()) {
      formData.append('subtitulo', this.mediaForm.subtitulo.trim());
    }
    if (this.mediaSeccionActiva === 'CARRUSEL') {
      if (this.mediaForm.textoBoton.trim()) {
        formData.append('textoBoton', this.mediaForm.textoBoton.trim());
      }
      if (this.mediaForm.enlaceBoton.trim()) {
        formData.append('enlaceBoton', this.mediaForm.enlaceBoton.trim());
      }
    }
    formData.append('activo', String(this.mediaForm.activo));

    this.savingMedia = true;
    this.webAdminService.createMedia(formData, this.empresaIdOverride).subscribe({
      next: (created) => {
        this.mediaItems = [...this.mediaItems, created];
        this.savingMedia = false;
        this.closeMediaModal();
        this.showToast('Imagen subida y optimizada a WebP.', 'success');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.savingMedia = false;
        this.showToast(
          this.extractError(err, 'Error al subir la imagen.'),
          'error',
        );
        this.cdr.detectChanges();
      },
    });
  }

  toggleMediaActivo(item: WebMediaItem): void {
    const nextActivo = !item.activo;
    item.activo = nextActivo;
    this.webAdminService
      .updateMedia(item.id, { activo: nextActivo }, this.empresaIdOverride)
      .subscribe({
        next: (updated) => {
          this.mediaItems = this.mediaItems.map((m) =>
            m.id === updated.id ? updated : m,
          );
          this.showToast(
            updated.activo ? 'Imagen activada en el sitio.' : 'Imagen ocultada.',
            'success',
          );
          this.cdr.detectChanges();
        },
        error: (err) => {
          item.activo = !nextActivo;
          this.showToast(
            this.extractError(err, 'No se pudo cambiar la visibilidad.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  moveMedia(item: WebMediaItem, direction: -1 | 1): void {
    if (this.reorderingMedia) return;
    const list = [...this.activeMediaList];
    const index = list.findIndex((m) => m.id === item.id);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= list.length) return;

    const swapped = [...list];
    const temp = swapped[index];
    swapped[index] = swapped[targetIndex];
    swapped[targetIndex] = temp;

    const payload = swapped.map((entry, idx) => ({ id: entry.id, orden: idx }));
    this.reorderingMedia = true;

    this.webAdminService
      .reordenarMedia(payload, this.empresaIdOverride)
      .subscribe({
        next: () => {
          const orderMap = new Map(payload.map((p) => [p.id, p.orden]));
          this.mediaItems = this.mediaItems.map((m) =>
            orderMap.has(m.id) ? { ...m, orden: orderMap.get(m.id)! } : m,
          );
          this.reorderingMedia = false;
          this.showToast('Orden actualizado.', 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.reorderingMedia = false;
          this.showToast(
            this.extractError(err, 'No se pudo reordenar los elementos.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  confirmDeleteMedia(item: WebMediaItem): void {
    this.mediaToDelete = item;
  }

  cancelDeleteMedia(): void {
    this.mediaToDelete = null;
  }

  executeDeleteMedia(): void {
    if (!this.mediaToDelete || this.deletingMedia) return;
    const target = this.mediaToDelete;
    this.deletingMedia = true;

    this.webAdminService
      .deleteMedia(target.id, this.empresaIdOverride)
      .subscribe({
        next: () => {
          this.mediaItems = this.mediaItems.filter((m) => m.id !== target.id);
          this.deletingMedia = false;
          this.mediaToDelete = null;
          this.showToast('Imagen eliminada permanentemente.', 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.deletingMedia = false;
          this.showToast(
            this.extractError(err, 'No se pudo eliminar la imagen.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  // ── Catálogo Web ──

  cargarProductos(): void {
    this.loadingProductos = true;
    this.webAdminService
      .getProductosWeb(undefined, this.empresaIdOverride)
      .subscribe({
        next: (items) => {
          this.productos = items || [];
          this.precioWebDrafts = {};
          for (const p of this.productos) {
            this.precioWebDrafts[p.id] =
              p.precioWeb !== null && p.precioWeb !== undefined
                ? String(p.precioWeb)
                : '';
          }
          this.loadingProductos = false;
          this.productosLoaded = true;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loadingProductos = false;
          this.showToast(
            this.extractError(err, 'Error al cargar el catálogo web.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  get filteredProductos(): ProductoWebAdmin[] {
    let list = this.productos;
    if (this.catalogoFiltro === 'publicados') {
      list = list.filter((p) => p.mostrarEnWeb);
    } else if (this.catalogoFiltro === 'ocultos') {
      list = list.filter((p) => !p.mostrarEnWeb);
    }
    const q = this.catalogoSearch.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.nombre.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.categoria?.nombre && p.categoria.nombre.toLowerCase().includes(q)),
      );
    }
    return list;
  }

  get totalPublicadosWeb(): number {
    return this.productos.filter((p) => p.mostrarEnWeb).length;
  }

  getProductoThumb(producto: ProductoWebAdmin): string {
    if (producto.imagenesWeb && producto.imagenesWeb.length > 0) {
      return this.resolveUrl(producto.imagenesWeb[0]);
    }
    if (producto.imagenUrl) {
      return this.resolveUrl(producto.imagenUrl);
    }
    return '';
  }

  toggleMostrarProductoEnWeb(producto: ProductoWebAdmin): void {
    if (this.savingProductoIds.has(producto.id)) return;
    const nextValue = !producto.mostrarEnWeb;
    this.savingProductoIds.add(producto.id);

    this.webAdminService
      .updateProductoWeb(
        producto.id,
        { mostrarEnWeb: nextValue },
        this.empresaIdOverride,
      )
      .subscribe({
        next: (updated) => {
          this.replaceProducto(updated);
          this.savingProductoIds.delete(producto.id);
          this.showToast(
            updated.mostrarEnWeb
              ? `"${updated.nombre}" publicado en la web.`
              : `"${updated.nombre}" ocultado de la web.`,
            'success',
          );
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.savingProductoIds.delete(producto.id);
          this.showToast(
            this.extractError(err, 'No se pudo actualizar el producto.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  savePrecioWebInline(producto: ProductoWebAdmin): void {
    const raw = (this.precioWebDrafts[producto.id] ?? '').trim();
    const parsed: number | null = raw === '' ? null : Number(raw);
    if (parsed !== null && (Number.isNaN(parsed) || parsed < 0)) {
      this.showToast('El precio web debe ser un número válido mayor o igual a 0.', 'error');
      this.precioWebDrafts[producto.id] =
        producto.precioWeb !== null ? String(producto.precioWeb) : '';
      return;
    }

    const currentVal = producto.precioWeb !== null ? Number(producto.precioWeb) : null;
    if (parsed === currentVal) return;

    this.savingProductoIds.add(producto.id);
    this.webAdminService
      .updateProductoWeb(
        producto.id,
        { precioWeb: parsed },
        this.empresaIdOverride,
      )
      .subscribe({
        next: (updated) => {
          this.replaceProducto(updated);
          this.savingProductoIds.delete(producto.id);
          this.showToast(`Precio web de "${updated.nombre}" actualizado.`, 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.savingProductoIds.delete(producto.id);
          this.precioWebDrafts[producto.id] =
            producto.precioWeb !== null ? String(producto.precioWeb) : '';
          this.showToast(
            this.extractError(err, 'No se pudo actualizar el precio web.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  openProductoModal(producto: ProductoWebAdmin): void {
    this.selectedProductoModal = {
      ...producto,
      imagenesWeb: [...(producto.imagenesWeb || [])],
    };
    this.productoModalForm = {
      mostrarEnWeb: producto.mostrarEnWeb,
      precioWeb:
        producto.precioWeb !== null && producto.precioWeb !== undefined
          ? String(producto.precioWeb)
          : '',
      descripcionWeb: producto.descripcionWeb || '',
    };
  }

  closeProductoModal(): void {
    this.selectedProductoModal = null;
  }

  saveProductoModal(): void {
    if (!this.selectedProductoModal || this.savingProductoModal) return;

    const rawPrice = this.productoModalForm.precioWeb.trim();
    const parsedPrice = rawPrice === '' ? null : Number(rawPrice);
    if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      this.showToast('Ingresa un precio web válido.', 'error');
      return;
    }

    this.savingProductoModal = true;
    this.webAdminService
      .updateProductoWeb(
        this.selectedProductoModal.id,
        {
          mostrarEnWeb: this.productoModalForm.mostrarEnWeb,
          precioWeb: parsedPrice,
          descripcionWeb: this.productoModalForm.descripcionWeb.trim() || null,
          imagenesWeb: this.selectedProductoModal.imagenesWeb,
        },
        this.empresaIdOverride,
      )
      .subscribe({
        next: (updated) => {
          this.replaceProducto(updated);
          this.selectedProductoModal = {
            ...updated,
            imagenesWeb: [...(updated.imagenesWeb || [])],
          };
          this.savingProductoModal = false;
          this.showToast('Ficha web del producto guardada.', 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.savingProductoModal = false;
          this.showToast(
            this.extractError(err, 'Error al guardar la ficha web.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  onProductoImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.selectedProductoModal) return;
    if (!this.validateImageFile(file)) return;

    const productoId = this.selectedProductoModal.id;
    this.uploadingProductoImg = true;
    this.webAdminService
      .uploadImagenProducto(productoId, file, this.empresaIdOverride)
      .subscribe({
        next: (res) => {
          const updatedImgs = res.imagenesWeb || [];
          if (this.selectedProductoModal && this.selectedProductoModal.id === productoId) {
            this.selectedProductoModal.imagenesWeb = [...updatedImgs];
          }
          this.productos = this.productos.map((p) =>
            p.id === productoId ? { ...p, imagenesWeb: [...updatedImgs] } : p,
          );
          this.uploadingProductoImg = false;
          this.showToast('Imagen agregada y optimizada a WebP.', 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.uploadingProductoImg = false;
          this.showToast(
            this.extractError(err, 'No se pudo subir la imagen del producto.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  setProductoCoverImage(imageUrl: string): void {
    if (!this.selectedProductoModal) return;
    const reordered = [
      imageUrl,
      ...this.selectedProductoModal.imagenesWeb.filter((u) => u !== imageUrl),
    ];
    this.selectedProductoModal.imagenesWeb = reordered;

    this.webAdminService
      .updateProductoWeb(
        this.selectedProductoModal.id,
        { imagenesWeb: reordered },
        this.empresaIdOverride,
      )
      .subscribe({
        next: (updated) => {
          this.replaceProducto(updated);
          this.showToast('Foto principal actualizada.', 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.showToast(
            this.extractError(err, 'No se pudo actualizar el orden de las fotos.'),
            'error',
          );
        },
      });
  }

  deleteProductoImage(imageUrl: string): void {
    if (!this.selectedProductoModal || this.deletingProductoImgUrl) return;
    const productoId = this.selectedProductoModal.id;
    this.deletingProductoImgUrl = imageUrl;

    this.webAdminService
      .deleteImagenProducto(productoId, imageUrl, this.empresaIdOverride)
      .subscribe({
        next: (res) => {
          const nextImgs = res.imagenesWeb || [];
          if (this.selectedProductoModal && this.selectedProductoModal.id === productoId) {
            this.selectedProductoModal.imagenesWeb = [...nextImgs];
          }
          this.productos = this.productos.map((p) =>
            p.id === productoId ? { ...p, imagenesWeb: [...nextImgs] } : p,
          );
          this.deletingProductoImgUrl = null;
          this.showToast('Imagen eliminada del producto.', 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.deletingProductoImgUrl = null;
          this.showToast(
            this.extractError(err, 'No se pudo eliminar la imagen.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  private replaceProducto(updated: ProductoWebAdmin): void {
    this.productos = this.productos.map((p) =>
      p.id === updated.id ? updated : p,
    );
    this.precioWebDrafts[updated.id] =
      updated.precioWeb !== null && updated.precioWeb !== undefined
        ? String(updated.precioWeb)
        : '';
  }

  // ── Pedidos Online (Plan Avanzado) ──

  cargarPedidos(page = this.pedidosPage): void {
    if (!this.isPlanAvanzado) return;
    this.loadingPedidos = true;
    this.pedidosPage = page;

    this.webAdminService
      .getPedidos(
        {
          estado: this.pedidosFiltroEstado || undefined,
          page: this.pedidosPage,
          limit: this.pedidosLimit,
        },
        this.empresaIdOverride,
      )
      .subscribe({
        next: (res) => {
          this.pedidos = res.data || [];
          this.pedidosTotal = res.total || 0;
          this.pedidosTotalPages = Math.max(1, res.totalPages || 1);
          this.loadingPedidos = false;
          this.pedidosLoaded = true;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loadingPedidos = false;
          this.showToast(
            this.extractError(err, 'Error al cargar los pedidos online.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  countPedidosByEstado(estado: EstadoPedidoWeb): number {
    return this.pedidos.filter((p) => p.estado === estado).length;
  }

  cambiarEstadoPedido(pedido: PedidoWeb, nuevoEstado: EstadoPedidoWeb): void {
    const anterior = pedido.estado;
    if (anterior === nuevoEstado) return;

    pedido.estado = nuevoEstado;
    this.updatingPedidoIds.add(pedido.id);

    this.webAdminService
      .updateEstadoPedido(pedido.id, nuevoEstado, this.empresaIdOverride)
      .subscribe({
        next: (updated) => {
          this.pedidos = this.pedidos.map((p) =>
            p.id === updated.id ? updated : p,
          );
          if (this.selectedPedidoModal?.id === updated.id) {
            this.selectedPedidoModal = updated;
          }
          this.updatingPedidoIds.delete(pedido.id);
          this.showToast(
            `Pedido ${updated.numeroPedido} actualizado a ${this.formatEstadoLabel(updated.estado)}.`,
            'success',
          );
          this.cdr.detectChanges();
        },
        error: (err) => {
          pedido.estado = anterior;
          this.updatingPedidoIds.delete(pedido.id);
          this.showToast(
            this.extractError(err, 'No se pudo actualizar el estado del pedido.'),
            'error',
          );
          this.cdr.detectChanges();
        },
      });
  }

  openPedidoModal(pedido: PedidoWeb): void {
    this.selectedPedidoModal = pedido;
  }

  closePedidoModal(): void {
    this.selectedPedidoModal = null;
  }

  buildWhatsAppUrl(phone: string, numeroPedido?: string): string {
    const digits = (phone || '').replace(/\D+/g, '');
    const msg = numeroPedido
      ? `Hola, te escribimos respecto a tu pedido ${numeroPedido}.`
      : 'Hola, te escribimos desde nuestra tienda online.';
    return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
  }

  formatEstadoLabel(estado: EstadoPedidoWeb): string {
    const map: Record<EstadoPedidoWeb, string> = {
      PENDIENTE: 'Pendiente',
      CONFIRMADO: 'Confirmado',
      EN_PREPARACION: 'En preparación',
      ENVIADO: 'Enviado',
      ENTREGADO: 'Entregado',
      CANCELADO: 'Cancelado',
    };
    return map[estado] || estado;
  }

  getEstadoBadgeClass(estado: EstadoPedidoWeb): string {
    switch (estado) {
      case 'PENDIENTE':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'CONFIRMADO':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'EN_PREPARACION':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'ENVIADO':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'ENTREGADO':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'CANCELADO':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  }

  // ── Utilities ──

  private validateImageFile(file: File): boolean {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) {
      this.showToast(
        'Formato no soportado. Usa JPG, PNG, WebP o AVIF.',
        'error',
      );
      return false;
    }
    if (file.size > 8 * 1024 * 1024) {
      this.showToast('La imagen supera el límite máximo de 8 MB.', 'error');
      return false;
    }
    return true;
  }

  private extractError(err: any, fallback: string): string {
    const msg = err?.error?.message;
    if (Array.isArray(msg) && msg.length > 0) {
      return String(msg[0]);
    }
    if (typeof msg === 'string' && msg.trim()) {
      return msg;
    }
    return fallback;
  }

  showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toastMessage = '';
      this.cdr.detectChanges();
    }, 3500);
    this.cdr.detectChanges();
  }

  dismissToast(): void {
    this.toastMessage = '';
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }
}
