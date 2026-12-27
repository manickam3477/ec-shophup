
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { QuantityStepper } from '../quantity-stepper/quantity-stepper';
import { CartLine } from '../../../core/service/cart.service';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';

const MAX_QTY = 10;

@Component({
  selector: 'app-cart-item',
  imports: [ RouterLink, ButtonModule, QuantityStepper,MoneyPipe],
  templateUrl: './cart-item.html',
  styleUrl: './cart-item.scss',
})

export class CartItem {
     readonly line = input.required<CartLine>();

  readonly qtyChange = output<number>();
  readonly remove = output<void>();

  readonly image = computed(() => {
    const p = this.line().product;
    const variant = p.variants?.find(v => v.id === this.line().variantId);
    return variant?.images?.[0] ?? p.images?.[0] ?? p.image;
  });

  readonly maxQty = computed(() => Math.min(MAX_QTY, this.line().product.stock ?? MAX_QTY));
  readonly atLimit = computed(
    () => this.line().product.stock !== undefined && this.line().qty >= this.maxQty()
  );
  readonly lineTotal = computed(() => this.line().qty * this.line().product.price);

  onImgError(e: Event): void {
    (e.target as HTMLImageElement).src = 'assets/products/placeholder.svg';
  }
}
