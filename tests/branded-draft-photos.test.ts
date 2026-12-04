import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRANDED_PRODUCT_PHOTOS, PRODUCTS, getProductImage } from '../src/data/products';
import { getProductImages } from '../src/data/productImages';
import type { Product } from '../src/types';

const draft = (id: string, image: string | null): Product => ({ ...PRODUCTS[0], id, category: 'oils', image } as Product);

test('Firestore-only products get their branded photo by id, even without their own image', () => {
  assert.deepEqual(getProductImages(draft('oil-neem', null)), ['/images/branded-20261204/oils/oil-neem.webp']);
  assert.equal(getProductImage(draft('gulkand', null)), '/images/branded-20261204/murabba/murabba-gulkand.webp');
});

test('a placeholder never becomes the second photo behind a branded shot', () => {
  assert.deepEqual(getProductImages(draft('honey-beri', '/images/product-placeholder.svg')), ['/images/branded-20261204/essentials/honey-beri-sidr.webp']);
});

test('every branded photo file exists; dark-glass oil shots stay archived, not mapped', () => {
  for (const [id, src] of Object.entries(BRANDED_PRODUCT_PHOTOS)) assert.ok(fs.existsSync(`public${src}`), id);
  for (const id of ['oil-almond', 'oil-blackseed', 'oil-olive']) assert.equal(BRANDED_PRODUCT_PHOTOS[id], undefined, id);
  for (const file of ['oil-sweet-almond', 'oil-black-seed', 'oil-olive']) assert.ok(fs.existsSync(`public/images/branded-20261203/products/${file}.webp`), file);
});
