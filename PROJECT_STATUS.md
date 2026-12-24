# Project status

**Last updated:** 2025-12-23 (post owner assessment alignment)

## Owner assessment vs codebase (verified locally)

| Area | Status | Notes |
|------|--------|--------|
| Next.js app + branding | **Implemented** | `student-app`, pilot tokens |
| Authenticated visual parity | **Partial** | `visual-review/report.md` |
| Student auth | **In progress** | Multi-device sessions in code; **migration 008** must run on Supabase |
| Dashboard + MCQ engine | **Implemented** | `StudyApp`, `/api/study` |
| Guest 3 MCQs | **Implemented** | Fixed guest IDs |
| Registered demo 35 MCQs | **Placeholder** | `006_seed_demo_pool_35.sql` — replace with approved items |
| 5 lifetime MedAI credits | **Implemented in code** | Needs live Supabase + OpenAI verification |
| Admin / superadmin | **Partial** | Routes + RBAC; question editor read-only |
| Question editor (Sarah) | **MVP** | `/admin/questions/[id]` edit + `pb_item_revisions` |
| Full 5,410 import | **Done (source)** | `pb_source_records` 5410; `pb_items` still demo placeholders until publish workflow |
| AbhiPay | **Manual** | Adapter stub + admin pay |
| Relational progress | **Partial** | Answers log to `pb_test_answers`; profile JSON still canonical for load |
| Production deploy | **Outstanding** | Vercel config on `main`; owner deploy |

## Product configuration (corrected)

- **Colleges:** DIMC, DMC — profile field only (`docs/product-colleges-and-plans.md`).
- **Plans:** LockinDoc `standard` (PKR 1,000 intro), LockinDoc + MedAI `medai` (PKR 2,500 intro). Both include all published MCQs.

## Auth model (corrected)

- **Multi-device** device sessions (`008_device_sessions.sql`, `pb_session` + `sid`). No sign-in invalidation of other devices.
- Progress conflicts still use `rev` optimistic locking (separate from auth).

## Run / test (2025-12-23)

```bash
npm run dev:app
npm test                    # web 3 + vitest 11 — PASS
cd student-app && npm run build:vercel   # PASS
```

**Requires Supabase:** Apply migration **008** before multi-device auth works against live DB.

**Not run here:** E2E with live Supabase, import reconciliation, load tests, pilot login visual audit.

## Next implementation priority (master prompt)

1. Run migrations **008** on Supabase; verify two-browser sign-in + shared progress  
2. Source import + reconciliation report (no CSV mutation)  
3. Replace demo pool with 35 approved MCQs (+ 3 guest from pool)  
4. Relational progress cutover in `study.ts`  
5. Database-backed question editor (publish/version/audit)  
6. Demo entitlements E2E + MedAI reservation tests  
7. Admin placeholders → live queries  
8. Visual parity pass (needs pilot credentials)  

Details: `IMPLEMENTATION_CHECKLIST.md`, `KNOWN_ISSUES.md`, `docs/production-readiness.md`.