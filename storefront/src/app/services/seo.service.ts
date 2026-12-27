import { Inject, Injectable } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import {
  PublicProducto,
  PublicSiteConfig,
} from '../models/storefront.models';
import { resolveMediaUrl } from './storefront.service';

@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private readonly businessScriptId = 'mercurio-seo-business-jsonld';
  private readonly productsScriptId = 'mercurio-seo-products-jsonld';

  constructor(
    private readonly titleService: Title,
    private readonly metaService: Meta,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {}

  applySiteSeo(site: PublicSiteConfig): void {
    const info = site.infoEmpresa;
    const seo = site.seoConfig;
    const nombreComercial = info?.nombreComercial?.trim() || 'Tienda Online';
    const slogan = info?.slogan?.trim() || '';
    const ciudad = info?.ciudad?.trim() || '';

    const pageTitle =
      seo?.metaTitle?.trim() ||
      `${nombreComercial} | ${slogan || ciudad || 'Sitio Oficial'}`;

    const rawDescription =
      seo?.metaDescription?.trim() ||
      info?.quienesSomos?.trim() ||
      slogan ||
      `Conoce ${nombreComercial}${ciudad ? ' en ' + ciudad : ''}.`;
    const metaDescription = this.truncate(rawDescription, 155);

    const keywords = seo?.palabrasClave?.trim() || '';
    const canonicalUrl = this.getCanonicalUrl();
    const ogImage = this.toAbsoluteUrl(this.pickBestOgImage(site));

    // Title
    this.titleService.setTitle(pageTitle);

    // Core meta tags
    this.metaService.updateTag({ name: 'description', content: metaDescription });
    if (keywords) {
      this.metaService.updateTag({ name: 'keywords', content: keywords });
    } else {
      this.metaService.removeTag("name='keywords'");
    }

    // Open Graph
    this.metaService.updateTag({ property: 'og:title', content: pageTitle });
    this.metaService.updateTag({
      property: 'og:description',
      content: metaDescription,
    });
    this.metaService.updateTag({ property: 'og:type', content: 'website' });
    this.metaService.updateTag({ property: 'og:url', content: canonicalUrl });
    if (ogImage) {
      this.metaService.updateTag({ property: 'og:image', content: ogImage });
    }

    // Twitter Cards
    this.metaService.updateTag({
      name: 'twitter:card',
      content: 'summary_large_image',
    });
    this.metaService.updateTag({ name: 'twitter:title', content: pageTitle });
    this.metaService.updateTag({
      name: 'twitter:description',
      content: metaDescription,
    });
    if (ogImage) {
      this.metaService.updateTag({ name: 'twitter:image', content: ogImage });
    }

    // Canonical Link
    this.setCanonicalLink(canonicalUrl);

    // Schema.org LocalBusiness / Store JSON-LD
    const sameAs = [
      info?.redesSociales?.instagram,
      info?.redesSociales?.facebook,
      info?.redesSociales?.tiktok,
      info?.redesSociales?.youtube,
    ]
      .map((u) => (u || '').trim())
      .filter((u) => u.startsWith('http://') || u.startsWith('https://'));

    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': site.planWeb === 'AVANZADO' ? 'Store' : 'LocalBusiness',
      name: nombreComercial,
      description: metaDescription,
      url: canonicalUrl,
    };

    if (ogImage) schema['image'] = ogImage;
    if (info?.telefono?.trim()) schema['telephone'] = info.telefono.trim();
    if (info?.emailContacto?.trim()) schema['email'] = info.emailContacto.trim();
    if (sameAs.length > 0) schema['sameAs'] = sameAs;

    if (info?.direccion?.trim() || ciudad) {
      schema['address'] = {
        '@type': 'PostalAddress',
        ...(info?.direccion?.trim()
          ? { streetAddress: info.direccion.trim() }
          : {}),
        ...(ciudad ? { addressLocality: ciudad } : {}),
      };
    }

    this.injectJsonLd(this.businessScriptId, schema);
  }

  applyProductsJsonLd(
    site: PublicSiteConfig,
    productos: PublicProducto[],
  ): void {
    if (!productos || productos.length === 0) {
      this.removeScript(this.productsScriptId);
      return;
    }

    const baseUrl = this.getCanonicalUrl().split('#')[0];
    const itemList = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `Catálogo de ${site.infoEmpresa?.nombreComercial || site.slug}`,
      numberOfItems: productos.length,
      itemListElement: productos.slice(0, 30).map((prod, index) => {
        const firstImage =
          prod.fotos.length > 0
            ? this.toAbsoluteUrl(resolveMediaUrl(prod.fotos[0]))
            : '';
        return {
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Product',
            name: prod.nombre,
            ...(prod.descripcion ? { description: this.truncate(prod.descripcion, 200) } : {}),
            ...(firstImage ? { image: firstImage } : {}),
            offers: {
              '@type': 'Offer',
              priceCurrency: 'COP',
              price: Number(prod.precio || 0).toFixed(2),
              availability:
                prod.stockDisponible > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              url: `${baseUrl}#productos`,
            },
          },
        };
      }),
    };

    this.injectJsonLd(this.productsScriptId, itemList);
  }

  private pickBestOgImage(site: PublicSiteConfig): string {
    if (
      site.disenoWeb?.modoHero === 'IMAGEN_FIJA' &&
      site.disenoWeb?.heroFijo?.imagenUrl
    ) {
      return resolveMediaUrl(site.disenoWeb.heroFijo.imagenUrl);
    }
    if (site.carrusel && site.carrusel.length > 0) {
      return resolveMediaUrl(site.carrusel[0].imagenUrl);
    }
    if (site.disenoWeb?.heroFijo?.imagenUrl) {
      return resolveMediaUrl(site.disenoWeb.heroFijo.imagenUrl);
    }
    if (site.logoUrl) {
      return resolveMediaUrl(site.logoUrl);
    }
    return '';
  }

  private toAbsoluteUrl(url: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    if (typeof window !== 'undefined' && url.startsWith('/')) {
      return `${window.location.origin}${url}`;
    }
    return url;
  }

  private getCanonicalUrl(): string {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}${window.location.pathname}`;
  }

  private setCanonicalLink(href: string): void {
    if (!href) return;
    let link = this.document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private injectJsonLd(id: string, data: Record<string, unknown>): void {
    let script = this.document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = this.document.createElement('script');
      script.type = 'application/ld+json';
      script.id = id;
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }

  private removeScript(id: string): void {
    const existing = this.document.getElementById(id);
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
  }

  private truncate(text: string, maxLen: number): string {
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLen) return normalized;
    return `${normalized.slice(0, maxLen - 3).trimEnd()}...`;
  }
}
