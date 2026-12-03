import { Router, type RequestHandler } from 'express';
import type { Firestore } from 'firebase-admin/firestore';
import { PRODUCTS } from '../data/products';
import { DEFAULT_GIFT_GAME } from '../config/merchandising';
import { getPromo } from './couponEngine';
import { getPublicMerchandising, loadAuthoritativeCatalog } from './catalogStore';
import { boxPriceFor, giftBoxCandidates, pickGiftBoxDeals } from './giftBox';
import { issueGiftBoxPass } from './giftBoxPass';

/**
 * POST /api/gift-box/open { budget } → { picks, pass, upsell }
 * Picks come from the published merchandising settings and the authoritative catalogue,
 * so the browser can never choose its own deal or discount.
 */
export function createGiftBoxRouter(options: { getDb: () => Firestore | null; authenticateOptionalUser: RequestHandler; limiter?: RequestHandler }) {
  const router = Router();
  const handlers: RequestHandler[] = options.limiter ? [options.limiter, options.authenticateOptionalUser] : [options.authenticateOptionalUser];

  router.post('/api/gift-box/open', ...handlers, async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      const db = options.getDb();
      const settings = await getPublicMerchandising(db);
      const game = settings.giftGame || DEFAULT_GIFT_GAME;
      if (!game.enabled) return response.status(404).json({ code: 'GIFT_GAME_DISABLED' });

      const budget = Number(request.body?.budget);
      if (!Number.isSafeInteger(budget) || !game.budgets.includes(budget)) {
        return response.status(400).json({ code: 'INVALID_GIFT_BUDGET', budgets: game.budgets });
      }

      let products = PRODUCTS;
      if (db) {
        try {
          products = (await loadAuthoritativeCatalog(db)).products;
        } catch {
          return response.status(503).json({ code: 'CATALOG_STORE_UNAVAILABLE' });
        }
      }

      const picks = pickGiftBoxDeals(giftBoxCandidates(products, game, budget), game.picksPerOpen);
      if (!picks.length) return response.json({ picks: [], pass: null, upsell: null });

      let pass: { passId: string; percent: number; maxDiscount: number; expiresAtMs: number } | null = null;
      if (db && game.boxDiscount.enabled) {
        const uid = (request as any).user?.uid || null;
        const issued = await issueGiftBoxPass(db, {
          picks, percent: game.boxDiscount.percent, maxDiscount: game.boxDiscount.maxDiscount,
          validHours: game.boxDiscount.validHours, budget, uid,
        });
        pass = { passId: issued.passId, percent: issued.percent, maxDiscount: issued.maxDiscount, expiresAtMs: issued.expiresAtMs };
        for (const pick of picks) pick.boxPrice = boxPriceFor(pick.price, issued.percent);
      }

      let voucher: { code: string; type: string; value: number | null; minOrder: number | null } | null = null;
      if (game.upsell.voucherCode) {
        try {
          const promo = getPromo(game.upsell.voucherCode);
          if (promo?.active) voucher = { code: promo.code, type: promo.type, value: promo.value ?? null, minOrder: promo.minOrder ?? null };
        } catch {
          voucher = null;
        }
      }

      return response.json({
        picks,
        pass,
        upsell: { freeDeliveryNudge: game.upsell.freeDeliveryNudge, bundleButton: game.upsell.bundleButton, voucher },
      });
    } catch (error) {
      console.error('Gift box open failed:', error);
      return response.status(503).json({ code: 'GIFT_BOX_UNAVAILABLE' });
    }
  });

  return router;
}
