import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import {
  CreateMensajeContactoPayload,
  CreatePedidoWebPayload,
  MetodoPagoWeb,
  PedidoConfirmado,
  PublicMediaItem,
  PublicProducto,
  PublicSiteConfig,
  WebAnimacionCarrusel,
  WebMenuNavId,
  WebMenuNavItem,
  WebModoHero,
} from '../../models/storefront.models';
import {
  StorefrontService,
  resolveMediaUrl,
} from '../../services/storefront.service';
import { CartService } from '../../services/cart.service';
import { SeoService } from '../../services/seo.service';
import { RevealOnScrollDirective } from '../../directives/reveal-on-scroll.directive';

interface CategoryChip {
  id: string;
  nombre: string;
}

const DEFAULT_MENU: WebMenuNavItem[] = [
  { id: 'inicio', label: 'Inicio', visible: true },
  { id: 'nosotros', label: 'Nosotros', visible: true },
  { id: 'galeria', label: 'Galería', visible: true },
  { id: 'productos', label: 'Productos', visible: true },
  { id: 'ubicacion', label: 'Ubicación', visible: true },
  { id: 'contacto', label: 'Contacto', visible: true },
];

@Component({
  selector: 'app-storefront-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RevealOnScrollDirective],
  templateUrl: './storefront-page.component.html',
})
export class StorefrontPageComponent implements OnInit, OnDestroy {
  // Core tenant state
  loading = true;
  notFound = false;
  errorMessage = '';
  site: PublicSiteConfig | null = null;
  safeMapUrl: SafeResourceUrl | null = null;
  mobileMenuOpen = false;
  currentYear = new Date().getFullYear();

  // Carousel state
  currentSlide = 0;
  private carouselTimer: ReturnType<typeof setInterval> | null = null;

  // Lightbox state
  lightboxIndex: number | null = null;

  // Catalog state
  productos: PublicProducto[] = [];
  loadingProductos = false;
  loadingMoreProductos = false;
  productosPage = 1;
  productosLimit = 12;
  productosTotal = 0;
  productosTotalPages = 1;
  searchQuery = '';
  selectedCategoriaId = '';
  categoriasDisponibles: CategoryChip[] = [];
  private searchSubject = new Subject<string>();
  private subs = new Subscription();

  // Product detail modal
  selectedProducto: PublicProducto | null = null;
  selectedProductoFotoIndex = 0;
  selectedProductoCantidad = 1;

  // Contact form state
  contactForm = {
    nombre: '',
    telefono: '',
    email: '',
    asunto: '',
    mensaje: '',
  };
  sendingContact = false;
  contactSent = false;
  contactError = '';

  // Cart drawer & checkout modal
  cartDrawerOpen = false;
  checkoutModalOpen = false;
  submittingOrder = false;
  checkoutError = '';
  confirmedOrder: PedidoConfirmado | null = null;

  checkoutForm = {
    clienteNombre: '',
    clienteTelefono: '',
    direccionEntrega: '',
    ciudadEntrega: '',
    clienteDocumento: '',
    clienteEmail: '',
    notasCliente: '',
    metodoPago: 'CONTRAENTREGA' as MetodoPagoWeb,
  };

