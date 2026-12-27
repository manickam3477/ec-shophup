import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CANCELLATION_REASONS, Order } from '../../../core/models/order.models';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';

@Component({
  selector: 'app-cancel-order-dialog',
  imports: [CommonModule, FormsModule, DialogModule, MoneyPipe],
  templateUrl: './cancel-order-dialog.html',
  styleUrl: './cancel-order-dialog.scss',
})
export class CancelOrderDialog {
  @Input({ required: true }) visible = false;
  @Input() order: Order | null = null;

  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() confirmCancel = new EventEmitter<{ orderId: string; reason: string; note: string }>();

  readonly reasons = CANCELLATION_REASONS;
  readonly selectedReason = signal<string>(CANCELLATION_REASONS[0]);
  readonly note = signal('');
  readonly showNoteError = signal(false);

  onHide(): void {
    this.visibleChange.emit(false);
    this.showNoteError.set(false);
    this.note.set('');
    this.selectedReason.set(CANCELLATION_REASONS[0]);
  }

  onConfirm(): void {
    if (!this.order) return;

    const reason = this.selectedReason();
    const noteText = this.note().trim();

    if (reason === 'Other' && noteText.length < 5) {
      this.showNoteError.set(true);
      return;
    }

    this.confirmCancel.emit({
      orderId: this.order.id,
      reason,
      note: noteText,
    });
    this.onHide();
  }
}
