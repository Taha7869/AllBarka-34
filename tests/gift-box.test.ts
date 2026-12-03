import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import { createDurableOrder } from '../src/lib/orderDatabase';
import { validateAndPriceOrder, ValidationError } from '../src/lib/orderValidation';
import { giftBoxCandidates, giftBoxDiscountFor, pickGiftBoxDeals, boxPriceFor } from '../src/lib/giftBox';
import { verifyGiftBoxPass } from '../src/lib/giftBoxPass';
import { validateGiftGameSettings, validateMerchandisingSettings, validateCatalogPricing, validateCompareAtPrice, CatalogError } from '../src/lib/catalogSchema';
import { hashPayload } from '../src/lib/serverOrderService';
import { DEFAULT_GIFT_GAME, DEFAULT_MERCHANDISING } from '../src/config/merchandising';
import { eligibleGiftBoxPassId } from '../src/lib/giftBoxClient';
import { PRODUCTS } from '../src/data/products';
import { fixtureCatalogSnapshot } from './helpers/catalogFixtures';
import type { Product } from '../src/types';

const clone = <T>(value: T): T => value === undefined ? value : structuredClone(value);

/** Deliberately rejects undefined even when production enables ignoreUndefinedProperties. */
function assertNoUndefined(value: unknown, path = 'data', ancestors = new WeakSet<object>()): void {
  assert.notEqual(value, undefined, `Firestore cannot persist undefined at ${path}`);
  if (!value || typeof value !== 'object') return;
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) return;
  assert.equal(ancestors.has(value), false, `Cyclic payload at ${path}`);
  ancestors.add(value);
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index++) assertNoUndefined(value[index], `${path}[${index}]`, ancestors);
  } else {
    for (const [key, child] of Object.entries(value)) assertNoUndefined(child, `${path}.${key}`, ancestors);
  }
  ancestors.delete(value);
}

/** Atomic, serializable transactions include query reads and enforce read-before-write. */
function strictFirestore(initial: Record<string, any> = {}) {
  const records = new Map<string, any>(Object.entries(clone(initial)));
  const committedWrites: Array<{ path: string; data: any }> = [];
  let attemptedWrites = 0;
  let transactionTail: Promise<unknown> = Promise.resolve();
  const reference = (path: string): any => ({ path, id: path.split('/').at(-1),
    get: async () => snapshot(path), collection: (name: string) => collection(`${path}/${name}`) });
  const snapshot = (path: string): any => {
    if (records.has(path)) {
      return { exists: true, id: path.split('/').at(-1), ref: reference(path), data: () => clone(records.get(path)) };
    }
    const fixture = fixtureCatalogSnapshot(path);
    if (fixture.exists) return { ...fixture, id: path.split('/').at(-1), ref: reference(path) };
    return { exists: false, id: path.split('/').at(-1), ref: reference(path), data: () => undefined };
  };
  const collection = (path: string): any => {
    const query = (filters: Array<[string, string, unknown]> = [], count = Infinity): any => ({
      queryPath: path,
      doc: (id: string) => reference(`${path}/${id}`),
      where: (field: string, operator: string, value: unknown) => query([...filters, [field, operator, value]], count),
      limit: (limit: number) => query(filters, limit),
      get: async () => {
        const docs = [...records.entries()].filter(([key]) => key.startsWith(`${path}/`) && !key.slice(path.length + 1).includes('/'))
          .filter(([, data]) => filters.every(([field, operator, value]) => {
            assert.equal(operator, '==', 'This test only expects equality eligibility queries');
            return data[field] === value;
          })).slice(0, count).map(([key]) => snapshot(key));
        return { empty: !docs.length, size: docs.length, docs };
      },
    });
    return query();
  };
  const db: any = { doc: reference, collection,
    runTransaction(callback: (transaction: any) => Promise<any>) {
      const operation = transactionTail.then(async () => {
        const pending: Array<{ path: string; data: any; merge: boolean }> = [];
        const stage = (document: any, data: any, merge: boolean) => {
          attemptedWrites++;
          assertNoUndefined(data, document.path);
          pending.push({ path: document.path, data: clone(data), merge });
        };
        const result = await callback({
          get: async (document: any) => {
            assert.equal(pending.length, 0, 'All Firestore reads must precede writes');
            return document.queryPath ? document.get() : snapshot(document.path);
          },
          set: (document: any, data: any, options?: { merge?: boolean }) => stage(document, data, options?.merge === true),
          update: (document: any, data: any) => { assert.ok(records.has(document.path)); stage(document, data, true); },
        });
        for (const write of pending) {
          const saved = write.merge ? { ...records.get(write.path), ...write.data } : write.data;
          assertNoUndefined(saved, write.path);
          records.set(write.path, saved); committedWrites.push({ path: write.path, data: write.data });
        }
        return result;
      });
      transactionTail = operation.then(() => undefined, () => undefined);
      return operation;
    },
  };
  return { db, records, committedWrites, get attemptedWrites() { return attemptedWrites; } };
}


