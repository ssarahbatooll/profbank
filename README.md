# LockinDoc | Cursor handoff

Open this extracted folder in Cursor. Start in web with Node 22 or 24. No external npm packages are required.

    cd web
    npm test
    npm run dev

Open http://127.0.0.1:3000 for the local practice shell. The signed-in app is a private study tool. Public registration, demo access, and payments are closed.

## Accounts and hosting

1. Use the dedicated Supabase project. Run db/setup.sql once as owner. Public signup is closed. Only allowlisted emails can sign in. The default allowlist is the owner account, `arsalanrs005@gmail.com`, `arsalanr839@gmail.com`, and `va500ke@gmail.com`. Additional emails can be added later with `PRIVATE_ACCESS_EMAILS`. Re-login after access token expiry. For local configured testing copy web/.env.example to web/.env, populate private values and run node --env-file=.env local.js inside web.
2. Keep `arsalanrs005@gmail.com` and `ssarahbatooll@gmail.com` as the superadmin accounts. Do not open public registration.

3. Deploy only web as Vercel project root using the Other preset, public as static output and api/study.js as Node function. Keep all variables server-only. Never put editorial, db, private data or credentials into public assets or client bundles. Confirm that the app route and /api/study work in preview first.
4. Only `arsalanrs005@gmail.com` and `ssarahbatooll@gmail.com` can list and suspend students, moderate posts, and use the admin portal. Blocked accounts cannot use signed-in APIs. No credentials, admin accounts or projects were provisioned.

## Content

Use editorial/Review.html and editorial/README.md. The 5,410 records and source flags are private. The original 5,412 target remains unverified. Run editorial/stage.sql only as an optional archive via psql from editorial. No raw item goes live. Export drafts, then obtain a separate signed review for the exact draft file and retain both. The approval file is an object keyed by real record IDs with fields clinical and rights both true, reviewer name, positive integer version and optional demo boolean. Keep it private. The script checks fields, not the identity of signatories.

    cd db
    python3 prepare.py /path/to/LockinDoc-edits.json /path/to/approvals.json
    psql "$DATABASE_URL" -X -f import.sql

Inspect imported inactive items. Activate only approved IDs explicitly with an owner update to pb_items.active. Retire previous versions when activating replacements. Keep the PDF sources for resolving merges. Active accounts see the same full published pool on both plans. Avoid activating incomplete material.

## Dr Cat

Payments are closed. Signed-in allowlisted users have full published-bank access and question-specific Dr Cat.

Optional OpenAI Responses API uses gpt-6-luna and the server key. At USD 0.10 input and 0.50 output per million tokens, 1,000 input plus 400 output costs about USD 0.00030 per reply, or about 16,666 such replies for USD 5. Follow-ups count separately. See https://developers.openai.com/api/docs/models/gpt-6-luna and verify rates before enabling. Budget is a local estimate in microdollars. The database reserves 1,500 per request and replaces it with estimated usage when available. Failed calls can keep reservations. Shared cap USD 5, assumed 100 requests per rolling 30 days per Dr Cat student. Use a dedicated project, monitor provider spend and disable auto-recharge. No money added. Each reply includes the question and that student’s saved Dr Cat history for the same chat. History stays on the signed-in account only.

## Before public release

Test closed signup, recovery, logout, account isolation, two-device progress merges, concurrent AI reservations, moderation and mobile keyboard flows. Signed-in screens stay active until explicit logout, and concurrent saves merge. Add session refresh, recovery UI, device revocation, abuse throttling, receipt reconciliation, and staff MFA. Timed mode is for practice and prior answer data may be available. For scale replace whole-profile JSON saves and full-bank server reads with indexed per-attempt rows and paged item selection. Load-test realistic cohorts and restore backups. Validate every medical item and rights. Never treat automated flags as approval. No hosted or real-browser acceptance tests completed.
