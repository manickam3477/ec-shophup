import { Component, inject, signal } from '@angular/core';
import { Product } from '../../../shared/models/shop.models';
import { CartService } from '../../../core/service/cart.service';
import { WishlistService } from '../../../core/service/wishlist.service';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../core/service/auth.service';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-wishlist',
 imports: [CommonModule, CurrencyPipe, RouterLink, ToastModule, ButtonModule],
  providers: [MessageService],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.scss',
})
export class Wishlist {

readonly wishlist = inject(WishlistService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(MessageService);

  private readonly lastRemoved = signal<{ product: Product; index: number } | null>(null);

  onRemove(product: Product, index: number, event: Event): void {
    event.stopPropagation();
    event.preventDefault();

    const removed = this.wishlist.remove(product.id);
    if (!removed) return;

    this.lastRemoved.set({ product: removed, index });
    this.toast.clear('wishlist-toast');
    this.toast.add({
      key: 'wishlist-toast',
      severity: 'info',
      summary: 'Removed from wishlist',
      detail: removed.name,
      life: 4000,
      data: { undo: true },
    });
  }

  undoRemove(): void {
    const entry = this.lastRemoved();
    if (!entry) return;
    this.wishlist.restoreAt(entry.product, entry.index);
    this.lastRemoved.set(null);
    this.toast.clear('wishlist-toast');
  }

isInCart(productId: string | number): boolean {
  return this.cart.has(productId);
}

onMoveToCart(product: Product): void {
  if (!product.inStock) return;

  if (this.cart.has(product.id)) {
    this.wishlist.remove(product.id);
    this.toast.add({
      severity: 'info',
      summary: 'Already in cart',
      detail: `${product.name} is already in your cart`,
      life: 2500,
    });
    return;
  }

  this.cart.add(product, 1);
  this.wishlist.remove(product.id);
  this.toast.add({
    severity: 'success',
    summary: 'Moved to cart',
    detail: product.name,
    life: 2500,
  });
}
}