const PASS_ID = 'a'.repeat(32);
const activePass = (overrides: Record<string, unknown> = {}) => ({
  passId: PASS_ID, status: 'ACTIVE', picks: [{ productId: 'pista', variantLabel: '250g' }], percent: 10, maxDiscount: 300,
  budget: 2000, createdAtMs: Date.now() - 1000, expiresAtMs: Date.now() + 3600_000, uid: null, ...overrides,
});
const payload = (overrides: Record<string, unknown> = {}) => ({
  name: 'Gift Box Tester', phone: '03001234567', address: 'House 10, Test Street', city: 'Lahore',
  paymentMethod: 'cod', shippingMethodId: 'standard', items: [{ productId: 'pista', selectedWeight: '250g', quantity: 2, price: 1 }],
  giftBoxPassId: PASS_ID, ...overrides,
});
const product = (id: string, extra: Partial<Product> = {}): Product => ({
  id, name_en: id, category: 'deals', image: null, imageName: null, prices: {}, active: true,
  variants: [{ label: '500g', price: 900 }, { label: '1kg', price: 1700 }, { label: '2kg', price: 3200 }], ...extra,
} as unknown as Product);
const game = (extra: Record<string, unknown> = {}) => ({ ...structuredClone(DEFAULT_GIFT_GAME), ...extra });

test('candidates use the largest size inside the budget and skip unsellable products', () => {
  const products = [
    product('fits'),
    product('inactive', { active: false }),
    product('quote', { quoteOnly: true }),
    product('too-dear', { variants: [{ label: '1kg', price: 5000 }] } as any),
    product('not-a-deal', { category: 'dry-fruits' }),
  ];
  const picks = giftBoxCandidates(products, game() as any, 2000);
  assert.deepEqual(picks.map(pick => [pick.productId, pick.variantLabel, pick.price]), [['fits', '1kg', 1700]]);
  const curated = giftBoxCandidates(products, game({ dealProductIds: ['not-a-deal', 'inactive'] }) as any, 1000);
  assert.deepEqual(curated.map(pick => pick.productId), ['not-a-deal'], 'admin list is used as-is but still skips inactive');
});

test('compare-at price travels with the pick only when above the selling price', () => {
  const [pick] = giftBoxCandidates([product('deal', { variants: [{ label: '1kg', price: 1700, compareAtPrice: 2000 }] } as any)], game() as any, 2000);
  assert.equal(pick.compareAtPrice, 2000);
  const [plain] = giftBoxCandidates([product('deal', { variants: [{ label: '1kg', price: 1700, compareAtPrice: 1700 }] } as any)], game() as any, 2000);
  assert.equal(plain.compareAtPrice, undefined);
});

test('picks are distinct and limited to the requested count', () => {
  const candidates = giftBoxCandidates(['a', 'b', 'c', 'd'].map(id => product(id)), game() as any, 3000);
  const picks = pickGiftBoxDeals(candidates, 2, () => 0.42);
  assert.equal(picks.length, 2);
  assert.notEqual(picks[0].productId, picks[1].productId);
  assert.equal(pickGiftBoxDeals(candidates, 9).length, 4);
});

test('box discount covers one unit of each revealed deal, matching size only, with a cap', () => {
  const pass = { passId: PASS_ID, picks: [{ productId: 'a', variantLabel: '1kg' }, { productId: 'b', variantLabel: '500g' }], percent: 10, maxDiscount: 0 };
  const items = [
    { productId: 'a', selectedWeight: '1kg', price: 1700, quantity: 5 },
    { productId: 'b', selectedWeight: '1kg', price: 1700, quantity: 1 },
  ];
  assert.equal(giftBoxDiscountFor(items, pass), 1700 - boxPriceFor(1700, 10));
  assert.equal(giftBoxDiscountFor(items, { ...pass, maxDiscount: 100 }), 100);
  assert.equal(giftBoxDiscountFor(items, null), 0);
});

