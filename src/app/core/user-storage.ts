/** Per-user storage key, e.g. shophub.wishlist.v1.u1abc */
export function userKey(base: string, userId: string | null | undefined): string {
  return `${base}.${userId ?? 'guest'}`;
}