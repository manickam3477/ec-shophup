const TAX_RATE = 0.08;

export const PRICING = {
  freeShippingFrom: 499,
  standardShipping: 49,
  expressExtra: 99,
  taxRate: TAX_RATE,
  taxLabel: `GST (${Math.round(TAX_RATE * 100)}%)`,   // label now follows the rate
  codLimit: 50000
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