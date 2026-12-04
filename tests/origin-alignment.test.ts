import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, NEW_PRODUCT_IDS } from '../src/data/products';
import { ORIGIN_ALIGNMENT_IDS, SAFE_ORIGIN, planOriginAlignment } from '../src/lib/originAlignment20261204';

test('every older seed product now shows the safe origin in all three languages', () => {
  const fresh = new Set(NEW_PRODUCT_IDS);
  const legacy = PRODUCTS.filter(product => !fresh.has(product.id));
  assert.equal(legacy.length, ORIGIN_ALIGNMENT_IDS.length);
  for (const product of legacy) {
    assert.equal(product.origin_en, SAFE_ORIGIN.origin_en, product.id);
    assert.equal(product.origin_ur, SAFE_ORIGIN.origin_ur, product.id);
    assert.equal(product.origin_ar, SAFE_ORIGIN.origin_ar, product.id);
  }
  assert.doesNotMatch(JSON.stringify(PRODUCTS), /Certified Organic|Rajasthan Certified|Kerala Certified|Alpine Certified/);
});

test('dry-run plan counts only live docs that store a different origin', () => {
  const live = new Map<string, Record<string, unknown> | undefined>([
    ['pista', { origin_en: 'Kerman Orchards & Balochistan Select' }],
    ['kaju', { ...SAFE_ORIGIN }],
    ['badam', { name_en: 'Almonds' }],
  ]);
  const plan = planOriginAlignment(live);
  assert.equal(plan.toUpdate, 1);
  assert.equal(plan.changes[0].id, 'pista');
  assert.equal(plan.alreadyAligned, 2);
  assert.equal(plan.missing, ORIGIN_ALIGNMENT_IDS.length - 3);
});
