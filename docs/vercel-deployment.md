# Vercel deployment

1. Set project root to **`student-app`**.
2. Framework: Next.js (default).
3. Environment variables — copy from `student-app/.env.example` / `.env.local` (production values).
4. **Do not** expose `SUPABASE_SERVICE_ROLE_KEY` or `OPENAI_API_KEY` to the client.
5. Node.js **22** recommended.

Legacy `web/` can remain a separate preview until cutover.

Preview deployments should use a **non-production** Supabase project by default.