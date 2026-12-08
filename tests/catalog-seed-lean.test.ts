import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { BID_BOX_PRODUCTS, NEW_PRODUCT_IDS, PRODUCTS } from '../src/data/products';
import { DETAIL_ONLY_FIELD, leanSeedFrom } from '../src/data/catalogSeedLean';
import * as seed from '#catalog-seed';

const committed = JSON.parse(fs.readFileSync('src/data/generated/catalog-seed-lean.json', 'utf8'));

test('lean catalogue seed matches products.ts (run npm run seed:build if this fails)', () => {
  assert.deepEqual(committed, JSON.parse(JSON.stringify(leanSeedFrom(PRODUCTS, BID_BOX_PRODUCTS, NEW_PRODUCT_IDS))));
});

test('lean seed keeps everything a card, cart, price and shipping weight needs', () => {
  assert.equal(committed.products.length, PRODUCTS.length);
  for (const [index, full] of PRODUCTS.entries()) {
    const lean = committed.products[index];
    assert.equal(lean.id, full.id);
    assert.deepEqual(lean.prices, JSON.parse(JSON.stringify(full.prices)), `${full.id} prices`);
    assert.deepEqual(lean.variants ?? null, JSON.parse(JSON.stringify(full.variants ?? null)), `${full.id} variants`);
    for (const key of ['name_en', 'name_ur', 'name_ar', 'category', 'image', 'imageName', 'shippingWeights', 'recipe', 'keywords', 'desc_en']) {
      assert.deepEqual(lean[key] ?? null, JSON.parse(JSON.stringify((full as any)[key] ?? null)), `${full.id}.${key}`);
    }
    assert.equal(Object.keys(lean).some(key => DETAIL_ONLY_FIELD.test(key)), false, `${full.id} still has detail text`);
  }
});

test('Node resolves #catalog-seed to the full seed and keeps one shared live array', async () => {
  assert.equal(seed.PRODUCTS, PRODUCTS);
  assert.equal(seed.seedDetailsLoaded(), true);
  assert.equal(await seed.loadSeedDetails(), false);
  assert.ok(seed.seedProducts().some(product => typeof product.storageTips_en === 'string'));
});

test('browser main bundle uses the lean seed, and the full seed is only a background chunk', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(pkg.imports['#catalog-seed'].browser, './src/data/catalogSeed.browser.ts');
  const browser = fs.readFileSync('src/data/catalogSeed.browser.ts', 'utf8');
  assert.doesNotMatch(browser, /^import .*from '\.\/products'/m, 'products.ts must be a dynamic import in the browser');
  for (const file of ['src/contexts/CatalogContext.tsx', 'src/contexts/CartContext.tsx', 'src/layouts/RootLayout.tsx',
    'src/lib/catalogSchema.ts', 'src/lib/productMedia.ts', 'src/data/productImages.ts', 'src/components/Breadcrumbs.tsx']) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /from '(\.\.\/data|\.)\/products'/, `${file} must not import the full seed`);
  }
  if (fs.existsSync('dist/index.html')) {
    const html = fs.readFileSync('dist/index.html', 'utf8');
    assert.doesNotMatch(html, /modulepreload[^>]+\/(catalog-)?products-/, 'the full seed must not be preloaded on first paint');
  }
});
