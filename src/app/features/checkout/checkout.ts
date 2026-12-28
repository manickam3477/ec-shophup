import { Component, inject, signal } from '@angular/core';
import { CheckoutStep } from '../../core/models/checkout.models';
import { CartService } from '../../core/service/cart.service';
import { CheckoutService } from '../../core/service/checkout-service';
import { Router, RouterLink } from '@angular/router';
import { ShippingStep } from '../components/steps/shipping-step/shipping-step';
import { PaymentStep } from '../components/steps/payment-step/payment-step';
import { ReviewStep } from '../components/steps/review-step/review-step';
import { MoneyPipe } from '../../shared/pipes/money-pipe';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { PRICING } from '../../shared/pricing';
import { AppMessageService } from '../../core/service/app-message-service';

@Component({
  selector: 'app-checkout',
  imports: [CommonModule,ShippingStep,PaymentStep,ReviewStep,RouterLink,MoneyPipe,ReactiveFormsModule,FormsModule],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
  readonly cart = inject(CartService);
  readonly checkout = inject(CheckoutService);
  private readonly router = inject(Router);
    
// readonly taxLabel = PRICING.taxLabel;
private readonly toast = inject(AppMessageService);
  readonly mobileSummaryOpen = signal(false);

  readonly steps: { id: CheckoutStep; label: string }[] = [
    { id: 1, label: 'Shipping' },
    { id: 2, label: 'Payment' },
    { id: 3, label: 'Review' },
  ];

  ngOnInit(): void {
    // Empty cart redirects straight back to cart
    if (this.cart.lines().length === 0) {
      this.router.navigate(['/cart']);
    }
  }

  onStepClick(step: CheckoutStep): void {
    this.checkout.goToStep(step);
  }

  toggleMobileSummary(): void {
    this.mobileSummaryOpen.update(v => !v);
  }

  async onPlaceOrder(): Promise<void> {
  if (!this.checkout.termsAccepted() || this.checkout.isPlacingOrder()) return;
  try {
    const orderId = await this.checkout.placeOrder();
    this.router.navigate(['/orders', orderId], { queryParams: { placed: 'true' } });
  } catch (e) {
    this.toast.add({
      severity: 'error',
      summary: 'Could not place order',
      detail: e instanceof Error ? e.message : 'Please try again.'
    });
  }

  // async onPlaceOrder(): Promise<void> {
  //   if (!this.checkout.termsAccepted() || this.checkout.isPlacingOrder()) return;
  //   try {
  //     const orderId = await this.checkout.placeOrder();
  //     this.router.navigate(['/orders', orderId], { queryParams: { placed: 'true' } });
  //   } catch {
  //     // Handle error toast via AppMessageService if needed
  //   }
  // }
}
}
