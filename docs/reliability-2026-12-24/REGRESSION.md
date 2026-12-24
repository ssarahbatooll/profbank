# Regression and experience checks — 24 December 2026

## Automated

- `student-app` unit tests: 19 files, 64 tests, passed. Includes invalid answer keys, source-parse quarantine, content hashes, module resume, paid-plan parity, and MedAI payload shape.
- `web` `npm test`: 3 passed.
- `editorial` `node smoke.cjs`: passed.
- Isolated Playwright: 13 passed, 4 failed, 2 skipped.
  - Passed: admin access, admin sidebar session safety on desktop and mobile, admin and superadmin portal navigation including the new Question Bank Manager, demo redirect, pricing.
  - Failed: older `product-audit` fixture flows that still assume previous custom-test controls and onboarding timing.
  - Skipped: guest demo completion, production practice workspace (needs `PB_E2E_PRACTICE=1`).

## Live staging browser, `127.0.0.1:3105`

Signed-in MedAI student, desktop then 390 px phone width:

- Home showed 5,085 available questions.
- Medicine I resumed at question 4 of 908.
- Before submit, the page did not expose the official key.
- After submit, review, explanation, and navigator stayed available.
- Phone layout kept the question, review, and navigation usable, with no horizontal overflow.
- `/demo` redirected to signed-in registration.
- Pricing showed both monthly plans and the same published bank.

## Single-device session

Two sequential sign-ins for the same student:

- First session then received `409 SESSION_REVOKED`.
- Second session could load progress.

## Still required before production approval

- Clinician review of the staging queue.
- Hosted concurrent load measurement.
- Repair of the remaining product-audit fixture tests.
- Owner approval. No production deploy was made.
