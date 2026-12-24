# Feature inventory (workspace baseline)

## Legacy `web/` (vanilla)

| Feature | Status | Notes |
|---------|--------|--------|
| Guest demo (5 questions) | **Complete** | `engine.js` sample set |
| Email/password register & login | **Partial** | Supabase; not Student ID |
| Dashboard metrics | **Partial** | Simplified vs pilot |
| Create test (tutor/timed, pools) | **Partial** | No suspend/navigator/strikethrough |
| Previous tests / review | **Partial** | |
| Performance / topics | **Partial** | |
| Planner / flashcards | **Partial** | Basic lists |
| Notebook (notes) | **Partial** | Per-question only |
| Discussion | **Partial** | Flat posts |
| Plans / AbhiPay links | **Partial** | Env URLs; manual activation |
| MedAI dialog | **Partial** | API in `study.js` |
| Admin list / suspend / pay | **Partial** | Superadmin pay RPC |
| Visual parity with pilot | **Missing** | Wrong theme (see design doc) |

## `editorial/`

| Feature | Status |
|---------|--------|
| Offline review UI | **Complete** (local) |
| Export edits JSON | **Complete** |
| `build.py` / `records.js` | **Complete** |
| `stage.sql` archive staging | **Complete** (optional psql) |
| DB-backed admin editor | **Missing** |

## `db/`

| Feature | Status |
|---------|--------|
| Pilot `setup.sql` | **Complete** — `pb_*` tables, JSON progress |
| `prepare.py` + `import.sql` | **Partial** — approved publish path |
| Normalized production schema | **Missing** |

## `student-app/` (Next.js)

| Feature | Status |
|---------|--------|
| App scaffold | **Started** |
| Pilot design login | **In progress** |
| API routes / Supabase | **Missing** |

## Security / production gaps (all layers)

- Whole-profile JSON saves
- No single-session enforcement yet
- Password recovery and signed-in change password for allowlisted accounts
- No RLS tests in CI
- Full bank fetch for signed-in users in `study.js`
- Keys in `display()` gated by tutor/timed rules — verify for timed mode