# Production readiness

**Status:** Pre-release platform — core loops implemented; owner sign-off required.

## Ready

- Supabase schema + RLS deny-by-default + service-role API
- Registration, sign-in (Student ID), single session, sign-out, password reset request
- Guest demo + signed-in study (`/api/study` parity with legacy)
- Tutor + timed tests, results, planner, flashcards, notebook, discussions, plans, admin suspend/pay
- MedAI API + UI shell (needs `OPENAI_API_KEY` + medai plan)
- AbhiPay sandbox order endpoint; manual `pb_pay` fallback
- Master CSV validation script; source import script
- Vitest unit tests; Playwright smoke tests
- Build passes (`npm run build`)

## Blocked / owner action

| Item | Owner action |
|------|----------------|
| Authenticated pilot visual audit | Provide pilot credentials |
| Rotate leaked service role key | Supabase dashboard |
| Email confirm off (recommended) | Auth settings |
| 5,410 → source archive in DB | Run `import_source_csv.py` |
| Published MCQs beyond demo 5 | Editorial approve + `prepare.py` + activate |
| AbhiPay live checkout | Merchant onboarding |
| Renewal PKR prices | Superadmin config |
| Legal pages final text | Business / legal review |
| Sarah / Arsalan role UUIDs | SQL after register |
| Node 22+ in production | Vercel runtime |

## Not yet at full spec

- Normalized progress cutover (JSON `progress` still authoritative)
- Full admin question editor (use `editorial/Review.html` offline until Phase 9 UI)
- Spaced repetition SM-2, deep analytics, search, spaced flashcards
- Visual regression vs authenticated pilot
- Load testing at 1k+ concurrent users

See `KNOWN_ISSUES.md` and `IMPLEMENTATION_CHECKLIST.md`.