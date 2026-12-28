import { computed, Injectable, signal } from '@angular/core';
import { AuthResult, RegisterInput, StoredUser, User } from '../auth/auth.models';

/**
 * MOCK authentication. Users live in this browser's localStorage and the
 * password is stored as a SHA-256 digest. This is for demos only and is NOT
 * secure: replace every method with an API call when a backend exists.
 */
const USERS_KEY = 'shophub.users.v1';
const SESSION_KEY = 'shophub.session.v1';

export const ADMIN_ACCOUNT = {
  name: 'Store Admin', email: 'admin@shophub.com', phone: '9000000000', password: 'Admin@123'
};

export const DEMO_ACCOUNT = {
  name: 'Demo Shopper', email: 'test@shophub.com', phone: '9876543210', password: 'Today@123'
};

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const norm = (email: string) => email.trim().toLowerCase();
const newId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

async function digest(password: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return btoa(password);           // crypto.subtle needs https or localhost
  }
}

function read<T>(storage: Storage | undefined, key: string): T | null {
  try {
    const raw = storage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch { return null; }
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {


  private readonly _user = signal<User | null>(this.restore());
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
readonly isAdmin = computed(() => this._user()?.role === 'admin');
  private readonly ready = this.seed();

  // ---- public API ---------------------------------------------------------

async register(input: RegisterInput): Promise<AuthResult> {
  await this.ready;
  await sleep(500);

  const email = norm(input.email);
  const users = this.users();
  if (users.some(u => u.email === email)) {
    return { ok: false, code: 'email-taken', message: 'This email is already registered.' };
  }
  const stored: StoredUser = {
    id: newId(), name: input.name.trim(), email, phone: input.phone,
    role: 'customer', status: 'active', createdAt: new Date().toISOString(),
    passwordHash: await digest(input.password)
  };
  this.saveUsers([...users, stored]);
  return { ok: true, user: this.startSession(stored, true) };
}

 async login(emailRaw: string, password: string, remember: boolean): Promise<AuthResult> {
  await this.ready;
  await sleep(500);

  const found = this.users().find(u => u.email === norm(emailRaw));
  const hash = await digest(password);
  if (!found || found.passwordHash !== hash) {
    return { ok: false, code: 'invalid-credentials', message: 'Incorrect email or password. Please try again.' };
  }
  if (found.status === 'blocked') {
    return { ok: false, code: 'blocked', message: 'This account has been blocked. Please contact support.' };
  }
  return { ok: true, user: this.startSession(found, remember) };
}


  /** Mock only: signs in a fixed demo "Google" account. */
  async loginWithGoogle(): Promise<User> {
    await this.ready;
    await sleep(500);
    const email = 'google.user@example.com';
    const users = this.users();
    let stored = users.find(u => u.email === email);
    if (!stored) {
      stored = { id: newId(), name: 'Google User', email, phone: '', passwordHash: '' };
      this.saveUsers([...users, stored]);
    }
    return this.startSession(stored, true);
  }

  /** Always resolves the same way, so it never reveals which emails have accounts. */
  async requestPasswordReset(_email: string): Promise<void> {
    await sleep(700);
  }

  logout(): void {
    try { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    this._user.set(null);
  }

  // ---- internals ----------------------------------------------------------

  private restore(): User | null {
    const s = typeof window === 'undefined' ? undefined : window;
    return read<User>(s?.localStorage, SESSION_KEY) ?? read<User>(s?.sessionStorage, SESSION_KEY);
  }

private startSession(stored: StoredUser, remember: boolean): User {
  const user: User = {
    id: stored.id, name: stored.name, email: stored.email, phone: stored.phone,
    dateOfBirth: stored.dateOfBirth, avatarUrl: stored.avatarUrl,
    role: stored.role ?? 'customer', status: stored.status ?? 'active', createdAt: stored.createdAt
  };
  try {
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(user));
    (remember ? sessionStorage : localStorage).removeItem(SESSION_KEY);
  } catch { /* storage blocked */ }
  this._user.set(user);
  return user;
}

  private users(): StoredUser[] {
    return read<StoredUser[]>(typeof window === 'undefined' ? undefined : window.localStorage, USERS_KEY) ?? [];
  }

  private saveUsers(users: StoredUser[]): void {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch { /* ignore */ }
  }

 private async seed(): Promise<void> {
  const users = this.users();
  const add: StoredUser[] = [];
  if (!users.some(u => u.email === DEMO_ACCOUNT.email)) {
    add.push({ id: newId(), name: DEMO_ACCOUNT.name, email: DEMO_ACCOUNT.email, phone: DEMO_ACCOUNT.phone,
      role: 'customer', status: 'active', createdAt: new Date().toISOString(),
      passwordHash: await digest(DEMO_ACCOUNT.password) });
  }
  if (!users.some(u => u.email === ADMIN_ACCOUNT.email)) {
    add.push({ id: newId(), name: ADMIN_ACCOUNT.name, email: ADMIN_ACCOUNT.email, phone: ADMIN_ACCOUNT.phone,
      role: 'admin', status: 'active', createdAt: new Date().toISOString(),
      passwordHash: await digest(ADMIN_ACCOUNT.password) });
  }
  if (add.length) this.saveUsers([...users, ...add]);
}

updateUser(user: User): void {
  this._user.set(user);
  this.saveUsers(this.users().map(u => (u.id === user.id ? { ...u, ...user } : u)));
  for (const s of [localStorage, sessionStorage]) {
    try { if (s.getItem(SESSION_KEY)) s.setItem(SESSION_KEY, JSON.stringify(user)); } catch { /* ignore */ }
  }
}
}
