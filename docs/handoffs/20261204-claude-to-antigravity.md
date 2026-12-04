# Handoff — Claude → Antigravity, 4 December 2026

Read this after `docs/handoffs/20261201-design-handoff-to-antigravity.md`. It replaces that note's section 1 (set-up) and adds what changed since. Task details for AG-1 … AG-7 there still apply, with the AG-1 changes below.

## 1. Fresh set-up (new folder; never reuse `AllBarka-34` or `ag/20261125-wow-home`)

The owner runs the PowerShell block given in Claude's report (fresh clone into `D:\AllBarka\AllBarka-design` from `origin/claude/celebrations-foundation-20261112`, then the setup script). Design work needs no secrets: press Enter when the script asks for an old `.env` folder.

## 2. What is now live on the deploy branch (do not redo or remove)

| Area | What changed | Files |
|---|---|---|
| Constitution | 7 floors (0–6), gap table, PR checklist | `docs/SYSTEM-BLUEPRINT.md`, `.agents/rules/40-seven-floors.md`, `AGENTS.md` |
| Type | Cormorant Garamond (Light + Italic) + Inter; Playfair removed | `index.html`, `src/index.css`, `src/styles/tokens.css` |
| Hero | Italic gold accent phrase; ivory gilded primary CTA + frosted glass secondary; GSAP lid-lift entrance; phone fold reserves the promise band | `PremiumHeroPrototype.tsx`, `home/heroMotion.ts`, `home/HeroFilm.tsx`, `cinematic.css` |
| Home | Promise band (3 true promises only); scroll-drawn برکت; mehrab frames on story + occasion photos; occasions: pinned arch photo + tap pills on phones; one-time photo tap hint on pantry cards | `home/PromiseMarquee.tsx`, `home/BarakahStoryBand.tsx`, `home/MehrabFrame.tsx`, `GiftingAtelierSection.tsx`, `home/PhotoTapHint.tsx`, `SignatureCollectionsSection.tsx` |
| Catalogue photos | 4 Dec master set: 20 label-matched photos in `public/images/branded-20261204/`; draft/admin products branded by id in `BRANDED_PRODUCT_PHOTOS`; oils back to the clear-bottle "kapra" family; dark-glass oil shots archived in `branded-20261203/products/` | `src/data/products.ts`, `productImages.ts`, `product-media.json` |
| Origins | Every older seed product says "Hand-Packed in Pakistan" (EN/UR/AR). Live Firestore copies: owner runs `scripts/align-origins-20261204.ts --dry-run` first | `src/data/products.ts`, `src/lib/originAlignment20261204.ts` |
| Green glass bottle | System add-on `premium-green-glass-bottle` (oils, Rs. 1,000 per bottle), **OFF** until the owner switches it on in Admin → Add-ons; server-priced through the existing add-on path | `src/lib/addonsCatalog.ts`, `tests/green-glass-bottle.test.ts` |

## 3. AG-1 (Shop page and product cards): owner's locked rules, 4 Dec

Files: only those listed for AG-1 in the 1 Dec note (`CategoryPLP`, `ProductCard`, `ProductCardSkeleton`, `CatalogFilterSheet`, `CategoryQuickPills`, `QuickViewModal`, listing part of `ShopPage`, new `src/styles/shop.css`).

- 390 px card: branded photo, one-line name, "From Rs. X", and a one-tap "+" quick add. Nothing else on the card.
- Size chips and unit rates (per 100 g / per kg / per 100 ml) live inside the quick-add sheet (phone) or popover (desktop).
- Units follow the category: g/kg for dry fruits and dates, ml/L for oils, mg/g for saffron and specialty.
- No fake badges ("Bestseller", "Save %").
- **Leave a slot in the quick-add sheet for an oils "packaging" option.** Claude fills it in Phase 2 (per-bottle green-glass selector with cart line + server price + AB-WA message). Do not build the pricing yourself: that is Floor 1/3.
- Before any code: screenshots of `/shop` and `/shop/dry-fruits` at 390 and 1440 px, then a plan in Roman Urdu with the exact files.

## 4. Do not touch (Claude's files right now)

`src/components/home/*`, `PremiumHeroPrototype.tsx`, `GiftingAtelierSection.tsx`, `SignatureCollectionsSection.tsx`, `src/styles/cinematic.css`, `src/lib/addonsCatalog.ts`, `src/lib/orderValidation.ts`, `server.ts`, `src/data/products.ts`.

## 5. Open items that need the owner (do not invent answers)

From the blueprint gap table: G5 dispatch cutoff (code 18:00 vs ~15:00 in the brief), G10 `ajwa-dates` title vs "Irani Muzafati" text, G11 "Organic"/"Cold-Pressed" names, G13 the origins Firestore dry-run.
