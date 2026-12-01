# Design hand-off to Antigravity — 1 December 2026

Written by Claude for Antigravity. This is the newest note in `docs/handoffs/`, so `/start` reads it. Read all of it before the first edit.

**Why this exists.** The owner wants a high-end, cinematic, detail-polished storefront ("not basic"). Claude built the cinematic home and Phase A on the deploy branch (all live on allbarka.com). From here, Antigravity takes the big design builds (tasks AG-1 to AG-7 below, one at a time). Claude keeps small fixes, reviews, merges, deploys and checks the live site.

## 1. Set-up: a new folder, so nothing old leaks in

Use a fresh clone in a **new folder**, never the old one. The new clone starts from the latest deploy commit, so every finished piece listed in section 2 is already in it. Build on top of it and do not redo or remove it.

```powershell
git clone -c core.autocrlf=false -b claude/celebrations-foundation-20261112 https://github.com/Taha7869/AllBarka-34.git D:\AllBarka\AllBarka-design
powershell -ExecutionPolicy Bypass -File D:\AllBarka\AllBarka-design\scripts\windows\setup-antigravity-workspace.ps1
```

When the script asks which old folder has the `.env`, press **Enter** to skip: design work needs no secrets. Open `D:\AllBarka\AllBarka-design` in Antigravity and start a **new conversation for each task** (setup guide `docs/ANTIGRAVITY_SETUP.md` §5). `/start` creates the task branch `ag/<yyyymmdd>-<task>` from `origin/claude/celebrations-foundation-20261112`.

Run the site locally without secrets: `npm run build` then `npx vite preview --outDir dist --port 4173` (the catalogue falls back to the seed data in `src/data/products.ts`). Automated browsers skip the opening animation; `/?opening=1` forces it.

## 2. Already done — keep it, build on it

| Area | What is live | Main files |
| --- | --- | --- |
| Opening | Emerald lid opening with the crest drawn in, once per session, home only; skipped for reduced motion | `index.html` (style + inline script) |
| Hero | 5-scene photo film (camera moves, crossfades, gilt sweep, pause control); phone crop; tagline eyebrow | `src/components/PremiumHeroPrototype.tsx`, `src/components/home/HeroFilm.tsx` |
| Home | Pinned pantry gallery with live counts (desktop) / snap rail (phone); occasion photo stage; برکت story band (Nastaliq calligraphy draws in); care ledger; chapter-title headings | `SignatureCollectionsSection.tsx`, `GiftingAtelierSection.tsx`, `home/BarakahStoryBand.tsx`, `src/pages/HomePage.tsx`, `src/styles/cinematic.css` |
| Brand | Urdu name **البرکہ**, Arabic **البركة**; one line "Barakah, to your table" / "برکت، دسترخوان تک" / "البركة، إلى مائدتك" (key `brand.tagline`) in header, menu, footer, hero | `AllBarkaLogo.tsx`, `MobileHeaderBrand.tsx`, `Footer.tsx`, `shoppingQualityTranslations.ts` |
| Story | `/story`: meaning of the name, journey, true promises; breadcrumb "Home / Our Story" | `src/components/story/BarakahStoryPage.tsx`, `Breadcrumbs.tsx` |
| Truth pass | Unverifiable claims removed from info and policy pages; trust row shows only true promises | `InfoPage.tsx`, `InfoPagesModal.tsx`, `PoliciesPage.tsx`, `PolicyPagesModal.tsx`, `TrustBadges.tsx` |
| Phone shell | Bottom tab bar on phones/tablets: Home, Shop, **Barkat** (centre crest, opens the assistant), Gifting, Bag; hidden on product, bag and checkout pages. Menu: 8 shelf photo tiles (last is Gift Boxes), then the accordion | `StandaloneTabBar.tsx`, `MobileMenu.tsx`, `src/layouts/RootLayout.tsx` |
| Product page | Edge-to-edge phone photo; save and share as round icons on the photo; 3 sizes + "More sizes"; free-delivery progress; **Order on WhatsApp** (message carries an `AB-WA-XXXXXX` ref that n8n parses); sticky buy bar with green WhatsApp icon; compare below the details; "Add to Bag" wording everywhere | `src/pages/ProductDetailPage.tsx` (**CR/CRLF line endings**), `PdpStickyBuyBar.tsx`, `PulseHeart.tsx`, `src/lib/whatsappOrder.ts` |
| Checkout | "Sending this as a gift?" question; price-free slip on by default when gift wrap is chosen | `src/pages/CheckoutPage.tsx` |
| Back to top | Desktop only (lg and up); phones use the tab bar | `BackToTop.tsx` |

