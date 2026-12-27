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
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ProfileUpdatePayload) : null;
    } catch {
      return null;
    }
  }

  /**
   * Future Spring Boot swap:
   * return firstValueFrom(this.http.put<User>('/api/v1/users/me', {
   *   name: payload.fullName,
   *   phone: payload.mobile,
   *   dateOfBirth: payload.dateOfBirth,
   * }));
   */
  async updateProfile(payload: ProfileUpdatePayload): Promise<User | null> {
    await new Promise(resolve => setTimeout(resolve, 450));

    const current = this.auth.user();
    if (!current) return null;

    const updated: User = {
      ...current,
      name: payload.fullName,
      phone: payload.mobile,
      dateOfBirth: payload.dateOfBirth || undefined,
      avatarUrl: payload.avatarUrl ?? undefined,
    };

    // Sync with AuthService signal so the header updates immediately
    if (typeof (this.auth as { updateUser?: (u: User) => void }).updateUser === 'function') {
      (this.auth as { updateUser: (u: User) => void }).updateUser(updated);
    }

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch {
      /* ignore storage quota errors */
    }

    return updated;
  }
}