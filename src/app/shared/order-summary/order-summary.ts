import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { PRICING } from '../pricing';
import { MoneyPipe } from '../pipes/money-pipe';

export interface PromoMessage { type: 'success' | 'error'; text: string; }
export interface AppliedPromo { code: string; label: string; }

@Component({
  selector: 'app-order-summary',
   imports: [ FormsModule, ButtonModule, InputGroupModule, InputTextModule, TooltipModule,MoneyPipe],
  templateUrl: './order-summary.html',
  styleUrl: './order-summary.scss',
})
export class OrderSummary {
    // readonly taxLabel = PRICING.taxLabel;
  readonly shippingTip =
    `Standard shipping is free on orders of \u20b9${PRICING.freeShippingFrom} or more, otherwise \u20b9${PRICING.standardShipping}.`;

  readonly itemCount = input(0);
  readonly subtotal = input(0);
  readonly discount = input(0);
  readonly shipping = input(0);
  readonly tax = input(0);
  readonly total = input(0);
  readonly freeShippingGap = input(0);

  readonly showPromo = input(true);
  readonly appliedPromo = input<AppliedPromo | null>(null);
  readonly promoMessage = input<PromoMessage | null>(null);

  readonly applyPromo = output<string>();
  readonly removePromo = output<void>();

  readonly code = signal('');

  submit(): void {
    this.applyPromo.emit(this.code());
  }

  clearApplied(): void {
    this.code.set('');
    this.removePromo.emit();
  }
}
