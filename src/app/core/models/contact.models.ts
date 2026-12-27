export type TopicValue = 'order' | 'returns' | 'payment' | 'product' | 'feedback' | 'other';

export interface ContactTopic { value: TopicValue; label: string; needsOrder?: boolean; }

export interface ContactMessage {
  ref: string;
  name: string;
  email: string;
  phone: string;
  topic: TopicValue;
  orderNumber: string;
  message: string;
  sentAt: string;
}

export type ContactResult =
  | { ok: true; ref: string }
  | { ok: false; code: 'rate-limited' | 'failed'; message: string };