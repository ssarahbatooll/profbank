# Local development

```bash
# Legacy demo (port 3000)
npm run dev

# Production app (port 3001)
npm run dev:app
```

Configure `student-app/.env.local` (see `docs/supabase-setup.md`).

```bash
npm test                 # web + student-app vitest
npm run test:editorial
npm run db:validate-csv
cd student-app && npm run test:e2e   # needs dev:app running
```

Use **Node 22+** when possible (Supabase JS warns on Node 20).