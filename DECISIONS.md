# Decisions log

## 2025-12-23 — Single active session (one device/browser)

**Decision:** A student (or any role) may have only one valid signed-in session at a time. Signing in on a new browser or device invalidates the previous session immediately.

**Rationale:** Product owner requirement; matches copy on the original login screen (“Signing in elsewhere signs you out here”).

**Implementation plan:**

1. Store `session_generation` (monotonic integer) on each profile row.
2. On successful sign-in, atomically increment `session_generation` server-side and issue the client a session fingerprint (HTTP-only cookie and/or signed claim checked on every API request).
3. Middleware rejects API calls when the presented fingerprint does not match the current `session_generation` with a clear “Signed in on another device” message.
4. Sign-out clears the cookie; no need to decrement generation.

**Not using:** Multiple concurrent refresh tokens without validation; trusting client-only session flags.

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