test('priced order applies the pass before shipping and refuses promo codes and wholesale', () => {
  const pass = { passId: PASS_ID, picks: [{ productId: 'pista', variantLabel: '250g' }], percent: 10, maxDiscount: 300 };
  const base = { items: [{ productId: 'pista', selectedWeight: '250g', quantity: 2 }], shippingMethodId: 'standard', city: 'Lahore' };
  const plain = validateAndPriceOrder(base);
  const priced = validateAndPriceOrder({ ...base, giftBoxPass: pass });
  const unit = plain.items[0].price;
  assert.equal(priced.summary.giftBoxDiscount, unit - boxPriceFor(unit, 10));
  assert.equal(priced.summary.discount, priced.summary.giftBoxDiscount);
  assert.equal(priced.summary.total, plain.summary.total - priced.summary.giftBoxDiscount!);
  assert.throws(() => validateAndPriceOrder({ ...base, giftBoxPass: pass, discountCode: 'ALLBARKA10' }),
    (error: any) => error instanceof ValidationError && error.code === 'GIFT_BOX_NOT_COMBINABLE');
  assert.throws(() => validateAndPriceOrder({ ...base, giftBoxPass: pass, isWholesale: true }),
    (error: any) => error instanceof ValidationError && error.code === 'GIFT_BOX_NOT_COMBINABLE');
});

test('pass verification rejects used, expired and other-account passes', () => {
  assert.equal(verifyGiftBoxPass(activePass()).percent, 10);
  for (const [data, code] of [
    [undefined, 'GIFT_BOX_NOT_FOUND'],
    [activePass({ status: 'USED' }), 'GIFT_BOX_USED'],
    [activePass({ expiresAtMs: Date.now() - 1 }), 'GIFT_BOX_EXPIRED'],
    [activePass({ uid: 'someone' }), 'GIFT_BOX_OWNER_MISMATCH'],
  ] as const) {
    assert.throws(() => verifyGiftBoxPass(data), (error: any) => error.code === code);
  }
  assert.equal(verifyGiftBoxPass(activePass({ uid: 'me' }), Date.now(), 'me').passId, PASS_ID);
});

test('durable checkout spends the pass once, inside the order transaction', async () => {
  const store = strictFirestore({ [`giftBoxPasses/${PASS_ID}`]: activePass() });
  const result = await createDurableOrder({ db: store.db, payload: payload(), uid: null, idempotencyKey: crypto.randomUUID() });
  const order = store.records.get(`orders/${result.orderId}`);
  assert.ok(order.giftBoxDiscount > 0);
  assert.equal(order.giftBoxPassId, PASS_ID);
  assert.equal(result.totals.discount, order.giftBoxDiscount);
  const pass = store.records.get(`giftBoxPasses/${PASS_ID}`);
  assert.equal(pass.status, 'USED');
  assert.equal(pass.orderId, result.orderId);
  await assert.rejects(
    createDurableOrder({ db: store.db, payload: payload(), uid: null, idempotencyKey: crypto.randomUUID() }),
    (error: any) => error instanceof ValidationError && error.code === 'GIFT_BOX_USED',
  );
});

test('a pass that matches nothing in the bag is not spent', async () => {
  const store = strictFirestore({ [`giftBoxPasses/${PASS_ID}`]: activePass({ picks: [{ productId: 'badam', variantLabel: '250g' }] }) });
  const result = await createDurableOrder({ db: store.db, payload: payload(), uid: null, idempotencyKey: crypto.randomUUID() });
  assert.equal(store.records.get(`orders/${result.orderId}`).giftBoxDiscount, 0);
  assert.equal(store.records.get(`giftBoxPasses/${PASS_ID}`).status, 'ACTIVE');
});

test('pass with a patron reward or a malformed ID is refused before any write', async () => {
  const store = strictFirestore({ [`giftBoxPasses/${PASS_ID}`]: activePass() });
  await assert.rejects(createDurableOrder({ db: store.db, payload: payload({ rewardId: 'reward-1' }), uid: 'patron', idempotencyKey: crypto.randomUUID() }),
    (error: any) => error.code === 'GIFT_BOX_NOT_COMBINABLE');
  await assert.rejects(createDurableOrder({ db: store.db, payload: payload({ giftBoxPassId: '../coupons/X' }), uid: null, idempotencyKey: crypto.randomUUID() }),
    (error: any) => error.code === 'GIFT_BOX_INVALID');
  assert.equal(store.attemptedWrites, 0);
});

