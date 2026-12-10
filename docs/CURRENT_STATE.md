# AllBarka — current state (handoff standard)

> One screen. Every agent updates "Last changes" at the end of a session. Longer history: `docs/handoffs/`, `docs/PENDING_WORK.md`.

## Live

- **Site:** https://allbarka.com (Railway service `allbarka-fullstack`, region asia-southeast1, 1 replica, healthcheck `/api/health`).
- **Deploy branch:** `claude/celebrations-foundation-20261112`. Every push deploys. Only Claude merges into it.
- **Data:** Firebase project `allbarka-live` (Firestore `(default)`, Auth). 3 website admins, 0 staff order-readers (5 Dec 2026).
- **CI:** `.github/workflows/offline-verification.yml` (typecheck, hooks lint, npm audit high+, build + privacy audit, no-drift check for generated files, first-paint bundle budget, full offline suite). Runs on the deploy branch and on PRs. After it, the `live-deploy` job in `.github/workflows/offline-verification.yml` confirms allbarka.com serves that commit and smoke-checks key pages/APIs (fails loudly if a CI-failed commit went live). Railway "Wait for CI": **to be switched on by the owner**.

## Roadmap (owner, 8 Dec 2026)

Live design stays; award preview `/preview/award` is paused. Steps: 1 mobile speed (main bundle split done 8 Dec; CSS/fonts next), 2 CI/deploy guardrails (done 8 Dec, owner click left), 3 server management, 4 security guardrails, 5 RAG for Barkat AI, 6 live-site gaps + launch. Details: `docs/handoffs/20261208-claude-session-handoff.md`.

## Open branches

| Branch | Agent | What | State |
|---|---|---|---|
| `ag/20261204-shop-cards` | Antigravity | AG-1 shop page + product cards | **Merged 5 Dec** after Claude review (Linux full suite 1061/0) |

## Waiting on the owner

- Security checklist in `docs/AGENT-OPERATIONS.md` §5 (2FA, Storage rules, service-account keys, staged Railway voice variables, Wait for CI).
- Product truth: G5 dispatch cutoff, G10 Ajwa text, G11 "Organic"/"Cold-Pressed" names, and origin words in product **names** ("Iranian" pistachios, "Chilean" walnuts, "California/Mountain" almonds …) (`docs/SYSTEM-BLUEPRINT.md`).
- Railway: switch on "Wait for CI" (the 2 voice variables are deployed and working since 5 Dec).

## Last changes (newest first)

- 10 Dec 2026, Claude: launch Day 1 (Firestore free plan). Quotes and coupon checks read only the cart's products (+ filled-gift recipe ingredients, also fixed in the order transaction) instead of ~260 docs; public catalogue checks one `catalogMeta/state` doc every 5 min and reloads only after an admin change (`markCatalogChanged`) or 3 h; storefront content, taxonomy, merchandising, add-ons and product media are cached per instance (`src/lib/publicReadCache.ts`) and cleared by admin writes. Read budget pinned by `tests/firestore-read-budget.test.ts`. Owner decisions: launch on COD + bank/Raast; business registration and a card/wallet gateway after revenue. Full suite 1082/0/1 skip.
- 8 Dec 2026, Claude: launch-readiness blueprint and roadmap written (https://claude.ai/artifact/Ks7rokqvMDWwiZbREyMT6i); owner's loading-page rule saved as `.agents/rules/50-loading-and-speed.md`. No code changed.
- 8 Dec 2026, Claude: roadmap step 2 (CI/deploy guardrails): npm audit (high+) gate, no-drift check after build, first-paint bundle budget (`scripts/ci/check-bundle-budget.mjs`), new `live-deploy` CI job (live commit + smoke checks, read-only), flaky batch-e waits raised. Owner: turn on Railway "Wait for CI".
- 8 Dec 2026, Claude: speed steps 1c-1e: UR/AR dictionaries are lazy chunks (`src/i18n/`, `npm run generate`), lean catalogue seed in the main bundle with the full seed in the background (`#catalog-seed`), below-fold home sections lazy after first paint (`#home-sections`). Same-machine Lighthouse mobile (local, gzip, median of 3): score 45 -> ~50, FCP 3.8 -> 3.5 s, LCP 5.6 -> 4.4 s, main JS 238 -> 185 KB gzip, first-view weight 1,104 -> 411 KiB, CLS 0.03. After editing `src/data/products.ts` or any `*Translations.ts`, run `npm run generate` (the build does it too). Full suite 1077/0/1 skip.
- 8 Dec 2026, Claude: session handoff written: `docs/handoffs/20261208-claude-session-handoff.md` (decisions, roadmap, speed numbers, how to resume, start prompt for the next chat). Speed tooling: `scripts/perf/`. Copy in the owner's Obsidian vault.
- 8 Dec 2026, Claude: speed step 1b: GSAP no longer on the home's first load (hero lid arms with plain styles and loads GSAP when it plays; the story band draws without GSAP). Lighthouse mobile (local, gzip): FCP 4.0 -> 3.7 s, LCP 6.0 -> 5.5 s, score ~57. Next: split the main bundle (translations, catalogue seed, below-fold sections).
- 8 Dec 2026, Claude: owner decision: live design stays; award preview paused. Speed step 1a: 480 px copies of 176 catalogue/home photos with srcset (cards, quick view, collections), shop + product code prefetched after the home loads (not on Data Saver/2G). Lighthouse mobile (local, gzip): image weight 1.38 MB -> 1.15 MB, LCP 6.7 s -> 6.0 s; score still ~55 because first paint waits for JS (next: split JS, lazy-load below-fold sections, defer gsap).
- 8 Dec 2026, Claude: award phase 3 on preview: pantry `/preview/award/shop` (search, category chips, every live product as a plate) and product page `/preview/award/product/:id` (weight, quantity, add to bag; allergens and storage facts; packaging/quotes keep the live product page). Full suite 1067/1067.
- 8 Dec 2026, Claude: award redesign phases 1-2 on the hidden noindex `/preview/award` (Dastarkhwan home: bowls gather round the barkat seal on scroll, chapter tables, plate sheet with add-to-bag, atelier teaser, house standard, published-only reviews). Lenis added (owner OK). Live home unchanged. Notes: `docs/design/AWARD-REDESIGN.md`.
- 5 Dec 2026, Claude: home voice button fixed — stop square + live level bars while recording, the mic never goes dead or restarts by itself, outside tap / Escape / ✕ close it (not while recording), 8 s permission hint, Try again after an error. Full suite 1061/1061.
- 5 Dec 2026, Claude: AI concierge shows the model's own (guarded) words instead of fixed templates; AG-1 shop cards reviewed and merged.

- 5 Dec 2026, Claude: `docs/AGENT-OPERATIONS.md` + this file; CI now also runs on the deploy branch.
- 4 Dec 2026, Claude: Shahi Dastarkhwan home redesign, 4 Dec master photos, origins aligned (seeds + live Firestore), green glass bottle add-on (OFF), 7-floor blueprint, security patch updates, admin grant and access-audit scripts.
