import { computed, inject, Injectable, signal } from '@angular/core';
import { Product } from '../../shared/models/shop.models';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

const WISHLIST_STORAGE_KEY = 'shophub.wishlist.v1';

@Injectable({
  providedIn: 'root',
})
export class WishlistService {
private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly _items = signal<Product[]>(this.loadFromStorage());

  readonly items = this._items.asReadonly();
  readonly count = computed(() => this._items().length);

  private loadFromStorage(): Product[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Product[]) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(items: Product[]): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
      }
    } catch {
      /* ignore storage quota errors */
    }
  }

  /** Used by product-details.html */
  has(productId: string | number): boolean {
    return this.isWishlisted(productId);
  }

  /** Alias for readability across components */
  isWishlisted(productId: string | number): boolean {
    return this._items().some(item => String(item.id) === String(productId));
  }

  /**
   * Toggle from PLP / PDP / Home heart icon.
   * Redirects logged-out users to /login and returns them afterward.
   */
  toggle(product: Product): boolean {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return false;
    }

    if (this.isWishlisted(product.id)) {
      this.remove(product.id);
      return false;
    }

    this.add(product);
    return true;
  }

  add(product: Product): void {
    this._items.update(list => {
      if (list.some(item => String(item.id) === String(product.id))) return list;
      const updated = [product, ...list];
      this.saveToStorage(updated);
      return updated;
    });
  }

  remove(productId: string | number): Product | undefined {
    const removed = this._items().find(item => String(item.id) === String(productId));
    if (!removed) return undefined;

    this._items.update(list => {
      const updated = list.filter(item => String(item.id) !== String(productId));
      this.saveToStorage(updated);
      return updated;
    });
    return removed;
  }

  restoreAt(product: Product, index: number): void {
    this._items.update(list => {
      if (list.some(item => String(item.id) === String(product.id))) return list;
      const copy = [...list];
      copy.splice(Math.min(index, copy.length), 0, product);
      this.saveToStorage(copy);
      return copy;
    });
  }

  clear(): void {
    this._items.set([]);
    this.saveToStorage([]);
  }
}
