# Administration portal

## Routes

- Staff sign-in: `/` or `/admin/login` (staff redirect to `/admin/dashboard`)
- Portal: `/admin/*` (sidebar navigation, LockinDoc visual tokens)
- Student preview: **View Student App** → `/study` with **Return to Admin** banner

## Database

Run on Supabase (SQL editor), in order:

1. `db/migrations/001_pilot_baseline.sql`
2. `db/migrations/002_source_and_versions.sql` (editorial import)
3. `db/migrations/003_relational_progress.sql` (optional)
4. **`db/migrations/004_admin_portal.sql`** (audit, settings, reports, orders)

## Provision superadmin (Arsalan)

In `student-app/.env.local` (never commit):

```bash
SUPERADMIN_EMAIL=arsalanrs005@gmail.com
SUPERADMIN_INITIAL_PASSWORD=<secure password, min 12 chars>
```

Then:

```bash
cd student-app
npm install
npm run create-superadmin
```

Remove `SUPERADMIN_INITIAL_PASSWORD` after success. First login sets `must_change_password` until you clear it in SQL or add a change-password UI.

Existing auth user promotion requires:

```bash
SUPERADMIN_PROMOTE_CONFIRM=yes
```

## Roles

| Role | Access |
|------|--------|
| `superadmin` | Full platform, pricing, team, audit, system health, payment verify |
| `admin` (Sarah) | Students, academics, subscriptions, payments read, community — no infra secrets |
| `student` | No `/admin` (server returns 401 / redirect login) |

Authorization is enforced in `requireAdmin()`, `/api/admin`, and Supabase service role (RLS deny-by-default).

## Environment

Required for portal: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`

### Administrator sign-in

- URL: `/admin/login` (same API as student sign-in).
- Use **email** or **Student ID** (`pb_users.username`), e.g. `rls97995` — not only `SUPERADMIN_EMAIL` if auth email was ever out of sync.
- Provision: `SUPERADMIN_RESET_PASSWORD=yes npm run create-superadmin` syncs auth email to `SUPERADMIN_EMAIL` and resets password from `SUPERADMIN_INITIAL_PASSWORD`.
- Sign-in uses **anon key** for password grant; profile email must match **Supabase Auth** email (resolver uses Auth, not stale `pb_users.email`).

Optional: `OPENAI_API_KEY`, `STANDARD_*` / `MEDAI_*` payment URLs and renewal PKR values.

## Tests

```bash
cd student-app && npm test && npm run test:e2e
```