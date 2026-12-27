
import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DividerModule } from 'primeng/divider';
import { IconFieldModule } from 'primeng/iconfield';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { AuthShell } from '../auth-shell/auth-shell';
import { AuthService } from '../../../core/service/auth.service';
import { AppMessageService } from '../../../core/service/app-message-service';
import { CartService } from '../../../core/service/cart.service';
import { EMAIL_PATTERN, indianMobile, matchFields, passwordRules } from '../../../core/auth/auth.validators';

import { safeReturnUrl } from '../../../core/redirect';
import { focusFirstInvalid } from '../../../core/form.utils';

type Field = 'name' | 'email' | 'phone' | 'password' | 'confirm' | 'terms';

@Component({
  selector: 'app-register',
  imports: [  ReactiveFormsModule, RouterLink,
    ButtonModule, CheckboxModule, DividerModule, IconFieldModule, InputGroupModule, InputGroupAddonModule,
    InputIconModule, InputTextModule, PasswordModule,
    AuthShell],
  templateUrl: './register.html',
  styleUrl: '../auth-form.scss',
})
export class Register {
   private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(AppMessageService);
  private readonly formEl = viewChild<ElementRef<HTMLFormElement>>('formEl');

  readonly loading = signal(false);
  readonly googleLoading = signal(false);
  readonly formError = signal<string | null>(null);
  readonly emailTaken = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]],
      phone: ['', [Validators.required, indianMobile]],
      password: ['', [Validators.required, passwordRules]],
      confirm: ['', Validators.required],
      terms: [false, Validators.requiredTrue]
    },
    { validators: matchFields('password', 'confirm') }
  );

  msg(field: Field): string | null {
    const c = this.form.controls[field];
    if (!(c.touched && (c.invalid || (field === 'confirm' && this.form.hasError('mismatch'))))) return null;

    if (field === 'confirm') {
      if (c.hasError('required')) return 'Confirm your password.';
      return this.form.hasError('mismatch') ? 'Passwords do not match.' : null;
    }
    const texts: Record<Exclude<Field, 'confirm'>, [string, string]> = {
      name:     ['Enter your full name.', 'Your name is too short.'],
      email:    ['Enter your email address.', 'Enter a valid email address.'],
      phone:    ['Enter your mobile number.', 'Enter a valid 10-digit mobile number.'],
      password: ['Create a password.', 'Use at least 8 characters with a letter and a number.'],
      terms:    ['Please accept the Terms of Service and Privacy Policy.', '']
    };
    const [required, other] = texts[field];
    return c.hasError('required') ? required : other;
  }

  onPhoneInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const digits = el.value.replace(/\D/g, '').slice(0, 10);
    if (digits !== el.value) {
      el.value = digits;
      this.form.controls.phone.setValue(digits);
    }
  }

  async submit(): Promise<void> {
    this.formError.set(null);
    this.emailTaken.set(false);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(this.formEl()?.nativeElement);
      return;
    }
    this.loading.set(true);
    const { name, email, phone, password } = this.form.getRawValue();
    const result = await this.auth.register({ name, email, phone, password });
    this.loading.set(false);

    if (!result.ok) {
      this.formError.set(result.message);
      this.emailTaken.set(result.code === 'email-taken');
      return;
    }
    this.toast.add({
      severity: 'success',
      summary: `Welcome to ShopHub, ${result.user.name.split(' ')[0]}!`,
      detail: 'Your account is ready.',
      life: 3500
    });
    this.router.navigateByUrl(this.nextUrl());
  }

  async google(): Promise<void> {
    this.googleLoading.set(true);
    const user = await this.auth.loginWithGoogle();
    this.googleLoading.set(false);
    this.toast.add({ severity: 'info', summary: 'Mock Google sign-in', detail: `Signed in as ${user.name}.`, life: 3500 });
    this.router.navigateByUrl(this.nextUrl());
  }

  /** came from Proceed to Checkout -> back there; items in the cart -> Checkout; otherwise Home */
  private nextUrl(): string {
    return safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'))
      ?? (this.cart.count() > 0 ? '/checkout' : '/');
  }
}