Captures of the current state: `docs/design/cinematic-home-20261201/`. Inventory: `docs/COMPONENTS_INVENTORY.md`.

## 3. Rules that do not bend

**Truth first** (`.agents/rules/00-truth-first.md`):
- No reviews, ratings, testimonials, customer counts, "years of experience", press logos or "people also bought" claims unless the data proves them.
- No health or medical claims, and no "organic" or "certified" wording.
- Location is the area only: Allama Iqbal Town, Lahore.
- Origins: 32 older products in `src/data/products.ts` carry origin labels the owner has not confirmed yet (for example pista "Kerman Orchards & Balochistan Select", kaju "Mangalore & Single-Estate Heritage Groves"). Show the `origin` field as data where it already appears. Do not build new storytelling on those origins, and do not edit them; the owner is confirming them with Claude.
- Promises you may state, with the source:
  - Free standard delivery in Lahore from Rs. 3,000 (`STORE_CONFIG.shipping.freeThreshold`; read it, never hard-code it).
  - Nationwide delivery is weight-based.
  - Cash on delivery and bank transfer are available.
  - Freshness issues reported within 48 hours get a replacement or refund (refund policy).
  - Dispatch Monday to Saturday with a 6 PM Pakistan-time cut-off (`LahoreExpressTimer`; the owner may move the cut-off earlier).
- No new AI-generated photos of products, boxes or packaging that customers would not actually receive. Use what is in `public/images/`; ask the owner for new photographs.
- No Quranic text, Bismillah or the name of Allah on anything disposable (labels, boxes, bags, slips).

**Brand and design**
- Palette:
  - Emerald `#042821`, gold `#C7982F` (text gold `#806326`), ivory `#FFFCF7` and canvas `#FDFBF7`.
  - Dark surfaces `#131A18` / `#1A201E`.
  - Use the semantic variables in `src/index.css`.
- Fonts: Playfair Display (display), Inter (text), Noto Nastaliq Urdu (Urdu), Amiri (Arabic). No new fonts.
- Motion:
  - One orchestrated moment per page, plus motion that answers a tap.
  - No fade-up on every section and no hover lift on every card.
  - Respect `prefers-reduced-motion` everywhere.
- Avoid template tells:
  - All-caps eyebrow labels.
  - Emoji bullets.
  - Identical three-card rows.
  - Fake numbers.
  - Gradient washes as decoration.
  - "→" glued to every link.
- Every screen works in **EN, UR (RTL) and AR (RTL)**, **light and dark**, at **390 px and 1440 px**. Controls are at least 44 px, focus is visible, and there is no horizontal scroll.

**Code**
- Never push to `claude/celebrations-foundation-20261112`, `main` or `launch` (`.agents/rules/30-two-agents.md`). Never commit `.env*` or anything from `AllBarka-Secrets`.
- Do not change prices, shipping, coupons, the server (`server.ts`, `src/lib/*Router.ts`), Firestore rules or import scripts.
- Reuse existing components (check `docs/COMPONENTS_INVENTORY.md` first). GSAP is installed but unused; explain any other new dependency to the owner before installing it.
- Lessons that already cost time (`docs/LESSONS.md`):
  - Tailwind 4 `scale-x-*` sets the CSS `scale` property, so it fights an inline `transform`.
  - `src/styles/editorial.css` and `interaction-polish.css` are unlayered and beat Tailwind utilities. Put overrides in a stylesheet imported after them (as `cinematic.css` is in `src/main.tsx`).
  - Translations: the main `t()` does not read `visualRefinementTranslations`. New keys go in `LanguageContext.tsx` or `shoppingQualityTranslations.ts` (rows are `[key, en, ur, ar]`).
  - `ProductDetailPage.tsx` has CR/CRLF line endings, so keep them.
