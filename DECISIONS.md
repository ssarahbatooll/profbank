# Decisions log

## 2025-12-23 — Single active session (one device/browser) — **SUPERSEDED**

**Was:** One device at a time via `session_generation` increment on every sign-in.

**Superseded 2025-12-23:** Product owner requires **multi-device** sign-in (phone + laptop) with shared progress.

**Current implementation** (`db/migrations/008_device_sessions.sql`):

1. Table `pb_device_sessions` — one row per device/browser sign-in (`expires_at`, `revoked_at`, `user_agent`).
2. HTTP-only `pb_session` cookie carries signed `{ uid, sid, exp }`.
3. `/api/study` validates `sid` via `pb_validate_device_session`; progress sync uses `rev` optimistic locking (unchanged).
4. Sign-out revokes current `sid` only; `POST /api/auth/sign-out-all` and admin suspend call `pb_revoke_all_device_sessions`.
5. `session_generation` remains for audit / legacy; **no longer incremented on ordinary sign-in**.

See `docs/authentication.md`.

## 2025-12-23 — Colleges vs subscription plans

**Decision:** DIMC and DMC are **colleges** (profile field). Paid products are **Profbank** (`standard`, PKR 1,000 intro) and **Profbank + MedAI** (`medai`, PKR 2,500 intro). Either college may buy either plan; both paid plans include all published MCQs.

See `docs/product-colleges-and-plans.md`.

## 2025-12-23 — Visual source of truth

**Decision:** The hosted ChatGPT pilot (`wardseven-medicine-pilot…`) overrides the provisional ZIP `web/public/style.css` (Georgia / dark header). Production UI uses the **Emerald & Gold** theme from the pilot `style.css` (DM Sans, Playfair Display, `#f8f7f1` background, `#006857` accent).

**Evidence:** Public login audited 2025-12-23; full stylesheet fetched and archived in `/docs/original-design-system.md`.

## 2025-12-23 — Production app location

**Decision:** New Next.js App Router app in `/student-app/`; legacy vanilla demo remains in `/web/` until feature parity, then `/web/` becomes deploy root by migration.

**Rationale:** Preserve working tests and demo while building production stack; README currently points at `web/`.

## 2025-12-23 — Standard → MedAI upgrade (deferred)

**Decision:** Standard subscribers will be able to upgrade to Profbank + MedAI by paying the **remaining price difference** under a published upgrade policy (not repurchasing the full MedAI first-month price). Example: after Rs. 1,000 standard intro, upgrade path to Rs. 2,500 MedAI tier should reflect disclosed proration rules.

**Status:** Documented only. Implement with AbhiPay / checkout phase; do not ship upgrade charges until policy copy and reconciliation are live.

## 2025-12-23 — Master CSV immutability

**Decision:** `editorial/private/medbank_questions.csv` is never rewritten. Imports copy into database staging tables only.

**Verified:** SHA-256 `4b8c6b08…` matches `editorial/SHA256SUMS`; 5,410 data rows; 5,412 gap documented, not fabricated.