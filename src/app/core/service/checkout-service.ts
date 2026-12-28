import { computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  CheckoutDraft,
  CheckoutStep,
  DELIVERY_OPTIONS,
  DeliveryMethod,
  PaymentDraft,
  ShippingAddress,
} from '../models/checkout.models';
import { CartService } from './cart.service';
import { PRICING } from '../../shared/pricing';
import { OrderService } from './order.service';
import { AuthService } from './auth.service';
const DRAFT_KEY = 'shophub.checkout.draft.v1';
import { gstForLines, gstRateOf, splitGst } from '../../shared/gst';

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function loadDraft(): Partial<CheckoutDraft> | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Partial<CheckoutDraft>) : null;
  } catch {
    return null;
  }
}

@Injectable({
  providedIn: 'root',
})
export class CheckoutService {
  private readonly cart = inject(CartService);
  private readonly initial = loadDraft();

  // Add these injections in CheckoutService:
  private readonly orderService = inject(OrderService);
  private readonly auth = inject(AuthService);
  private readonly _step = signal<CheckoutStep>(this.initial?.step ?? 1);
  private readonly _maxReachedStep = signal<CheckoutStep>(this.initial?.maxReachedStep ?? 1);
  private readonly _shipping = signal<ShippingAddress | null>(this.initial?.shipping ?? null);
  private readonly _deliveryMethod = signal<DeliveryMethod>(
    this.initial?.deliveryMethod ?? 'standard',
  );
  private readonly _payment = signal<PaymentDraft | null>(this.initial?.payment ?? null);
  private readonly _termsAccepted = signal(false);
  private readonly _isPlacingOrder = signal(false);

  readonly step = this._step.asReadonly();
  readonly maxReachedStep = this._maxReachedStep.asReadonly();
  readonly shipping = this._shipping.asReadonly();
  readonly deliveryMethod = this._deliveryMethod.asReadonly();
  readonly payment = this._payment.asReadonly();
  readonly termsAccepted = this._termsAccepted.asReadonly();
  readonly isPlacingOrder = this._isPlacingOrder.asReadonly();

  // ---- Pricing matching your wireframe rules ----
  // Standard: free from Rs 499, otherwise Rs 49.
  // Express: Standard's fee + Rs 99 (so Rs 99 on big orders, Rs 148 under Rs 499).
  readonly baseShippingFee = computed(() =>
    this.cart.subtotal() >= PRICING.freeShippingFrom ? 0 : PRICING.standardShipping,
  );

  readonly shippingFee = computed(() => {
    if (this.cart.lines().length === 0) return 0;
    if (this.cart.promo()?.type === 'shipping') return 0; // Respect FREESHIP promo
    const base = this.baseShippingFee();
    return this._deliveryMethod() === 'express' ? base + PRICING.expressExtra : base;
  });

  readonly grandTotal = computed(() =>
    round2(this.cart.subtotal() - this.cart.discount() + this.shippingFee()),
  );

  readonly isCodAllowed = computed(() => this.grandTotal() < PRICING.codLimit);

  readonly estimatedDeliveryText = computed(() => {
    const opt = DELIVERY_OPTIONS.find((o) => o.id === this._deliveryMethod())!;
    const fmt = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    const start = this.addWorkingDays(new Date(), opt.minDays);
    const end = this.addWorkingDays(new Date(), opt.maxDays);
    return `Arrives ${fmt(start)} – ${fmt(end)}`;
  });

  constructor() {
    // Save safe draft on refresh (card number & CVV are never stored here)
    effect(() => {
      const draft: CheckoutDraft = {
        step: this._step(),
        maxReachedStep: this._maxReachedStep(),
        shipping: this._shipping(),
        deliveryMethod: this._deliveryMethod(),
        payment: this._payment(),
      };
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        }
      } catch {
        /* ignore storage errors */
      }
    });
  }

  // ---- Navigation & Updates ----
  goToStep(target: CheckoutStep): void {
    // Prevent skipping steps ahead
    if (target <= this._maxReachedStep()) {
      this._step.set(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  saveShipping(address: ShippingAddress, delivery: DeliveryMethod): void {
    this._shipping.set(address);
    this._deliveryMethod.set(delivery);
    this.unlockAndGo(2);
  }

  setDeliveryMethod(method: DeliveryMethod): void {
    this._deliveryMethod.set(method);
  }

  savePayment(payment: PaymentDraft): void {
    this._payment.set(payment);
    this.unlockAndGo(3);
  }

  setTermsAccepted(accepted: boolean): void {
    this._termsAccepted.set(accepted);
  }

  resetDraft(): void {
    this._step.set(1);
    this._maxReachedStep.set(1);
    this._shipping.set(null);
    this._deliveryMethod.set('standard');
    this._payment.set(null);
    this._termsAccepted.set(false);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(DRAFT_KEY);
      }
    } catch {
      /* ignore */
    }
  }

  private unlockAndGo(next: CheckoutStep): void {
    if (next > this._maxReachedStep()) {
      this._maxReachedStep.set(next);
    }
    this._step.set(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private addWorkingDays(start: Date, days: number): Date {
    const d = new Date(start);
    let added = 0;
    while (added < days) {
      d.setDate(d.getDate() + 1);
      const day = d.getDay();
      if (day !== 0 && day !== 6) added++;
    }
    return d;
  }

  async placeOrder(): Promise<string> {
    if (!this.auth.user()) throw new Error('Please sign in to place an order.');
    if (!this._termsAccepted() || this._isPlacingOrder()) {
      throw new Error('Cannot place order');
    }
    this._isPlacingOrder.set(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const orderId = this.orderService.nextId();
      const pay = this._payment()!;
      const addr = this._shipping()!;

      const lines = this.cart.lines();
      const gstLines = gstForLines(
        lines.map((l) => ({ amount: l.qty * l.product.price, rate: gstRateOf(l.product) })),
        this.cart.discount(),
      );
      const gstTotal = round2(gstLines.reduce((s, g) => s + g.gst, 0));
      const sameState = addr.state.trim().toLowerCase() === PRICING.storeState.toLowerCase();
      this.orderService.saveOrder({
        id: orderId,
        createdAt: new Date().toISOString(),
        estimatedDelivery: this.estimatedDeliveryText().replace('Arrives ', ''),
        status: 'CONFIRMED',
        items: lines.map((l, i) => ({
          productId: l.product.id,
          name: l.product.name,
          image: l.product.image,
          variantLabel: l.variantLabel,
          unitPrice: l.product.price,
          qty: l.qty,
          hsn: l.product.hsn,
          gstRate: gstLines[i].rate,
          taxableValue: gstLines[i].taxable,
          gstAmount: gstLines[i].gst,
        })),
       
        gstIncluded: gstTotal,
        gstSplit: splitGst(gstTotal, sameState),
        storeState: PRICING.storeState,
        totalQty: this.cart.count(),
        subtotal: this.cart.subtotal(),
        discount: this.cart.discount(),
        promoCode: this.cart.promo()?.code,
        shippingFee: this.shippingFee(),

        total: this.grandTotal(),
        shippingAddress: addr,
        deliveryMethod: this._deliveryMethod(),
        payment: {
          method: pay.method,
          status: pay.method === 'cod' ? 'PENDING' : 'PAID',
          brand: pay.card?.brand,
          last4: pay.card?.last4,
          upiId: pay.upi?.upiId,
        },
        customerEmail: this.auth.user()?.email,
      });

      this.cart.clear();
      this.resetDraft();
      return orderId;
    } finally {
      this._isPlacingOrder.set(false);
    }
  }
}
