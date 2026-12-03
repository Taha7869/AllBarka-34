import type { GiftGameSettings, Product } from '../types';
import { isPackagingProduct } from './packagingMoq';

/**
 * Gift box game: pure selection and discount maths shared by the server (authoritative)
 * and the storefront (offline fallback preview). No Node or Firebase imports.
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
  compareAtPrice?: number;
  /** Price after the one-time box discount, when a pass was issued. Display only. */
  boxPrice?: number;
}

export interface GiftBoxPassPick { productId: string; variantLabel: string }

/** A pass the server has already loaded and checked (exists, active, not expired). */
export interface VerifiedGiftBoxPass {
  passId: string;
  picks: GiftBoxPassPick[];
  percent: number;
  maxDiscount: number;
}

export const GIFT_BOX_PASS_ID = /^[a-f0-9]{32}$/;

const sellable = (product: Product) =>
  product.active !== false
  && (product as any).status !== 'archived'
  && (product as any).status !== 'draft'
  && (product as any).inStock !== false
  && product.quoteOnly !== true
  && (product as any).orderMode !== 'inquiry_quote'
  && !product.isBidBox
  && !isPackagingProduct(product);

const variantsOf = (product: Product): Array<{ label: string; price: number; compareAtPrice?: number }> => {
  if (Array.isArray(product.variants) && product.variants.length) {
    return product.variants
      .filter(variant => variant && variant.available !== false && Number.isFinite(variant.price) && variant.price > 0)
      .map(variant => ({
        label: String(variant.label),
        price: variant.price,
        ...(typeof variant.compareAtPrice === 'number' && variant.compareAtPrice > variant.price ? { compareAtPrice: variant.compareAtPrice } : {}),
      }));
  }
  return Object.entries(product.prices || {})
    .filter(([, price]) => Number.isFinite(price) && price > 0)
    .map(([label, price]) => ({ label, price }));
};

/** Deal pool: the admin list, or the deals collection and bundles when the list is empty. */
export function giftBoxPool(products: Product[], game: GiftGameSettings): Product[] {
  if (game.dealProductIds.length) {
    const byId = new Map(products.map(product => [product.id, product]));
    return game.dealProductIds.map(id => byId.get(id)).filter((product): product is Product => Boolean(product)).filter(sellable);
  }
  return products.filter(product => sellable(product) && (
    product.category === 'deals'
    || product.isBundle === true
    || (Array.isArray((product as any).collections) && (product as any).collections.includes('deals'))
  ));
}

/** Every pool product with the largest available size that still fits the budget. */
export function giftBoxCandidates(products: Product[], game: GiftGameSettings, budget: number): GiftBoxPick[] {
  return giftBoxPool(products, game).flatMap(product => {
    const fitting = variantsOf(product).filter(variant => variant.price <= budget).sort((a, b) => b.price - a.price);
    const best = fitting[0];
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
      ...(best.compareAtPrice ? { compareAtPrice: best.compareAtPrice } : {}),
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

export const boxPriceFor = (price: number, percent: number) => Math.max(0, Math.round(price * (1 - percent / 100)));

/**
 * Discount a verified pass grants on canonical, server-priced order lines: `percent` off
 * ONE unit of each revealed deal (same product and size), capped by `maxDiscount` (0 = no cap).
 */
export function giftBoxDiscountFor(
  items: Array<{ productId: string; selectedWeight: string; price: number; quantity: number }>,
  pass: VerifiedGiftBoxPass | null | undefined,
): number {
  if (!pass || !Array.isArray(pass.picks) || !(pass.percent > 0)) return 0;
  let discount = 0;
  const used = new Set<string>();
  for (const pick of pass.picks) {
    const key = `${pick.productId}::${pick.variantLabel}`;
    if (used.has(key)) continue;
    const line = items.find(item => item.productId === pick.productId && item.selectedWeight === pick.variantLabel && item.quantity >= 1);
    if (!line) continue;
    used.add(key);
    discount += line.price - boxPriceFor(line.price, pass.percent);
  }
  if (pass.maxDiscount > 0) discount = Math.min(discount, pass.maxDiscount);
  return Math.max(0, Math.round(discount));
}
