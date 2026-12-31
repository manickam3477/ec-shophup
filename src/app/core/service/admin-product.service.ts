import { effect, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Product } from '../../shared/models/shop.models';

const ADMIN_PRODUCTS_KEY = 'shophub.admin.products.v1';

function loadStored(): Product[] | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(ADMIN_PRODUCTS_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : null;
  } catch {
    return null;
  }
}

@Injectable({
  providedIn: 'root',
})
export class AdminProductService {
  private readonly http = inject(HttpClient);
  private readonly _products = signal<Product[]>(loadStored() ?? []);
  private readonly _loaded = signal(false);

  readonly products = this._products.asReadonly();
  readonly loaded = this._loaded.asReadonly();

  constructor() {
    effect(() => {
      if (!this._loaded()) return;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(ADMIN_PRODUCTS_KEY, JSON.stringify(this._products()));
        }
      } catch {
        /* ignore storage quota errors */
      }
    });
  }

  /** Seeds from assets/data/products.json on first load if localStorage is empty. */
  async ensureLoaded(): Promise<void> {
    if (this._loaded()) return;
    const stored = loadStored();
    if (stored && stored.length > 0) {
      this._products.set(stored);
      this._loaded.set(true);
      return;
    }
    try {
      const seed = await firstValueFrom(this.http.get<Product[]>('assets/data/products.json'));
      this._products.set(seed ?? []);
    } catch {
      this._products.set([]);
    } finally {
      this._loaded.set(true);
    }
  }

  addProduct(input: Omit<Product, 'id' | 'rating' | 'reviewCount' | 'createdAt'>): Product {
    const nextId = this._products().reduce((max, p) => Math.max(max, p.id), 0) + 1;
    const created: Product = {
      ...input,
      id: nextId,
      rating: 0,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
    };
    this._products.update(list => [created, ...list]);
    return created;
  }

  updateProduct(id: number, patch: Partial<Product>): void {
    this._products.update(list =>
      list.map(p => (p.id === id ? { ...p, ...patch, id: p.id } : p))
    );
  }

  toggleStock(id: number): void {
    this._products.update(list =>
      list.map(p => (p.id === id ? { ...p, inStock: !p.inStock } : p))
    );
  }

  deleteProduct(id: number): void {
    this._products.update(list => list.filter(p => p.id !== id));
  }
}