import { PRODUCTS, NEW_PRODUCT_IDS } from '../data/products';

/**
 * ORIGINS-1201 (owner decision 4 Dec 2026): every older seed product shows the safe
 * "Hand-Packed in Pakistan" origin. Live Firestore copies override seeds, so they must match.
 * Only origin_en / origin_ur / origin_ar are ever touched.
 */
export const SAFE_ORIGIN = {
  origin_en: 'Hand-Packed in Pakistan',
  origin_ur: 'پاکستان میں ہاتھ سے پیک شدہ',
  origin_ar: 'معبأ يدويًا في باكستان',
} as const;

const fresh = new Set(NEW_PRODUCT_IDS);
export const ORIGIN_ALIGNMENT_IDS: string[] = PRODUCTS.filter(product => !fresh.has(product.id)).map(product => product.id);

export interface OriginAlignmentChange {
  id: string;
  before: { origin_en?: unknown; origin_ur?: unknown; origin_ar?: unknown };
}

/** Pure plan: which live docs differ from the safe origin. Missing docs simply use the seed already. */
export function planOriginAlignment(liveDocs: Map<string, Record<string, unknown> | undefined>) {
  const changes: OriginAlignmentChange[] = [];
  let missing = 0;
  let alreadyAligned = 0;
  for (const id of ORIGIN_ALIGNMENT_IDS) {
    const doc = liveDocs.get(id);
    if (!doc) { missing += 1; continue; }
    const keys = ['origin_en', 'origin_ur', 'origin_ar'] as const;
    // A field the doc does not store falls back to the (already safe) seed.
    const differs = keys.some(key => key in doc && doc[key] !== SAFE_ORIGIN[key]);
    if (!differs) { alreadyAligned += 1; continue; }
    changes.push({ id, before: { origin_en: doc.origin_en, origin_ur: doc.origin_ur, origin_ar: doc.origin_ar } });
  }
  return { checked: ORIGIN_ALIGNMENT_IDS.length, missing, alreadyAligned, toUpdate: changes.length, changes };
}
