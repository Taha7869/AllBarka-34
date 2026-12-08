// Node (server bundle, tests): the full seed, synchronously. Same API as catalogSeed.browser.ts.
// Selected through package.json "imports" (#catalog-seed, "default").
import type { Product } from '../types';
import { BID_BOX_PRODUCTS, NEW_PRODUCT_IDS, PRODUCTS } from './products';

export { BID_BOX_PRODUCTS, NEW_PRODUCT_IDS, PRODUCTS };

const seeds = PRODUCTS.map(product => ({ ...product }));

export function seedProducts(): Product[] {
  return seeds;
}

export function seedDetailsLoaded(): boolean {
  return true;
}

export function loadSeedDetails(): Promise<boolean> {
  return Promise.resolve(false);
}

export function shareLiveProducts(next: Product[]): void {
  PRODUCTS.splice(0, PRODUCTS.length, ...next);
}
