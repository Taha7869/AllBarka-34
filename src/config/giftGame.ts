/**
 * "Try your luck" side gift box (homepage). Change these numbers to retune the game;
 * deals come from the live Deals collection and bundles, at their normal catalogue prices.
 */
export const GIFT_GAME = {
  /** Budget choices in PKR, ascending. */
  budgets: [1500, 3000, 5000],
  /** Deals revealed per opening. */
  picksPerOpen: 2,
  /** Delay before the 3D box (three.js) loads, so the hero and opening curtain stay fast. */
  loadDelayMs: 2500,
} as const;
