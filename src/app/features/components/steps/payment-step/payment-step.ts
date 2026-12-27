import { Component, computed, EventEmitter, inject, Output, signal } from '@angular/core';
import { AbstractControl, ValidationErrors, FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { INDIAN_STATES, PaymentMethod, PaymentDraft } from '../../../../core/models/checkout.models';
import { CheckoutService } from '../../../../core/service/checkout-service';
import { MoneyPipe } from '../../../../shared/pipes/money-pipe';
import { CommonModule } from '@angular/common';
import { PRICING } from '../../../../shared/pricing';

function luhnValidator(ctrl: AbstractControl): ValidationErrors | null {
  const digits = String(ctrl.value ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length < 13 || digits.length > 19) return { luhn: true };

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0 ? null : { luhn: true };
}

function futureExpiryValidator(ctrl: AbstractControl): ValidationErrors | null {
  const val = String(ctrl.value ?? '').trim();
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(val);
  if (!match) return { expiryFormat: true };

  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return { expired: true };
  }
  return null;
}

function detectCardBrand(num: string): string {
  const d = num.replace(/\D/g, '');
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^(60|65|81|82|508)/.test(d)) return 'RuPay';
  if (/^3[47]/.test(d)) return 'Amex';
  return 'Card';
}

type UpiVerifyState = 'idle' | 'loading' | 'verified' | 'invalid';


@Component({
  selector: 'app-payment-step',
  imports: [CommonModule,MoneyPipe,ReactiveFormsModule],
  templateUrl: './payment-step.html',
  styleUrl: './payment-step.scss',
})
export class PaymentStep {
  @Output() back = new EventEmitter<void>();
readonly codLimit = PRICING.codLimit;
  private readonly fb = inject(FormBuilder);
  readonly checkout = inject(CheckoutService);

  readonly states = INDIAN_STATES;

  readonly upiApps = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'];

  readonly selectedMethod = signal<PaymentMethod>('card');
  readonly billingSameAsShipping = signal(true);

  // UPI state
  readonly upiVerifyState = signal<UpiVerifyState>('idle');
  readonly showQr = signal(false);
  readonly qrSecondsLeft = signal(300); // 5 minutes
  private qrInterval: ReturnType<typeof setInterval> | null = null;

  readonly formattedQrTimer = computed(() => {
    const s = this.qrSecondsLeft();
    const mm = Math.floor(s / 60).toString().padStart(2, '0');
    const ss = (s % 60).toString().padStart(2, '0');
    return `${mm}:${ss}`;
  });

