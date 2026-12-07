# Award redesign: Dastarkhwan + Atelier (owner-approved 6 Dec 2026)

Floors touched: 2 (Storefront). Owner decisions (5–6 Dec 2026, chat):
- Concept: **Dastarkhwan + Atelier**. Home = a dastarkhwan that sets itself; Gifting = live box builder.
- Assets: **free only** — existing owner-approved photos + code. No paid generators.
- AI imagery: only real AllBarka products and packaging; **no faces, hands or people**; original and professional.
- Launch: build on the hidden, noindex **`/preview/award`** route; switch live only after the owner says OK.
- Smooth scroll: **Lenis** approved (MIT, ~3 KB). GSAP ScrollTrigger and three.js were already installed.
- Reviews: unchanged rule — customer reviews are drafts until an admin publishes them; award pages render published reviews only.

## Where things live
- `src/award/` — `paths.ts` (`AWARD_BASE`, flip to `''` at switch), `awardCopy.ts` (EN/UR/AR), `plates.ts` (plate ids, labels, offers from the live catalogue), `useSmoothScroll.ts`, `AwardLayout.tsx` (header, dock, footer, plate sheet), `PlateSheet.tsx`, `pages/AwardHome.tsx`, `award.css` (scoped `.ab-root`, loaded with the route chunk from `App.tsx`).
- Cut-outs: `public/images/award/plates/<id>.webp`, made by `scripts/award/make-plates.py` (rembg, offline, free). Saffron uses the u2net cut (threads + brass spoon).
- `RootLayout` hides its own header, timer bar, breadcrumbs, footer, tab bar and sticky cart bar on award routes; cart drawer, auth, hamper builder and other overlays stay shared.
- Tests: `tests/award-preview.test.tsx`.

## Phases
1. Foundation + 2. Home Dastarkhwan — done (preview).
3. Pantry (`/preview/award/shop`, `shop/:category`) and product page (`/preview/award/product/:id`) — done (preview). Packaging, bid boxes and quotes link to the live product page for MOQ/options. Product descriptions are shown as stored; some carry origin wording awaiting the owner's G11 decision.
4. Atelier: three.js AllBarka box builder with 2D fallback.
5. Story, Journal, FAQ, Policies, 404, cart/checkout visual layer (no pricing logic change, R05).
6. QA (EN/UR/AR, 360–1440 px, 200 % text, reduced motion, Lighthouse, full suite) → owner OK → switch live (also restores the index.html lid-lift opener on `/`; AwardHome dispatches `allbarka:hero-ready`).
