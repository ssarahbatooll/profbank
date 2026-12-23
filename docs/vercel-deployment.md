# Vercel deployment

## Required project settings

`rootDirectory` is **not** valid in `vercel.json` — set it only in the Vercel dashboard.

**Settings → General:**

| Setting | Value |
|---------|--------|
| **Root Directory** | **`student-app`** (required) |
| **Framework Preset** | **Next.js** |
| **Output Directory** | **Empty** — remove legacy `public` |
| **Node.js Version** | **22.x** |

If **Output Directory** is `public`, deploy fails with  
`STATIC_BUILD_NO_OUT_DIR` even when `next build` succeeds.

## Repo files

- [`student-app/vercel.json`](../student-app/vercel.json) — Next.js build + security headers (valid schema only).
- No `vercel.json` at repository root (avoids schema errors and static-site mis-detection).
- Root [`package.json`](../package.json) includes `vercel-build` only if you temporarily deploy from monorepo root (not recommended).

## Environment variables

Production / Preview in Vercel (never commit):

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `SESSION_SECRET`
- Optional: `OPENAI_API_KEY`, `MEDAI_ENABLED`

Postgres pooler vars are for **local** `npm run db:migrate` only.

## Local verify (same as Vercel build)

```bash
cd student-app
npm ci
npm run build:vercel
```

Legacy `web/` should be a separate Vercel project if needed.