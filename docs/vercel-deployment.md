# Vercel deployment

Root `vercel-build` installs `student-app` then runs `npx next build` (fixes `next: command not found`). Prefer **Root Directory = `student-app`** in the dashboard so Vercel uses Next.js output, not a static 404.

## Black screen `404 NOT_FOUND` (build “succeeded” but site is empty)

If `https://your-app.vercel.app/` shows Vercel’s **black** “This page doesn’t exist” with `NOT_FOUND` (not the LockinDoc login page), **no Next.js deployment is attached**. The build log can still print Next routes while the deploy step uses the wrong output.

**Fix in Vercel → Project → Settings → General:**

| Setting | Value |
|---------|--------|
| **Root Directory** | **`student-app`** ← most important |
| **Framework Preset** | **Next.js** |
| **Output Directory** | **Empty** (delete `public`) |
| **Build Command** | Override **off**, or `npm run build:vercel` |
| **Install Command** | `npm install` |
| **Node.js** | **22.x** |
| **Function region** | **`dub1` (Dublin)** — matches the Supabase Free project in `eu-west-1`. Hobby allows one function region. |

Then **Deployments → … → Redeploy** (use **Clear build cache** once).

Confirm: open the deployment URL from the **Deployments** tab (not an old alias). Production should show green “Ready” with framework **Next.js**.

Only [`student-app/vercel.json`](../student-app/vercel.json) is used when Root Directory is `student-app`. There is **no** repo-root `vercel.json` (`rootDirectory` is not valid in that file).

## Environment variables

Set in Vercel (never commit):

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `SESSION_SECRET` (required for sign-in cookies)

Postgres vars (`SUPABASE_SESSION_POOLER`, `SUPABASE_DATABASE_PASSWORD`) are for **local** `npm run db:migrate` only.

## Local build (same as CI)

```bash
cd student-app && npm ci && npm run build:vercel
```

## Database migrations (local)

Use **session pooler** (port **5432**) or transaction pooler (6543) in `student-app/.env.local`:

- `SUPABASE_SESSION_POOLER` + `SUPABASE_DATABASE_PASSWORD` (quote password if it contains `#`)

```bash
npm run db:ping
npm run db:migrate
```