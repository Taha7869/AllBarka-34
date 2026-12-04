/** Pure helpers for scripts/grant-admin-by-email.ts (kept separate so they are unit-tested). */
export function normaliseAdminEmail(value: unknown): string {
  const email = String(value ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) throw new Error('VALID_EMAIL_REQUIRED');
  return email;
}

/** Adds admin rights without wiping any other custom claim the account already has. */
export function mergeAdminClaims(existing: Record<string, unknown> | undefined | null): Record<string, unknown> {
  return { ...(existing || {}), admin: true, role: 'admin' };
}
