import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { Product } from '../../shared/models/shop.models';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { userKey } from '../user-storage';

const WISHLIST_STORAGE_KEY = 'shophub.wishlist.v1';

@Injectable({
  providedIn: 'root',
})
export class WishlistService {
 private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly userId = computed(() => this.auth.user()?.id ?? null);

  /** Reloads by itself whenever a different user signs in or out. */
  private readonly _items = linkedSignal<string | null, Product[]>({
    source: this.userId,
    computation: id => this.load(id)
  });

  readonly items = this._items.asReadonly();
  readonly count = computed(() => this._items().length);

  private load(userId: string | null): Product[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(userKey(WISHLIST_STORAGE_KEY, userId));
      return raw ? (JSON.parse(raw) as Product[]) : [];
    } catch { return []; }
  }

  private save(items: Product[]): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(userKey(WISHLIST_STORAGE_KEY, this.userId()), JSON.stringify(items));
      }
    } catch { /* ignore quota errors */ }
  }

  has(productId: string | number): boolean { return this.isWishlisted(productId); }

  isWishlisted(productId: string | number): boolean {
    return this._items().some(item => String(item.id) === String(productId));
  }

  toggle(product: Product): boolean {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return false;
    }
    if (this.isWishlisted(product.id)) { this.remove(product.id); return false; }
    this.add(product);
    return true;
  }

  add(product: Product): void {
    this._items.update(list => {
      if (list.some(i => String(i.id) === String(product.id))) return list;
      const updated = [product, ...list];
      this.save(updated);
      return updated;
    });
  }

  remove(productId: string | number): Product | undefined {
    const removed = this._items().find(i => String(i.id) === String(productId));
    if (!removed) return undefined;
    this._items.update(list => {
      const updated = list.filter(i => String(i.id) !== String(productId));
      this.save(updated);
      return updated;
    });
    return removed;
  }

  restoreAt(product: Product, index: number): void {
    this._items.update(list => {
      if (list.some(i => String(i.id) === String(product.id))) return list;
      const copy = [...list];
      copy.splice(Math.min(index, copy.length), 0, product);
      this.save(copy);
      return copy;
    });
  }

  clear(): void {
    this._items.set([]);
    this.save([]);
  }
}
