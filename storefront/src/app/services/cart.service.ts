import { Injectable, computed, signal } from '@angular/core';
import {
  CartItem,
  ConfigEcommerce,
  PublicProducto,
} from '../models/storefront.models';
import { resolveMediaUrl } from './storefront.service';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly itemsSignal = signal<CartItem[]>([]);
  private readonly ecommerceConfigSignal = signal<ConfigEcommerce | null>(null);
  private currentSlug = '';

  readonly items = this.itemsSignal.asReadonly();

  readonly totalItems = computed(() =>
    this.itemsSignal().reduce((acc, item) => acc + item.cantidad, 0),
  );

  readonly subtotal = computed(() =>
    this.round2(
      this.itemsSignal().reduce(
        (acc, item) => acc + item.precio * item.cantidad,
        0,
      ),
    ),
  );

  readonly costoEnvio = computed(() => {
    const cfg = this.ecommerceConfigSignal();
    const sub = this.subtotal();
    if (!cfg || sub <= 0) return 0;
    const base = Math.max(0, Number(cfg.costoEnvioBase ?? 0));
    if (
      cfg.envioGratisDesde !== null &&
      cfg.envioGratisDesde !== undefined &&
      sub >= Number(cfg.envioGratisDesde)
    ) {
      return 0;
    }
    return this.round2(base);
  });

  readonly faltaParaEnvioGratis = computed(() => {
    const cfg = this.ecommerceConfigSignal();
    if (
      !cfg ||
      cfg.envioGratisDesde === null ||
      cfg.envioGratisDesde === undefined ||
      Number(cfg.costoEnvioBase ?? 0) <= 0
    ) {
      return null;
    }
    const remaining = Number(cfg.envioGratisDesde) - this.subtotal();
    return remaining > 0 ? this.round2(remaining) : 0;
  });

  readonly total = computed(() =>
    this.round2(this.subtotal() + this.costoEnvio()),
  );

  initForTenant(slug: string, configEcommerce: ConfigEcommerce | null): void {
    this.currentSlug = slug;
    this.ecommerceConfigSignal.set(configEcommerce);
    this.loadFromStorage();
  }

  addProduct(
    producto: PublicProducto,
    cantidad = 1,
  ): { ok: boolean; message?: string } {
    if (producto.stockDisponible <= 0) {
      return { ok: false, message: 'Este producto está agotado.' };
    }

    const current = [...this.itemsSignal()];
    const existingIndex = current.findIndex((i) => i.productoId === producto.id);
    const addQty = Math.max(1, Math.floor(cantidad));

    if (existingIndex >= 0) {
      const existing = current[existingIndex];
      const nextQty = existing.cantidad + addQty;
      if (nextQty > producto.stockDisponible) {
        return {
          ok: false,
          message: `Solo hay ${producto.stockDisponible} unidad(es) disponibles de "${producto.nombre}".`,
        };
      }
      current[existingIndex] = {
        ...existing,
        precio: Number(producto.precio),
        stockDisponible: Number(producto.stockDisponible),
        cantidad: nextQty,
      };
    } else {
      if (addQty > producto.stockDisponible) {
        return {
          ok: false,
          message: `Solo hay ${producto.stockDisponible} unidad(es) disponibles.`,
        };
      }
      current.push({
        productoId: producto.id,
        nombre: producto.nombre,
        precio: Number(producto.precio),
        stockDisponible: Number(producto.stockDisponible),
        foto: producto.fotos.length > 0 ? resolveMediaUrl(producto.fotos[0]) : '',
        unidadMedida: producto.unidadMedida || 'Unidad',
        cantidad: addQty,
      });
    }

    this.itemsSignal.set(current);
    this.persist();
    return { ok: true };
  }

  increment(productoId: string): { ok: boolean; message?: string } {
    const current = [...this.itemsSignal()];
    const idx = current.findIndex((i) => i.productoId === productoId);
    if (idx < 0) return { ok: false };

    const item = current[idx];
    if (item.cantidad + 1 > item.stockDisponible) {
      return {
        ok: false,
        message: `Stock máximo alcanzado (${item.stockDisponible}) para "${item.nombre}".`,
      };
    }
    current[idx] = { ...item, cantidad: item.cantidad + 1 };
    this.itemsSignal.set(current);
    this.persist();
    return { ok: true };
  }

  decrement(productoId: string): void {
    const current = [...this.itemsSignal()];
    const idx = current.findIndex((i) => i.productoId === productoId);
    if (idx < 0) return;

    const item = current[idx];
    if (item.cantidad <= 1) {
      this.remove(productoId);
      return;
    }
    current[idx] = { ...item, cantidad: item.cantidad - 1 };
    this.itemsSignal.set(current);
    this.persist();
  }

  remove(productoId: string): void {
    this.itemsSignal.set(
      this.itemsSignal().filter((i) => i.productoId !== productoId),
    );
    this.persist();
  }

  clear(): void {
    this.itemsSignal.set([]);
    this.persist();
  }

  private get storageKey(): string {
    return `mercurio_cart_${this.currentSlug || 'default'}`;
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined' || !this.currentSlug) {
      this.itemsSignal.set([]);
      return;
    }
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) {
        this.itemsSignal.set([]);
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.itemsSignal.set(
          parsed.filter(
            (i) => i && typeof i.productoId === 'string' && Number(i.cantidad) > 0,
          ),
        );
      } else {
        this.itemsSignal.set([]);
      }
    } catch {
      this.itemsSignal.set([]);
    }
  }

  private persist(): void {
    if (typeof localStorage === 'undefined' || !this.currentSlug) return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.itemsSignal()));
    } catch {
      // Ignore quota errors gracefully
    }
  }

  private round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
