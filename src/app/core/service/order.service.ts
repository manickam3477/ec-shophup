import { effect, Injectable, signal } from '@angular/core';
import { Order } from '../models/order.models';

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

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly _orders = signal<Order[]>(loadOrders());
  readonly orders = this._orders.asReadonly();

  constructor() {
    effect(() => {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(ORDERS_KEY, JSON.stringify(this._orders()));
        }
      } catch {
        /* ignore storage errors */
      }
    });
  }

  saveOrder(order: Order): void {
    this._orders.update(list => [order, ...list]);
  }

  getById(id: string): Order | undefined {
    return this._orders().find(o => o.id === id);
  }

 cancelOrder(id: string, reason: string, note?: string): void {
  this._orders.update(list =>
    list.map(o =>
      o.id === id && (o.status === 'CONFIRMED' || o.status === 'PROCESSING')
        ? {
            ...o,
            status: 'CANCELLED',
            cancellationReason: reason,
            cancellationNote: note?.trim() || undefined,
            cancelledAt: new Date().toISOString(),
          }
        : o
    )
  );
}
}