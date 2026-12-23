# Vercel deployment

## One-time project settings (fixes `STATIC_BUILD_NO_OUT_DIR`)

The legacy `web/` app used **Output Directory = `public`**. The production app is **Next.js** in `student-app/` — that override must be removed.

In the Vercel project → **Settings → General**:

| Setting | Value |
|---------|--------|
| **Root Directory** | `student-app` (or leave `.` — repo `vercel.json` sets `rootDirectory`) |
| **Framework Preset** | **Next.js** |
| **Output Directory** | **Empty** — delete `public` if it is still set |
| **Build Command** | Leave default, or use override `npm run build:vercel` |
| **Install Command** | Leave default `npm install` |
| **Node.js Version** | **22.x** |

Redeploy after saving. The error  
`No Output Directory named "public" found after the Build completed`  
means Vercel is still treating the app as a static site, not Next.js.

## Repo configuration

- Root [`vercel.json`](../vercel.json) → `"rootDirectory": "student-app"`.
- App [`student-app/vercel.json`](../student-app/vercel.json) → Next.js framework, `build:vercel`, security headers.
- Root [`package.json`](../package.json) → `"vercel-build"` fallback for monorepo root.

## Environment variables

Set in Vercel only (never commit):

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `SESSION_SECRET`
- Optional: `OPENAI_API_KEY`, `MEDAI_ENABLED=true`

Do not use `NEXT_PUBLIC_` for secrets.

## Security

- `.vercelignore` excludes `private/`, `editorial/private/`, and local `.env*`.
- Response security headers are in `student-app/vercel.json`.

Legacy `web/` should be a **separate** Vercel project if still needed. Use a non-production Supabase project for preview deployments.