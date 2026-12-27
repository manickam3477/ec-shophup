import { computed, effect, Injectable, signal } from '@angular/core';
import { Product } from '../../shared/models/shop.models';
import { PRICING, PROMO_CODES, PromoRule } from '../../shared/pricing';


export interface CartLine {
  key: string;                 // product id + variant id
  product: Product;
  qty: number;
  variantId?: string;
  variantLabel?: string;
}

export interface PromoResult { ok: boolean; message: string; }

const STORAGE_KEY = 'shophub.cart.v1';
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function load(): { lines: CartLine[]; promo: string | null } {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data.lines)) return { lines: data.lines, promo: data.promo ?? null };
    }
  } catch { /* corrupted or blocked storage: start empty */ }
  return { lines: [], promo: null };
}
@Injectable({
  providedIn: 'root',
})

export class CartService {
 private readonly initial = load();
  private readonly _lines = signal<CartLine[]>(this.initial.lines);
  private readonly _promo = signal<string | null>(this.initial.promo);

  readonly lines = this._lines.asReadonly();
  readonly count = computed(() => this._lines().reduce((n, l) => n + l.qty, 0));

  readonly promo = computed<(PromoRule & { code: string }) | null>(() => {
    const code = this._promo();
    return code && PROMO_CODES[code] ? { code, ...PROMO_CODES[code] } : null;
  });

  // ---- totals (the cart page, header and checkout all read these) ----
  readonly subtotal = computed(() =>
    round2(this._lines().reduce((s, l) => s + l.qty * l.product.price, 0))
  );

  readonly discount = computed(() => {
    const p = this.promo();
    const sub = this.subtotal();
    if (!p) return 0;
    if (p.type === 'percent') return round2((sub * p.value) / 100);
    if (p.type === 'amount') return Math.min(p.value, sub);
    return 0;
  });

  readonly shipping = computed(() => {
    if (this._lines().length === 0) return 0;
    if (this.promo()?.type === 'shipping') return 0;
    return this.subtotal() >= PRICING.freeShippingFrom ? 0 : PRICING.standardShipping;
  });

  readonly tax = computed(() => round2((this.subtotal() - this.discount()) * PRICING.taxRate));

  readonly total = computed(() =>
    round2(this.subtotal() - this.discount() + this.shipping() + this.tax())
  );

  /** how much more to spend for free shipping (0 when already free) */
  readonly freeShippingGap = computed(() => {
    const gap = PRICING.freeShippingFrom - this.subtotal();
    return this._lines().length && gap > 0 && this.promo()?.type !== 'shipping' ? round2(gap) : 0;
  });

  constructor() {
    effect(() => {
      const data = { lines: this._lines(), promo: this._promo() };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
    });
  }

  // ---- lines ----
  /** Same product in two colors = two lines. */
  add(product: Product, qty = 1, variant?: { id: string; label: string }): void {
    const key = `${product.id}:${variant?.id ?? ''}`;
    this._lines.update(lines => {
      const found = lines.find(l => l.key === key);
      return found
        ? lines.map(l => (l === found ? { ...l, qty: l.qty + qty } : l))
        : [...lines, { key, product, qty, variantId: variant?.id, variantLabel: variant?.label }];
    });
  }

  setQty(key: string, qty: number): void {
    this._lines.update(lines =>
      qty <= 0 ? lines.filter(l => l.key !== key) : lines.map(l => (l.key === key ? { ...l, qty } : l))
    );
  }

  remove(key: string): void {
    this._lines.update(lines => lines.filter(l => l.key !== key));
  }

  /** put a removed line back at its old position (used by "Undo") */
  restore(line: CartLine, index: number): void {
    this._lines.update(lines => {
      if (lines.some(l => l.key === line.key)) return lines;
      const next = [...lines];
      next.splice(Math.min(index, next.length), 0, line);
      return next;
    });
  }

  clear(): void {
    this._lines.set([]);
    this._promo.set(null);
  }

  // ---- promo ----
  applyPromo(raw: string): PromoResult {
    const code = raw.trim().toUpperCase();
    if (!code) return { ok: false, message: 'Enter a promo code.' };

    const rule = PROMO_CODES[code];
    if (!rule) return { ok: false, message: 'That promo code is not valid.' };
    if (rule.expires && new Date(rule.expires).getTime() < Date.now()) {
      return { ok: false, message: 'This promo code has expired.' };
    }
    this._promo.set(code);
    return { ok: true, message: `${code} applied: ${rule.label}.` };
  }

  removePromo(): void { this._promo.set(null); } 
has(productId: string | number, variantId?: string): boolean {
    if (variantId !== undefined) {
      const key = `${productId}:${variantId}`;
      return this._lines().some(l => l.key === key);
    }
    return this._lines().some(l => String(l.product.id) === String(productId));
  }
  
}
