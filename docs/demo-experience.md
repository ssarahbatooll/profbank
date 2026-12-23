# Free demo and conversion

## Stages

| Stage | Access |
|-------|--------|
| **Guest** (`/demo`) | 3 MCQs from assigned pool, tutor mode, local progress in `localStorage` |
| **Registered demo** | 35 MCQs, 5 **lifetime** live MedAI requests (server `demo_medai_used`), limits on notes/bookmarks/flashcards |
| **Paid** | Full published bank + plan MedAI |

Guest progress merges on register (no duplicate question IDs).

## Database

Run after prior migrations:

1. `db/migrations/005_demo_entitlements.sql`
2. `db/migrations/006_seed_demo_pool_35.sql` (35 placeholder MCQs + pool — **does not** touch `editorial/private/medbank_questions.csv`)

Configure pool via `pb_demo_pool` and settings key `demo` in `pb_platform_settings`. Admin UI: `/admin/demo`.

## Environment

Optional override (future admin UI):

- `DEMO_MEDAI_REQUEST_LIMIT` — use `demo.medaiLifetimeLimit` in settings JSON instead when migration applied.

## Analytics

Events in `pb_demo_events`; dashboard at `/admin/analytics/demo`.

## MedAI upgrade (later)

Standard plan holders will upgrade to MedAI by paying the **disclosed price difference** (not full repurchase). Implement with checkout — see `DECISIONS.md`.

## Remaining product work

- Replace seed MCQs with Sarah-approved IDs from editorial workflow (admin picker UI)
- More `pb_medai_examples` content per demo question
- Subject-level completion breakdown in practice report
- Full Playwright guest→register→35Q flow against configured Supabase
- AbhiPay live checkout + upgrade proration