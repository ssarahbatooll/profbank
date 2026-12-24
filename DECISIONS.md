# Decisions log

## 2026-12-24 — Single active device session (restored)

**Supersedes** the 2025-12-23 multi-device decision.

**Policy:** One **active** authenticated device per student. New sign-in atomically revokes prior sessions. Multiple tabs in the same browser share one `pb_session` cookie. Session policy uses server-issued `sid` only (no IP / user-agent fingerprinting).

**Implementation:** `db/migrations/014_single_active_device.sql` — advisory lock + revoke-all + insert in `pb_create_device_session`; rolling 90-day expiry on `pb_touch_device_session`.

**UX:** Revoked clients receive `SESSION_REVOKED` and the message: *Your Profbank account was signed in on another device. Please sign in again to continue.*

See `docs/authentication.md`.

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