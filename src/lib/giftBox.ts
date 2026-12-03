import type { Product } from '../types';
import { isPackagingProduct } from './packagingMoq';

/**
 * "Try your luck" gift box: pure deal selection. Display only — the bag and checkout price
 * every item from the canonical catalogue exactly as before; nothing here changes a price.
 */

export interface GiftBoxPick {
  productId: string;
  name_en: string;
  name_ur?: string;
  name_ar?: string;
  image: string | null;
  imageName?: string | null;
  variantLabel: string;
  price: number;
}

const sellable = (product: Product) =>
  product.active !== false
  && (product as any).status !== 'archived'
  && (product as any).status !== 'draft'
  && (product as any).inStock !== false
  && product.quoteOnly !== true
  && (product as any).orderMode !== 'inquiry_quote'
  && !product.isBidBox
  && !isPackagingProduct(product);

const variantsOf = (product: Product): Array<{ label: string; price: number }> => {
  if (Array.isArray(product.variants) && product.variants.length) {
    return product.variants
      .filter(variant => variant && variant.available !== false && Number.isFinite(variant.price) && variant.price > 0)
      .map(variant => ({ label: String(variant.label), price: variant.price }));
  }
  return Object.entries(product.prices || {})
    .filter(([, price]) => Number.isFinite(price) && price > 0)
    .map(([label, price]) => ({ label, price }));
};

/** Deal pool: the deals collection and bundles that are currently on sale. */
export function giftBoxPool(products: Product[]): Product[] {
  return products.filter(product => sellable(product) && (
    product.category === 'deals'
    || product.isBundle === true
    || (Array.isArray((product as any).collections) && (product as any).collections.includes('deals'))
  ));
}

/** Every pool product with the largest available size that still fits the budget. */
export function giftBoxCandidates(products: Product[], budget: number): GiftBoxPick[] {
  return giftBoxPool(products).flatMap(product => {
    const best = variantsOf(product).filter(variant => variant.price <= budget).sort((a, b) => b.price - a.price)[0];
    if (!best) return [];
    return [{
      productId: product.id,
      name_en: product.name_en,
      ...(product.name_ur ? { name_ur: product.name_ur } : {}),
      ...((product as any).name_ar ? { name_ar: (product as any).name_ar } : {}),
      image: product.image ?? null,
      imageName: product.imageName ?? null,
      variantLabel: best.label,
      price: best.price,
    }];
  });
}

/** Random, distinct picks. `random` is injectable for tests. */
export function pickGiftBoxDeals(candidates: GiftBoxPick[], count: number, random: () => number = Math.random): GiftBoxPick[] {
  const pool = [...candidates];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.max(0, count));
}