  // Toast feedback
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly storefrontService: StorefrontService,
    public readonly cartService: CartService,
    private readonly seoService: SeoService,
    private readonly sanitizer: DomSanitizer,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.searchSubject
        .pipe(debounceTime(320), distinctUntilChanged())
        .subscribe(() => {
          this.loadProductos(1, false);
        }),
    );

    this.subs.add(
      this.route.paramMap.subscribe(() => {
        this.resolveTenant();
      }),
    );
  }

  ngOnDestroy(): void {
    this.stopCarouselAutoplay();
    this.subs.unsubscribe();
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.lightboxIndex !== null) {
      this.closeLightbox();
    } else if (this.selectedProducto) {
      this.closeProductoDetail();
    } else if (this.checkoutModalOpen && !this.submittingOrder) {
      this.closeCheckout();
    } else if (this.cartDrawerOpen) {
      this.cartDrawerOpen = false;
    }
  }

  // ── Computed Brand & Layout Helpers ──

  get isAvanzado(): boolean {
    return this.site?.planWeb === 'AVANZADO';
  }

  get nombreMarca(): string {
    return this.site?.infoEmpresa.nombreComercial?.trim() || 'Nuestra Tienda';
  }

  get modoHero(): WebModoHero {
    return this.site?.disenoWeb?.modoHero || 'CARRUSEL';
  }

  get animacionCarrusel(): WebAnimacionCarrusel {
    return this.site?.disenoWeb?.animacionCarrusel || 'ZOOM';
  }

  get heroFijoOverlayAlpha(): number {
    const raw = this.site?.disenoWeb?.heroFijo?.opacidadOverlay ?? 60;
    return Math.min(0.92, Math.max(0, Number(raw) / 100));
  }

  get hasNosotrosSection(): boolean {
    const info = this.site?.infoEmpresa;
    return Boolean(
      info?.quienesSomos?.trim() || info?.mision?.trim() || info?.vision?.trim(),
    );
  }

  get hasGaleriaSection(): boolean {
    return Boolean(this.site?.galeria && this.site.galeria.length > 0);
  }

  get showCatalogSection(): boolean {
    if (!this.site) return false;
    if (this.isAvanzado) return true;
    return this.productos.length > 0 || this.loadingProductos;
  }

  get hasRedesSociales(): boolean {
    const r = this.site?.infoEmpresa.redesSociales;
    return Boolean(
      r?.instagram?.trim() ||
        r?.facebook?.trim() ||
        r?.tiktok?.trim() ||
        r?.youtube?.trim(),
    );
  }

  get visibleMenuItems(): WebMenuNavItem[] {
    const configured =
      this.site?.disenoWeb?.menuNavegacion &&
      this.site.disenoWeb.menuNavegacion.length > 0
        ? this.site.disenoWeb.menuNavegacion
        : DEFAULT_MENU;

    return configured.filter((item) => {
      if (!item.visible) return false;
      if (item.id === 'nosotros' && !this.hasNosotrosSection) return false;
      if (item.id === 'galeria' && !this.hasGaleriaSection) return false;
      if (item.id === 'productos' && !this.showCatalogSection) return false;
      return true;
    });
  }

  isMenuVisible(id: WebMenuNavId): boolean {
    const configured =
      this.site?.disenoWeb?.menuNavegacion &&
      this.site.disenoWeb.menuNavegacion.length > 0
        ? this.site.disenoWeb.menuNavegacion
        : DEFAULT_MENU;
    const found = configured.find((m) => m.id === id);
    return found ? found.visible : true;
  }

  get googleMapsDirectionsUrl(): string | null {
    const dir = this.site?.infoEmpresa.direccion?.trim();
    const ciudad = this.site?.infoEmpresa.ciudad?.trim();
    const query = [dir, ciudad].filter(Boolean).join(', ');
    if (!query) return null;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  get availablePaymentMethods(): Array<{
    value: MetodoPagoWeb;
    label: string;
    description: string;
  }> {
    const cfg = this.site?.configEcommerce;
    const methods: Array<{
      value: MetodoPagoWeb;
      label: string;
      description: string;
    }> = [];

    if (cfg?.permiteContraentrega) {
      methods.push({
        value: 'CONTRAENTREGA',
        label: 'Pago Contraentrega',
        description: 'Pagas en efectivo o datáfono al recibir tu pedido.',
      });
    }
    if (cfg?.permiteTransferencia) {
      methods.push({
        value: 'TRANSFERENCIA',
        label: 'Transferencia Bancaria',
        description: 'Transfiere a nuestra cuenta y comparte el comprobante.',
      });
    }
    methods.push({
      value: 'WHATSAPP',
      label: 'Acordar pago por WhatsApp',
      description: 'Te contactamos por WhatsApp para coordinar el pago.',
    });

    return methods;
  }

  resolveUrl(url?: string | null): string {
    return resolveMediaUrl(url);
  }

  // ── Dual Tenant Resolution ──

  private resolveTenant(): void {
    this.loading = true;
    this.notFound = false;
    this.errorMessage = '';
    this.stopCarouselAutoplay();

    const paramSlug = this.route.snapshot.paramMap.get('slug')?.trim();
    const querySlug = this.route.snapshot.queryParamMap.get('slug')?.trim();
    const resolvedSlug = paramSlug || querySlug;

    const request$ = resolvedSlug
      ? this.storefrontService.resolveBySlug(resolvedSlug)
      : this.storefrontService.resolveByHost(
          typeof window !== 'undefined' ? window.location.hostname : '',
        );

    request$.subscribe({
      next: (siteConfig) => {
        this.site = siteConfig;
        this.storefrontService.applyBrandIdentity(siteConfig);
        this.seoService.applySiteSeo(siteConfig);
        this.cartService.initForTenant(siteConfig.slug, siteConfig.configEcommerce);
        this.safeMapUrl = this.buildSafeMapUrl(
          siteConfig.infoEmpresa.mapaEmbedUrl,
        );
        this.resetDefaultPaymentMethod();
        this.currentSlide = 0;
        this.startCarouselAutoplay();
        this.loading = false;
        this.loadProductos(1, false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.site = null;
        this.loading = false;
        this.notFound = true;
        this.errorMessage =
          err?.error?.message ||
          'Esta página web no se encuentra disponible o está en mantenimiento.';
        this.cdr.detectChanges();
      },
    });
  }

  private buildSafeMapUrl(raw?: string | null): SafeResourceUrl | null {
    if (!raw || !raw.trim()) return null;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol !== 'https:') {
        return null;
      }
      return this.sanitizer.bypassSecurityTrustResourceUrl(parsed.toString());
    } catch {
      return null;
    }
  }

  isSafeLink(raw?: string | null): boolean {
    if (!raw || !raw.trim()) return false;
    const trimmed = raw.trim();
    if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  scrollToSection(sectionId: string, event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    this.mobileMenuOpen = false;
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const cleanId = sectionId.replace(/^#/, '').trim();
    if (!cleanId || cleanId === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const target = document.getElementById(cleanId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    try {
      const basePath = `${window.location.pathname}${window.location.search}`;
      window.history.replaceState(null, '', `${basePath}#${cleanId || 'inicio'}`);
    } catch {
      // Ignore history restrictions
    }
  }

  onHeroLinkClick(rawLink: string | null | undefined, fallbackSection: string, event: Event): void {
    const trimmed = (rawLink || '').trim();
    if (!trimmed) {
      this.scrollToSection(fallbackSection, event);
      return;
    }
    if (trimmed.startsWith('#')) {
      this.scrollToSection(trimmed, event);
      return;
    }
    if (!this.isSafeLink(trimmed)) {
      this.scrollToSection(fallbackSection, event);
    }
  }

  private resetDefaultPaymentMethod(): void {
    const methods = this.availablePaymentMethods;
    this.checkoutForm.metodoPago =
      methods.length > 0 ? methods[0].value : 'WHATSAPP';
  }

  // ── Carousel Controls ──

  private startCarouselAutoplay(): void {
    this.stopCarouselAutoplay();
    if (
      !this.site ||
      this.modoHero !== 'CARRUSEL' ||
      this.site.carrusel.length <= 1
    ) {
      return;
    }
    const seconds = Math.min(
      20,
      Math.max(2, Number(this.site.disenoWeb?.velocidadCarruselSeg ?? 5)),
    );
    this.carouselTimer = setInterval(() => {
      this.nextSlide();
    }, seconds * 1000);
  }

  private stopCarouselAutoplay(): void {
    if (this.carouselTimer) {
      clearInterval(this.carouselTimer);
      this.carouselTimer = null;
    }
  }

  nextSlide(): void {
    const total = this.site?.carrusel.length ?? 0;
    if (total <= 1) return;
    this.currentSlide = (this.currentSlide + 1) % total;
    this.cdr.detectChanges();
  }

  prevSlide(): void {
    const total = this.site?.carrusel.length ?? 0;
    if (total <= 1) return;
    this.currentSlide = (this.currentSlide - 1 + total) % total;
    this.cdr.detectChanges();
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
    this.startCarouselAutoplay();
  }

  // ── Lightbox ──

  openLightbox(index: number): void {
    this.lightboxIndex = index;
  }

  closeLightbox(): void {
    this.lightboxIndex = null;
  }

  get activeLightboxItem(): PublicMediaItem | null {
    if (
      this.lightboxIndex === null ||
      !this.site?.galeria ||
      !this.site.galeria[this.lightboxIndex]
    ) {
      return null;
    }
    return this.site.galeria[this.lightboxIndex];
  }

  prevLightbox(): void {
    if (this.lightboxIndex === null || !this.site?.galeria.length) return;
    const len = this.site.galeria.length;
    this.lightboxIndex = (this.lightboxIndex - 1 + len) % len;
  }

  nextLightbox(): void {
    if (this.lightboxIndex === null || !this.site?.galeria.length) return;
    const len = this.site.galeria.length;
    this.lightboxIndex = (this.lightboxIndex + 1) % len;
  }

  // ── Products Catalog ──

  onSearchInput(value: string): void {
    this.searchQuery = value;
    this.searchSubject.next(value);
  }

  selectCategoria(categoriaId: string): void {
    if (this.selectedCategoriaId === categoriaId) return;
    this.selectedCategoriaId = categoriaId;
    this.loadProductos(1, false);
  }

  loadProductos(page = 1, append = false): void {
    if (!this.site) return;

    if (append) {
      this.loadingMoreProductos = true;
    } else {
      this.loadingProductos = true;
    }

    this.storefrontService
      .getProductos(this.site.slug, {
        page,
        limit: this.productosLimit,
        categoriaId: this.selectedCategoriaId || undefined,
        search: this.searchQuery || undefined,
      })
      .subscribe({
        next: (res) => {
          const incoming = res.data || [];
          this.productos = append ? [...this.productos, ...incoming] : incoming;
          this.productosPage = res.page || page;
          this.productosTotal = res.total || 0;
          this.productosTotalPages = Math.max(1, res.totalPages || 1);

          const map = new Map(
            this.categoriasDisponibles.map((c) => [c.id, c.nombre]),
          );
          for (const p of incoming) {
            if (p.categoria?.id && p.categoria?.nombre) {
              map.set(p.categoria.id, p.categoria.nombre);
            }
          }
          this.categoriasDisponibles = Array.from(map.entries()).map(
            ([id, nombre]) => ({ id, nombre }),
          );

          if (this.site) {
            this.seoService.applyProductsJsonLd(this.site, this.productos);
          }

          this.loadingProductos = false;
          this.loadingMoreProductos = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loadingProductos = false;
          this.loadingMoreProductos = false;
          this.cdr.detectChanges();
        },
      });
  }

  loadMoreProductos(): void {
    if (
      this.productosPage < this.productosTotalPages &&
      !this.loadingMoreProductos
    ) {
      this.loadProductos(this.productosPage + 1, true);
    }
  }

  // ── Product Detail Modal ──

  openProductoDetail(producto: PublicProducto): void {
    this.selectedProducto = producto;
    this.selectedProductoFotoIndex = 0;
    this.selectedProductoCantidad = 1;
  }

  closeProductoDetail(): void {
    this.selectedProducto = null;
  }

  addToCart(producto: PublicProducto, cantidad = 1): void {
    if (!this.isAvanzado) return;
    const result = this.cartService.addProduct(producto, cantidad);
    if (!result.ok) {
      this.showToast(
        result.message || 'No se pudo agregar al carrito.',
        'error',
      );
      return;
    }
    this.showToast(`"${producto.nombre}" agregado al carrito.`, 'success');
  }

  incrementCartItem(productoId: string): void {
    const res = this.cartService.increment(productoId);
    if (!res.ok && res.message) {
      this.showToast(res.message, 'error');
    }
  }

  // ── Contact Form ──

  submitContactForm(): void {
    if (!this.site || this.sendingContact) return;
    if (!this.contactForm.nombre.trim() || !this.contactForm.mensaje.trim()) {
      this.contactError = 'Por favor ingresa tu nombre y tu mensaje.';
      return;
    }

    this.contactError = '';
    this.sendingContact = true;

    const payload: CreateMensajeContactoPayload = {
      nombre: this.contactForm.nombre.trim(),
      telefono: this.contactForm.telefono.trim() || null,
      email: this.contactForm.email.trim() || null,
      asunto: this.contactForm.asunto.trim() || null,
      mensaje: this.contactForm.mensaje.trim(),
    };

    this.storefrontService.sendContacto(this.site.slug, payload).subscribe({
      next: () => {
        this.sendingContact = false;
        this.contactSent = true;
        this.contactForm = {
          nombre: '',
          telefono: '',
          email: '',
          asunto: '',
          mensaje: '',
        };
        this.showToast('¡Mensaje enviado! Te responderemos pronto.', 'success');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.sendingContact = false;
        const msg = err?.error?.message;
        this.contactError = Array.isArray(msg)
          ? String(msg[0])
          : msg || 'No se pudo enviar tu mensaje. Intenta nuevamente.';
        this.cdr.detectChanges();
      },
    });
  }

  resetContactForm(): void {
    this.contactSent = false;
    this.contactError = '';
  }

  // ── Checkout & Order Submission ──

  openCheckout(): void {
    if (!this.isAvanzado || this.cartService.items().length === 0) return;
    this.cartDrawerOpen = false;
    this.checkoutError = '';
    this.confirmedOrder = null;
    this.resetDefaultPaymentMethod();
    this.checkoutModalOpen = true;
  }

  closeCheckout(): void {
    this.checkoutModalOpen = false;
    this.checkoutError = '';
  }

  submitOrder(): void {
    if (!this.site || !this.isAvanzado || this.submittingOrder) return;
    const items = this.cartService.items();
    if (items.length === 0) {
      this.checkoutError = 'Tu carrito está vacío.';
      return;
    }

    if (
      !this.checkoutForm.clienteNombre.trim() ||
      !this.checkoutForm.clienteTelefono.trim() ||
      !this.checkoutForm.direccionEntrega.trim()
    ) {
      this.checkoutError =
        'Por favor completa Nombre completo, Teléfono/WhatsApp y Dirección de entrega.';
      return;
    }

    this.checkoutError = '';
    this.submittingOrder = true;

    const payload: CreatePedidoWebPayload = {
      clienteNombre: this.checkoutForm.clienteNombre.trim(),
      clienteTelefono: this.checkoutForm.clienteTelefono.trim(),
      direccionEntrega: this.checkoutForm.direccionEntrega.trim(),
      ciudadEntrega: this.checkoutForm.ciudadEntrega.trim() || null,
      clienteDocumento: this.checkoutForm.clienteDocumento.trim() || null,
      clienteEmail: this.checkoutForm.clienteEmail.trim() || null,
      notasCliente: this.checkoutForm.notasCliente.trim() || null,
      metodoPago: this.checkoutForm.metodoPago,
      items: items.map((i) => ({
        productoId: i.productoId,
        cantidad: i.cantidad,
      })),
    };

    this.storefrontService.createPedido(this.site.slug, payload).subscribe({
      next: (order) => {
        this.confirmedOrder = order;
        this.submittingOrder = false;
        this.cartService.clear();
        this.loadProductos(1, false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.submittingOrder = false;
        const msg = err?.error?.message;
        this.checkoutError = Array.isArray(msg)
          ? String(msg[0])
          : msg || 'Ocurrió un error al registrar tu pedido. Intenta nuevamente.';
        this.cdr.detectChanges();
      },
    });
  }

  // ── WhatsApp Helpers ──

  get whatsappDigits(): string {
    return (this.site?.infoEmpresa.whatsapp || '').replace(/\D+/g, '');
  }

  buildGeneralWhatsAppUrl(): string {
    const digits = this.whatsappDigits;
    const text = `Hola ${this.nombreMarca}, me gustaría recibir más información.`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  buildProductWhatsAppUrl(producto: PublicProducto): string {
    const digits = this.whatsappDigits;
    const text = `Hola ${this.nombreMarca}, quiero consultar por el producto "${producto.nombre}" (Precio: $${Number(producto.precio).toLocaleString('es-CO')}).`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  buildOrderWhatsAppUrl(order: PedidoConfirmado): string {
    const digits = this.whatsappDigits;
    const intro =
      this.site?.configEcommerce?.mensajeWhatsappPedido?.trim() ||
      `Hola ${this.nombreMarca}, acabo de realizar un pedido en tu tienda online.`;
    const lines = [
      intro,
      '',
      `*Pedido:* ${order.numeroPedido}`,
      `*Cliente:* ${this.checkoutForm.clienteNombre}`,
      `*Dirección:* ${this.checkoutForm.direccionEntrega}${this.checkoutForm.ciudadEntrega ? ', ' + this.checkoutForm.ciudadEntrega : ''}`,
      `*Método de pago:* ${order.metodoPago}`,
      '',
      '*Productos:*',
      ...order.detalles.map(
        (d) =>
          `• ${d.cantidad}x ${d.nombreProducto} — $${Number(d.subtotal).toLocaleString('es-CO')}`,
      ),
      '',
      `*Subtotal:* $${Number(order.subtotal).toLocaleString('es-CO')}`,
      `*Envío:* $${Number(order.costoEnvio).toLocaleString('es-CO')}`,
      `*TOTAL:* $${Number(order.total).toLocaleString('es-CO')}`,
    ];
    return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  // ── Toast ──

  showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastMessage = '';
      this.cdr.detectChanges();
    }, 3200);
    this.cdr.detectChanges();
  }
}
