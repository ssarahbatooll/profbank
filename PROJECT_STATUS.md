# Project status

**Last updated:** 2025-12-23 — Phases 0–11 **delivered to pre-release** (see gaps below).

## Summary

| Phase | Status |
|-------|--------|
| 0 Discovery | Done except authenticated pilot |
| 1 Foundation | Done (pilot styling partial) |
| 2 Auth + DB | Done |
| 3 Question bank | Tools done; import is operational, not run by default |
| 4–8 Student + MedAI + forum + plans | **Functional in `student-app`** |
| 9 Admin | In-app Admin view; no separate editor portal |
| 10 QA | Vitest + Playwright smoke |
| 11 Docs | Core set + `production-readiness.md` |

## Run the app

```bash
npm run dev:app   # http://127.0.0.1:3001
```

## Tests (last run)

- `npm test` — web + vitest pass
- `npm run build` — student-app production build
- `npm run test:e2e` — with dev server

## Honest gaps (cannot mark “complete” without owner)

1. Authenticated **visual parity** with ChatGPT pilot
2. **5,410** source rows in Supabase (script ready)
3. **Live AbhiPay** and renewal price configuration
4. **Normalized progress** tables (schema only)
5. **In-app** question editor for Sarah
6. Production **deploy** authorization

Details: `docs/production-readiness.md`, `IMPLEMENTATION_CHECKLIST.md`, `KNOWN_ISSUES.md`.