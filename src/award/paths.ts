/**
 * The award redesign is built on a hidden, noindex preview route first (owner decision, 5 Dec 2026).
 * When the owner approves, AWARD_BASE becomes '' and the same pages serve the live routes.
 */
export const AWARD_BASE = '/preview/award';

export function ap(path = '/'): string {
  if (!path || path === '/') return AWARD_BASE || '/';
  return `${AWARD_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function isAwardPath(pathname: string): boolean {
  return pathname === AWARD_BASE || pathname.startsWith(`${AWARD_BASE}/`);
}
