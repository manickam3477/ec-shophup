import { Component, computed, inject, signal } from '@angular/core';
import { OrderStatus } from '../../../core/models/order.models';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderService } from '../../../core/service/order.service';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { CommonModule } from '@angular/common';
import { CancelOrderDialog } from '../cancel-order-dialog/cancel-order-dialog';

@Component({
  selector: 'app-order-detail',
  imports: [CommonModule, RouterLink, MoneyPipe,CancelOrderDialog],
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.scss',
})
export class OrderDetail {
 private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);

  readonly orderId = signal(this.route.snapshot.paramMap.get('id') ?? '');
  readonly isJustPlaced = signal(
    this.route.snapshot.queryParamMap.get('placed') === 'true'
  );
  readonly copied = signal(false);
  readonly cancelDialogVisible = signal(false);

readonly order = computed(() => this.orderService.getMineById(this.orderId()));

  readonly timelineSteps: { key: OrderStatus; label: string }[] = [
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'PROCESSING', label: 'Processing' },
    { key: 'SHIPPED', label: 'Shipped' },
    { key: 'DELIVERED', label: 'Delivered' },
  ];

  readonly activeStepIndex = computed(() => {
    const status = this.order()?.status;
    if (!status || status === 'CANCELLED') return -1;
    return this.timelineSteps.findIndex(s => s.key === status);
  });

  readonly canCancel = computed(() => {
    const status = this.order()?.status;
    return status === 'CONFIRMED' || status === 'PROCESSING';
  });

  statusLabel(status: OrderStatus): string {
    return status === 'CONFIRMED'
      ? 'Pending'
      : status.charAt(0) + status.slice(1).toLowerCase();
  }

  copyOrderId(): void {
    const id = this.order()?.id;
    if (!id) return;
    navigator.clipboard?.writeText(id);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  onCancelOrder(): void {
    if (!this.canCancel()) return;
    this.cancelDialogVisible.set(true);
  }

  handleCancelConfirmed(event: {
    orderId: string;
    reason: string;
    note: string;
  }): void {
    this.orderService.cancelOrder(event.orderId, event.reason, event.note);
  }

  downloadInvoice(): void {
    window.print();
  }
}
