# AllBarka — Agent Operations & Development Contract (Jarvis Floor 1)

> Owner: Taha (Admin / Tech). Brand: AllBarka = **Floor 1** in the Jarvis holding-company OS.
> Copies: this file (GitHub `AllBarka-34`) and `E:\ObsidianVault\Workspaces\AllBarka\AllBarka_Ops.md`. **The repo copy wins** if they ever differ.
> Read with: [`AGENTS.md`](../AGENTS.md), [`docs/CURRENT_STATE.md`](CURRENT_STATE.md), [`docs/SYSTEM-BLUEPRINT.md`](SYSTEM-BLUEPRINT.md) (inside the repo, "Floor 0–6" means the code layers in the blueprint, not Jarvis floors).
> Verified against the live settings on 5 Dec 2026. Every rule below says whether it is **in place**, **partly** in place, or still a **to-do**.

## 1. Golden rules

| # | Rule | Status (5 Dec 2026) |
|---|---|---|
| 1 | **Single source of truth:** `AGENTS.md`, `docs/CURRENT_STATE.md` and this file govern every AI coding session (Claude, Antigravity, any other assistant). | In place |
| 2 | **One agent per branch.** Claude: `claude/<date>-<task>` (backend, APIs, data, security, architecture, final review and merge). Antigravity: `ag/<date>-<task>` (UI, CSS/layout, browser E2E). Never two agents on the same branch or file at the same time. Only Claude merges into the deploy branch `claude/celebrations-foundation-20261112`, after review and the full test suite. | In place (`.agents/rules/30-two-agents.md`) |
| 3 | **Secrets:** production secrets live in the Railway service `allbarka-fullstack` → Variables. `.env` is never committed (`.gitignore` + `tests/brand-guardrails.test.ts` scan). Keep GitHub secret scanning on. | **Partly.** The owner's local `.env` currently holds the production Firebase service account, because owner-run scripts (origin aligner, admin grant, access audit) need it. To-do: a separate least-privilege service account for local scripts, and `.env` on the PC kept only in `D:\AllBarka\AllBarka-design` and `~\AllBarka-Secrets`, never in a synced folder. |
| 4 | **CI-gated deploys:** Railway "Wait for CI" on, so a commit that fails CI never goes live. | **To-do (owner click).** It was **off** (`checkSuites: false`), and CI did not run on the deploy branch at all. This change adds the deploy branch to `.github/workflows/offline-verification.yml`; then the owner turns on Railway → service → Settings → Source → **Wait for CI**. Since 8 Dec, the `live-deploy` job in `.github/workflows/offline-verification.yml` checks every deploy-branch push on the live site and fails loudly if a CI-failed commit went live. |
| 5 | **Every deploy is a reviewed commit.** No edits through the Railway dashboard or GitHub web editor on the deploy branch. Variables changed in Railway must be **deployed** (staged-but-not-deployed variables do nothing). | **Partly.** On 5 Dec, `GROQ_API_KEY` and `VOICE_GROQ_FREE_TIER_CONFIRMED` were staged in Railway but never deployed, so voice ordering is not live. |

## 2. Jarvis (Floor 1) integration and boundaries

- **Workspace isolation:** Jarvis reads and writes AllBarka notes only in `E:\ObsidianVault\Workspaces\AllBarka\`. No cross-access to Izhaan Travels (Floor 2) notes, repos or keys.
- **Access level 0 (read-only), and nothing more until the owner raises it:**
  - Public site health and SEO/UX checks on `https://allbarka.com`. Health endpoint: **`/api/health`** (also Railway's healthcheck).
  - A fine-grained GitHub token scoped to `Taha7869/AllBarka-34` only, read-only (Contents: read, Metadata: read). *To-do: owner creates it.*
  - `GET /api/internal/metrics-summary` returning **anonymised aggregates only** (orders and leads count, top products, error counts), protected by its own secret header. *Not built yet; backlog JARVIS-METRICS.* Until then Jarvis uses only public pages and `/api/health`.
- **Hard deny list:** Jarvis never receives the Firebase service account (`FIREBASE_PRIVATE_KEY`), any webhook or payment secret (`N8N_*_SECRET`, `WHATSAPP_*`), customer personal data, or admin sessions. AllBarka has no SQL `DATABASE_URL`; its database is Firestore.
- **Barkat (website AI concierge):** runs server-side only. `/api/concierge/chat` goes to an n8n webhook (`N8N_AI_WEBHOOK_URL`); voice uses Groq through `GROQ_API_KEY`. It is fully separate from local Jarvis. In place: per-IP rate limits and the guest-trial limiter (`AI_GUEST_HASH_SECRET`). *To-do: a daily spend cap in the AI provider's own dashboard, and a key used only by Barkat.*

## 3. Weekly cadence (automated, owner approves)

| When | What | Where | Status |
|---|---|---|---|
| 24/7 | Uptime ping of `https://allbarka.com/api/health` from **UptimeRobot** (free), alert to the owner | UptimeRobot | To-do (owner signs up) |
| Daily 9:00 AM PKT | 1–2 line pulse: site up, orders/leads count, pending drafts | Atlas / Telegram | To-do (needs JARVIS-METRICS) |
| Weekly (Sunday) | `Workspaces/AllBarka/Reports/YYYY-MM-DD-weekly.md`: broken links, performance, SEO gaps, ready-to-assign GitHub issues | Obsidian | To-do |
| 1st and 15th | Anonymised Barkat chat summaries (personal data removed on the server) → FAQ, prompt and product-page drafts. **The owner approves before anything changes.** | Obsidian → PR | To-do (needs a PII-stripped export endpoint) |

## 4. Session start and end (every agent, every time)

1. `git fetch`, then read `docs/CURRENT_STATE.md` and `docs/PENDING_WORK.md`.
2. Work on your own branch only (rule 2). Name the blueprint floors you touch.
3. Before handing off: typecheck, build, the full offline suite (`node scripts/run-all-tests.mjs`), and screenshots for any UI change.
4. Update `docs/CURRENT_STATE.md` (one line under "Last changes") and write a handoff note in `docs/handoffs/`.

## 5. Security checklist (owner, open on 5 Dec 2026)

- [x] Website admins: exactly 3, all the owner's own accounts (names kept out of the repo), checked with `scripts/audit-firebase-access.ts`.
- [x] Live Firestore rules equal `firestore.rules` in the repo. No staff order-readers. No paid add-on switched on.
- [x] No Firebase private-key `.json` files under `D:\AllBarka`, Downloads or Desktop.
- [ ] 2-Step Verification on all 3 admin Google accounts.
- [ ] Firebase Storage: confirm it is unused, or that its rules have no `if true` write.
- [ ] Google Cloud → IAM → Service accounts → Keys: expect 1 key (Railway's). Delete any unknown key **only after** confirming that Railway still works with the remaining one.
- [ ] Railway: deploy or remove the 2 staged voice variables; later remove the 4 unused ones (`ADMIN_API_KEY`, `JWT_SECRET`, `N8N_WEBHOOK_URL`, `WHATSAPP_PHONE_ID`).
- [ ] Railway "Wait for CI" on (rule 4).
- [ ] `~\AllBarka-Secrets` is not inside OneDrive or any other synced folder.

## 6. Roadmap notes (do not build yet)

- **COMPLAINTS-V2:** reuse the Izhaan Travels customer-support portal pattern (compressed photo + voice note + instant CRM alert, private storage, Cloudflare Turnstile) for AllBarka order and delivery complaints, linked to the order reference (`AB-…`). After Izhaan's portal is proven in production.
- **JARVIS-METRICS:** the read-only aggregates endpoint in section 2.
