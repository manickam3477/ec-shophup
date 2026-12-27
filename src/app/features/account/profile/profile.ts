import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../core/service/auth.service';
import { ProfileService } from '../../../core/service/profile.service';
import { CommonModule } from '@angular/common';
import { ToastModule } from 'primeng/toast';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'app-profile',
 imports: [CommonModule, ReactiveFormsModule, ToastModule],
  providers: [MessageService],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly toast = inject(MessageService);

  readonly user = this.auth.user;
  readonly isSaving = signal(false);
  readonly avatarPreview = signal<string | null>(null);
  readonly avatarDirty = signal(false);
  readonly avatarError = signal<string | null>(null);

  readonly profileForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    dateOfBirth: [''],
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
  });

  readonly initials = computed(() => {
    const name = this.profileForm.get('fullName')?.value || this.user()?.name || 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });

  readonly hasUnsavedChanges = computed(() => this.profileForm.dirty || this.avatarDirty());

  ngOnInit(): void {
    const u = this.user();
    const saved = this.profileService.loadProfile();;
const fullName = saved?.fullName ?? u?.name ?? 'Priya Sharma';
    const mobile = (saved?.mobile ?? u?.phone ?? '9876543210').replace(/\D/g, '').slice(-10);
    const dateOfBirth = saved?.dateOfBirth ?? '';

    this.profileForm.reset({
      fullName,
      dateOfBirth,
      mobile,
    });

    if (saved?.avatarUrl) {
      this.avatarPreview.set(saved.avatarUrl);
    }
  }

  private loadSavedProfile(): {
    fullName?: string;
    mobile?: string;
    dateOfBirth?: string;
    avatarUrl?: string | null;
  } | null {
    try {
      const raw = localStorage.getItem('shophub.profile.v1');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  onMobileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digitsOnly = input.value.replace(/\D/g, '').slice(0, 10);
    this.profileForm.get('mobile')?.setValue(digitsOnly, { emitEvent: true });
    input.value = digitsOnly;
  }

  onPhotoSelected(event: Event): void {
    this.avatarError.set(null);
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.avatarError.set('Please select a JPG, PNG, or WebP image.');
      input.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      this.avatarError.set('Image size must be 2 MB or less.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.avatarPreview.set(reader.result as string);
      this.avatarDirty.set(true);
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  removePhoto(): void {
    this.avatarPreview.set(null);
    this.avatarError.set(null);
    this.avatarDirty.set(true);
  }

  async onSave(): Promise<void> {
    if (this.profileForm.invalid || !this.hasUnsavedChanges() || this.isSaving()) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    try {
      const value = this.profileForm.getRawValue();
      await this.profileService.updateProfile({
        fullName: value.fullName!.trim(),
        mobile: value.mobile!,
        dateOfBirth: value.dateOfBirth || null,
        avatarUrl: this.avatarPreview(),
      });

      this.profileForm.markAsPristine();
      this.avatarDirty.set(false);

      this.toast.add({
        severity: 'success',
        summary: 'Profile updated',
        detail: 'Your personal information has been saved.',
        life: 2500,
      });
    } finally {
      this.isSaving.set(false);
    }
  }
}
