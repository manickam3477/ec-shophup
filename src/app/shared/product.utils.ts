import { Product } from "./models/shop.models";


/** Discount % calculated from price and oldPrice (never stored). */
export function discountPercent(p: Pick<Product, 'price' | 'oldPrice'>): number {
  return p.oldPrice && p.oldPrice > p.price
    ? Math.round((1 - p.price / p.oldPrice) * 100)
    : 0;
}