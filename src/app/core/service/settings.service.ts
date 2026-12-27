import { Injectable, signal } from '@angular/core';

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
  newsletter: { email: true, sms: true, whatsapp: false },
};

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private readonly _notifications = signal<NotificationPrefs>(this.loadFromStorage());

  readonly notifications = this._notifications.asReadonly();

  private loadFromStorage(): NotificationPrefs {
    try {
      if (typeof localStorage === 'undefined') return DEFAULT_PREFS;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_PREFS;
      return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) };
    } catch {
      return DEFAULT_PREFS;
    }
  }

  private save(prefs: NotificationPrefs): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      }
    } catch {
      /* ignore quota errors */
    }
  }

  updatePreference(
    category: NotificationCategory,
    channel: NotificationChannel,
    enabled: boolean
  ): void {
    this._notifications.update(current => {
      const updated: NotificationPrefs = {
        ...current,
        [category]: {
          ...current[category],
          [channel]: enabled,
        },
      };
      this.save(updated);
      return updated;
    });
  }

  reset(): void {
    this._notifications.set(DEFAULT_PREFS);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      /* ignore */
    }
  }
}