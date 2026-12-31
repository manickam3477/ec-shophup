import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Order, OrderStatus } from '../models/order.models';
import { User } from '../auth/auth.models';
import { AuthService } from './auth.service';

const ORDERS_KEY = 'shophub.orders.v1';

function loadOrders(): Order[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? (JSON.parse(raw) as Order[]) : [];
  } catch {
    return [];
  }
}

/** Old test orders have no userId, so they are matched by email. */
function isOwnedBy(o: Order, u: User | null): boolean {
  if (!u) return false;
  return o.userId ? o.userId === u.id : !!o.customerEmail && o.customerEmail === u.email;
}

@Injectable({
  providedIn: 'root',
})
export class OrderService {
 private readonly auth = inject(AuthService);
  private readonly _orders = signal<Order[]>(loadOrders());

  /** Every order on this device. For the admin only. */
  readonly allOrders = this._orders.asReadonly();

  /** Orders of the signed-in customer. Use this in customer pages. */
  readonly myOrders = computed(() => this._orders().filter(o => isOwnedBy(o, this.auth.user())));

  constructor() {
    effect(() => {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(ORDERS_KEY, JSON.stringify(this._orders()));
        }
      } catch { /* ignore storage errors */ }
    });
  }

  /** Next free order number on this device: SH-10001, SH-10002... */
  nextId(): string {
    const highest = this._orders().reduce((max, o) => {
      const n = Number(o.id.replace(/\D/g, ''));
      return Number.isFinite(n) && n > max ? n : max;
    }, 10000);
    return `SH-${highest + 1}`;
  }

  saveOrder(order: Order): void {
    const stamped: Order = {
      ...order,
      userId: order.userId ?? this.auth.user()?.id,
      statusHistory: order.statusHistory ?? [{ status: order.status, at: order.createdAt }]
    };
    this._orders.update(list => [stamped, ...list]);
  }

  /** Customer view: only returns the order if it belongs to the signed-in user. */
  getMineById(id: string): Order | undefined {
    return this.myOrders().find(o => o.id === id);
  }

  /** Admin view: any order. */
  getById(id: string): Order | undefined {
    return this._orders().find(o => o.id === id);
  }

  cancelOrder(id: string, reason: string, note?: string): void {
    const now = new Date().toISOString();
    const user = this.auth.user();
    this._orders.update(list =>
      list.map(o =>
        o.id === id && isOwnedBy(o, user) && (o.status === 'CONFIRMED' || o.status === 'PROCESSING')
          ? {
              ...o,
              status: 'CANCELLED' as OrderStatus,
              cancellationReason: reason,
              cancellationNote: note?.trim() || undefined,
              cancelledAt: now,
              updatedAt: now,
              statusHistory: [...(o.statusHistory ?? []), { status: 'CANCELLED' as OrderStatus, at: now }]
            }
          : o
      )
    );
  }

 /** Admin action: move an order to a new status and append to statusHistory. */
  updateStatus(id: string, nextStatus: OrderStatus): void {
    const now = new Date().toISOString();
    this._orders.update(list =>
      list.map(o =>
        o.id === id
          ? {
              ...o,
              status: nextStatus,
              updatedAt: now,
              statusHistory: [...(o.statusHistory ?? []), { status: nextStatus, at: now }],
            }
          : o
      )
    );
  }
  /** Admin action: mark a COD order as paid after delivery. */
  markPaid(id: string): void {
    const now = new Date().toISOString();
    this._orders.update(list =>
      list.map(o =>
        o.id === id
          ? {
              ...o,
              updatedAt: now,
              payment: { ...o.payment, status: 'PAID' },
            }
          : o
      )
    );
  }
}