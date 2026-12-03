# AllBarka — deletion and archive ledger

Updated 4 November 2026 (Asia/Karachi). Cleanup baseline: 47f9acde89d58a7a25a122ed80252d51d0f0f4f2. This is a recovery ledger, not a trash directory to purge automatically.

## Policy

- Inspect complete tracked paths and references before removal; use dry-run first.
- Delete only confirmed temporary/generated/unneeded files in the owner's scope. Age, file count or an unfamiliar name does not establish junk.
- Preserve security/audit evidence, source/tests, original media, configuration, migrations, lockfile and current owner decisions.
- For each deletion/archive/replacement record date, task, original path/blob, reason, action, recovery reference and verification.
- Never include secrets/customer records as a backup. Never use git clean -fdx or a broad recursive removal as cleanup.
- Git history is the recovery source for committed files. Record the pre-change commit before removal; do not delete remote history.

## 4 November 2026 — DOC-CLEAN-01

A complete recursive tracked tree at the baseline contained **1,033 blobs**. A scoped generated/temp scan found **zero** node_modules/dist/build/coverage/test-results/playwright-report tracked paths, .DS_Store/Thumbs.db, .bak/.tmp/.log files. Existing ignore rules already exclude the common generated artifacts. This does not classify every unused asset or legacy document as disposable.

**Physical tracked file deletions: 0.** No evidence-based disposable file was found. Do not fabricate deletions to satisfy a cleanup count.

| Original path | Original blob SHA | Action / reason | Recovery / retained copy |
| --- | --- | --- | --- |
| instructions.md | 9344b4db1bfad76898024ee7ec139c360d22d4ed | Replace oversized mixed continuation/history with a concise current AI guide; keep historical outcomes and update relative archive links | [Archived guide](docs/archive/2026-11-04/instructions.md); exact original via git show 47f9acde89d58a7a25a122ed80252d51d0f0f4f2:instructions.md |
| README-AI.md | 0cd8beaea6903747e55fefdeeaf9a89283683a52 | Remove obsolete localhost/Ollama setup from active instructions; replace with actual server/n8n request path and selected voice scope | [Archived AI guide](docs/archive/2026-11-04/README-AI.md); exact original via git show 47f9acde89d58a7a25a122ed80252d51d0f0f4f2:README-AI.md |

No old stage/security/provider evidence, deployment configuration, media, product seed or test was deleted. Multiple hosting files are retained until actual reference/deployment review proves a specific path obsolete.

The new instruction.md is an entry alias, not a second rulebook. Current verification: [cleanup record](docs/CLEANUP_VERIFICATION_2026-11-04.md).

## Future entries

| Date / task | Deleted or archived path | Pre-change commit + blob | Reason and reference check | Recovery action | Verification |
| --- | --- | --- | --- | --- | --- |
| 11 Nov 2026 / CLEAN-AUDIT-02 | None. 92 candidate paths audited at `261888d`; proposal: 35 delete, 15 archive, 42 keep | Pre-change commit `261888ddcf9a`; blobs listed per path in the audit | Path and basename reference check across code, tests, scripts, npm scripts, CI and docs: [audit](docs/CLEANUP_AUDIT_2026-11-11.md) | Nothing to recover; no file removed or moved | Awaiting owner approval before any change |


## 3 December 2026 — Branded imagery (gift boxes, covers, occasions, hero hamper)

Owner request: brand the plain boxes and section photos with the AllBarka look. Files were **replaced in place** (same paths, same sizes, so every reference, srcSet and test contract stays valid). Pre-change commit: `1e29c056e3c8435ba5a70a2106e26d9ad8011656`; recover any original with `git show 1e29c05:<path> > <path>`. Source: owner-supplied `allbarka-branded-assets-20261203.zip` (high-res JPGs), cropped and re-encoded to WebP.

| Replaced path(s) | New source image |
| --- | --- |
| public/images/section-covers-20261120/{all,all-800}.webp | packaging-daily-pantry |
| …/{nuts,nuts-800}.webp | cover-dry-fruits-harvest |
| …/{dates,dates-800}.webp | cover-dates-collection |
| …/{herbs-spices,herbs-spices-800}.webp | cover-herbs-spices |
| …/{oils,oils-800}.webp | cover-oils-collection |
| …/{essentials,essentials-800}.webp | cover-desi-essentials |
| …/{snacks-seeds,snacks-seeds-800}.webp | cover-seeds-snacks |
| …/{murabba-jaat,murabba-jaat-800}.webp | cover-murabba-jaat |
| …/{gift-boxes,gift-boxes-800}.webp | gifting-royal-hamper |
| …/{celebration-boxes,celebration-boxes-800}.webp | gifting-bid-tasting-box |
| …/{bundles,bundles-800}.webp | cover-deals-bundles |
| public/images/occasions-20261130/{wedding,umrah,ramadan,birth,corporate}(.webp, -thumb.webp) | occasion-wedding-bid / -umrah-mubarak / -ramadan-iftar / -birth-celebration / -corporate |
| public/images/film-20261130/hamper-{desktop,mobile}.webp | hero-04-gifting-atelier |

Unchanged on purpose: saunf and herbal-teas covers (no branded photo), the atelier occasion and the other hero frames (already branded or no match), and all product photos (locked by the 1 Dec "every original photograph survives" contract; needs an owner decision). Alt text updated in EN/UR/AR for every replaced image. Physical tracked file deletions: 0.
