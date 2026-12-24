# Production hardening — final report (2026-12-24)

**Release verdict: NO-GO** (owner authorization and several evidence gates still required)

This pass implements high-risk engineering work from the owner hardening brief. It does **not** declare production ready without isolated Supabase E2E, hosted load tests, browser matrix, and owner sign-off.

---

## 1. Executive summary

| Area | Status | Notes |
|------|--------|--------|
| Single active device | **Implemented** | Migration `014`; API `SESSION_REVOKED`; study UI message |
| Session persistence | **Improved** | 90-day cookie renewal, refresh endpoint, 503 ≠ logout |
| Question bank perf | **Improved** | No full 5k fetch on answer/bookmark; targeted `study-bank.ts` |
| Answer integrity | **Partial** | Relational `mutation_id`; save states in UI; JSON progress still coexists |
| Server timer | **Partial** | Deadline read from `pb_test_sessions` on answer/load |
| Payments | **Existing + prior** | Manual flow; mock blocked in prod; atomic verify in orchestrator |
| Admin metrics | **Improved** | Manual payment queue; expired paid; null → em dash |
| MedAI | **Partial** | Entitlements/timeouts; **streaming not added** this pass |
| Load / browser / E2E | **Not complete** | Skeleton load script; no 1k-user hosted run |
| Monitoring | **Not complete** | No new superadmin health dashboard this pass |

---

## 2. Issues fixed this pass

1. **Multi-device policy reverted** to single active session with transactional revoke (`014_single_active_device.sql`).
2. **Revoked session UX** — stable error code and copy on study, MedAI, and session refresh.
3. **Accidental logout on blips** — study API returns 503 for unexpected errors; client treats as connection not auth.
4. **Full-bank read on every mutation** — eliminated for paid users on answer/flag/note/finish paths.
5. **Timed test deadline** — server checks `pb_test_sessions.deadline_at` before accepting answers.
6. **Idempotent test completion** — patch only `status=active` sessions.
7. **Admin pending payments** — counts `pb_manual_payment_submissions` awaiting verification, not abandoned checkouts.
8. **Student ID removed** from registration (prior commit in session).

---

## 3. Remaining limitations (honest)

- **JSON `progress` blob** still authoritative for active test state; relational tables supplement history/answers.
- **MedAI streaming**, persistent conversations, and medical eval gate — not shipped.
- **Rate limiting** on auth/MedAI — not shipped.
- **Payment merchant UI** — still settings JSON; renewal PKR must be configured before checkout.
- **Cursor pagination** for admin lists — not audited end-to-end.
- **RLS / full API security matrix** — not re-audited line-by-line in this pass.
- **Hosted load targets** (p95 answer &lt; 500ms, etc.) — **not measured** against production-like infra.
- **2–4 hour browser soak tests** — not executed in CI.
- **Migration 014** must be applied on Supabase before single-device behavior is live.

---

## 4. Database migrations

| File | Purpose |
|------|---------|
| `db/migrations/014_single_active_device.sql` | Single active device, indexes, rolling touch |

Apply in order after `008`–`013` on isolated DB first, then production with owner approval.

---

## 5. Files changed (representative)

- `student-app/src/server/require-session.ts`, `device-sessions.ts`, `session.ts`
- `student-app/src/server/study.ts`, `study-bank.ts`
- `student-app/src/server/progress-relational.ts`
- `student-app/src/app/api/study/route.ts`, `api/auth/session/route.ts`, `api/medai/chat/route.ts`
- `student-app/src/components/study/StudyWorkspace.tsx`
- `student-app/src/hooks/useLockinDocSessionRefresh.ts`
- `student-app/src/server/admin/queries.ts`
- `student-app/scripts/load-student-workload.mjs`
- `DECISIONS.md`, `docs/authentication.md`

---

## 6. Automated test evidence (local, this pass)

```
cd student-app && npm test   → 33 tests passed
npm run build                → production build (run after type fixes)
```

**Not run:** isolated Supabase integration suite, Playwright viewport matrix, concurrent login chaos tests on real Postgres.

---

## 7. Single-device enforcement (design verification)

- Sign-in calls `pb_create_device_session` → advisory lock → revoke all active rows → insert new `sid`.
- Concurrent sign-ins serialize on `pg_advisory_xact_lock` per user id.
- Validators reject revoked `sid` with `SESSION_REVOKED`.
- Tabs on same browser reuse same cookie → remain valid.

**Manual QA checklist (owner/staging):**

- [ ] Desktop → mobile sign-in revokes desktop study API
- [ ] Revoked device: answer, MedAI, payment submit blocked with friendly message
- [ ] Two browsers: only newest active
- [ ] Same browser two tabs: both work

---

## 8. Performance (before / after — architectural)

| Operation | Before | After (expected) |
|-----------|--------|------------------|
| Paid `answer` op | ~5k row item scan | 1 item by id |
| Paid `load` op | ~5k rows | unchanged (still full load; catalog optimization future) |
| Session touch | 30-day TTL | 90-day rolling |

**Profiling:** No flamegraphs captured in CI; recommend staging APM before GO.

---

## 9. Admin metric definitions (updated)

| Metric | Definition |
|--------|------------|
| Registered | `pb_users.role = student` |
| Standard / MedAI active | `blocked = false`, plan match, `expires > now()` |
| Demo | `plan = demo`, not blocked |
| Expired paid | `plan in (standard, medai)`, `expires <= now()` |
| Pending verification | `pb_manual_payment_submissions.status = awaiting_verification` |
| Published MCQs | `pb_items.active = true` |

Failed counts return `null` and render **—** on dashboard (not silent zero).

---

## 10. Security notes

- Service role remains server-only.
- Session revocation is server-enforced (not client navigation only).
- Production mock checkout disabled (prior pass).
- **Not verified this pass:** every billing route uses `requireLockinDocSessionDetailed`.

---

## 11. Load testing

`student-app/scripts/load-student-workload.mjs` — smoke against `BASE_URL`, reports median/p95. **Not** a substitute for 250–1000 student staged test. **Do not** point at production without authorization.

---

## 12. Medical content

Unchanged safeguards: inactive import default, parse quarantine, admin publish path, MedAI access checks for demo pool / active items.

---

## 13. Deployment readiness gate

| Gate | Met? |
|------|------|
| Build + unit tests | Yes (local) |
| Migration 014 applied | **Owner** |
| Single-device QA | Pending |
| Session refresh soak | Pending |
| Admin metric reconciliation SQL | Pending |
| Load test acceptable | Pending |
| Zero critical open defects | **No** (relational/JSON dual model, MedAI streaming, E2E) |
| Owner approval | **No** |

---

## 14. Recommended next work (priority)

1. Apply `014` on staging; run concurrent login + revoke matrix on isolated Supabase.
2. Complete relational authoritative model for **active** tests; drop full JSON save on answer.
3. MedAI streaming + spend dashboard for superadmin.
4. Auth/MedAI rate limits.
5. Playwright: 320–1920px + revoked session flows.
6. Hosted k6/load with mocked OpenAI.

---

## 15. Verdict

**NO-GO** for production release until migrations are applied, staging evidence is collected for sections 7–11, and the owner explicitly authorizes deploy.

No deploy was performed in this pass.