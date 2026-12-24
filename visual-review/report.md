# LockinDoc visual regression

## Status (2025-12-23)

| Screen | Original captured | Implementation captured | Parity |
|--------|-------------------|-------------------------|--------|
| Login (desktop) | Pending | Pending | Tokens + layout implemented in `student-app` |
| Register | N/A (production) | Pending | Styled with `pb-auth-*` |
| Dashboard | **Blocked** — no pilot credentials | Pending | Uses derived shell from pilot `style.css` fetch |
| Question / answers | **Blocked** | Pending | `pb-quiz`, `pb-option`, `pb-explain` in `components.css` |
| Mobile breakpoints | Partial (login public) | Pending | — |

## Verified from original (login)

Source: https://wardseven-medicine-pilot.courageouspoppy128.chatgpt.site/

Implemented in `student-app/src/styles/lockindoc-tokens.css` and auth pages.

## How to run comparisons

1. Start app: `npm run dev:app` (port 3001).
2. Capture implementation: `cd student-app && npx playwright test e2e/visual-login.spec.ts` (add spec when credentials/screens available).
3. Store screenshots only in this folder — **do not commit authenticated student data**.

## Intentional differences

- Login footer copy supports **multiple devices** (production); original stated single-session sign-out elsewhere.
- Registration, forgot-password, and pricing are production-only surfaces using the same design tokens.

## Still requires owner verification

- Authenticated dashboard layout, subject card colors, and MCQ states measured from signed-in pilot session.
- Logo SVG fidelity vs original (using `public/emblem.svg` from pilot assets).