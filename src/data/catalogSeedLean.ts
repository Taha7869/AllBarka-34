// Which product fields the main bundle can do without until the background load: long detail-page
// text in three languages (storage, allergens, packaging, sourcing, recipe write-ups). Everything a
// card, search, cart, price or shipping weight needs stays. Shared by the generator and tests.
import type { Product } from '../types';

export const DETAIL_ONLY_FIELD = /^(storageTips|allergenWarning|packagingDetails|sourcingDetails|recipe)_(en|ur|ar)$/;

export function leanSeedFrom(products: readonly Product[], bidBoxes: readonly Product[], newProductIds: readonly string[]) {
  return {
    products: products.map(product => Object.fromEntries(
      Object.entries(product).filter(([key, value]) => value !== undefined && !DETAIL_ONLY_FIELD.test(key)),
    )),
    // catalogSchema only reads the bid boxes' price labels (legacy long packaging labels).
    bidBoxes: bidBoxes.map(product => ({ id: product.id, prices: product.prices })),
    // productImages uses these to keep a single approved cover for the newer selections.
    newProductIds: [...newProductIds],
  };
}
