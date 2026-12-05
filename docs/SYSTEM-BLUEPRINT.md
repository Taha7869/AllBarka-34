# AllBarka System Blueprint — the 7-floor constitution (Floors 0–6)

> Status: adopted 4 December 2026 (owner request); Floor 6 added the same day. Applies to every PR by Claude, Antigravity or a human.
> Repo: `Taha7869/AllBarka-34`. Deploy branch: `claude/celebrations-foundation-20261112` (Railway → allbarka.com on every push).
> This file describes **what the code actually does today**. Where the owner's intent and the code differ, the difference is listed under "Current gaps", not silently "fixed".

AllBarka is built as a gifting and luxury-commerce operating system, not just a storefront. Code lives on seven floors. **A floor may call the floor directly below it through a named contract. It may never reach around that contract.**

| Floor | Name | Owns | Must never |
|---|---|---|---|
| 0 | Foundation | runtime, data store, assets, time | contain business rules hidden in config |
| 1 | Security & governance | auth, roles, validation, limits, PII, brand compliance | be bypassed by any other floor |
| 2 | Storefront (Living Gallery) | customer UI, EN/UR/AR, light/dark, mobile/desktop | talk to Firestore directly or decide prices |
| 3 | Operations | catalog admin, orders, prep queue, fulfilment, staff roles | trust browser-sent prices, totals or roles |
| 4 | AI concierge & voice | grounded answers, voice-to-text | invent prices, stock, weights or delivery promises |
| 5 | Event connectors | n8n, WhatsApp, Sheets, team alerts | block or fail a customer checkout |
| 6 | Social, content & growth | Instagram/Facebook/WhatsApp broadcasts, Reels, Meta Ads, campaigns, attribution | track anyone without consent, or make claims the website cannot back |

---

## Floor 0 — Foundation

- **Runtime:** React 19 + Vite 6 + TypeScript + Tailwind 4 + React Router 7 in the browser; Express `server.ts` on Node ≥ 22.12 (CI: Node 24). Built to `dist/` and `build/server.cjs`.
- **Data:** Firebase project `allbarka-live` (Firestore, Auth, Storage). The server uses Firebase Admin; the browser uses only Auth plus the few rule-permitted reads.
- **Assets:** brand imagery under `public/images/<set>-<yyyymmdd>/`. The current branded set is `public/images/branded-20261203/` (products, story, covers), mapped in `src/data/products.ts` (`BRANDED_PRODUCT_PHOTOS`) and `src/config/brandedImagery.ts`. Replacing an asset in place is logged in `trash.md`. Only photos whose label matches the real product may be used.
- **Time discipline:** all cutoffs, dispatch dates and "today" are calculated in `Asia/Karachi` by `src/lib/deliveryCalendar.ts`. **The current code cutoff is 18:00 PKT, Monday–Saturday; Sunday is closed.** The owner has mentioned a ~15:00 same-day Lahore cutoff; see gap G5. Never use the browser's local time for a business decision.
- **Fonts (owner lock, 4 Dec 2026):** Cormorant Garamond (Light + Italic) for display, Inter for body, Noto Nastaliq / Amiri for Urdu / Arabic.

## Floor 1 — Security & governance

- **Firestore rules** (`firestore.rules`): default deny. `orders`, `products`, `coupons`, `reviews`, `inquiries`, `quotes` are server-only. A customer reads only their own `users/{uid}` profile and sub-collections, and can write only whitelisted contact fields. `content/**` is public-read and must only hold data that is already public (see G3).
- **API boundary:** every write goes through Express. Validation is hand-written and bounded per route (string length caps, whitelists, `src/lib/catalogSchema.ts`, `orderValidation`). There is no schema library yet (G1). JSON bodies are capped at 128 kB.
- **Rate limits:** `express-rate-limit` for auth, orders, quote, tracking, coupons, AI chat, AI messages, contact, consent, events, reviews and webhooks. `trust proxy` is configured for Railway, so limits key on the real client IP.
- **Auth and roles:** session cookie / ID token → `requireAuth`; `requireAdmin` re-checks the **current** admin account on every request, so a removed admin's old token is useless. Staff (`src/lib/staffAccess.ts`) is **orders read-only** (`orders_read`), and staff export is refused.
- **Webhooks:** WhatsApp `POST /api/webhooks/whatsapp` checks `X-Hub-Signature-256` HMAC over the raw body with `timingSafeEqual`, and refuses when the secret is not configured. n8n integration routes require `x-allbarka-integration-secret` (≥ 32 chars, constant-time compare).
- **PII:** order reads are owner, admin, or guest-claim-token (SHA-256 hash, with expiry) only, and return 404 otherwise. `sanitizeOrderForCustomer` strips internal fields. Responses with personal data use `Cache-Control: private, no-store`. Supplier costs and draft products never reach the browser.
- **Pricing (RULES R05):** the server alone computes prices, delivery, coupons, MOQ and totals. Never change server pricing policy to "fix" a data anomaly.
- **Brand compliance:** no Qur'anic verses, divine names or other sacred text on **disposable** inserts, sleeves, tags or box prints that AllBarka produces. Seasonal greetings such as "Eid Mubarak" or "Ramadan Kareem" are fine. Product facts, reviews and certifications must be real; there are no fake badges or "Save %" claims.

