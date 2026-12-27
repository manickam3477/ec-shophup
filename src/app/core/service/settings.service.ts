import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { userKey } from '../user-storage';
import { AuthService } from './auth.service';

export type NotificationCategory = 'orderUpdates' | 'offersAndDeals' | 'newsletter';
export type NotificationChannel = 'email' | 'sms' | 'whatsapp';

export interface NotificationPrefs {
  orderUpdates: Record<NotificationChannel, boolean>;
  offersAndDeals: Record<NotificationChannel, boolean>;
  newsletter: Record<NotificationChannel, boolean>;
}

const STORAGE_KEY = 'shophub.settings.notifications.v1';

const DEFAULT_PREFS: NotificationPrefs = {
  orderUpdates: { email: true, sms: true, whatsapp: false },
  offersAndDeals: { email: true, sms: true, whatsapp: false },
  newsletter: { email: true, sms: true, whatsapp: false }
};

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
   private readonly auth = inject(AuthService);
  private readonly userId = computed(() => this.auth.user()?.id ?? null);

  private readonly _notifications = linkedSignal<string | null, NotificationPrefs>({
    source: this.userId,
    computation: id => this.loadFromStorage(id)
  });
  readonly notifications = this._notifications.asReadonly();

  private loadFromStorage(userId: string | null): NotificationPrefs {
    try {
      if (typeof localStorage === 'undefined') return DEFAULT_PREFS;
      const raw = localStorage.getItem(userKey(STORAGE_KEY, userId));
      return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) } : DEFAULT_PREFS;
    } catch { return DEFAULT_PREFS; }
  }

  private save(prefs: NotificationPrefs): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(userKey(STORAGE_KEY, this.userId()), JSON.stringify(prefs));
      }
    } catch { /* ignore quota errors */ }
  }

  updatePreference(category: NotificationCategory, channel: NotificationChannel, enabled: boolean): void {
    this._notifications.update(current => {
      const updated: NotificationPrefs = {
        ...current,
        [category]: { ...current[category], [channel]: enabled }
      };
      this.save(updated);
      return updated;
    });
  }

  reset(): void {
    this._notifications.set(DEFAULT_PREFS);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(userKey(STORAGE_KEY, this.userId()));
      }
    } catch { /* ignore */ }
  }
}