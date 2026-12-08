# Claude session handoff — 5 to 8 December 2026

Owner: Taha (replies in Roman Urdu, short, step by step; free tools first).
Deploy branch: `claude/celebrations-foundation-20261112` (every push deploys allbarka.com through Railway).
Last commit at handoff: `ae2c23a` (working tree clean, pushed, Railway deploy SUCCESS).
Full offline suite at handoff: 1068 tests, 1067 pass, 0 fail, 1 skipped.

## 1. What this session finished

| Commit | What |
|---|---|
| `3137832` | Home voice record button: stop square + live level bars, never dead or self-restarting, outside tap / Escape / ✕ close (not while recording), 8 s permission hint, Try again. |
| `5bd703f` | Award redesign phases 1–2 on the hidden, noindex `/preview/award` (Dastarkhwan home). |
| `15dab73` | Award phase 3: pantry `/preview/award/shop` and product page `/preview/award/product/:id`. |
| `2821c67` | Speed step 1a: 480 px copies of 176 photos + srcset; shop/product code prefetched after the home loads. |
| `ae2c23a` | Speed step 1b: GSAP off the home's first load (hero lid armed with plain styles; story band without GSAP). |

Also checked (no change needed): **reviews** are drafts until an admin publishes them (`src/lib/reviewsRouter.ts`, audit log, Firestore rules deny clients); the public API returns published reviews only.

## 2. Owner decisions (binding until the owner changes them)

