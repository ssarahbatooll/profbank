# MedAI setup (development)

## Environment

In `student-app/.env.local` (never commit the key):

```bash
OPENAI_API_KEY=sk-...          # LockinDoc Development service account
OPENAI_MODEL=gpt-6-luna
MEDAI_ENABLED=true
```

`MEDAI_ENABLED=false` disables tutoring even if a key is present.

## Verify locally

1. Apply `db/migrations/013_medai_limits.sql` on Supabase (monthly/daily caps in `pb_reserve`).
2. Sign in as a demo or MedAI student.
3. Answer a question, open **Need MedAI help?**, choose a tutoring mode.
4. Admin pause switch: `/admin/medai`.

## Architecture

See [medai-architecture.md](./medai-architecture.md). Question context is loaded server-side from `pb_items` by ID; prompts are versioned in `src/server/medai/`.

## Budget

Platform pilot cap defaults to **$5** (`global_budget_usd_micro` in `pb_platform_settings.medai`). Monitor `/admin/medai` during testing.