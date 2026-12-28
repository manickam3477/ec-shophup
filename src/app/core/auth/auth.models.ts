
export type UserRole = 'customer' | 'admin';
export type UserStatus = 'active' | 'blocked';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  dateOfBirth?: string;
  avatarUrl?: string;
   role?: UserRole;          // missing = customer
  status?: UserStatus;      // missing = active
  createdAt?: string;
}
export interface StoredUser extends User { passwordHash: string; }

export interface RegisterInput { name: string; email: string; phone: string; password: string; }


export type AuthResult =
  | { ok: true; user: User }
  | { ok: false; code: 'email-taken' | 'invalid-credentials' | 'blocked'; message: string }