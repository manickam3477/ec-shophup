import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { CartLine, CartService } from '../../core/service/cart.service';
import { AppliedPromo, OrderSummary, PromoMessage } from '../../shared/order-summary/order-summary';
import { CartItem } from '../components/cart-item/cart-item';
import { MoneyPipe } from '../../shared/pipes/money-pipe';

@Component({
  selector: 'app-cart',
imports: [ RouterLink, ButtonModule, ToastModule, CartItem,OrderSummary,MoneyPipe],
  providers: [MessageService],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  readonly cart = inject(CartService);
  private readonly toast = inject(MessageService);

  readonly promoMessage = signal<PromoMessage | null>(null);

  readonly appliedPromo = computed<AppliedPromo | null>(() => {
    const p = this.cart.promo();
    return p ? { code: p.code, label: p.label } : null;
  });

  constructor() {
    inject(Title).setTitle('Your Cart | ShopHub');
  }

  onQty(line: CartLine, qty: number): void {
    this.cart.setQty(line.key, qty);
  }

  onRemove(line: CartLine): void {
    const index = this.cart.lines().findIndex(l => l.key === line.key);
    this.cart.remove(line.key);
    this.toast.add({
      key: 'undo',
      severity: 'info',
      summary: 'Removed',
      detail: line.product.name,
      life: 6000,
      data: { line, index }
    });
  }

  onUndo(message: { data: { line: CartLine; index: number } }): void {
    this.cart.restore(message.data.line, message.data.index);
    this.toast.clear('undo');
  }

  onApplyPromo(code: string): void {
    const result = this.cart.applyPromo(code);
    this.promoMessage.set({ type: result.ok ? 'success' : 'error', text: result.message });
  }

  onRemovePromo(): void {
    this.cart.removePromo();
    this.promoMessage.set(null);
  }
  }
