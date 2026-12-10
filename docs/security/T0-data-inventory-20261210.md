# T0 / T0b data inventory — allbarka.com (10 Dec 2026)

Answer to Jarvis decisions D73 and D74. Read-only inventory from the code on branch `claude/celebrations-foundation-20261112` (commit `64ec6ce`); nothing was changed for it. What n8n, Google Sheets and WhatsApp do with data after the site hands it over is outside this repo and is marked "check in n8n".

## Headline

- AllBarka (dry fruits and gifts) does **not** collect CNIC numbers, CNIC images, passport numbers or scans, or visa files anywhere. The word "passport" in the code is the *Product Passport* (food origin facts), not an identity document. The CNIC / passport / visa items in D72–D74 apply to the travel business, not this site.
- The one **Red** item on this site: customer photos uploaded with reviews.
- **Amber** data (names, phones, emails, addresses) sits in Firestore, which browsers cannot read directly (`firestore.rules`: default deny; only a signed-in customer can read their own `users/{uid}` profile, rewards, favourites and occasions). Everything else is read only by the server (Firebase Admin service account) and returned to admins/staff by role.
- No raw CNIC or passport number is held anywhere, so there are no raw IDs to swap for tokens. Phone numbers are stored raw (needed for courier delivery and WhatsApp).

## Fields, where they live, who can read them

| Data | Tier | Where (Firestore collection / other) | Who can read |
| --- | --- | --- | --- |
| Review photos uploaded by customers | Red | Firebase Storage `review-uploads/<uuid>`, served with a public download token once a review is published | Anyone with the link after publish; admins in the panel |
| Customer name, delivery phone, contact phone, address, city | Amber | `orders`, `checkoutIntents`, `customerOrderHistory`, `orderEvents`, `orderAudits` | Server; owner/admin; staff (orders only, by server role check); the customer for their own order via `/api/orders/:id` with claim token |
| Same order fields, sent on | Amber | n8n order webhook (`N8N_ORDER_WEBHOOK_URL`, signed) via the durable outbox: name, phone, address, city, items | n8n workflow owners; onward to Sheets / WhatsApp — **check in n8n** |
| Phone numbers and inbound message text | Amber | `whatsappInboundMessages`, `whatsappWindows`, `whatsappProviderMessages`, `whatsappPhoneOrders`, `whatsappDeliveryEvidence`, `whatsappNotificationJobs` | Server; admin panel; WhatsApp provider (Bird) |
| Profile: name, email, phone | Amber | `users/{uid}` | That signed-in customer (rules); server; admin |
| Occasions (names, dates) | Amber | `users/{uid}/occasions`, `occasions` | That customer; server |
| Gift sender / recipient names and message | Amber | `giftReveals` | Holder of the reveal token link; server |
| Inquiry / quote contact details | Amber | `inquiries`, `quotes`, `inquiryIntents` | Server; admin |
| Newsletter email | Amber | `subscribers` (document id = base64url of the email) | Server; admin |
| Consent choices | Green | `consentLogs` | Server |
| AI guest counter | Green | `aiGuestTrials` (keyed by an HMAC of IP + browser, `AI_GUEST_HASH_SECRET`) | Server |
| Demand counts | Green | `analyticsDaily` (counts only; no IP, cookie or visitor id) | Server; admin |
| Products, prices, packages, cities, delivery dates | Green | `products`, `hamperBoxes`, `catalogSettings`, `storefrontContent` | Public through `/api/*` |

Service accounts and keys that can read Amber data: the Firebase Admin service account on Railway (`FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`), the owner's local `.env` copy of a production key (see blueprint, security), and — if set — `GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_PRIVATE_KEY` for Google Sheets (initialised in `server.ts` but no code writes rows today; remove if unused).

## AI (D73 rule, now in code)

- Barkat never stores chat text. Diagnostics log only request id, status, timings and an error code.
- From PR `claude/20261210-barkat-ladder`: CNIC, Pakistani and international phone numbers, emails and passport-like ids are masked before any model call (Groq via n8n, OpenRouter), and the chat shows "AI assistant. Card, CNIC ya passport number yahan na likhein; order ke liye WhatsApp."
- The model never receives order, phone or address data from the database; it gets only the public catalogue.

## Cloudflare Access for the admin panel (proposal, owner decides)

1. Move allbarka.com DNS to Cloudflare (free plan), proxied.
2. Zero Trust → Access → add a self-hosted application for `allbarka.com/admin*`, `allbarka.com/api/admin/*` and `allbarka.com/api/staff/*`.
3. Policy: allow only the owner's and staff emails; login by one-time PIN to that email (free up to 50 users). Session 24 h.
4. Keep the existing Firebase admin/staff claims as the second lock: Access stops strangers before the page loads, the server still checks the role on every API call.
5. Customer pages, `/api/catalog`, checkout and webhooks stay outside Access.

Risk to check before switching: WhatsApp / n8n webhooks must not sit under the protected paths (they do not today).
