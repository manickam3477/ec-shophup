export type CheckoutStep = 1 | 2 | 3;

export type DeliveryMethod = 'standard' | 'express';

export type PaymentMethod = 'card' | 'upi' | 'cod';

export interface ShippingAddress {
  fullName: string;
  mobile: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  saveToAccount: boolean;
}

export interface CardSafeSummary {
  brand: string;      // e.g., 'Visa', 'Mastercard', 'RuPay'
  last4: string;      // ONLY last 4 digits stored — never full number or CVV
  expiry: string;     // MM/YY
  nameOnCard: string;
  saveCard: boolean;
}

export interface UpiPaymentDetails {
  upiId: string;
  verified: boolean;
}

export interface CodPaymentDetails {
  instructions?: string;
  confirmed: boolean;
}

export interface PaymentDraft {
  method: PaymentMethod;
  billingSameAsShipping: boolean;
  billingAddress?: Omit<ShippingAddress, 'saveToAccount'>;
  card?: CardSafeSummary;
  upi?: UpiPaymentDetails;
  cod?: CodPaymentDetails;
}

export interface CheckoutDraft {
  step: CheckoutStep;
  maxReachedStep: CheckoutStep;
  shipping: ShippingAddress | null;
  deliveryMethod: DeliveryMethod;
  payment: PaymentDraft | null;
}

export const DELIVERY_OPTIONS: {
  id: DeliveryMethod;
  label: string;
  daysRange: string;
  minDays: number;
  maxDays: number;
}[] = [
  { id: 'standard', label: 'Standard', daysRange: '5-7 working days', minDays: 5, maxDays: 7 },
  { id: 'express', label: 'Express', daysRange: '2-3 working days', minDays: 2, maxDays: 3 },
];

export const INDIAN_STATES = [
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Delhi',
  'Gujarat',
  'West Bengal',
  'Rajasthan',
  'Uttar Pradesh',
];