  // Form Groups
  readonly cardForm = this.fb.nonNullable.group({
    cardNumber: ['', [Validators.required, luhnValidator]],
    nameOnCard: ['', [Validators.required, Validators.minLength(2)]],
    expiry: ['', [Validators.required, futureExpiryValidator]],
    cvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]],
    saveCard: [true],
  });

  readonly upiForm = this.fb.nonNullable.group({
    upiId: ['', [Validators.required, Validators.pattern(/^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/)]],
  });

  readonly codForm = this.fb.nonNullable.group({
    instructions: [''],
    confirmed: [false, [Validators.requiredTrue]],
  });

  readonly billingForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    mobile: ['', [Validators.required, Validators.pattern(/^(\+91[\s-]?)?[6-9]\d{9}$/)]],
    addressLine1: ['', [Validators.required, Validators.minLength(5)]],
    addressLine2: [''],
    city: ['', [Validators.required]],
    state: ['Tamil Nadu', [Validators.required]],
    pinCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    country: ['India', [Validators.required]],
  });

  ngOnInit(): void {
    const draft = this.checkout.payment();
    if (draft) {
      this.selectedMethod.set(
        draft.method === 'cod' && !this.checkout.isCodAllowed() ? 'card' : draft.method
      );
      this.billingSameAsShipping.set(draft.billingSameAsShipping);

      if (draft.card) {
        // Only safe metadata is ever restored (never full number or CVV)
        this.cardForm.patchValue({
          nameOnCard: draft.card.nameOnCard,
          expiry: draft.card.expiry,
          saveCard: draft.card.saveCard,
        });
      }
      if (draft.upi) {
        this.upiForm.patchValue({ upiId: draft.upi.upiId });
        if (draft.upi.verified) this.upiVerifyState.set('verified');
      }
      if (draft.cod) {
        this.codForm.patchValue({
          instructions: draft.cod.instructions ?? '',
          confirmed: draft.cod.confirmed,
        });
      }
      if (draft.billingAddress) {
        this.billingForm.patchValue({
          ...draft.billingAddress,
          addressLine2: draft.billingAddress.addressLine2 ?? '',
        });
      }
    }
  }

  ngOnDestroy(): void {
    this.stopQrTimer();
  }

  selectMethod(method: PaymentMethod): void {
    if (method === 'cod' && !this.checkout.isCodAllowed()) return;
    this.selectedMethod.set(method);
    if (method !== 'upi') this.stopQrTimer();
  }

  toggleBillingSame(checked: boolean): void {
    this.billingSameAsShipping.set(checked);
  }

  formatCardNumber(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    input.value = formatted;
    this.cardForm.controls.cardNumber.setValue(formatted);
  }

  formatExpiry(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').slice(0, 4);
    const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    input.value = formatted;
    this.cardForm.controls.expiry.setValue(formatted);
  }

  // ---- UPI Verification & QR Timer ----
  onUpiInputChange(): void {
    if (this.upiVerifyState() !== 'idle') {
      this.upiVerifyState.set('idle');
    }
  }

  verifyUpi(): void {
    if (this.upiForm.controls.upiId.invalid) {
      this.upiForm.controls.upiId.markAsTouched();
      this.upiVerifyState.set('invalid');
      return;
    }
    this.upiVerifyState.set('loading');
    setTimeout(() => {
      const id = this.upiForm.controls.upiId.value.trim().toLowerCase();
      this.upiVerifyState.set(id.includes('invalid') ? 'invalid' : 'verified');
    }, 800);
  }

  toggleQr(): void {
    const next = !this.showQr();
    this.showQr.set(next);
    if (next) {
      this.startQrTimer();
    } else {
      this.stopQrTimer();
    }
  }

  regenerateQr(): void {
    this.startQrTimer();
  }

  private startQrTimer(): void {
    this.stopQrTimer();
    this.qrSecondsLeft.set(300);
    this.qrInterval = setInterval(() => {
      this.qrSecondsLeft.update(v => {
        if (v <= 1) {
          this.stopQrTimer();
          return 0;
        }
        return v - 1;
      });
    }, 1000);
  }

  private stopQrTimer(): void {
    if (this.qrInterval) {
      clearInterval(this.qrInterval);
      this.qrInterval = null;
    }
  }

  isInvalid(ctrl: AbstractControl): boolean {
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  onContinue(): void {
    const method = this.selectedMethod();

    // Validate Billing address if unchecked
    if (!this.billingSameAsShipping() && this.billingForm.invalid) {
      this.billingForm.markAllAsTouched();
      return;
    }

    const baseDraft: PaymentDraft = {
      method,
      billingSameAsShipping: this.billingSameAsShipping(),
      billingAddress: this.billingSameAsShipping()
        ? undefined
        : {
            ...this.billingForm.getRawValue(),
            addressLine2: this.billingForm.getRawValue().addressLine2?.trim() || undefined,
          },
    };

    if (method === 'card') {
      if (this.cardForm.invalid) {
        this.cardForm.markAllAsTouched();
        return;
      }
      const raw = this.cardForm.getRawValue();
      const digits = raw.cardNumber.replace(/\D/g, '');
      // Save ONLY brand, last 4 digits, and expiry — never full number or CVV
      baseDraft.card = {
        brand: detectCardBrand(digits),
        last4: digits.slice(-4),
        expiry: raw.expiry.trim(),
        nameOnCard: raw.nameOnCard.trim(),
        saveCard: raw.saveCard,
      };
    } else if (method === 'upi') {
      if (this.upiForm.invalid || this.upiVerifyState() !== 'verified') {
        this.upiForm.markAllAsTouched();
        if (this.upiVerifyState() !== 'verified') this.upiVerifyState.set('invalid');
        return;
      }
      baseDraft.upi = {
        upiId: this.upiForm.getRawValue().upiId.trim(),
        verified: true,
      };
    } else if (method === 'cod') {
      if (!this.checkout.isCodAllowed() || this.codForm.invalid) {
        this.codForm.markAllAsTouched();
        return;
      }
      const raw = this.codForm.getRawValue();
      baseDraft.cod = {
        instructions: raw.instructions?.trim() || undefined,
        confirmed: raw.confirmed,
      };
    }

    this.checkout.savePayment(baseDraft);
  }
}