## Floor 2 — Living Gallery storefront

- Pages: `src/pages`. Shared components: `src/components`. Home sections: `src/components/home`. Styles: `src/styles/*.css` plus tokens in `src/index.css` and `src/styles/tokens.css`.
- Mobile and desktop are **separate compositions**, not one layout squeezed down: phone hero fold, tab bar, pinned occasion photo; desktop editorial grid.
- Every customer string exists in EN / UR / AR. RTL layouts mirror (arrows flip, marquee direction flips). Light and dark themes both pass contrast checks. Controls are at least 44 px. `prefers-reduced-motion` removes movement but keeps all content.
- Gifting flows: Celebrations pages, Gift Finder / Hamper Builder, Daily Pantry, Royal Gift Hamper and the 4-compartment Wedding Bid & Tasting Box are presented here and **priced by the server**.
- The storefront reads data only through hooks and contexts that call `/api/*` (`CatalogProvider`, `StorefrontContentProvider`, `MerchandisingProvider` …). No component imports Firebase Admin or server routers.
- Motion: CSS for small effects; GSAP core (`gsap`, no paid plugins) for the hero lid-lift and the scroll-drawn برکت. Gold mehrab or jaali hairlines appear only on selected hero, occasion and story frames (`MehrabFrame`), never on product cards.

## Floor 3 — Operations

- **Catalog admin:** `src/lib/catalogRouter.ts` + `catalogStore.ts`, with revisions, draft privacy, templates and translations. The editor is `AdminItemForm.tsx`.
- **Orders:** statuses are exactly the live Order_Control sheet values in `src/lib/orderStatuses.ts`: `ORDER_RECEIVED → CONFIRMED → PREPARING → DISPATCHED → OUT_FOR_DELIVERY → DELIVERED` (+ `CANCELLED`). `QUOTE_REQUESTED` is a separate, non-payable inquiry state.
- **Made-to-order:** gift boxes are assembled after confirmation (24–48 h prep). There is no pre-built box inventory. `PREPARING` is the prep queue.
- **Fulfilment:** Lahore same-day / next-day by the in-house rider, using the deliveryCalendar cutoff. Outside Lahore by courier. Both use the same status pipeline.
- **Roles today:** Owner/Admin (full) and Staff (orders read-only). Future departments (Packing Desk, Corporate Gifting Manager, Dispatch/Accounts) must be added as **named capabilities** in `staffAccess.ts` and checked on the server, never as UI-only hiding (G8).

## Floor 4 — AI concierge, voice and grounded answers

- Chat: browser `src/services/aiConcierge.ts` → `/api/concierge/chat` → `src/lib/aiChatRouter.ts` → `src/services/n8nAIConsultant.ts`. Provider keys exist only on the server.
- **Grounding:** each answer is built from `getCustomerVisibleCatalog()` (published, priced, in-stock variants only). Product cards, prices and links in the reply are rendered **deterministically from the catalog**; the model's own wording is shown only after a sentence-level guard removes every price, promise or claim. When the catalog is unreachable the bot switches to "no exact prices" mode and hands off to WhatsApp.
- **Voice (VOICE-01/02):** `VoiceInputButton` → `voiceInput.ts` → `/api/concierge/transcribe` → `voiceTranscription.ts` (Groq `whisper-large-v3`). Limits are in `src/lib/voiceLimits.ts`: 45 s capture, 60 s hard limit, 16 kHz, 4,000-char transcript. The transcript is always editable before it is sent.