- Files Claude changed most recently, which also show up in its small fixes: tell Claude in your `/start` reply before touching them. They are `index.html`, `src/components/home/*`, `PremiumHeroPrototype.tsx`, `SignatureCollectionsSection.tsx`, `GiftingAtelierSection.tsx`, `StandaloneTabBar.tsx`, `MobileMenu.tsx`, `ProductDetailPage.tsx`, `PdpStickyBuyBar.tsx` and `Breadcrumbs.tsx`. While your `ag/*` branch is open, Claude stays out of the files you list for your task.

## 4. Tasks, one branch each, in this order

Each task: `/start` → screenshots of the current state → reply to the owner in Roman Urdu with the plan and the exact files → build → checks (section 5) → `/handoff`.

### AG-1 Shop page and product cards (`ag/<date>-shop-cards`)
Files:
- `src/components/CategoryPLP.tsx`, `ProductCard.tsx`, `ProductCardSkeleton.tsx`, `CatalogFilterSheet.tsx`, `CategoryQuickPills.tsx`, `QuickViewModal.tsx`;
- the listing part of `src/pages/ShopPage.tsx`;
- a new `src/styles/shop.css` imported after `cinematic.css`.

Goal: browsing the pantry feels like a luxury food hall, not a grid of boxes.
- Photo-first cards with one radius and one shadow scale. Show name, size chips and price clearly ("from" price and price per kg where the data has weights).
- Quick add with a size picker: a bottom sheet on phones, a popover on desktop. Use the existing cart API (`useCart().addToCart`).
- Category header from `getSectionCover()`.
- Mobile filter and sort as a bottom sheet with a sticky "Show N products" button.
- Skeletons that match the final layout (no layout shift).
- An empty state that says what to do next.

Done when:
- `/shop`, `/shop/dry-fruits` and `/shop/herbs-spices` pass the section 5 capture grid.
- The capture grid includes the quick-add sheet open on a phone.
- CLS on mobile is under 0.1.
- No fake badges.

### AG-2 Bag drawer and bag page (`ag/<date>-bag`)
Files: `src/components/CartDrawer.tsx`, `CartTools.tsx`, `CartItemPersonalization.tsx`, `src/pages/CartPage.tsx`, `StickyCartBottomBar.tsx`.

Goal: the bag is calm and confident.
- Bottom sheet on phones (drag handle, safe-area padding).
- Rows with photo, size and quantity stepper.
- The existing free-delivery progress made prominent (it already reads `freeShippingProgress`; keep the source).
- Gift note entry.
- "Checkout" as the main action.
- Optional "Order on WhatsApp" for the whole bag that extends `src/lib/whatsappOrder.ts` and keeps the `Ref: AB-WA-XXXXXX` line exactly, because n8n parses it.
- Complementary picks only from the real catalogue and labelled plainly ("Goes well with").

Done when the capture grid covers an empty bag, one item and three items (one of them below the threshold), and `tests/cart-shipping.test.tsx`, `tests/checkout-reliability.test.ts` and `tests/interaction-polish-browser.test.tsx` pass.

### AG-3 Gifting and occasions (`ag/<date>-gifting`)
Files: `src/components/GiftsHampersDestination.tsx`, `CelebrationBoxesDestination.tsx`, `OccasionsDestination.tsx`, the `/occasions` route pages, `GiftMessageCardPreview.tsx`.

Goal: an occasion-led gifting journey: wedding, Umrah, Ramadan, birth and corporate.
- Use the photographs already in `public/images/occasions-20261130/`.
- Show real boxes and prices only.
- Message-card preview.
- Clear delivery-date wording from the dispatch rules.
- The existing quote path for corporate orders.

