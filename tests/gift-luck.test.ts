import assert from 'node:assert/strict';
import test from 'node:test';
import { giftBoxCandidates, pickGiftBoxDeals } from '../src/lib/giftBox';
import { GIFT_GAME } from '../src/config/giftGame';
import { PRODUCTS } from '../src/data/products';
import type { Product } from '../src/types';

const product = (id: string, extra: Partial<Product> = {}): Product => ({
  id, name_en: id, category: 'deals', image: null, imageName: null, prices: {}, active: true,
  variants: [{ label: '500g', price: 900 }, { label: '1kg', price: 1700 }, { label: '2kg', price: 3200 }], ...extra,
} as unknown as Product);

test('gift box shows the largest size inside the budget and skips unsellable products', () => {
  const picks = giftBoxCandidates([
    product('fits'),
    product('inactive', { active: false }),
    product('quote', { quoteOnly: true }),
    product('not-a-deal', { category: 'dry-fruits' }),
  ], 2000);
  assert.deepEqual(picks.map(pick => [pick.productId, pick.variantLabel, pick.price]), [['fits', '1kg', 1700]]);
});

test('gift box picks are distinct and capped', () => {
  const candidates = giftBoxCandidates(['a', 'b', 'c'].map(id => product(id)), 3000);
  const picks = pickGiftBoxDeals(candidates, 2, () => 0.3);
  assert.equal(picks.length, 2);
  assert.notEqual(picks[0].productId, picks[1].productId);
});

test('every configured budget reveals at least one seeded deal at its catalogue price', () => {
  for (const budget of GIFT_GAME.budgets) {
    const picks = giftBoxCandidates(PRODUCTS, budget);
    assert.ok(picks.length > 0, `no deal fits Rs. ${budget}`);
    for (const pick of picks) {
      const source = PRODUCTS.find(item => item.id === pick.productId)!;
      const prices = [...(source.variants || []).map(v => v.price), ...Object.values(source.prices || {})];
      assert.ok(prices.includes(pick.price), 'price must come unchanged from the catalogue');
      assert.ok(pick.price <= budget);
    }
  }
});
