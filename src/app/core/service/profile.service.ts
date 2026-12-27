import { inject, Injectable } from '@angular/core';
import { AuthService } from './auth.service';
import { User } from '../auth/auth.models';


export interface ProfileUpdatePayload {
  fullName: string;
  mobile: string;
  dateOfBirth?: string | null;
  avatarUrl?: string | null;
}

const PROFILE_STORAGE_KEY = 'shophub.profile.v1';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly auth = inject(AuthService);

  loadProfile(): ProfileUpdatePayload | null {
    const u = this.auth.user();
    return u
      ? { fullName: u.name, mobile: u.phone, dateOfBirth: u.dateOfBirth ?? null, avatarUrl: u.avatarUrl ?? null }
      : null;
  }

  /** Spring Boot later: PUT /api/v1/users/me */
  async updateProfile(payload: ProfileUpdatePayload): Promise<User | null> {
    await new Promise(resolve => setTimeout(resolve, 450));
    const current = this.auth.user();
    if (!current) return null;

    const updated: User = {
      ...current,
      name: payload.fullName,
      phone: payload.mobile,
      dateOfBirth: payload.dateOfBirth || undefined,
      avatarUrl: payload.avatarUrl ?? undefined
    };
    this.auth.updateUser(updated);
    return updated;
  }
}