Done when `/gifting`, `/occasions` and one `/occasions/<occasion>` page pass the capture grid, and `tests/stage5b-destinations.test.tsx` and `tests/premium-gifting-browser.test.tsx` pass.

### AG-4 Harvest Reels, ready for real videos (`ag/<date>-reels`)
Files: new `src/components/home/HarvestReels.tsx` and `src/config/harvestReels.ts`. Ask Claude before adding its slot in `HomePage.tsx`.

What to build:
- Vertical 9:16 cards with a full-screen viewer: swipe or arrow keys, tap for sound, close on Escape.
- Muted autoplay only while in view, with a poster image; reduced motion shows the posters only.
- Captions in EN, UR and AR.
- No view counts or likes.
- With an empty list (the default until the owner sends real clips) the component renders nothing.

Done when a unit test proves the empty list renders nothing and a browser test plays a small fixture clip.

### AG-5 Packaging print files (`ag/<date>-packaging-print`, documents only)
Folder: `docs/design/packaging-20261201/`.

Pieces:
- A round jar label (60 mm).
- A pouch label (A7).
- A gift-box sleeve.

Each piece carries:
- Logo, البرکہ, the tagline.
- Product name in EN and UR, net weight.
- Packed-on and best-before fields, "Packed in Lahore, Pakistan".
- allbarka.com and the WhatsApp number from `STORE_CONFIG.whatsappDisplay`.

Format: SVG and PDF, 3 mm bleed, CMYK note, Urdu text converted to outlines. Not allowed: sacred text, health claims, certification marks.

Done when the files open and print-preview cleanly and a mock-up sheet shows all three. This task touches no site code, so it can run next to another task.

### AG-6 Site-wide consistency pass (`ag/<date>-consistency`, run alone)
Scope: every customer route in `src/App.tsx`, excluding admin and staff.
- Dark mode on every page.
- RTL layout for UR and AR.
- Leftover English-only strings.
- One type scale and spacing rhythm, for example the gap between the breadcrumbs and the first content.
- 44 px targets, focus rings and image alt text.

Deliver a before/after capture grid. It touches many files, so no other `ag/*` branch may be open at the same time.

### AG-7 Speed (`ag/<date>-speed`, after AG-1 to AG-3 are merged)
Goal: mobile Lighthouse on `/`, `/shop` and `/product/pista` reaches LCP under 2.5 s, CLS under 0.1 and TBT under 200 ms.

Method: image sizes and formats, lazy loading below the fold, route-level code splitting.

Report the before and after numbers in the handoff note.

## 5. Checks before every `/handoff`

1. `npm run typecheck`
2. The targeted tests named in the task, then the full suite: `npm test` (Node 24). On Node 22, swap `--test-isolation=none` for `--experimental-test-isolation=none` in a temporary copy of `scripts/run-all-tests.mjs`.
3. `npm run build 2>&1 | tail -3` ends with "Release privacy audit passed".
4. Capture grid in `docs/design/<task>-<date>/` as `.webp`:
   - 390×844 and 1440×900;
   - EN, UR and AR;
   - light and dark;
   - plus the key interaction states.
   For clean captures, pre-set `localStorage` keys `allbarka_consent_v1`, `allbarka_language` and `allbarka_theme`.
5. The handoff note lists:
   - files changed;
   - commands with their result lines;
   - what is left;
   - owner decisions needed.

Then the owner sends Claude one line, for example "ag/20261202-shop-cards push ho gaya, review aur merge karo". Claude reviews, merges, deploys and checks the live site.

## 6. Still waiting on the owner (do not invent these)

- Real packaging photos.
- Print budget.
- Dispatch cut-off (6 PM or earlier).
- Whether the 1 kg price gets a discount.
- Whether Facebook and Instagram are active.
- A founder story (voice note is fine).
- The GA4 Measurement ID.
- A yes for the live Firestore name update آل برکہ → البرکہ (dry-run count first).
- The true origins of the 32 older products.
- Importing the n8n WhatsApp-ref step in `n8n/whatsapp-order-ref-20261201/`.
