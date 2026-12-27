import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, ValidationErrors, FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { PasswordModule } from 'primeng/password';
import { ToastModule } from 'primeng/toast';
import { AddressService } from '../../../core/service/address.service';
import { AuthService } from '../../../core/service/auth.service';
import { NotificationCategory, SettingsService, NotificationChannel } from '../../../core/service/settings.service';
import { WishlistService } from '../../../core/service/wishlist.service';
interface NotificationRow {
  key: NotificationCategory;
  title: string;
  description: string;
}

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const newPwd = group.get('newPassword')?.value;
  const confirmPwd = group.get('confirmPassword')?.value;
  if (!newPwd || !confirmPwd) return null;
  return newPwd === confirmPwd ? null : { mismatch: true };
}

@Component({
  selector: 'app-settings',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    CheckboxModule,
    DialogModule,
    PasswordModule,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  readonly settingsService = inject(SettingsService);
  private readonly auth = inject(AuthService);
  private readonly wishlist = inject(WishlistService);
  private readonly addresses = inject(AddressService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(MessageService);

  readonly notificationRows: NotificationRow[] = [
    {
      key: 'orderUpdates',
      title: 'Order updates',
      description: 'Shipping, delivery and returns',
    },
    {
      key: 'offersAndDeals',
      title: 'Offers and deals',
      description: 'Discounts and sale alerts',
    },
    {
      key: 'newsletter',
      title: 'Newsletter',
      description: 'Weekly picks',
    },
  ];

  readonly channels: { key: NotificationChannel; label: string }[] = [
    { key: 'email', label: 'Email' },
    { key: 'sms', label: 'SMS' },
    { key: 'whatsapp', label: 'WhatsApp' },
  ];

  // Change password form (same rules as sign up: 8+ chars, a letter and a number)
  readonly passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: [
        '',
        [
          Validators.required,
          Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/),
        ],
      ],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator }
  );

  // Delete account dialog state
  readonly deleteDialogVisible = signal(false);
  readonly deletePassword = signal('');

  onUpdatePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    // Replace with POST /api/v1/users/change-password when Spring Boot is connected
    this.passwordForm.reset();
    this.toast.add({
      severity: 'success',
      summary: 'Password updated',
      detail: 'You stay signed in on this device.',
      life: 3000,
    });
  }

  onTogglePreference(
    category: NotificationCategory,
    channel: NotificationChannel,
    checked: boolean
  ): void {
    this.settingsService.updatePreference(category, channel, checked);
    this.toast.clear('notif-toast');
    this.toast.add({
      key: 'notif-toast',
      severity: 'success',
      summary: 'Preferences saved',
      life: 1800,
    });
  }

  openDeleteDialog(): void {
    this.deletePassword.set('');
    this.deleteDialogVisible.set(true);
  }

  confirmDeleteAccount(): void {
    if (!this.deletePassword().trim()) return;

    // Clear user-scoped data from localStorage (keep orders history simulated for legal records)
    this.wishlist.clear();
    this.settingsService.reset();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('shophub.addresses.v1');
      }
    } catch {
      /* ignore */
    }

    this.deleteDialogVisible.set(false);
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
