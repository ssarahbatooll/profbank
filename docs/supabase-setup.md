# Supabase setup

Project URL: `https://chnnutrfqgpidtktzbkj.supabase.co`

## 1. Apply database schema

Tables are **not** created until you run the SQL bundle.

**Option A — SQL Editor (fastest)**

1. Open Supabase Dashboard → **SQL** → New query.
2. Paste the contents of [`db/all_in_one.sql`](../db/all_in_one.sql).
3. Run once.

**Option B — CLI migration runner**

1. In Supabase → **Settings → Database**, copy the **Connection string** (URI).
2. Add to `student-app/.env.local` (names are **all caps**):

   - `SUPABASE_SESSION_POOLER` — **Session** pooler (port **5432**, preferred for migrations)  
   - `SUPABASE_TRANSACTION_POOLER` — transaction pooler (port 6543)  
   - `SUPABASE_DATABASE_PASSWORD` — use **quotes** in `.env.local` if the password contains `#`  
   - Or a single `DATABASE_URL=postgresql://...` if you prefer  

   `SUPABASE_URL` is the **HTTPS API** host (`https://….supabase.co`), not the Postgres connection.

3. From repo root:

   ```bash
   npm install
   npm run db:migrate
   ```

## 2. Auth settings

- **Authentication → Providers → Email**: enable email sign-in.
- **Confirm email**: **off** for the pilot (recommended). The app also **auto-confirms** new accounts server-side after sign-up; if sign-in still says email not confirmed, disable confirmation in the dashboard.
- Trigger `pb_register` creates `pb_users` rows from signup metadata.

## RLS

Schema enables RLS with **no** `authenticated` policies. All API access uses the **service role on the server** only. See `docs/security.md`.

## 3. App environment

Copy `student-app/.env.example` → `.env.local` with:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `SESSION_SECRET` (openssl rand -base64 32)

Never commit `.env.local` or expose the service role in the browser.

## 4. Admin role (after Arsalan registers)

```sql
update public.pb_users set role = 'superadmin' where email in ('arsalanrs005@gmail.com', 'ssarahbatooll@gmail.com');
update public.pb_users set role = 'student' where email not in ('arsalanrs005@gmail.com', 'ssarahbatooll@gmail.com') and role in ('admin', 'superadmin');
```

## 5. Verify

```bash
curl -s -X POST http://localhost:3001/api/study \
  -H 'Content-Type: application/json' \
  -d '{"op":"load","guest":true}' | head -c 200
```

After schema + seed, signed-in users can load published `pb_items` rows.