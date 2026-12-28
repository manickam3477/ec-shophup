import { PRICING } from './pricing';

export const GST_RATES = [0, 5, 18, 40] as const;

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** Starting rates until products and categories are managed in the admin. Confirm with your accountant. */
const CATEGORY_DEFAULT: Record<string, number> = {
  electronics: 18, fashion: 5, home: 18, beauty: 18, sports: 5
};

export function defaultGstRate(category: string, price: number): number {
  if (category === 'fashion') return price <= 2500 ? 5 : 18;   // apparel slab: up to ₹2,500 per piece
  return CATEGORY_DEFAULT[category] ?? PRICING.defaultGstRate;
}

/** The product's own rate, or the default for its category. */
export function gstRateOf(p: { category: string; price: number; gstRate?: number }): number {
  return p.gstRate ?? defaultGstRate(p.category, p.price);
}

/** GST that is already inside a price: amount x rate / (100 + rate). */
export function gstInside(amount: number, rate: number): number {
  return round2((amount * rate) / (100 + rate));
}

/** Shares an order-level discount across the lines, in proportion to their value. */
function shareDiscount(amounts: number[], discount: number): number[] {
  const total = amounts.reduce((s, a) => s + a, 0);
  if (!total || discount <= 0) return amounts.map(() => 0);
  let left = discount;
  return amounts.map((a, i) => {
    if (i === amounts.length - 1) return round2(left);     // last line takes the rounding remainder
    const share = round2((discount * a) / total);
    left = round2(left - share);
    return share;
  });
}

export interface GstLine { rate: number; taxable: number; gst: number; }

/** For each line: the GST and taxable value inside it, after its share of the discount. */
export function gstForLines(items: { amount: number; rate: number }[], discount: number): GstLine[] {
  const shares = shareDiscount(items.map(i => i.amount), discount);
  return items.map((it, i) => {
    const net = round2(it.amount - shares[i]);
    const gst = gstInside(net, it.rate);
    return { rate: it.rate, taxable: round2(net - gst), gst };
  });
}

/** Same state: CGST + SGST. Different state: IGST. */
export function splitGst(totalGst: number, sameState: boolean) {
  if (!sameState) return { cgst: 0, sgst: 0, igst: totalGst };
  const cgst = round2(totalGst / 2);
  return { cgst, sgst: round2(totalGst - cgst), igst: 0 };
}