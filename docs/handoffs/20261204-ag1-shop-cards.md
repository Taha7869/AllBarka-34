# Handoff — AG-1 Shop Page & Product Cards (4 December 2026)

- **Branch:** `ag/20261204-shop-cards` (cut from `origin/claude/celebrations-foundation-20261112`)
- **Floors touched:** **Floor 2 (Storefront / Living Gallery)** only. No Floor 0, 1, or 3 pricing/server/Firestore/catalog-data changes.
- **Section 4 do-not-touch boundary:** Verified untouched (`src/components/home/*`, `PremiumHeroPrototype.tsx`, `GiftingAtelierSection.tsx`, `SignatureCollectionsSection.tsx`, `src/styles/cinematic.css`, `src/lib/addonsCatalog.ts`, `src/lib/orderValidation.ts`, `server.ts`, `src/data/products.ts`).

---

## 1. What Changed

### Core AG-1 files (8)
1. `src/components/ProductCard.tsx`
   - Photo-first luxury food-hall card (single 16px radius, subtle shadow scale, Cormorant Garamond + Inter).
   - **390px card face:** Strictly branded photo, 1-line clamped name (via CSS in `shop.css` so SSR keeps complete accessible text), `"From Rs. X"` (minimum available positive price from live `product.prices`), and 1-tap `"+"` quick-add button (`44×44px`). No origin row, no dropdown, no compare/save clutter, and **zero fake badges** (`"Bestseller"`, `"Save %"` removed).
   - **`"+"` quick-add behavior:**
     - Out-of-stock (`weights.length === 0` and not `quoteOnly`): `"+"` omitted; muted out-of-stock text shown.
     - `quoteOnly`: opens existing `openCustomQuoteModal`.
     - 1 available size: adds directly to cart (`useCart().addToCart` / `onAddToCart`) with existing toast confirmation.
     - 2+ available sizes: opens `QuickAddPicker` — **bottom sheet** on phones (`<= 767px`, drag handle, safe-area padding, scroll lock, `#root` inert, Tab focus trap, Escape & backdrop close, focus restore) and **anchored viewport-clamped popover** on desktop (`>= 768px`, Escape & outside-click close, focus restore).
   - **Inside `QuickAddPicker`:** Branded thumbnail, full product link, localized **origin** (`data-shop-origin`), `44×44+` **size chips** (`data-shop-size-chip`), active price, display-only **category-aware unit rate** (`formatCategoryUnitRate`: strictly parses `mg/g/kg/ml/L`, returns `null` for non-weight labels like `"1 box"` / `"pack of 6"` / `"Bundle"`, uses **per g only** for saffron/mg — never `per mg`, **per 100ml · per L** for oils, **per 100g · per kg** for dry fruits/dates/spices), quantity stepper, `CartAddButton`, **Save (Heart)**, **Compare**, **Quick View**, and **View Details**.
   - **Oils Phase 2 slot:** Strictly empty `<div data-packaging-slot="oils" />` rendered for `oils` products (zero text, price, or toggle — ready for Claude Phase 2 `BOTTLE-PHASE2`).
   - **Accessibility:** Photo and title are PDP `<Link>`s; `"+"` is a separate `<button>` sibling (never nested inside a link). All interactive controls >= 44px with visible focus rings.
   - **Editorial surface parity:** `surface="editorial"` (Home Featured Reserve, Journal Related, Gifting, CircularCarousel) shares the strict 390px minimal card and clean desktop layout without breaking Home/Journal/Gifting flows.
2. `src/components/CategoryPLP.tsx`
   - Replaced legacy inline `<article>` card markup with `<ProductCard surface="shop" showCompare ... />`.
   - Replaced loading skeleton with `<ProductGridSkeleton />`.
   - Refined `getSectionCover()` category header with accurate `products.length` count and tighter vertical rhythm.
   - Condensed desktop toolbar and improved empty-state next steps (`Clear filters` + `Browse all pantry`).
3. `src/components/ProductCardSkeleton.tsx`
   - Matched final card aspect ratio and row geometry (grid & list) with `motion-reduce:animate-none` for near-zero CLS.
4. `src/components/CatalogFilterSheet.tsx`
   - Added mobile drag handle (`.shop-filter-handle`) and updated sticky primary CTA to localized `"Show {count} products"`.
5. `src/components/CategoryQuickPills.tsx`
   - Removed emoji bullets; aligned with luxury pill tokens (`min-h-[44px] min-w-[44px]`).
6. `src/components/QuickViewModal.tsx`
   - Added category-aware unit rate display (`formatCategoryUnitRate`), empty `<div data-packaging-slot="oils" />` for oils, refined Cormorant/Inter hierarchy, and dark-mode contrast polish.
7. `src/pages/ShopPage.tsx`
   - Scoped listing wrapper spacing (`shop-page-shell`) on the `CategoryPLP` branch only.
8. `src/styles/shop.css` *(new)*
   - Strictly scoped to `.shop-*` and `[data-shop-*]` selectors only (zero global or bare element selectors). Covers 1-line mobile title clamp, single radius/shadow scale, bottom sheet, anchored desktop popover, dark mode, RTL, and `prefers-reduced-motion`.

