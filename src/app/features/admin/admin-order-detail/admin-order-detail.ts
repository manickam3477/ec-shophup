import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderStatus, Order } from '../../../core/models/order.models';
import { OrderService } from '../../../core/service/order.service';
import { CommonModule } from '@angular/common';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { CancelOrderDialog } from '../../order/cancel-order-dialog/cancel-order-dialog';
interface StepDef {
  key: OrderStatus;
  label: string;
}
@Component({
  selector: 'app-admin-order-detail',
  imports: [CommonModule, RouterLink, MoneyPipe, CancelOrderDialog],
  templateUrl: './admin-order-detail.html',
  styleUrl: './admin-order-detail.scss',
})
export class AdminOrderDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);

  readonly orderId = signal(this.route.snapshot.paramMap.get('id') ?? '');
  readonly order = computed<Order | undefined>(() =>
    this.orderService.getById(this.orderId())
  );

  // Cancel dialog state
  readonly cancelDialogVisible = signal(false);

  // 4-step forward-only progress timeline
  readonly steps: StepDef[] = [
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'PROCESSING', label: 'Processing' },
    { key: 'SHIPPED', label: 'Shipped' },
    { key: 'DELIVERED', label: 'Delivered' },
  ];

  readonly activeStepIndex = computed(() => {
    const status = this.order()?.status;
    if (!status || status === 'CANCELLED') return -1;
    return this.steps.findIndex(s => s.key === status);
  });

  // Single forward-only primary action button
  readonly nextAction = computed<{ label: string; nextStatus: OrderStatus } | null>(() => {
    const status = this.order()?.status;
    switch (status) {
      case 'CONFIRMED':
        return { label: 'Start processing', nextStatus: 'PROCESSING' };
      case 'PROCESSING':
        return { label: 'Mark as shipped', nextStatus: 'SHIPPED' };
      case 'SHIPPED':
        return { label: 'Mark as delivered', nextStatus: 'DELIVERED' };
      default:
        return null;
    }
  });

  readonly canCancel = computed(() => {
    const status = this.order()?.status;
    return status === 'CONFIRMED' || status === 'PROCESSING';
  });

  readonly canMarkCodPaid = computed(() => {
    const o = this.order();
    return (
      !!o &&
      o.payment.method === 'cod' &&
      o.payment.status === 'PENDING' &&
      o.status === 'DELIVERED'
    );
  });

  readonly taxableValue = computed(() => {
    const o = this.order();
    if (!o) return 0;
    if (o.gstIncluded != null) {
      return o.total - o.gstIncluded;
    }
    return o.subtotal - o.discount;
  });

  readonly gstTotal = computed(() => {
    const o = this.order();
    if (!o) return 0;
    return o.gstIncluded ?? o.taxAmount ?? 0;
  });

  stepTimestamp(status: OrderStatus): string | undefined {
    return this.order()?.statusHistory?.find(h => h.status === status)?.at;
  }

  statusLabel(status: OrderStatus): string {
    return status === 'CONFIRMED'
      ? 'Pending'
      : status.charAt(0) + status.slice(1).toLowerCase();
  }

  paymentMethodText(o: Order): string {
    if (o.payment.method === 'cod') return 'Cash on Delivery';
    if (o.payment.method === 'upi') {
      return o.payment.upiId ? `UPI (${o.payment.upiId})` : 'UPI';
    }
    if (o.payment.brand && o.payment.last4) {
      return `${o.payment.brand} ending ${o.payment.last4}`;
    }
    return 'Card';
  }

  advanceStatus(): void {
    const o = this.order();
    const action = this.nextAction();
    if (!o || !action) return;
    this.orderService.updateStatus(o.id, action.nextStatus);
  }

  markCodPaid(): void {
    const o = this.order();
    if (!o) return;
    this.orderService.markPaid(o.id);
  }

  openCancelDialog(): void {
    if (!this.canCancel()) return;
    this.cancelDialogVisible.set(true);
  }

  handleCancelConfirmed(event: { orderId: string; reason: string; note: string }): void {
    this.orderService.cancelOrder(event.orderId, event.reason, event.note);
  }

  printDocument(): void {
    window.print();
  }
}
