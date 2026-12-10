// Firestore free (Spark) plan: 50,000 document reads a day. These tests pin how many reads the
// catalogue paths cost, so a change that quietly brings back whole-catalogue reads fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../src/data/products';
import { HAMPER_BOX_SEEDS } from '../src/lib/hamperBoxSchema';
import { quoteOrderForCustomer } from '../src/lib/orderQuote';
import {
  CATALOG_CACHE_MS, CATALOG_MAX_AGE_MS, invalidateCatalogCache, loadAuthoritativeCatalog, loadCatalogForItems, markCatalogChanged,
} from '../src/lib/catalogStore';

function countingDatabase() {
  const records = new Map<string, any>([
    ...PRODUCTS.map(product => [`products/${product.id}`, structuredClone(product)] as const),
    ...HAMPER_BOX_SEEDS.map(box => [`hamperBoxes/${box.id}`, { schemaVersion: 1, boxId: box.id, revision: 0, price: box.price, active: true }] as const),
  ]);
  const counter = { reads: 0, writes: 0 };
  const snapshot = (reference: any) => ({ id: reference.id, ref: reference,
    exists: records.has(reference.path), data: () => structuredClone(records.get(reference.path)) });
  const reference = (path: string): any => ({ path, id: path.split('/').at(-1),
    get: async () => { counter.reads += 1; return snapshot(reference(path)); },
    set: async (value: any, options?: { merge?: boolean }) => {
      counter.writes += 1;
      records.set(path, options?.merge ? { ...(records.get(path) || {}), ...value } : value);
    },
    collection: (name: string) => collection(`${path}/${name}`) });
  const collection = (path: string): any => ({
    doc: (id: string) => reference(`${path}/${id}`),
    get: async () => {
      const docs = [...records.keys()].filter(key => key.startsWith(`${path}/`) && key.split('/').length === 2).map(key => snapshot(reference(key)));
      counter.reads += Math.max(docs.length, 1);
      return { docs, empty: docs.length === 0 };
    },
    where: () => ({ limit: () => ({ get: async () => ({ empty: true, docs: [] }) }) }),
  });
  const db = { collection, getAll: async (...references: any[]) => { counter.reads += references.length; return references.map(snapshot); } } as any;
  return { db, records, counter };
}

const cart = { city: 'Lahore', shippingMethodId: 'standard', items: [{ id: 'pista', selectedWeight: '500g', quantity: 1, price: 1 }] };

test('a checkout quote reads only the cart products, not the whole catalogue', async () => {
  const { db, counter } = countingDatabase();
  const quote = await quoteOrderForCustomer(db, cart);
  assert.equal(quote.totals.subtotal, 2500);
  assert.ok(counter.reads <= 5, `one-item quote read ${counter.reads} documents`);
  assert.ok(PRODUCTS.length > 50, 'sanity: the catalogue is large');
});

test('coupon and quote prices still come fresh from the database', async () => {
  const { db, records } = countingDatabase();
  records.get('products/pista')!.prices['500g'] = 2800;
  const snapshot = await loadCatalogForItems(db, cart.items);
  assert.equal(snapshot.products.find(product => product.id === 'pista')?.prices['500g'], 2800);
});

test('public catalogue: cache, then one meta read while nothing changed, full reload after an admin change', async () => {
  invalidateCatalogCache();
  const { db, counter } = countingDatabase();
  const t0 = 1_000_000;
  await loadAuthoritativeCatalog(db, { now: t0 });
  const fullLoad = counter.reads;
  assert.ok(fullLoad > 50, 'first load reads every product');

  counter.reads = 0;
  await loadAuthoritativeCatalog(db, { now: t0 + CATALOG_CACHE_MS - 1 });
  assert.equal(counter.reads, 0, 'inside the cache window: no reads');

  await loadAuthoritativeCatalog(db, { now: t0 + CATALOG_CACHE_MS + 1 });
  assert.equal(counter.reads, 1, 'after the window, unchanged catalogue costs one meta read');

  // Hours of 5-minute checks with no edits stays far under the free quota.
  counter.reads = 0;
  for (let step = 2; step <= 30; step += 1) await loadAuthoritativeCatalog(db, { now: t0 + step * (CATALOG_CACHE_MS + 1) });
  assert.ok(counter.reads <= 30, `2.5 hours of checks read ${counter.reads} documents`);

  await markCatalogChanged(db);
  counter.reads = 0;
  await loadAuthoritativeCatalog(db, { now: t0 + 31 * (CATALOG_CACHE_MS + 1) });
  assert.ok(counter.reads > 50, 'an admin change reloads the catalogue');
});

test('edits made outside this server still show within the 3-hour max age', async () => {
  invalidateCatalogCache();
  const { db, records, counter } = countingDatabase();
  const t0 = 5_000_000;
  await loadAuthoritativeCatalog(db, { now: t0 });
  records.get('products/pista')!.prices['500g'] = 3100; // e.g. a script or the Firebase console
  const cached = await loadAuthoritativeCatalog(db, { now: t0 + CATALOG_CACHE_MS + 1 });
  assert.equal(cached.products.find(product => product.id === 'pista')?.prices['500g'], 2500);
  counter.reads = 0;
  const fresh = await loadAuthoritativeCatalog(db, { now: t0 + CATALOG_MAX_AGE_MS + 1 });
  assert.equal(fresh.products.find(product => product.id === 'pista')?.prices['500g'], 3100);
  assert.ok(counter.reads > 50);
  invalidateCatalogCache();
});

test('public settings reads are cached per instance, cleared by admin writes, and survive a failed read', async () => {
  const { cachedPublicRead, clearPublicReadCache } = await import('../src/lib/publicReadCache');
  clearPublicReadCache();
  const db = {} as any;
  let loads = 0;
  const load = async () => { loads += 1; return { value: loads }; };
  const t0 = 9_000_000;
  assert.deepEqual(await cachedPublicRead(db, 'k', 60_000, load, t0), { value: 1 });
  assert.deepEqual(await cachedPublicRead(db, 'k', 60_000, load, t0 + 59_999), { value: 1 });
  assert.equal(loads, 1, 'one read per TTL');
  const stale = await cachedPublicRead(db, 'k', 60_000, async () => { throw new Error('quota'); }, t0 + 120_000);
  assert.deepEqual(stale, { value: 1 }, 'a failed read serves the last good value');
  clearPublicReadCache('k');
  assert.deepEqual(await cachedPublicRead(db, 'k', 60_000, load, t0 + 121_000), { value: 2 });
  await assert.rejects(() => cachedPublicRead(db, 'missing', 60_000, async () => { throw new Error('down'); }, t0));
  clearPublicReadCache();
});
