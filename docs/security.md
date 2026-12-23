# Security model

## Row Level Security (RLS)

Migrations enable RLS on all `pb_*` tables and **revoke** `SELECT/INSERT/UPDATE/DELETE` from `anon` and `authenticated`.

There are **no permissive policies** for browsers yet. That is intentional:

- The Next.js app uses the **service role** only on the server (`study.ts`, auth routes).
- Clients never receive the service role key.
- Students never talk to PostgREST directly with broad table access.

This matches “deny by default” while RLS is on.

### Future: selective client policies

When some reads move to the Supabase client (e.g. realtime), add explicit policies such as:

- `pb_users`: student may `SELECT` own row (`auth.uid() = id`), not update `role`, `plan`, or `session_generation`.
- Progress / notes tables: owner-only CRUD.

Document each policy in `docs/permissions-matrix.md` before enabling.

## Single session

`session_generation` increments on each sign-in (`pb_start_session`). HTTP-only `pb_session` cookie must match on `/api/study` mutations.

## Secrets

- `SUPABASE_SERVICE_ROLE_KEY` — server env only  
- `SESSION_SECRET` — cookie signing  
- Never commit `.env.local`