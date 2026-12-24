# Database schema (summary)

Apply files in `db/migrations/` or `db/all_in_one.sql`.

## Pilot tables (`pb_*`)

| Table | Purpose |
|-------|---------|
| `pb_users` | Profile, `plan`, `expires`, `progress` (legacy JSON), `session_generation`, `rev` |
| `pb_items` | Published MCQ pool (`active`, `demo`) |
| `pb_posts` | Discussion |
| `pb_payments` | Manual receipt IDs |
| `pb_usage` | MedAI budget reservations |

## Source archive

| Table | Purpose |
|-------|---------|
| `pb_import_batches` | Import audit |
| `pb_source_records` | Read-only copy of master CSV fields |
| `pb_question_versions` | Editorial revisions (draft → published) |

## Relational progress (foundation)

| Table | Purpose |
|-------|---------|
| `pb_test_sessions` | Test metadata |
| `pb_test_session_questions` | Question snapshot per session |
| `pb_test_answers` | Idempotent answers (`mutation_id`) |

## RPC

- `pb_create_device_session(uid)` — one row per signed-in screen; other screens stay active
- `pb_check_session(uid, expected)`
- `pb_reserve(uid)` — MedAI pilot budget
- `pb_pay(...)` — manual payment activation

Full ER and cutover plan: `docs/scalability-plan.md` (TODO).