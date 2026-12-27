import { Component, computed, inject, signal } from '@angular/core';
import { Order, OrderStatus } from '../../../core/models/order.models';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/service/auth.service';
import { OrderService } from '../../../core/service/order.service';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { CancelOrderDialog } from '../cancel-order-dialog/cancel-order-dialog';
type StatusFilter = 'ALL' | OrderStatus;

@Component({
  selector: 'app-order-list',
  imports: [CommonModule, FormsModule, RouterLink, MoneyPipe, CancelOrderDialog],
  templateUrl: './order-list.html',
  styleUrl: './order-list.scss',
})
export class OrderList {
  private readonly orderService = inject(OrderService);
  private readonly auth = inject(AuthService);

  readonly statusFilter = signal<StatusFilter>('ALL');
  readonly searchQuery = signal('');
  readonly cancelDialogVisible = signal(false);
  readonly orderToCancel = signal<Order | null>(null);

  readonly filteredOrders = computed(() => {
    const filter = this.statusFilter();
    const q = this.searchQuery().trim().toLowerCase();

    return this.orderService.orders().filter(ord => {
      const matchesStatus = filter === 'ALL' || ord.status === filter;
      const matchesSearch =
        !q ||
        ord.id.toLowerCase().includes(q) ||
        ord.items.some(i => i.name.toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  });

  canCancel(status: OrderStatus): boolean {
    return status === 'CONFIRMED' || status === 'PROCESSING';
  }

  statusLabel(status: OrderStatus): string {
    return status === 'CONFIRMED' ? 'Pending' : status.charAt(0) + status.slice(1).toLowerCase();
  }

  openCancelDialog(order: Order): void {
    this.orderToCancel.set(order);
    this.cancelDialogVisible.set(true);
  }

  handleCancelConfirmed(event: { orderId: string; reason: string; note: string }): void {
    this.orderService.cancelOrder(event.orderId, event.reason, event.note);
  }

  signOut(): void {
    this.auth.logout();
  }
}
