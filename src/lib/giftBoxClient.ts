import type { GiftGameSettings, Product } from '../types';
import { apiUrl } from './apiUrl';
import { giftBoxCandidates, pickGiftBoxDeals, GIFT_BOX_PASS_ID, type GiftBoxPick, type GiftBoxPassPick } from './giftBox';

/** Browser side of the gift box game: open requests and the stored one-time pass. */

export const GIFT_BOX_PASS_STORAGE_KEY = 'allbarka_gift_box_pass_v1';

export interface StoredClientPass {
  passId: string;
  percent: number;
  maxDiscount: number;
  expiresAtMs: number;
  picks: GiftBoxPassPick[];
}

export interface GiftBoxVoucher { code: string; type: string; value: number | null; minOrder: number | null }

export interface GiftBoxOpenResult {
  picks: GiftBoxPick[];
  pass: StoredClientPass | null;
  upsell: { freeDeliveryNudge: boolean; bundleButton: boolean; voucher: GiftBoxVoucher | null } | null;
  /** True when the server was unreachable and picks were chosen locally without any discount. */
  offline: boolean;
}

const GIFT_BOX_EVENT = 'allbarka:gift-box-pass';

export function readGiftBoxPass(now = Date.now()): StoredClientPass | null {
  try {
    const raw = localStorage.getItem(GIFT_BOX_PASS_STORAGE_KEY);
    if (!raw) return null;
    const pass = JSON.parse(raw) as StoredClientPass;
    if (!pass || typeof pass.passId !== 'string' || !GIFT_BOX_PASS_ID.test(pass.passId) || !Array.isArray(pass.picks) || !(pass.expiresAtMs > now)) {
      localStorage.removeItem(GIFT_BOX_PASS_STORAGE_KEY);
      return null;
    }
    return pass;
  } catch {
    return null;
  }
}

export function saveGiftBoxPass(pass: StoredClientPass | null) {
  try {
    if (pass) localStorage.setItem(GIFT_BOX_PASS_STORAGE_KEY, JSON.stringify(pass));
    else localStorage.removeItem(GIFT_BOX_PASS_STORAGE_KEY);
  } catch {
    /* private mode: the pass simply is not remembered */
  }
  try { window.dispatchEvent(new Event(GIFT_BOX_EVENT)); } catch { /* non-browser */ }
}

export const clearGiftBoxPass = () => saveGiftBoxPass(null);
export const onGiftBoxPassChange = (listener: () => void) => {
  window.addEventListener(GIFT_BOX_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(GIFT_BOX_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
};

/**
 * Pass ID to send with a quote/order, or null. A pass only applies when the bag holds one of
 * its revealed deals and no promo code, patron reward or wholesale pricing is in use (the
 * server enforces the same rule).
 */
export function eligibleGiftBoxPassId(
  cartItems: Array<{ productId?: string; id?: string; selectedWeight?: string; quantity?: number }>,
  blockers: { discountCode?: string | null; rewardId?: string | null; isWholesale?: boolean },
  pass: StoredClientPass | null = readGiftBoxPass(),
): string | null {
  if (!pass || blockers.discountCode || blockers.rewardId || blockers.isWholesale) return null;
  const matches = pass.picks.some(pick => cartItems.some(item =>
    (item.productId || item.id) === pick.productId && item.selectedWeight === pick.variantLabel && (item.quantity ?? 1) >= 1));
  return matches ? pass.passId : null;
}

export async function openGiftBox(input: {
  budget: number; authToken?: string | null; products: Product[]; game: GiftGameSettings; signal?: AbortSignal;
}): Promise<GiftBoxOpenResult> {
  try {
    const response = await fetch(apiUrl('/api/gift-box/open'), {
      method: 'POST',
      signal: input.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(input.authToken ? { Authorization: `Bearer ${input.authToken}` } : {}) },
      body: JSON.stringify({ budget: input.budget }),
    });
    const type = response.headers.get('content-type') || '';
    if (!type.includes('application/json')) throw new Error('GIFT_BOX_OFFLINE');
    const data = await response.json();
    if (!response.ok) throw Object.assign(new Error(data?.code || 'GIFT_BOX_UNAVAILABLE'), { code: data?.code, status: response.status });
    const pass: StoredClientPass | null = data.pass
      ? { passId: data.pass.passId, percent: data.pass.percent, maxDiscount: data.pass.maxDiscount, expiresAtMs: data.pass.expiresAtMs,
          picks: (data.picks as GiftBoxPick[]).map(pick => ({ productId: pick.productId, variantLabel: pick.variantLabel })) }
      : null;
    return { picks: Array.isArray(data.picks) ? data.picks : [], pass, upsell: data.upsell || null, offline: false };
  } catch (error: any) {
    if (error?.name === 'AbortError') throw error;
    // Disabled or invalid budget are real answers; only an unreachable API falls back.
    if (error?.status && error.status < 500) throw error;
    const picks = pickGiftBoxDeals(giftBoxCandidates(input.products, input.game, input.budget), input.game.picksPerOpen);
    return {
      picks,
      pass: null,
      upsell: { freeDeliveryNudge: input.game.upsell.freeDeliveryNudge, bundleButton: input.game.upsell.bundleButton, voucher: null },
      offline: true,
    };
  }
}
