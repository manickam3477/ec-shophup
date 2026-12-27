import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { userKey } from '../user-storage';
import { AuthService } from './auth.service';

export type AddressLabelType = 'Home' | 'Office' | 'Other';

export interface Address {
  id: string;
  label: AddressLabelType;
  customLabel?: string; // used when label === 'Other'
  fullName: string;
  phone: string;        // 10 digits (displayed with +91)
  addressLine1: string; // House no., street
  addressLine2?: string;// Flat, area (optional)
  landmark?: string;    // optional
  city: string;
  state: string;
  postalCode: string;   // 6-digit PIN
  isDefault: boolean;
}

const STORAGE_KEY = 'shophub.addresses.v1';

@Injectable({
  providedIn: 'root',
})
export class AddressService {
 private readonly auth = inject(AuthService);
  private readonly userId = computed(() => this.auth.user()?.id ?? null);

  private readonly _addresses = linkedSignal<string | null, Address[]>({
    source: this.userId,
    computation: id => this.loadFromStorage(id)
  });

  readonly addresses = this._addresses.asReadonly();
  readonly count = computed(() => this._addresses().length);
  readonly defaultAddress = computed(() =>
    this._addresses().find(a => a.isDefault) ?? this._addresses()[0] ?? null
  );

  private loadFromStorage(userId: string | null): Address[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(userKey(STORAGE_KEY, userId));
      return raw ? (JSON.parse(raw) as Address[]) : [];
    } catch { return []; }
  }

  private save(list: Address[]): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(userKey(STORAGE_KEY, this.userId()), JSON.stringify(list));
      }
    } catch { /* ignore quota errors */ }
  }

  add(input: Omit<Address, 'id'>): Address {
    const isFirst = this._addresses().length === 0;
    const makeDefault = input.isDefault || isFirst;

    const created: Address = {
      ...input,
      id: `addr_${Date.now()}`,
      isDefault: makeDefault,
    };

    this._addresses.update(list => {
      const updated = makeDefault
        ? [created, ...list.map(a => ({ ...a, isDefault: false }))]
        : [...list, created];
      this.save(updated);
      return updated;
    });

    return created;
  }

  update(id: string, input: Omit<Address, 'id'>): void {
    this._addresses.update(list => {
      const updated = list.map(a => {
        if (a.id === id) {
          return { ...input, id };
        }
        return input.isDefault ? { ...a, isDefault: false } : a;
      });
      this.save(updated);
      return updated;
    });
  }

  setDefault(id: string): void {
    this._addresses.update(list => {
      const updated = list.map(a => ({ ...a, isDefault: a.id === id }));
      this.save(updated);
      return updated;
    });
  }

  remove(id: string): Address | undefined {
    const target = this._addresses().find(a => a.id === id);
    if (!target) return undefined;

    this._addresses.update(list => {
      let updated = list.filter(a => a.id !== id);
      if (target.isDefault && updated.length > 0 && !updated.some(a => a.isDefault)) {
        updated = updated.map((a, idx) => ({ ...a, isDefault: idx === 0 }));
      }
      this.save(updated);
      return updated;
    });

    return target;
  }

  restoreAt(address: Address, index: number): void {
    this._addresses.update(list => {
      if (list.some(a => a.id === address.id)) return list;
      const copy = [...list];
      if (address.isDefault) {
        for (let i = 0; i < copy.length; i++) {
          copy[i] = { ...copy[i], isDefault: false };
        }
      }
      copy.splice(Math.min(index, copy.length), 0, address);
      this.save(copy);
      return copy;
    });
  }
}