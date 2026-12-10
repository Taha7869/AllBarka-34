// Small server-side cache for public, non-personal Firestore reads (free Spark plan: 50k reads/day).
// Every visitor used to cost a fresh read of the same settings documents. Now each key is read at
// most once per TTL per server instance; admin writes in this process clear it at once, and a
// failed read keeps serving the last good value instead of failing the page.
import type { Firestore } from 'firebase-admin/firestore';

const entries = new Map<string, { db: Firestore | null; at: number; value: unknown }>();

export const PUBLIC_SETTINGS_CACHE_MS = 5 * 60_000;
export const PUBLIC_MEDIA_CACHE_MS = 30 * 60_000;

export async function cachedPublicRead<T>(db: Firestore | null, key: string, ttlMs: number, load: () => Promise<T>, now = Date.now()): Promise<T> {
  const hit = entries.get(key);
  if (hit && hit.db === db && now - hit.at < ttlMs) return hit.value as T;
  try {
    const value = await load();
    entries.set(key, { db, at: now, value });
    return value;
  } catch (error) {
    if (hit && hit.db === db) return hit.value as T;
    throw error;
  }
}

/** Clear one key (after an admin write), or everything (tests). */
export function clearPublicReadCache(key?: string): void {
  if (key) entries.delete(key); else entries.clear();
}
