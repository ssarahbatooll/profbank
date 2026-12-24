# Question import

## Master file (never modify)

`editorial/private/medbank_questions.csv` — 5,410 rows, SHA-256 in `editorial/SHA256SUMS`.

## Validate (local)

```bash
python3 db/scripts/validate_master_csv.py
```

## Archive import (Supabase)

Requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`:

```bash
export $(grep -v '^#' student-app/.env.local | xargs)
python3 db/scripts/import_source_csv.py "initial-archive"
```

Idempotent on `source_id` primary key — conflicts fail per-row; re-run only after clearing botched batch.

## Publish path

1. Editorial export JSON + separate approvals JSON.
2. `python3 db/prepare.py edits.json approvals.json`
3. `psql "$DATABASE_URL" -f db/import.sql`
4. Activate approved IDs only (`active=true`).

### Study bank (from `pb_source_records`)

After the archive import (`import_source_csv.py`), publish into `pb_items` for `/api/study`:

```bash
cd student-app
npm run sync-bank-from-source
```

Idempotent upsert into **inactive** drafts by default (students only see `active=true` after admin publish). Rows with invalid keys, options, or review flags are quarantined — see `editorial/reports/sync-quarantine.json`. Owner-only bulk activate: `--activate`.

```bash
npm run reconcile-sources
npm run reconcile-sources -- /path/to/LockinDoc-Candidates.csv
```

Never serve CSV or `pb_source_records` to clients.