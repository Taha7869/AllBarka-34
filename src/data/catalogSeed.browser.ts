// Browser main bundle: a lean catalogue seed (no long detail-page text) so the first paint does not
// wait for the full seed. The full seed (products.ts, its own chunk) loads in the background and
// CatalogContext re-merges it. Selected through package.json "imports" (#catalog-seed, "browser").
import type { Product } from '../types';
import lean from './generated/catalog-seed-lean.json';

/** Shared live array: CatalogContext replaces its contents with the merged live catalogue. */
export const PRODUCTS: Product[] = lean.products as unknown as Product[];
/** Only id + prices (used by catalogSchema for legacy packaging labels). */
export const BID_BOX_PRODUCTS: Product[] = lean.bidBoxes as unknown as Product[];
export const NEW_PRODUCT_IDS: readonly string[] = lean.newProductIds;

const leanSeeds = PRODUCTS.map(product => ({ ...product }));
let fullSeeds: Product[] | null = null;
let fullModuleProducts: Product[] | null = null;
let loading: Promise<boolean> | null = null;

/** Pristine seed copies for merging with /api/catalog: lean until the full seed has loaded. */
export function seedProducts(): Product[] {
  return fullSeeds || leanSeeds;
}

export function seedDetailsLoaded(): boolean {
  return fullSeeds !== null;
}

/** Loads the full seed once. Resolves true when it has (re)loaded now, false if it was already here. */
export function loadSeedDetails(): Promise<boolean> {
  if (fullSeeds) return Promise.resolve(false);
  loading ||= import('./products').then(full => {
    // Copy before anyone shares live data into it, so the seeds stay pristine.
    fullSeeds = full.PRODUCTS.map(product => ({ ...product }));
    fullModuleProducts = full.PRODUCTS;
    return true;
  }).catch(() => { loading = null; return false; });
  return loading;
}

/** Lazy route chunks import products.ts directly; keep its array on the same live data. */
export function shareLiveProducts(next: Product[]): void {
  PRODUCTS.splice(0, PRODUCTS.length, ...next);
  if (fullModuleProducts && fullModuleProducts !== PRODUCTS) fullModuleProducts.splice(0, fullModuleProducts.length, ...next);
}
