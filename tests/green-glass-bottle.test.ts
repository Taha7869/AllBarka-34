import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_ADDONS_CATALOG,
  PREMIUM_GLASS_BOTTLE_ADDON_ID,
  SYSTEM_ADDONS,
  addonReceiptLines,
  validateAddonsCatalog,
  type AddonDefinition,
} from '../src/lib/addonsCatalog';
import { validateAndPriceOrder } from '../src/lib/orderValidation';

const bottle = SYSTEM_ADDONS.find(addon => addon.id === PREMIUM_GLASS_BOTTLE_ADDON_ID)!;
const on: AddonDefinition[] = [{ ...bottle, active: true }];
const order = (items: Array<{ productId: string; selectedWeight: string; quantity: number }>, addons: AddonDefinition[], select = true) =>
  validateAndPriceOrder({
    items: items.map(item => ({ ...item, price: 1 })),
    city: 'Lahore',
    shippingMethodId: 'standard',
    selectedAddons: select ? [{ id: PREMIUM_GLASS_BOTTLE_ADDON_ID, price: 1, totalPrice: 1 }] : [],
    addonsCatalog: addons,
  });

test('green glass bottle ships OFF: oils only, Rs. 1,000 per bottle, EN/UR/AR', () => {
  assert.equal(bottle.active, false);
  assert.equal(bottle.price, 1000);
  assert.equal(bottle.pricingMode, 'per_item');
  assert.deepEqual(bottle.categories, ['oils']);
  assert.ok(bottle.name_ur && bottle.name_ar);
  assert.ok(DEFAULT_ADDONS_CATALOG.addons.some(addon => addon.id === bottle.id));
});

test('a saved catalogue without the bottle gets it appended inactive; a saved ON state is kept', () => {
  const saved = validateAddonsCatalog({ revision: 4, addons: [] });
  assert.equal(saved.addons.find(addon => addon.id === bottle.id)?.active, false);
  const kept = validateAddonsCatalog({ revision: 5, addons: [{ ...bottle, active: true, price: 1200 }] });
  assert.equal(kept.addons.filter(addon => addon.id === bottle.id).length, 1);
  assert.equal(kept.addons[0].active, true);
  assert.equal(kept.addons[0].price, 1200);
});

test('while OFF, the server refuses the bottle even if a client sends it', () => {
  assert.throws(() => order([{ productId: 'oil-coconut', selectedWeight: '100ml', quantity: 1 }], [bottle]), (error: any) => error.code === 'INVALID_ADDON');
});

test('when ON: +Rs. 1,000 per oil bottle, client prices ignored, receipt + totals correct', () => {
  const result = order([
    { productId: 'oil-coconut', selectedWeight: '250ml', quantity: 1 },
    { productId: 'oil-castor', selectedWeight: '100ml', quantity: 2 },
    { productId: 'badam', selectedWeight: '250g', quantity: 1 },
  ], on);
  assert.equal(result.addons?.[0].quantity, 3); // 3 oil bottles; almonds do not count
  assert.equal(result.addons?.[0].totalPrice, 3000);
  assert.equal(result.summary.addonsFee, 3000);
  assert.equal(result.summary.total, result.summary.discountedSubtotal + result.summary.shipping + result.summary.giftWrapFee + 3000);
  assert.deepEqual(addonReceiptLines(result.addons), ['• Add-on: Premium Green Glass Bottle (× 3) — Rs. 3,000']);
});

test('the bottle is refused for a bag with no oils', () => {
  assert.throws(() => order([{ productId: 'badam', selectedWeight: '250g', quantity: 1 }], on), (error: any) => error.code === 'ADDON_ITEM_MISMATCH');
});

test('the bottle fee never counts toward the free-delivery threshold (product subtotal only)', () => {
  const items = [{ productId: 'oil-coconut', selectedWeight: '100ml', quantity: 1 }];
  const withBottle = order(items, on);
  const without = order(items, on, false);
  assert.equal(withBottle.summary.subtotal, without.summary.subtotal);
  assert.equal(withBottle.summary.shipping, without.summary.shipping);
  assert.ok(withBottle.summary.shipping > 0, 'Rs. 700 of oil + Rs. 1,000 bottle is still below the free-delivery threshold');
});
