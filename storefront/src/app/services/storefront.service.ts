import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CreateMensajeContactoPayload,
  CreatePedidoWebPayload,
  PedidoConfirmado,
  PublicProductosResponse,
  PublicSiteConfig,
  TemaColores,
} from '../models/storefront.models';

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
    return `${baseApi}${trimmed.slice(4)}`;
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
export class StorefrontService {
  constructor(private readonly http: HttpClient) {}

  private get publicBaseUrl(): string {
    return `${environment.apiUrl.replace(/\/+$/, '')}/public/web`;
  }

  resolveBySlug(slug: string): Observable<PublicSiteConfig> {
    return this.http.get<PublicSiteConfig>(
      `${this.publicBaseUrl}/${encodeURIComponent(slug.trim().toLowerCase())}`,
    );
  }

  resolveByHost(host: string): Observable<PublicSiteConfig> {
    const cleanHost = host.trim().toLowerCase().replace(/^www\./, '');
    const params = new HttpParams().set('host', cleanHost);
    return this.http.get<PublicSiteConfig>(`${this.publicBaseUrl}/resolve`, {
      params,
    });
  }

  getProductos(
    slug: string,
    query?: {
      page?: number;
      limit?: number;
      categoriaId?: string;
      search?: string;
    },
  ): Observable<PublicProductosResponse> {
    let params = new HttpParams();
    if (query?.page) params = params.set('page', String(query.page));
    if (query?.limit) params = params.set('limit', String(query.limit));
    if (query?.categoriaId) params = params.set('categoriaId', query.categoriaId);
    if (query?.search?.trim()) params = params.set('search', query.search.trim());

    return this.http.get<PublicProductosResponse>(
      `${this.publicBaseUrl}/${encodeURIComponent(slug)}/productos`,
      { params },
    );
  }

  createPedido(
    slug: string,
    payload: CreatePedidoWebPayload,
  ): Observable<PedidoConfirmado> {
    return this.http.post<PedidoConfirmado>(
      `${this.publicBaseUrl}/${encodeURIComponent(slug)}/pedidos`,
      payload,
    );
  }

  sendContacto(
    slug: string,
    payload: CreateMensajeContactoPayload,
  ): Observable<{ success: boolean; id: string; createdAt: string }> {
    return this.http.post<{ success: boolean; id: string; createdAt: string }>(
      `${this.publicBaseUrl}/${encodeURIComponent(slug)}/contacto`,
      payload,
    );
  }

  /**
   * Injects all 6 brand colors into :root CSS custom properties
   * and updates document.title + dynamic favicon in real time.
   */
  applyBrandIdentity(site: PublicSiteConfig): void {
    if (typeof document === 'undefined') return;

    const colores: TemaColores = {
      primario: site.temaColores?.primario || '#2563eb',
      secundario: site.temaColores?.secundario || '#0f172a',
      acento: site.temaColores?.acento || '#10b981',
      fondo: site.temaColores?.fondo || '#ffffff',
      texto: site.temaColores?.texto || '#1e293b',
      botonTexto: site.temaColores?.botonTexto || '#ffffff',
    };

    const root = document.documentElement.style;
    root.setProperty('--color-primario', colores.primario);
    root.setProperty('--color-secundario', colores.secundario);
    root.setProperty('--color-acento', colores.acento);
    root.setProperty('--color-fondo', colores.fondo);
    root.setProperty('--color-texto', colores.texto);
    root.setProperty('--color-boton-texto', colores.botonTexto);

    const nombreComercial = site.infoEmpresa?.nombreComercial?.trim();
    const slogan = site.infoEmpresa?.slogan?.trim();
    if (nombreComercial) {
      document.title = slogan
        ? `${nombreComercial} · ${slogan}`
        : nombreComercial;
    }

    if (site.faviconUrl) {
      const faviconHref = resolveMediaUrl(site.faviconUrl);
      if (faviconHref) {
        let link = document.querySelector<HTMLLinkElement>('link[rel*="icon"]');
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = faviconHref;
      }
    }
  }
}