## Floor 5 — Event-driven connectors

- Orders are saved first, then a **durable outbox** (`src/services/orderOutboxWorker.ts`) delivers to n8n with retries (max 5). The checkout response says `managedBy: 'durable-outbox', deliveryVerified: false`, so a dead connector can never fail or slow a checkout.
- n8n workflows (`n8n/`) write to the existing **Order_Control** Google Sheet (`n8n/OrderControl.gs`) and team alerts. Status changes come back through the authenticated n8n commerce router.
- WhatsApp Cloud API: signed webhook in, template messages out through n8n. Website and WhatsApp order channels stay separate until an explicit integration change.

## Floor 6 — Social media, content and brand growth

- **Channels:** Instagram `@allbarka.pk` (`STORE_CONFIG.social.instagramUrl`), Facebook, WhatsApp broadcasts (through the Floor 5 Cloud API and approved templates only), short-form Reels (harvest, Lahore hand-grading and packing craft) and a Meta Ads funnel.
- **One asset source:** the website set under `public/images/branded-<date>/` and the owner's high-res JPG master set (kept off the repo, e.g. `highres-jpg/` from the 4 Dec master ZIP) are the only sources for posts, grid and ads, so every channel shares one emerald, gold and ivory identity. A photo may only show a product whose pack label matches it (same rule as Floor 0).
- **Attribution (today):** first-party, anonymous demand counts (`src/lib/demandTracking.ts` → `/api/events`: `product_view`, `add_to_cart`, `checkout_start`; the server adds `order_placed`, `quote_request`, `ai_chat`). They are gated by the consent banner (`src/lib/consent.ts`, with `necessary` / `analytics` / `marketing` categories), Do-Not-Track and Global Privacy Control.
- **Attribution (next):** one central helper that maps the store's events to `view_item`, `add_to_cart`, `whatsapp_order_click`, `begin_checkout`, `purchase`. It sends a Meta Pixel / CAPI event **only** when `marketing` consent is given, and keeps the `utm_source` / `utm_medium` / `utm_campaign` of the landing visit for the order record. There is no Pixel and no UTM capture in the code yet (gap G12).
- **UTM rule:** every link in a post, story, ad or broadcast carries `utm_source` (instagram, facebook, whatsapp, meta_ads), `utm_medium` (social, story, reel, paid, broadcast) and `utm_campaign` (`<yyyymm>-<playbook>`, e.g. `202612-shaadi-bid-boxes`).
- **Seasonal playbooks:** see `docs/growth/CAMPAIGN-PLAYBOOK.md`: Shaadi bid boxes (Dec–Feb), Ramadan pre-order (from Jan 2027), corporate gifting, and a tasting-box offer for cold traffic. `/journal` guides are repurposed as carousels and Reels.
- **Compliance:** no Qur'anic verses or sacred names on disposable packaging or promo items; no health or medical claims that are not proven (oils, shilajit, honey, seeds); no fake reviews, badges or "Save %"; prices and delivery promises in posts must match the website. Leads from DMs and comments go to Floor 5 (WhatsApp → n8n → Order_Control), never into a private spreadsheet.

## Floor contracts: owner, input → output, and what happens when it fails

