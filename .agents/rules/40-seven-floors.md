---
trigger: always_on
---
# Seven floors, 0–6 (system constitution)

Full text and the live gap list: `docs/SYSTEM-BLUEPRINT.md`. Read it before any change that crosses a floor.

0. Foundation — runtime, Firestore `allbarka-live`, assets in `public/images/<set>-<date>/`, all business time in `Asia/Karachi` via `src/lib/deliveryCalendar.ts`.
1. Security & governance — default-deny Firestore rules, server-side validation and rate limits, signed webhooks, PII via owner/admin/claim-token only, server-only pricing (R05), no sacred text on disposable inserts, no fake badges.
2. Storefront — EN/UR/AR + RTL, light/dark, separate mobile and desktop compositions, 44 px targets, reduced motion; reads data only through `/api/*` hooks.
3. Operations — Order_Control statuses only, made-to-order prep, Lahore vs courier fulfilment, roles enforced on the server.
4. AI & voice — answers grounded in the customer-visible catalog; prices/cards rendered from data, never invented; voice 45 s capture / 60 s limit, editable transcript.
5. Connectors — durable outbox; n8n, WhatsApp, Sheets and alerts can never block or fail checkout.
6. Social & growth — one branded asset source, UTM on every link, tracking only with consent (Pixel/CAPI only with `marketing` consent), no sacred text on disposable items, no unproven health claims, DM leads handed to Floor 5.

Every PR must:
- Name the floor(s) it touches in the description or handoff note.
- Keep each rule on its own floor: no price maths in components, no UI-only role checks, no connector call inside the checkout request, no Firebase Admin import in `src/components` or `src/pages`.
- Ship server tests for Floor 1/3 changes; 390 px + 1440 px EN/UR screenshots and a reduced-motion check for Floor 2 changes.
- Add any new gap to the "Current gaps" table in `docs/SYSTEM-BLUEPRINT.md` instead of hiding it; close gaps with a commit link.
