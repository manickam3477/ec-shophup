export const PRICING = {
  freeShippingFrom: 499,   // Standard shipping is free at or above this subtotal (Rs)
  standardShipping: 49,    // Standard fee below that
  expressExtra: 99,        // Express = Standard's fee + this
  taxRate: 0.08,           // GST, shown as its own line
  taxLabel: 'GST (8%)',
  codLimit: 50000          // Cash on Delivery only below this order total
} as const;

export interface PromoRule {
  type: 'percent' | 'amount' | 'shipping';
  value: number;
  label: string;
  expires?: string;        // ISO date; after this the code is rejected
}

/** Mock promo codes. Replace with an API call later. */
export const PROMO_CODES: Record<string, PromoRule> = {
  SAVE10:     { type: 'percent',  value: 10,  label: '10% off' },
  WELCOME100: { type: 'amount',   value: 100, label: '₹100 off' },
  FREESHIP:   { type: 'shipping', value: 0,   label: 'Free shipping' },
  SUMMER20:   { type: 'percent',  value: 20,  label: '20% off', expires: '2026-08-31' }  // expired on purpose, to test the message
};