test('idempotency hash is unchanged for orders without a pass', () => {
  const { giftBoxPassId: _omit, ...withoutPass } = payload();
  assert.notEqual(hashPayload(payload()), hashPayload(withoutPass));
  assert.equal(hashPayload(withoutPass), hashPayload({ ...withoutPass, giftBoxPassId: null }));
});

test('gift game settings default safely and reject unsafe admin input', () => {
  assert.deepEqual(validateGiftGameSettings(undefined), DEFAULT_GIFT_GAME);
  assert.deepEqual(validateMerchandisingSettings({ ...DEFAULT_MERCHANDISING, giftGame: undefined }).giftGame, DEFAULT_GIFT_GAME);
  assert.deepEqual(validateGiftGameSettings({ budgets: [3000, 1500] }).budgets, [1500, 3000]);
  const reject = (value: unknown, code: string) => assert.throws(() => validateGiftGameSettings(value), (error: any) => error instanceof CatalogError && error.code === code);
  reject({ budgets: [] }, 'INVALID_GIFT_GAME_BUDGETS');
  reject({ budgets: [50] }, 'INVALID_GIFT_GAME_BUDGETS');
  reject({ budgets: [1000, 1000] }, 'INVALID_GIFT_GAME_BUDGETS');
  reject({ boxDiscount: { enabled: true, percent: 80 } }, 'INVALID_GIFT_GAME_DISCOUNT');
  reject({ upsell: { voucherCode: 'MADEUP' } }, 'INVALID_GIFT_GAME_VOUCHER');
  reject({ upsell: { voucherCode: 'CANCER' } }, 'INVALID_GIFT_GAME_VOUCHER');
  assert.equal(validateGiftGameSettings({ upsell: { voucherCode: 'friend' } }).upsell.voucherCode, 'FRIEND');
});

test('showcase tabs keep Arabic labels and only internal links', () => {
  const tab = { id: 'winter', label_en: 'Winter', label_ur: 'سرما', label_ar: 'الشتاء', destination: '/shop/dry-fruits', visible: true, productIds: ['pista'] };
  const saved = validateMerchandisingSettings({ ...DEFAULT_MERCHANDISING, showcaseTabs: [tab] }).showcaseTabs[0];
  assert.equal(saved.label_ar, 'الشتاء');
  assert.equal(saved.destination, '/shop/dry-fruits');
  assert.throws(() => validateMerchandisingSettings({ ...DEFAULT_MERCHANDISING, showcaseTabs: [{ ...tab, destination: 'https://evil.example' }] }));
});

test('original price must be above the selling price', () => {
  assert.equal(validateCompareAtPrice(undefined, 1000), undefined);
  assert.equal(validateCompareAtPrice(null, 1000), null);
  assert.equal(validateCompareAtPrice(1200, 1000), 1200);
  assert.throws(() => validateCompareAtPrice(1000, 1000), (error: any) => error.code === 'INVALID_COMPARE_AT_PRICE');
  const pista = PRODUCTS.find(item => item.id === 'pista')!;
  const label = Object.keys(pista.prices)[0];
  const price = pista.prices[label];
  const pricing = validateCatalogPricing({
    schemaVersion: 1, productId: 'pista', revision: 0, active: true, quoteOnly: false,
    variants: [{ id: `portion-${encodeURIComponent(label)}`, label, price, available: true, weightGrams: null, compareAtPrice: price + 200 }],
    wholesale: 0, pricePer100g: 0, allowCustomWeight: false, minCustomWeightG: 100, maxCustomWeightG: 5000, shippingWeightG: null,
  }, pista);
  assert.equal(pricing.variants[0].compareAtPrice, price + 200);
});

test('browser only sends a pass that matches the bag and has no blockers', () => {
  const pass = { passId: PASS_ID, percent: 10, maxDiscount: 0, expiresAtMs: Date.now() + 1000, picks: [{ productId: 'pista', variantLabel: '250g' }] };
  const bag = [{ productId: 'pista', selectedWeight: '250g', quantity: 1 }];
  assert.equal(eligibleGiftBoxPassId(bag, {}, pass), PASS_ID);
  assert.equal(eligibleGiftBoxPassId(bag, { discountCode: 'FRIEND' }, pass), null);
  assert.equal(eligibleGiftBoxPassId([{ productId: 'pista', selectedWeight: '500g', quantity: 1 }], {}, pass), null);
});