1. **Live design stays.** The award redesign (Dastarkhwan + Atelier) is **paused**; it stays on `/preview/award` (noindex, unlinked) and resumes after the live site's gaps are closed and launched. Owner felt the live page currently looks better and the preview lacked detail (sign-in menu, full view page, image perfection).
2. **Roadmap order (step by step, the owner's words: server management, CI, guardrails, RAG, everything a proper website has):**
   1. Mobile speed (loading screen + background loading) — **in progress**.
   2. CI and deploy guardrails.
   3. Server management (uptime/alerts, error tracking, backups, replica decision — say the cost first).
   4. Security guardrails.
   5. RAG knowledge system for Barkat AI (grounded answers with sources; free retrieval; no invented prices/claims). The owner wrote "ریک سسٹم"; read as RAG — confirm if unsure.
   6. Live-site gaps and launch checklist, then return to the award redesign.
3. **Assets:** free only (existing owner-approved photos + code). No paid generators without a new yes.
4. **AI imagery rule:** only real AllBarka products/packaging; **no faces, hands or people**; original and professional.
5. **Lenis** smooth scroll was approved (installed, used only by the award preview).
6. **Loading screen:** the existing index.html lid-lift opener *is* the loading page (first visit to `/`); keep it.

## 3. Step 1 (mobile speed) — status and next actions

Measured with Lighthouse 12, mobile, on the local production build behind a gzip proxy (production is gzip via Railway edge). Reproduce with `scripts/perf/lighthouse-mobile.sh` (see §6).

| Metric (home `/`) | Before (5 Dec) | Now (8 Dec) |
|---|---|---|
| Performance score | 55 | ~57 |
| First contentful paint | 4.0 s | 3.7 s |
| Largest contentful paint | 6.7 s | 5.5 s |
| Page weight | 1.38 MB | 1.15 MB |
| Accessibility / SEO | 100 / 100 | unchanged |

Why the score is still low: the main bundle `index-*.js` is ~230 KB gzip (all EN/UR/AR strings, catalogue seed via `catalog-products` chunk ~72 KB, every home section) and must download and run before the first paint.

Next actions (in this order), target 80–90:
1. Load UR/AR translation dictionaries only when that language is chosen (EN stays in the main bundle).
2. Make the catalogue seed (`src/data/products.ts` chunk) load in the background; render from `/api/catalog` or skeletons first.
3. Lazy-load below-the-fold home sections (concierge, story band, atelier, reviews) — careful: SSR tests render `HomePage` with `renderToStaticMarkup`; keep their markup or update the tests deliberately.
4. Re-measure; record numbers in `docs/CURRENT_STATE.md`.

## 4. Waiting on the owner

- Railway: switch on **"Wait for CI"** (deploys wait for GitHub checks).
- Security: 2FA on the 3 admin accounts; Firebase Storage rules check; service-account key count.
- Product truth: G5 dispatch cutoff; G10 Ajwa text; G11/G11b origin words in product **names** ("Iranian", "Chilean", "Mountain", "Organic") **and in descriptions** (e.g. Medjool desc says "Panjgur, Balochistan").
- Photography: a consistent professional set (same angle, light, scale) is the biggest gap for "top 1%" quality; owner side.

## 5. Award preview (paused) — where it is

- Live URLs: https://allbarka.com/preview/award , `/preview/award/shop`, `/preview/award/product/medjool-dates` (noindex; `routeDocument` returns 200 + noindex).
- Code: `src/award/` (see `docs/design/AWARD-REDESIGN.md`), route chunk CSS `src/award/award.css`, cut-outs `public/images/award/plates/` from `scripts/award/make-plates.py` (rembg, offline).
- Tests: `tests/award-preview.test.tsx` (6).
- Concept canvas (3 directions): https://claude.ai/artifact/PeANaAavvYUHGDDTXdVCt1
- Screenshots: `docs/evidence/award-preview-20261208/`.
- Owner feedback to address before resuming: images not consistent (angled AI-style pack shots, varied scale), missing sign-in/account menu, missing full-view (quick view) page with its own vibe, detail polish.

## 6. How to work on this repo (cloud workspace or PC)

- Node 22 locally: the runner needs `--experimental-test-isolation=none`:
  `sed 's/--test-isolation=none/--experimental-test-isolation=none/' scripts/run-all-tests.mjs > scripts/.local-run.mjs && node scripts/.local-run.mjs; rm scripts/.local-run.mjs`
  then always `git checkout HEAD -- docs/evidence/error-surfaces/`.
- Single test: `node --experimental-test-isolation=none --import tsx --test tests/<file>.test.tsx`.
- Local production server: `npm run build && PORT=3200 NODE_ENV=production node build/server.cjs`.
- Mobile speed: `scripts/perf/lighthouse-mobile.sh /` (starts a gzip proxy on 3300 in front of 3200; needs Chromium — set `CHROME_PATH`).
- Railway: project `38281b46-1362-4307-8c2e-7633570fa37b`, service `c5ba8961-3b40-4df6-ae1f-e36bf98dad18`, env `0ae5a09d-9763-41f1-b635-d096d6a07904`. Healthcheck `/api/health`.
- Built-in browser on the owner's PC: when the pane is hidden, `requestAnimationFrame` does not run, so animation checks there are not valid — verify motion with local Playwright instead.
- Screenshots with Playwright: block nothing; click the cookie notice's "Reject" (privacy-first); fonts can be served locally from `@fontsource` packages.

## 7. Start prompt for the next chat (paste as the first message)

> AllBarka continue karo. Pehle `docs/handoffs/20261208-claude-session-handoff.md`, `docs/CURRENT_STATE.md` aur `docs/PENDING_WORK.md` parho (repo Taha7869/AllBarka-34, branch `claude/celebrations-foundation-20261112`). Live design wohi rahega; award preview paused hai. Roadmap Step 1 (mobile speed) ka baqi kaam shuru karo: UR/AR translations alag load, catalogue seed background mein, home ke neeche wale sections lazy. Har step ke baad tests, Lighthouse numbers aur short Roman Urdu report. Phir Step 2 (CI guardrails).

## 8. Addendum — evening of 8 December 2026 (next Claude session)

Done: speed steps 1c-1e (`27fd7d7`, `534e93e`, `4fc53a6`) and roadmap step 2 CI/deploy guardrails (`2091258`). Numbers and details: `docs/CURRENT_STATE.md` "Last changes".

New ways the repo works:
- Three package.json `imports` switch browser vs Node: `#i18n-extra` (UR/AR lazy), `#catalog-seed` (lean seed in the browser, full seed in Node), `#home-sections` (lazy below-fold home sections in the browser, real components in Node so SSR tests keep their markup).
- After editing `src/data/products.ts` or any `src/contexts/*Translations.ts`: `npm run generate` (the build runs it). Tests `i18n-locales` and `catalog-seed-lean` fail when the committed generated files are stale; CI also fails if the build changes a tracked file.
- `npm run check:budget` after a build: first-paint bundle budget (`scripts/ci/bundle-budget.json`). Raise a number only on purpose, with a reason.
- the `live-deploy` job in `.github/workflows/offline-verification.yml` runs after CI on the deploy branch: waits for allbarka.com to report the commit in `/api/health`, then read-only smoke checks.
- Lighthouse in the cloud workspace scores lower than on the earlier machine (slower CPU); compare before/after on the same machine, median of 3.

Next (owner chooses order): finish step 1 (first paint now waits on the 75 KB CSS and Google Fonts: split route CSS, self-host fonts with preload), or step 3 server management (uptime/alerts, error tracking, backups — say the cost first). Owner click still open: Railway "Wait for CI".
