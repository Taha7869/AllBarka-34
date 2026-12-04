# AllBarka System Blueprint — the 6-floor constitution

> Status: adopted 4 December 2026 (owner request). Applies to every PR by Claude, Antigravity or a human.
> Repo: `Taha7869/AllBarka-34`. Deploy branch: `claude/celebrations-foundation-20261112` (Railway → allbarka.com on every push).
> This file describes **what the code actually does today**. Where the owner's intent and the code differ, the difference is listed under "Current gaps", not silently "fixed".

AllBarka is built as a gifting and luxury-commerce operating system, not just a storefront. Code lives on six floors. **A floor may call the floor directly below it through a named contract. It may never reach around that contract.**

| Floor | Name | Owns | Must never |
|---|---|---|---|
| 0 | Foundation | runtime, data store, assets, time | contain business rules hidden in config |
| 1 | Security & governance | auth, roles, validation, limits, PII, brand compliance | be bypassed by any other floor |
| 2 | Storefront (Living Gallery) | customer UI, EN/UR/AR, light/dark, mobile/desktop | talk to Firestore directly or decide prices |
| 3 | Operations | catalog admin, orders, prep queue, fulfilment, staff roles | trust browser-sent prices, totals or roles |
| 4 | AI concierge & voice | grounded answers, voice-to-text | invent prices, stock, weights or delivery promises |
| 5 | Event connectors | n8n, WhatsApp, Sheets, team alerts | block or fail a customer checkout |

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
- **Grounding:** each answer is built from `getCustomerVisibleCatalog()` (published, priced, in-stock variants only). Product cards, prices and links in the reply are rendered **deterministically from the catalog**, not from model text. When the catalog is unreachable the bot switches to "no exact prices" mode and hands off to WhatsApp.
- **Voice (VOICE-01/02):** `VoiceInputButton` → `voiceInput.ts` → `/api/concierge/transcribe` → `voiceTranscription.ts` (Groq `whisper-large-v3`). Limits are in `src/lib/voiceLimits.ts`: 45 s capture, 60 s hard limit, 16 kHz, 4,000-char transcript. The transcript is always editable before it is sent.

## Floor 5 — Event-driven connectors

- Orders are saved first, then a **durable outbox** (`src/services/orderOutboxWorker.ts`) delivers to n8n with retries (max 5). The checkout response says `managedBy: 'durable-outbox', deliveryVerified: false`, so a dead connector can never fail or slow a checkout.
- n8n workflows (`n8n/`) write to the existing **Order_Control** Google Sheet (`n8n/OrderControl.gs`) and team alerts. Status changes come back through the authenticated n8n commerce router.
- WhatsApp Cloud API: signed webhook in, template messages out through n8n. Website and WhatsApp order channels stay separate until an explicit integration change.

---

## Current gaps and boundary audit (4 Dec 2026)

Found by reading the code on the deploy branch. **No critical (exploitable today) security bug was found.** Nothing below was changed silently; each item has an owner or a next step.

| # | Floor | Gap | Risk | Next step |
|---|---|---|---|---|
| G1 | 1 | No shared schema layer: each route validates by hand, and limits are inconsistent (gift message capped at 200 / 250 / 500 / 1000 chars in different places). | Medium: easy to miss a field on a new route | Add `zod` at the API boundary for **new** routes first (new dependency, explain before installing per AGENTS); unify gift-message max to one constant. |
| G2 | 1 | Logged-in customer endpoints have no rate limiter: `POST /api/loyalty/redeem`, `POST /api/orders/claim`, `POST/DELETE /api/me/occasions`, `POST /api/coupons/welcome/claim`, `GET /api/orders/:orderId`. | Low–medium: a signed-in user could spam them | Add a per-uid limiter (≈30/min) in `server.ts`. Out of scope for the home-redesign branch; do it as its own small PR. |
| G3 | 1 | `content/**` is public-read in Firestore rules. Today it holds only bank/wallet details, which are public by design. | Low now; high if someone stores private data there later | Rule: never store private data under `content/`; consider narrowing to `content/paymentDetails`. |
| G4 | 4 | The model's **free text** is not checked after the answer. Prices, cards and links are deterministic, but a sentence like "only Rs 900" or "arrives today" from the model is not stripped. | Medium (brand trust) | Add a post-answer guard: remove or replace any `Rs`/PKR amount or delivery-time promise not present in the rendered catalog facts. |
| G5 | 0/3 | Dispatch cutoff: code says **18:00 PKT**; the owner's brief says **~15:00** for same-day Lahore. | Wrong promise to customers if the brief is right | **Owner decision.** Then change only `deliveryCalendar.ts` and its tests. |
| G6 | 0 | Asset naming: the brief mentions `branded-20261201`; the real folder is `branded-20261203`. | None (docs drift) | Use the real path; keep this file as the reference. |
| G7 | 1 | Brand rule on sacred text exists only as policy. Customer gift messages are free text and get printed. | Medium (religious respect, disposal) | Packing Desk checklist: if a message contains a verse or sacred name, print it on a keepsake card, not on disposable inserts. Optional soft warning at checkout. |
| G8 | 3 | Only Admin and Staff (read-only) roles exist. Department roles are not modelled yet. | Low now; blocks team growth | Capability map (`orders.read`, `orders.prep`, `dispatch.update`, `payments.verify`, `corporate.quotes`) enforced in `staffAccess.ts`. |
| G9 | 2 | Some older docs (AGENTS.md "Preserve Playfair Display") predate the Cormorant lock. | Confusion for agents | Updated in AGENTS.md (this change). |

## How to use this on every PR

1. Name the floor(s) you touch in the PR description.
2. Changes on Floor 1 or 3 need server-side tests. UI-only checks are not enough.
3. Floor 2 changes need 390 px and 1440 px screenshots in EN and UR, plus a reduced-motion check.
4. Never move a rule up a floor: no price maths in components, no role checks only in UI, no connector call inside the checkout request.
5. Add new gaps to the table above instead of hiding them. Close a gap with a commit link.
