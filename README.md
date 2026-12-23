# Profbank | Cursor handoff

Open this extracted folder in Cursor. Start in web with Node 22 or 24. No external npm packages are required.

    cd web
    npm test
    npm run dev

Open http://127.0.0.1:3000 and choose Try 5 demo questions. The local guest demo stores practice data in the browser. It uses five original research-methods exercises. The signed-in app requires hosting configuration. This is a fresh implementation. The original Wardseven site source was unavailable.

## Accounts and hosting

1. Use a new dedicated Supabase project. Run db/setup.sql once as owner. Its signup trigger requires Profbank metadata on every new account. Configure email and password signup with confirmation disabled for the requested pilot. Staff identities must be independently verified before elevation. Registration uses a public username and email login. Re-login after access token expiry. For local configured testing copy web/.env.example to web/.env, populate private values and run node --env-file=.env local.js inside web.
2. Register Sarah and Arsalan through the app. Match each Auth UUID independently. In the database owner console run the following with actual UUIDs in place of placeholders.

    update public.pb_users set role='admin' where id='SARAH_UUID';
    update public.pb_users set role='superadmin' where id='ARSALAN_UUID';

3. Deploy only web as Vercel project root using the Other preset, public as static output and api/study.js as Node function. Keep all variables server-only. Never put editorial, db, private data or credentials into public assets or client bundles. Confirm that the app route and /api/study work in preview first.
4. Sarah can list and suspend students, moderate posts and use the separate offline editor. Arsalan also activates payments. Blocked accounts cannot use signed-in APIs. No credentials, admin accounts or projects were provisioned.

## Content

Use editorial/Review.html and editorial/README.md. The 5,410 records and source flags are private. The original 5,412 target remains unverified. Run editorial/stage.sql only as an optional archive via psql from editorial. No raw item goes live. Export drafts, then obtain a separate signed review for the exact draft file and retain both. The approval file is an object keyed by real record IDs with fields clinical and rights both true, reviewer name, positive integer version and optional demo boolean. Keep it private. The script checks fields, not the identity of signatories.

    cd db
    python3 prepare.py /path/to/Profbank-edits.json /path/to/approvals.json
    psql "$DATABASE_URL" -X -f import.sql

Inspect imported inactive items. Activate only approved IDs explicitly with an owner update to pb_items.active. Retire previous versions when activating replacements. Keep the PDF sources for resolving merges. Active accounts see the same full published pool on both plans. Avoid activating incomplete material.

## Payments and MedAI

Configure merchant-issued AbhiPay hosted payment URLs for the two first-month amounts of PKR 1,000 and 2,500. Set STANDARD_RENEWAL and MEDAI_RENEWAL to agreed positive integer PKR prices and corresponding renewal URLs. Renewal amounts were unspecified. Keep checkout disabled until prices and terms are disclosed. Collect the payer's transaction ID through a verified support channel. Superadmin matches merchant settlement, amount, account and tier before activation. Receipt reuse fails. One calendar month per payment. This is manual fulfilment. Automated checkout, recurring debits, refunds and webhook reconciliation remain to be integrated with the merchant account. See https://docs.abhipay.com.pk/

Optional OpenAI Responses API uses gpt-6-luna and the server key. At USD 0.10 input and 0.50 output per million tokens, 1,000 input plus 400 output costs about USD 0.00030 per reply, or about 16,666 such replies for USD 5. Follow-ups count separately. See https://developers.openai.com/api/docs/models/gpt-6-luna and verify rates before enabling. Budget is a local estimate in microdollars. The database reserves 1,500 per request and replaces it with estimated usage when available. Failed calls can keep reservations. Shared cap USD 5, assumed 100 requests per rolling 30 days per MedAI student. Use a dedicated project, monitor provider spend and disable auto-recharge. No money added. Each reply includes the question and latest prompt only.

## Before public release

Test signup, recovery, logout and expiry, account isolation, two-device conflicts, duplicate receipts, expired plans, concurrent AI reservations, moderation and mobile keyboard flows. Current revision checks reject stale saves. Add session refresh, recovery UI, device revocation, abuse throttling, receipt reconciliation, and staff MFA. Timed mode is for practice and prior answer data may be available. For scale replace whole-profile JSON saves and full-bank server reads with indexed per-attempt rows and paged item selection. Load-test realistic cohorts and restore backups. Validate every medical item and rights. Never treat automated flags as approval. No hosted or real-browser acceptance tests completed.
