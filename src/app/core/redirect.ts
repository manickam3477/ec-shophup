/** Only allow in-app paths, so a crafted ?returnUrl cannot send people to another site. */
export function safeReturnUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('://') || raw.includes('\\')) {
    return null;
  }
  return raw;
}