### Owner-approved support & test files
- `src/main.tsx` — 1-line import of `./styles/shop.css` after `cinematic.css` / `editorial.css` / `interaction-polish.css`.
- `src/contexts/shoppingQualityTranslations.ts` — new EN/UR/AR keys for AG-1 (`shop.fromPrefix`, `shop.quickAdd`, `shop.chooseSize`, `shop.closeQuickAdd`, `shop.unitPer100g`, `shop.unitPerKg`, `shop.unitPer100ml`, `shop.unitPerL`, `shop.unitPerG`, `shop.showProducts`, `shop.emptyNextStep`, `shop.browseAll`, `shop.options`).
- `tests/premium-browsing-browser.test.tsx` — shifted portion-picker test from card `<select>` to quick-add popover size chips + added mobile 390px quick-add bottom sheet (origin, size chips, unit rate, Escape & focus restore) assertions. No assertions deleted.
- `tests/catalog-render.test.tsx` — shifted localized `origin` assertions for `NEW_PRODUCT_IDS` to `QuickAddPicker` and `QuickViewModal` (zero assertions deleted) and added unit tests for `formatCategoryUnitRate` (g/kg, ml/L, saffron `per g` only, ambiguous labels returning `null`) and empty `data-packaging-slot="oils"`.
- `tests/catalog-categories.test.tsx` — shifted pumpkin 250g/100g default selection check from card `<select>` to `QuickAddPicker` chips while retaining `Rs. 400` card assertion and `prices['100g'] === 500`.
- `docs/LESSONS.md` — recorded React 19 SSR `<!-- -->` comment-node lesson for price text regexes.

---

## 2. Verification & Evidence

| Check | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | `0 errors` |
| Hooks / ESLint | `npm run lint:hooks` | `0 errors` (0 warnings in touched files) |
| Production build & privacy audit | `npm run build` | `Release privacy audit passed (154 text artifacts; no private values printed).` |
| Targeted AG-1 + regression batch (10 files: `catalog-categories`, `catalog-render`, `brand-guardrails`, `origin-alignment`, `green-glass-bottle`, `circular-carousel`, `stage5b-destinations`, `premium-browsing-browser`, `premium-detail-browser`, `premium-editorial-browser`) | `node --import tsx --test --test-reporter=tap ...` | `# tests 49 / # pass 49 / # fail 0` |
| Gifting browser suite (isolated) | `node --import tsx --test --test-reporter=tap tests/premium-gifting-browser.test.tsx` | `# tests 1 / # pass 1 / # fail 0` |
| Full offline suite (`npm test`, Node v24.14.0 on Windows) | `npm test` | `tests 1058 / pass 1056 / fail 1 / skipped 1` (the single failure is `tests/dev-server.test.mjs:54` `'SIGTERM' !== null` — Windows Node does not deliver catchable POSIX SIGTERM; unrelated to AG-1 and passes on Linux CI) |
| Mobile CLS (390×844, Chrome Playwright `layout-shift`) | `capture-after.mjs` | `/shop`: **0.0003**, `/shop/dry-fruits`: **0.0003**, `/shop/herbs-spices`: **0.0013** (all well under 0.1) |
| Horizontal overflow (390/1440 × EN/UR/AR × light/dark + Home) | `capture-after.mjs` | `overflows: []`, `errors: []` |
| Brand & slot guards | `capture-after.mjs` | `noFakeBadges: true` across all routes; `oilsPackagingSlot: { exists: true, empty: true }`; `reducedMotionNoAnim: true` |

---

## 3. Before / After Capture Grid (`docs/design/shop-cards-20261204/`)

- **Before (`before/`):** `shop-390.webp`, `shop-390-cards.webp`, `shop-1440.webp`, `shop-1440-cards.webp`, `dry-fruits-390.webp`, `dry-fruits-390-cards.webp`, `dry-fruits-1440.webp`, `dry-fruits-1440-cards.webp`.
- **After — Core grid (EN/UR/AR, light/dark, 390×844 & 1440×900):**
  - `/shop`: `shop-{390,1440}-{en,ur,ar}-light.webp`, `shop-{390,1440}-en-dark.webp`
  - `/shop/dry-fruits`: `dry-fruits-{390,1440}-{en,ur,ar}-light.webp`, `dry-fruits-{390,1440}-en-dark.webp`
  - `/shop/herbs-spices`: `herbs-spices-390-{en,ur,ar}-light.webp`, `herbs-spices-{390,1440}-en-dark.webp`, `herbs-spices-1440-en-light.webp`
- **After — Interaction states:**
  - Phone quick-add bottom sheet: `quickadd-sheet-390-en-light.webp`, `quickadd-sheet-390-ur-light.webp`, `quickadd-sheet-390-en-dark.webp`
  - Oils quick-add bottom sheet (empty `data-packaging-slot="oils"` + `per 100ml`): `quickadd-oils-390-en-light.webp`
  - Desktop anchored popover: `quickadd-popover-1440-en-light.webp`, `quickadd-popover-1440-en-dark.webp`
  - Phone filter & sort bottom sheet: `filter-sheet-390-en-light.webp`
- **After — Home Featured Reserve safety captures:**
  - `home-390-en-light.webp`, `home-1440-en-light.webp`

---

## 4. What Is Left / Next Steps

1. **Claude review & merge** of `ag/20261204-shop-cards` into `claude/celebrations-foundation-20261112` (Linux CI will verify `tests/dev-server.test.mjs` green as well).
2. **Claude Phase 2 (`BOTTLE-PHASE2` / blueprint G14):** Populate `[data-packaging-slot="oils"]` in `QuickAddPicker` and `QuickViewModal` with the per-bottle green glass selector wired to cart line, server pricing, admin order, receipt, and `AB-WA-...` message.
3. **Next Antigravity task:** `AG-2` (Bag drawer & bag page) on a fresh branch after AG-1 merges.
4. **Owner decisions:** No new decisions required for AG-1 (existing blueprint items G5, G10, G11 remain open with the owner).
