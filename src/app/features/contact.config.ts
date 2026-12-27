import { ContactTopic } from "../core/models/contact.models";
import { PRICING } from "../shared/pricing";


const inr = (n: number) => '\u20b9' + n.toLocaleString('en-IN');

/** Placeholder details. Replace with the real ones. */
export const CONTACT_INFO = {
  phone: { display: '1800 123 4567', tel: '18001234567', note: 'Toll free' },
  email: 'support@shophub.example',
  whatsapp: { display: '+91 98765 00000', url: 'https://wa.me/919876500000' },
  address: ['ShopHub Retail Pvt. Ltd.', '3rd Floor, Tech Park, Anna Salai', 'Chennai, Tamil Nadu 600002'],
  hours: { label: 'Mon to Sat, 9:00 am to 6:00 pm IST', days: [1, 2, 3, 4, 5, 6], openHour: 9, closeHour: 18 },
  replyWithin: '24 hours'
} as const;

export const TOPICS: ContactTopic[] = [
  { value: 'order',    label: 'Order issue',         needsOrder: true },
  { value: 'returns',  label: 'Returns and refunds', needsOrder: true },
  { value: 'payment',  label: 'Payment',             needsOrder: true },
  { value: 'product',  label: 'Product question' },
  { value: 'feedback', label: 'Feedback' },
  { value: 'other',    label: 'Other' }
];

/** Shown as plain tiles for now. Add a `link` later to make them clickable. */
export const QUICK_HELP = [
  { icon: 'pi pi-truck',       title: 'Track an order',     text: 'See where your order is' },
  { icon: 'pi pi-replay',      title: 'Returns and refunds', text: '30-day returns' },
  { icon: 'pi pi-credit-card', title: 'Payment issues',      text: 'Card, UPI, Cash on Delivery' },
  { icon: 'pi pi-user',        title: 'Account help',        text: 'Password and profile' }
];

export const FAQS = [
  {
    q: 'How long does delivery take?',
    a: `Standard shipping takes 5 to 7 working days and Express takes 2 to 3. Standard is free on orders of ${inr(PRICING.freeShippingFrom)} or more, otherwise ${inr(PRICING.standardShipping)}. Express costs ${inr(PRICING.expressExtra)} more.`
  },
  {
    q: 'How do I return an item?',
    a: 'Open My orders in your account, choose the order and select Return items. Returns are accepted within 30 days of delivery.'
  },
  {
    q: 'Which payment methods do you accept?',
    a: `Credit and debit cards (Visa, Mastercard, RuPay), UPI, and Cash on Delivery for orders under ${inr(PRICING.codLimit)}.`
  },
  {
    q: 'Can I cancel my order?',
    a: 'Yes, until it ships. Open the order in My orders and choose Cancel. After it ships, you can return it once it is delivered.'
  },
  {
    q: 'How do I change my delivery address?',
    a: 'Before your order ships, send us a message with the order number and the new address. After it ships, the address cannot be changed.'
  }
];