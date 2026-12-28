import { PaymentMethod, ShippingAddress, DeliveryMethod } from "./checkout.models";
export interface OrderStatusChange { status: OrderStatus; at: string; }
export type OrderStatus =
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus = 'PAID' | 'PENDING';

export interface OrderItem {
  productId: number;
  name: string;
  image: string;
  variantLabel?: string;
  unitPrice: number;          // price including GST
  qty: number;
  hsn?: string;               // copied at purchase time
  gstRate?: number;
  taxableValue?: number;
  gstAmount?: number;
}

export interface OrderPaymentSummary {
  method: PaymentMethod;
  status: PaymentStatus;
  brand?: string;   // e.g., 'Visa'
  last4?: string;   // e.g., '4242'
  upiId?: string;
}

export interface Order {
  id: string;                 // e.g., 'SH-10492'
  createdAt: string;          // ISO date
  estimatedDelivery: string;  // e.g., 'Dec 29 – 31, 2026'
  status: OrderStatus;
  items: OrderItem[];
  totalQty: number;
  subtotal: number;
  discount: number;
  promoCode?: string;
  shippingFee: number;
   taxLabel?: string;
  taxAmount?: number;
  total: number;
  shippingAddress: ShippingAddress;
  deliveryMethod: DeliveryMethod;
  payment: OrderPaymentSummary;
  customerEmail?: string;

  cancellationReason?: string;
  cancellationNote?: string;
  cancelledAt?: string;
    userId?: string;                   // owner (optional only so old test orders still load)
  updatedAt?: string;
  statusHistory?: OrderStatusChange[];

   gstIncluded?: number;
  gstSplit?: { cgst: number; sgst: number; igst: number };
  storeState?: string;
}

export const CANCELLATION_REASONS = [
  'Placed order by mistake',
  'Found a better price elsewhere',
  'Delivery time is too long',
  'Need to change address or payment method',
  'Other',
] as const;