| Floor | Owner | Input → output | If it fails |
|---|---|---|---|
| 0 Foundation | Claude (code), owner (Railway, Firebase billing) | push to deploy branch → Railway build → allbarka.com | Build fails → previous deploy stays live; Firestore down → catalogue falls back to seed data and `/api/commerce/readiness` reports not ready; an order is confirmed only after it is durably saved |
| 1 Security | Claude | request → auth / limits / validation → allowed or 4xx | Any doubt → deny (default-deny rules, 404 for others' orders) |
| 2 Storefront | Antigravity (AG tasks), Claude (home, review) | `/api/*` data → pages EN/UR/AR | API error → must show a retry state, never invented prices (check on each AG task) |
| 3 Operations | Owner + staff in Admin | confirmed order → PREPARING → DISPATCHED → DELIVERED | Staff read-only; status changes only by admin or authenticated n8n |
| 4 AI & voice | Claude | question / voice → grounded answer from the visible catalogue | Catalogue or provider down → "no exact prices" mode + WhatsApp handoff |
| 5 Connectors | Owner (n8n, WhatsApp, Sheets), Claude (outbox code) | saved order → outbox → n8n → Order_Control + team alert | Connector down → order stays saved; outbox retries (max 5); checkout never waits |
| 6 Growth | Owner (content), Claude (tracking code) | post / ad with UTM → landing page → order | No consent → no tracking; ads link only to live pages and real prices |

## Traceability: one reference end to end

`AB-YYYYMMDD-XXXX` (website order) or `AB-WA-XXXXXX` (one-tap WhatsApp order) is the single key:
checkout response → Firestore `orders/{id}` → outbox job → n8n → Order_Control row → WhatsApp confirmation → Admin order page (packing note lists add-ons such as the green glass bottle) → customer `/track`. Never create a second ID for the same order in a new tool; carry this one.

## Automated guardrails (rules enforced by code, not only by docs)

- `npm run build` → `scripts/audit-release.mjs`: privacy audit of the browser bundle (no private keys, no server secrets).
- `tests/brand-guardrails.test.ts`: no "certified/organic" origin or fake discount tag in product data; no sacred text in printed design-collection names; no private keys or provider tokens (OpenAI, Groq, OpenRouter, Meta) in source, scripts, n8n or agent files; the home promise band never promises same-day.
- `tests/origin-alignment.test.ts`, `tests/green-glass-bottle.test.ts`, `tests/branded-draft-photos.test.ts`: origins, add-on pricing (incl. free-delivery threshold) and photo truth.
- CI (`.github/workflows/offline-verification.yml`): typecheck, hooks lint, build and the full offline suite on every push.

## Lean stack: what we use, and what we deliberately do not (yet)

| Layer (generic diagrams) | AllBarka uses | Not adding until there is a real need |
|---|---|---|
| Frontend | React 19, Vite 6, TypeScript, Tailwind 4, GSAP core | Next.js (no SSR need yet) |
| Backend & APIs | Express (`server.ts`) on Node | GraphQL, Go/FastAPI services |
| Data & cache | Firestore + in-process caches | Postgres, Redis, Kafka (traffic does not need them) |
| LLMs | server-side provider via n8n consultant; Groq Whisper for voice | self-hosted models in production |
| Agents & orchestration | n8n workflows; Claude + Antigravity for building | LangChain/CrewAI inside the store |
| RAG | catalogue-filtered context (`aiBuddyResolution.ts`), deterministic product cards | vector DB (the catalogue is small enough to filter) |
| Testing & CI | node:test + Playwright, GitHub Actions | extra test frameworks |
| Deploy | Railway (one service) | Kubernetes, Terraform |
| Observability | `/api/health`, `/api/commerce/readiness`, outbox diagnostics, Railway logs | Grafana/Prometheus; error tracking is gap G16 |

Rule: a new tool joins only when a gap in this file names the problem it solves, and AGENTS.md requires explaining any new dependency first.

---

## Current gaps and boundary audit (4 Dec 2026)

Found by reading the code on the deploy branch. **No critical (exploitable today) security bug was found.** Nothing below was changed silently; each item has an owner or a next step.

| # | Floor | Gap | Risk | Next step |
|---|---|---|---|---|
| G1 | 1 | No shared schema layer: each route validates by hand, and limits are inconsistent (gift message capped at 200 / 250 / 500 / 1000 chars in different places). | Medium: easy to miss a field on a new route | Add `zod` at the API boundary for **new** routes first (new dependency, explain before installing per AGENTS); unify gift-message max to one constant. |
| G2 | 1 | Logged-in customer endpoints have no rate limiter: `POST /api/loyalty/redeem`, `POST /api/orders/claim`, `POST/DELETE /api/me/occasions`, `POST /api/coupons/welcome/claim`, `GET /api/orders/:orderId`. | Low–medium: a signed-in user could spam them | Add a per-uid limiter (≈30/min) in `server.ts`. Out of scope for the home-redesign branch; do it as its own small PR. |
| G3 | 1 | `content/**` is public-read in Firestore rules. Today it holds only bank/wallet details, which are public by design. | Low now; high if someone stores private data there later | Rule: never store private data under `content/`; consider narrowing to `content/paymentDetails`. |
| G4 | 4 | Until 5 Dec the model's own words were **never shown**: every reply was one of 4 fixed openings plus catalogue lines, so the concierge read like a template. | — | **Closed 5 Dec:** `sanitizeConversationalProse()` shows the model's wording but drops every sentence with a price, %, "free", delivery timing, stock count, certification/medical claim, origin, unit/MOQ, code or link; prices still come only from catalogue lines; approved opening only as fallback. Tests: `tests/ai-natural-replies.test.ts` + the 20 Stage-7 safety tests. |
| G5 | 0/3 | Dispatch cutoff: code says **18:00 PKT**; the owner's brief says **~15:00** for same-day Lahore. | Wrong promise to customers if the brief is right | **Owner decision.** Then change only `deliveryCalendar.ts` and its tests. |
| G6 | 0 | Asset naming drift (brief said `branded-20261201`). | None | **Closed:** real sets are `branded-20261203` and `branded-20261204`. |
| G7 | 1 | Brand rule on sacred text exists only as policy. Customer gift messages are free text and get printed. | Medium (religious respect, disposal) | Packing Desk checklist: if a message contains a verse or sacred name, print it on a keepsake card, not on disposable inserts. Optional soft warning at checkout. |
| G8 | 3 | Only Admin and Staff (read-only) roles exist. Department roles are not modelled yet. | Low now; blocks team growth | Capability map (`orders.read`, `orders.prep`, `dispatch.update`, `payments.verify`, `corporate.quotes`) enforced in `staffAccess.ts`. |
| G9 | 2 | Some older docs (AGENTS.md "Preserve Playfair Display") predate the Cormorant lock. | Confusion for agents | **Closed** in AGENTS.md. |
| G10 | 0/2 | `ajwa-dates` is titled "Ajwa Dates Madina", but its description says "Irani Muzafati dates" and its origin says "Irani Muzafati · Packed in Pakistan". | High (product truth) | **Owner decision:** which product is it really? Then fix title, description and photo together. |
| G11 | 2 | Some product names still carry unproven claims: "Organic Chia Seeds", "Wild Organic Honey", "Organic Hair Growth Oil", "Cold-Pressed Mustard Oil", and the oils category "Cold-Pressed … Single First Extraction" banner. | Medium (trust, ads policy) | Owner confirms, or rename (e.g. "Pure Chia Seeds", "Wild Forest Honey" to match its jar label). |
| G11b | 2 | Older product **names** still claim origins (e.g. "Roasted Iranian Pistachios", "Chilean Walnuts", "Golden Mountain Almonds") although their origin labels now say "Hand-Packed in Pakistan". | Medium (truth) | Owner confirms each origin or approves neutral names (seed + live Firestore, same aligner pattern). |
| G12 | 6 | No UTM capture or Meta Pixel/CAPI yet; demand events are anonymous counts only. | Low now; blocks ad measurement | Central event helper + UTM-on-order (marketing consent only), as described in Floor 6. |
| G13 | 1/0 | ORIGINS-1201: live Firestore copies held old origins. | — | **Closed 4 Dec:** owner ran the aligner (40 docs updated; dry-run now toUpdate 0). |
| G14 | 3 | Green glass bottle Phase 1 is a cart-level add-on (all oils in the bag). The one-tap PDP WhatsApp order (AB-WA-…) cannot carry it yet. | Low (add-on is OFF) | Phase 2 after AG-1: a per-product bottle selector on PDP and Quick-Add, carried in the cart line, server price and AB-WA message. |
| G15 | 2 | Home page shows a small layout shift (CLS ≈ 0.03) from the content container while scrolling. | Low (under 0.1 "good") | Find the late-sizing element above the pantry section and reserve its height. |
| G16 | 0 | No client/server error tracking beyond Railway logs; a broken page for one customer is invisible until reported. | Medium | Add a free-tier error tracker (e.g. Sentry) with PII scrubbing, consent-neutral (no tracking cookies), after AG-1..3. |
| G17 | 2 | The `pista` seed carries a "Bestseller" tag with no sales data behind it. | Low (AG-1 removes badges from cards) | Drop the tag in data, or back it with real order counts. |

## How to use this on every PR

1. Name the floor(s) you touch in the PR description.
2. Changes on Floor 1 or 3 need server-side tests. UI-only checks are not enough.
3. Floor 2 changes need 390 px and 1440 px screenshots in EN and UR, plus a reduced-motion check.
4. Never move a rule up a floor: no price maths in components, no role checks only in UI, no connector call inside the checkout request.
5. Add new gaps to the table above instead of hiding them. Close a gap with a commit link.
