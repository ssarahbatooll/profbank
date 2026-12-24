# Production readiness report (2026-03-24)

Owner-requested audit pass. **No production deploy performed.**

## Tests run (this session)

| Check | Result |
|-------|--------|
| `cd student-app && npm test` | Run after changes — vitest unit suite |
| `npm run build:vercel` | Run after changes |
| Isolated Supabase E2E | Not re-run in this pass |
| Live MedAI accuracy eval | **Not run** — blocked on 200+ reviewed reference set |

## Completed in this pass

### P0 — Question bank integrity

- **Invalid answer keys no longer default to option A.** `parseSourceRecord` quarantines missing options, invalid keys, empty stems, and `needs_review` flags.
- **`sync-bank-from-source`** imports **inactive drafts** by default; optional `--activate` only after owner review.
- Quarantine written to `editorial/reports/sync-quarantine.json` when syncing.
- **`npm run reconcile-sources`** compares master CSV IDs; optional second file path for Candidates export. Report: `editorial/reports/source-reconciliation.json`.
- Published counts already surfaced per subject via `catalogMeta.publishedCount` on study load.

### P1 — Payments (partial)

- **Stale pending orders:** checkout reuse refreshes `amount_paisa` / promotion metadata from current quote.
- **Mock checkout:** disabled in `NODE_ENV=production` (no mock bypass in prod).
- Manual verification flow unchanged: funds not activated until superadmin verifies.

### P2 — Security (partial)

- **MedAI:** `assertMedaiQuestionAccess` — paid requires `active` item; demo requires `pb_demo_pool` membership.
- **MedAI context:** invalid stored answer index not treated as A.
- **Timed tests:** MedAI blocked until question answered when timed round active.
- **Demo toggle:** disabling demo in settings no longer blocks **paid** study.
- Session cookie auth on study/MedAI (prior commit).

### P3 — Student navigation (partial)

- Primary nav: **Home, Practice, Progress, Saved, Account** with section tabs for Progress (performance / history / achievements) and Saved (bookmarks / notes / flashcards).
- **Account** hub links Plans & billing and payment history.

### P6 — MedAI UX (partial)

- Primary chips: explain question, explain options, simplify, explain incorrect answer; more modes under details.

## Owner decisions still required

1. **LockinDoc-Candidates.csv** path — not in repo; run `npm run reconcile-sources -- /path/to/file.csv` and share report with Sarah.
2. **Regular renewal PKR** — set `STANDARD_RENEWAL` / `MEDAI_RENEWAL` and superadmin merchant instructions before enabling checkout.
3. **MedAI paid launch** — complete medical evaluation + privacy review before marketing paid tutoring.
4. **Production deploy** — explicit authorization only.

## Remaining blockers (engineering)

| Priority | Item |
|----------|------|
| P1 | Superadmin **merchant payment configuration** form (settings page still JSON); wire `pb_payment_methods` + bank instructions |
| P1 | Card/gateway UI hidden until a real provider adapter is registered |
| P2 | Auth rate limits on sign-in / MedAI |
| P2 | `requireLockinDocSession` on all protected API routes (billing partially cookie-only) |
| P5 | Practice UX: resume / incorrect / unused presets; save status indicator |
| P6 | MedAI **streaming** + persistent conversations |
| P7 | Sarah-focused admin nav consolidation; MedAI quality queue UI |
| P8 | Answer mutations without full-bank fetch |
| P10 | Full E2E matrix on isolated Supabase |

## Sarah medical review queue

1. Run `npm run reconcile-sources` (and with Candidates CSV when available).
2. Review `editorial/reports/sync-quarantine.json` after sync.
3. Publish approved question IDs only via **Admin → Questions** (do not use bulk `--activate` until sign-off).
4. Student reports: **Admin → Reports**.