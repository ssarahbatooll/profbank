# Vercel deployment

## Recommended (monorepo)

1. Import `https://github.com/ssarahbatooll/profbank` in Vercel.
2. Set **Root Directory** to **`student-app`** (uses `student-app/vercel.json`).
3. Framework: **Next.js** (auto). Build runs `npm run build:vercel` (webpack production build, not Turbopack).
4. **Node.js 22** (`engines` in `student-app/package.json`).
5. **Environment variables** (Production + Preview) — set in the Vercel dashboard only, never in git:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `SESSION_SECRET`
   - Optional: `OPENAI_API_KEY`, `MEDAI_ENABLED=true`
6. **Do not** prefix secrets with `NEXT_PUBLIC_`. No service role or OpenAI key in the browser bundle.

## Alternative (repo root as project root)

If Root Directory is left at `.`, the repo-root `vercel.json` installs and builds `student-app/` automatically.

## Security

- `.vercelignore` excludes `private/`, `editorial/private/`, and local `.env*` from uploads.
- Response security headers are defined in `vercel.json`.

Legacy `web/` can remain a separate Vercel project until cutover.

Preview deployments should use a **non-production** Supabase project by default.