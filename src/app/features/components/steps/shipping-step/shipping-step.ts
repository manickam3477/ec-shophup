import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DELIVERY_OPTIONS, DeliveryMethod, INDIAN_STATES, ShippingAddress } from '../../../../core/models/checkout.models';
import { CheckoutService } from '../../../../core/service/checkout-service';
import { AuthService } from '../../../../core/service/auth.service';
import { RouterLink } from '@angular/router';
import { MoneyPipe } from '../../../../shared/pipes/money-pipe';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-shipping-step',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MoneyPipe],
  templateUrl: './shipping-step.html',
  styleUrl: './shipping-step.scss',
})
export class ShippingStep {
    private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  readonly checkout = inject(CheckoutService);

  readonly states = INDIAN_STATES;
  readonly deliveryOptions = DELIVERY_OPTIONS;

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    mobile: ['', [Validators.required, Validators.pattern(/^(\+91[\s-]?)?[6-9]\d{9}$/)]],
    addressLine1: ['', [Validators.required, Validators.minLength(5)]],
    addressLine2: [''],
    city: ['', [Validators.required]],
    state: ['Tamil Nadu', [Validators.required]],
    pinCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    country: ['India', [Validators.required]],
    saveToAccount: [true],
  });

  ngOnInit(): void {
    const draft = this.checkout.shipping();
    const user = this.auth.user();

    if (draft) {
      this.form.patchValue({
        fullName: draft.fullName,
        mobile: draft.mobile,
        addressLine1: draft.addressLine1,
        addressLine2: draft.addressLine2 ?? '',
        city: draft.city,
        state: draft.state,
        pinCode: draft.pinCode,
        country: draft.country,
        saveToAccount: draft.saveToAccount,
      });
    } else if (user) {
      // Prefill from logged-in account (no email field per wireframe)
      this.form.patchValue({
        fullName: user.name ?? '',
        mobile: user.phone ?? '',
      });
    }
  }

  onSelectDelivery(method: DeliveryMethod): void {
    // Immediately updates the right-rail Order Summary totals
    this.checkout.setDeliveryMethod(method);
  }

  optionPriceLabel(id: DeliveryMethod): number {
    const base = this.checkout.baseShippingFee();
    return id === 'express' ? base + 99 : base;
  }

  isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  onContinue(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const address: ShippingAddress = {
      fullName: raw.fullName.trim(),
      mobile: raw.mobile.trim(),
      addressLine1: raw.addressLine1.trim(),
      addressLine2: raw.addressLine2?.trim() || undefined,
      city: raw.city.trim(),
      state: raw.state,
      pinCode: raw.pinCode.trim(),
      country: raw.country.trim(),
      saveToAccount: raw.saveToAccount,
    };

    this.checkout.saveShipping(address, this.checkout.deliveryMethod());
  }
}
