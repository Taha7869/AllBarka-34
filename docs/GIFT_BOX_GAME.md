# Gift Box Game ("Try your luck") and Featured Reserve controls

## What the customer sees
A small **Try your luck** button sits at the bottom-left of the homepage. Tapping it opens a
sheet where the customer:

1. picks a budget (for example Rs. 1,000 / 2,000 / 3,000),
2. taps the 3D gift box (emerald box, gold ribbon) to open it,
3. gets 1–3 deals that fit the budget, each with **Add to bag**,
4. sees the upsell offers you switched on: **Add all to bag**, "add Rs. X more for free
   delivery in Lahore", and an optional bonus code,
5. can press **Wrap it again** to try their luck again.

three.js is downloaded only when someone opens the game, so the homepage stays fast.
Reduced-motion users skip the animation and see the deals straight away.

## Admin: Store Merchandising panel
Open Admin → Catalog → **Store Merchandising**. Everything here uses **Save Draft** and then
**Publish Live to Store**; nothing changes on the live site until you publish.

### Featured reserve (homepage "Featured reserve, graded to order")
- Each tab: names in English / Urdu / Arabic, a "View all" link, Visible on/off,
  move up/down, remove.
- **Products in this tab**: search by name, ID or category and click to add. Up to 3 per
  tab, in the order shown. Inactive or out-of-stock products are skipped automatically, and
  a tab with no sellable products is hidden.
- **Add tab** creates a new seasonal tab (for example "Winter Warmers").

### Gift Box Game
| Setting | What it does |
|---|---|
| Show on store | Turns the side button on or off. |
| Seasonal title | Optional headline per language, e.g. "Eid luck box". |
| Budgets | 1–4 amounts in Rs., e.g. `1000, 2000, 3000`. |
| Deals revealed per opening | 1, 2 or 3. |
| **Option 1:** deal products | The pool the box picks from. Leave empty to use the Deals collection and bundles automatically. For each product the box shows the largest size that fits the budget. |
| **Option 2:** box-only discount | Extra % off only for the customer who opened the box. See below. Off by default. |
| **Option 3:** upselling | Free-delivery nudge (uses the Rs. 3,000 Lahore rule), "Add all to bag" button, and a bonus code chosen from the existing active promo codes. |

### Deal prices and "Original price"
Set the deal's lower selling price in the product's **Prices & availability** editor as usual.
The new **Original price** field next to each size is optional and display-only: the box shows
it struck through. It must be higher than the selling price. Checkout always charges the
selling price.

## Option 2 rules (box-only discount)
- When a customer opens the box, the server issues a one-time pass (Firestore collection
  `giftBoxPasses`, server-only by `firestore.rules`).
- At checkout the pass gives `percent` off **one unit of each revealed deal** (same product
  and size), capped by "Max discount per order" (0 = no cap).
- It is spent once, inside the same transaction that saves the order. A pass that matched
  nothing in the bag is not spent.
- It cannot be combined with a promo code, a patron reward or wholesale pricing. The checkout
  explains this to the customer and prices the bag normally.
- It expires after "Pass valid for (hours)". If a customer signed in when opening, only that
  account can use it.
- Opening a new box replaces the previous pass in that browser.
- It needs the live order database (Firestore). Without it the game still works, just
  without the extra discount.

Server pricing changes for this feature (authorised by the owner on 3 Dec 2026):
`orderValidation.ts` (pass discount added before shipping is calculated, so the Rs. 3,000
free-delivery threshold uses the discounted subtotal as before), `orderQuote.ts`,
`orderDatabase.ts` (read, verify, spend), `serverOrderService.ts` (idempotency hash includes
the pass only when one is sent). Existing promo, reward and shipping rules are unchanged.

## API
`POST /api/gift-box/open` `{ "budget": 2000 }` → `{ picks, pass, upsell }`.
Rate limited to 20 openings per 10 minutes per client. Unknown budgets return
`400 INVALID_GIFT_BUDGET`; a switched-off game returns `404 GIFT_GAME_DISABLED`.

## Go-live to-do
1. [ ] Review and merge the `feature/gift-reveal-box` branch into `main` on GitHub.
2. [ ] Deploy as usual (Railway/Netlify pipeline). New dependency: `three` (3D box).
3. [ ] Deploy Firestore rules (`firebase deploy --only firestore:rules`) so `giftBoxPasses`
       is locked to the server.
4. [ ] Admin → Store Merchandising: choose Featured reserve products for the season.
5. [ ] Admin → Store Merchandising → Gift Box Game: set budgets, choose deal products,
       optionally a seasonal title and bonus code. Save Draft → Publish.
6. [ ] For each deal: set its lower price and (optionally) its Original price.
7. [ ] Option 2 only when ready: tick "extra discount", set %, cap and hours, publish, then
       place one test order to confirm the "Gift box saving" line appears and the pass is
       marked USED in Firestore.
8. [ ] Check the homepage on a phone: button bottom-left, opens, deals add to bag.
