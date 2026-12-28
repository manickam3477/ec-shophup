import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DividerModule } from 'primeng/divider';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { EMAIL_PATTERN } from '../../../core/auth/auth.validators';
import { AuthShell } from '../auth-shell/auth-shell';
import { AuthService, DEMO_ACCOUNT } from '../../../core/service/auth.service';
import { AppMessageService } from '../../../core/service/app-message-service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { safeReturnUrl } from '../../../core/redirect';
import { focusFirstInvalid } from '../../../core/form.utils';
import { User } from '../../../core/auth/auth.models';



@Component({
  selector: 'app-login',
  imports: [ ReactiveFormsModule, RouterLink,
    ButtonModule, CheckboxModule, DividerModule, IconFieldModule, InputIconModule, InputTextModule, PasswordModule,
    AuthShell],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {

   private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(AppMessageService);
  private readonly formEl = viewChild<ElementRef<HTMLFormElement>>('formEl');

  readonly demo = DEMO_ACCOUNT;
  readonly loading = signal(false);
  readonly googleLoading = signal(false);
  readonly formError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]],
    password: ['', Validators.required],
    remember: [true]
  });

  msg(field: 'email' | 'password'): string | null {
    const c = this.form.controls[field];
    if (!(c.touched && c.invalid)) return null;
    if (c.hasError('required')) return field === 'email' ? 'Enter your email address.' : 'Enter your password.';
    return 'Enter a valid email address.';
  }

  async submit(): Promise<void> {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(this.formEl()?.nativeElement);
      return;
    }
    this.loading.set(true);
    const { email, password, remember } = this.form.getRawValue();
    const result = await this.auth.login(email, password, remember);
    this.loading.set(false);

    if (!result.ok) {
      this.formError.set(result.message);
      return;
    }
    this.finish(result.user);
  }

  async google(): Promise<void> {
    this.googleLoading.set(true);
    const user = await this.auth.loginWithGoogle();
    this.googleLoading.set(false);
    this.toast.add({ severity: 'info', summary: 'Mock Google sign-in', detail: 'Signed in with a demo account.', life: 3500 });
    this.finish(user);
  }

private finish(user: User): void {
  this.toast.add({ severity: 'success', summary: `Welcome back, ${user.name.split(' ')[0]}!`, life: 3000 });
  const returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
  this.router.navigateByUrl(returnUrl ?? (user.role === 'admin' ? '/admin' : '/'));
}

}
