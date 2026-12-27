import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { AuthService } from '../../../core/service/auth.service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EMAIL_PATTERN } from '../../../core/auth/auth.validators';
import { focusFirstInvalid } from '../../../core/form.utils';
import { RouterLink } from '@angular/router';
import { AuthShell } from '../auth-shell/auth-shell';

@Component({
  selector: 'app-forgot-password',
imports: [ReactiveFormsModule, RouterLink, ButtonModule, IconFieldModule, InputIconModule, InputTextModule, AuthShell],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.scss',
})
export class ForgotPassword {
    private readonly auth = inject(AuthService);
  private readonly formEl = viewChild<ElementRef<HTMLFormElement>>('formEl');

  readonly loading = signal(false);
  readonly sentTo = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]]
  });

  msg(): string | null {
    const c = this.form.controls.email;
    if (!(c.touched && c.invalid)) return null;
    return c.hasError('required') ? 'Enter your email address.' : 'Enter a valid email address.';
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(this.formEl()?.nativeElement);
      return;
    }
    this.loading.set(true);
    const email = this.form.getRawValue().email.trim();
    await this.auth.requestPasswordReset(email);
    this.loading.set(false);
    this.sentTo.set(email);
  }
}
