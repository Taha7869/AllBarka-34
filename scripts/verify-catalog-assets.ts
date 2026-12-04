import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { PRODUCTS, NEW_PRODUCT_IDS, LEGACY_PRODUCT_IDS, BRANDED_PRODUCT_PHOTOS } from '../src/data/products';
import { getProductImages } from '../src/data/productImages';
import manifest from '../src/data/product-media.json';
import { resolveProductMedia } from '../src/lib/productMedia';

let images = 0;
const unique = new Set<string>();
for (const product of PRODUCTS) {
  const gallery = getProductImages(product);
  assert.deepEqual(resolveProductMedia(product).images, gallery, `Manifest differs from catalogue: ${product.id}`);
  if (NEW_PRODUCT_IDS.includes(product.id)) {
    // One approved cover: the branded pack shot where the owner approved one (3-4 Dec 2026), else the WebP cover.
    assert.deepEqual(gallery, [BRANDED_PRODUCT_PHOTOS[product.id] || `/images/products/${product.id}-1.webp`], `One approved WebP cover required: ${product.id}`);
    assert.ok(Object.hasOwn(manifest, product.id), `Missing media entry: ${product.id}`);
    assert.equal(existsSync(`public/images/products/${product.id}-secondary.svg`), false, `Retired view remains: ${product.id}`);
  }
  for (const image of getProductImages(product)) {
    assert.ok(image.startsWith('/images/'), `Non-local product image: ${product.id}`);
    assert.ok(statSync(`public${image}`).size > 100, `Empty image: ${image}`);
    images++;
    unique.add(image);
  }
}
const svgs = readdirSync('public/images/products').filter(file => file.endsWith('.svg')).sort();
assert.deepEqual(svgs, NEW_PRODUCT_IDS.map(id => `${id}.svg`).sort(), 'Only one SVG per placeholder product may remain');
// +13: branded pack shots on seed products (3-4 Dec 2026) that add a photo; single-cover additions swap
// theirs. Oil pack shots withdrawn 4 Dec (files kept in public/images/branded-20261203/products/).
assert.equal(images, 115 + 13);
assert.equal(unique.size, 111 + 13);
assert.equal(LEGACY_PRODUCT_IDS.reduce((sum, id) => sum + getProductImages(PRODUCTS.find(product => product.id === id)!).length, 0), 50 + 13);
console.log(`${PRODUCTS.length} products, ${images} image references (${unique.size} unique files); ${NEW_PRODUCT_IDS.length} single-image WebP selections; 0 missing files, 0 retired views.`);
