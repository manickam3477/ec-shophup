
import { Component, EventEmitter, inject, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { CheckoutStep } from '../../../../core/models/checkout.models';
import { CheckoutService } from '../../../../core/service/checkout-service';
import { CartService } from '../../../../core/service/cart.service';
import { MoneyPipe } from '../../../../shared/pipes/money-pipe';

@Component({
  selector: 'app-review-step',
  imports: [CommonModule, RouterLink, MoneyPipe],
  templateUrl: './review-step.html',
  styleUrl: './review-step.scss',
})
export class ReviewStep {
  @Output() editStep = new EventEmitter<CheckoutStep>();
  @Output() back = new EventEmitter<void>();

  readonly cart = inject(CartService);
  readonly checkout = inject(CheckoutService);

  onEdit(step: CheckoutStep): void {
    this.editStep.emit(step);
  }
}
