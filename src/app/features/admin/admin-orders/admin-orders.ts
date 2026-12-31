import { Component, computed, inject, signal } from '@angular/core';
import { Order, OrderStatus } from '../../../core/models/order.models';
import { OrderService } from '../../../core/service/order.service';
import { MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { ActivatedRoute, Router } from '@angular/router';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';

type StatusTab = 'ALL' | OrderStatus;
type PaymentFilter = 'ALL' | 'PAID' | 'COD_UNPAID' | 'COD_PAID';
type DateFilter = '7d' | '30d' | '90d' | 'all';

@Component({
  selector: 'app-admin-orders',
imports: [CommonModule, FormsModule, PaginatorModule, MoneyPipe],
  providers: [MessageService],
  templateUrl: './admin-orders.html',
  styleUrl: './admin-orders.scss',
})
export class AdminOrders {
  private readonly orderService = inject(OrderService);
  private readonly route = inject(ActivatedRoute);

  readonly allOrders = this.orderService.allOrders;

  // Filters
  readonly activeTab = signal<StatusTab>('ALL');
  readonly searchQuery = signal('');
  readonly paymentFilter = signal<PaymentFilter>('ALL');
  readonly dateFilter = signal<DateFilter>('30d');

  // PrimeNG Paginator state
  readonly first = signal(0);
  readonly rows = signal(10);

  // Selected order drawer / inline view
  readonly selectedOrderId = signal<string | null>(null);
  readonly selectedOrder = computed<Order | null>(() => {
    const id = this.selectedOrderId();
    return id ? this.orderService.getById(id) ?? null : null;
  });
private readonly router = inject(Router);


  // Tab counts
  readonly statusTabs = computed<{ key: StatusTab; label: string; count: number }[]>(() => {
    const orders = this.allOrders();
    const countOf = (s: OrderStatus) => orders.filter(o => o.status === s).length;
    return [
      { key: 'ALL', label: 'All', count: orders.length },
      { key: 'CONFIRMED', label: 'Pending', count: countOf('CONFIRMED') },
      { key: 'PROCESSING', label: 'Processing', count: countOf('PROCESSING') },
      { key: 'SHIPPED', label: 'Shipped', count: countOf('SHIPPED') },
      { key: 'DELIVERED', label: 'Delivered', count: countOf('DELIVERED') },
      { key: 'CANCELLED', label: 'Cancelled', count: countOf('CANCELLED') },
    ];
  });

  // Filtered & sorted list (newest first)
  readonly filteredOrders = computed(() => {
    const tab = this.activeTab();
    const q = this.searchQuery().trim().toLowerCase();
    const pay = this.paymentFilter();
    const range = this.dateFilter();

    let cutoffMs = 0;
    if (range !== 'all') {
      const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
      cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
    }

    return [...this.allOrders()]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter(o => {
        if (tab !== 'ALL' && o.status !== tab) return false;
        if (cutoffMs && new Date(o.createdAt).getTime() < cutoffMs) return false;

        if (pay === 'PAID' && o.payment.status !== 'PAID') return false;
        if (pay === 'COD_UNPAID' && !(o.payment.method === 'cod' && o.payment.status === 'PENDING')) return false;
        if (pay === 'COD_PAID' && !(o.payment.method === 'cod' && o.payment.status === 'PAID')) return false;

        if (q) {
          const idMatch = o.id.toLowerCase().includes(q);
          const nameMatch = o.shippingAddress.fullName.toLowerCase().includes(q);
          const emailMatch = (o.customerEmail ?? '').toLowerCase().includes(q);
          if (!idMatch && !nameMatch && !emailMatch) return false;
        }
        return true;
      });
  });

  readonly totalRecords = computed(() => this.filteredOrders().length);

  readonly pagedOrders = computed(() => {
    const start = this.first();
    return this.filteredOrders().slice(start, start + this.rows());
  });

  ngOnInit(): void {
    const statusParam = this.route.snapshot.queryParamMap.get('status') as StatusTab | null;
    if (statusParam) this.activeTab.set(statusParam);

    const openParam = this.route.snapshot.queryParamMap.get('open');
    if (openParam) this.selectedOrderId.set(openParam);
  }

  onPageChange(event: PaginatorState): void {
    this.first.set(event.first ?? 0);
    this.rows.set(event.rows ?? 10);
  }

  setTab(tab: StatusTab): void {
    this.activeTab.set(tab);
    this.first.set(0);
  }

  onSearch(val: string): void {
    this.searchQuery.set(val);
    this.first.set(0);
  }

  onPaymentFilter(val: PaymentFilter): void {
    this.paymentFilter.set(val);
    this.first.set(0);
  }

  onDateFilter(val: DateFilter): void {
    this.dateFilter.set(val);
    this.first.set(0);
  }

  openOrder(order: Order): void {
    this.selectedOrderId.set(order.id);
    this.router.navigate(['/admin/orders', order.id]);
  }

  closeOrder(): void {
    this.selectedOrderId.set(null);
  }

  changeStatus(orderId: string, status: OrderStatus): void {
    this.orderService.updateStatus(orderId, status);
  }

  markOrderPaid(orderId: string): void {
    this.orderService.markPaid(orderId);
  }

  paymentLabel(o: Order): string {
    if (o.payment.method === 'cod') {
      return o.payment.status === 'PAID' ? 'COD, paid' : 'COD, unpaid';
    }
    const methodText = o.payment.method === 'upi' ? 'UPI' : 'Card';
    return o.payment.status === 'PAID' ? `Paid (${methodText})` : `Pending (${methodText})`;
  }

  statusLabel(status: OrderStatus): string {
    return status === 'CONFIRMED'
      ? 'Pending'
      : status.charAt(0) + status.slice(1).toLowerCase();
  }

  exportLater(): void {
    alert('CSV export will be connected in the next step.');
  }
}