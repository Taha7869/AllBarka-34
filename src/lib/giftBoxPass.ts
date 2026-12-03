import { randomBytes } from 'node:crypto';
import type { Firestore, Transaction, DocumentReference } from 'firebase-admin/firestore';
import { ValidationError } from './validationError';
import { GIFT_BOX_PASS_ID, type GiftBoxPassPick, type VerifiedGiftBoxPass } from './giftBox';

/**
 * One-time "box price" passes (gift game option 2). The pass ID is a 128-bit bearer secret
 * issued by the server when a customer opens the box. Checkout loads it inside the order
 * transaction, prices it from the canonical catalogue and marks it USED with the order ID.
 */
export const GIFT_BOX_PASSES = 'giftBoxPasses';

export interface StoredGiftBoxPass {
  passId: string;
  status: 'ACTIVE' | 'USED';
  picks: GiftBoxPassPick[];
  percent: number;
  maxDiscount: number;
  budget: number;
  createdAtMs: number;
  expiresAtMs: number;
  uid: string | null;
  orderId?: string;
  usedAtMs?: number;
}

export async function issueGiftBoxPass(db: Firestore, input: {
  picks: GiftBoxPassPick[]; percent: number; maxDiscount: number; validHours: number; budget: number; uid: string | null; now?: number;
}): Promise<StoredGiftBoxPass> {
  const now = input.now ?? Date.now();
  const pass: StoredGiftBoxPass = {
    passId: randomBytes(16).toString('hex'),
    status: 'ACTIVE',
    picks: input.picks.map(pick => ({ productId: pick.productId, variantLabel: pick.variantLabel })),
    percent: input.percent,
    maxDiscount: input.maxDiscount,
    budget: input.budget,
    createdAtMs: now,
    expiresAtMs: now + input.validHours * 60 * 60 * 1000,
    uid: input.uid,
  };
  await db.collection(GIFT_BOX_PASSES).doc(pass.passId).create(pass);
  return pass;
}

export function giftBoxPassRef(db: Firestore, passId: unknown): DocumentReference | null {
  if (passId === undefined || passId === null || passId === '') return null;
  if (typeof passId !== 'string' || !GIFT_BOX_PASS_ID.test(passId)) {
    throw new ValidationError('This gift box offer is invalid. Remove it from your bag and try again.', 'GIFT_BOX_INVALID');
  }
  return db.collection(GIFT_BOX_PASSES).doc(passId);
}

/** Throws a customer-readable ValidationError when the pass cannot be used. */
export function verifyGiftBoxPass(data: unknown, now = Date.now(), uid: string | null = null): VerifiedGiftBoxPass {
  const pass = data as Partial<StoredGiftBoxPass> | undefined;
  if (!pass || typeof pass.passId !== 'string' || !Array.isArray(pass.picks)) {
    throw new ValidationError('This gift box offer could not be found. Remove it and open a new box.', 'GIFT_BOX_NOT_FOUND');
  }
  if (pass.status !== 'ACTIVE') {
    throw new ValidationError('This gift box offer has already been used. Open a new box for another offer.', 'GIFT_BOX_USED');
  }
  if (typeof pass.expiresAtMs !== 'number' || now >= pass.expiresAtMs) {
    throw new ValidationError('This gift box offer has expired. Open a new box for a fresh offer.', 'GIFT_BOX_EXPIRED');
  }
  if (pass.uid && pass.uid !== uid) {
    throw new ValidationError('This gift box offer belongs to another account.', 'GIFT_BOX_OWNER_MISMATCH');
  }
  return {
    passId: pass.passId,
    picks: pass.picks.filter(pick => pick && typeof pick.productId === 'string' && typeof pick.variantLabel === 'string'),
    percent: Number(pass.percent) || 0,
    maxDiscount: Number(pass.maxDiscount) || 0,
  };
}

export async function loadGiftBoxPass(db: Firestore | null, passId: unknown, uid: string | null, read?: (ref: DocumentReference) => Promise<any>): Promise<VerifiedGiftBoxPass | null> {
  if (passId === undefined || passId === null || passId === '') return null;
  if (!db) throw new ValidationError('Gift box offers are unavailable right now. Remove it to continue.', 'GIFT_BOX_UNAVAILABLE');
  const ref = giftBoxPassRef(db, passId)!;
  const snapshot = read ? await read(ref) : await ref.get();
  return verifyGiftBoxPass(snapshot.exists ? snapshot.data() : undefined, Date.now(), uid);
}

export function consumeGiftBoxPass(transaction: Transaction, ref: DocumentReference, orderId: string, now = Date.now()) {
  transaction.update(ref, { status: 'USED', orderId, usedAtMs: now });
}
