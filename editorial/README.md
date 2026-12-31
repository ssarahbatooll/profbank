# LockinDoc • Private question review

Unzip the entire folder. Open Review.html locally on a trusted computer. Start with Editor notes for nine examples. Search by original ID, topic or OCR text. Compare with the PDF named under Raw OCR before changing any clinical detail. The source PDFs are separate. Save draft in memory and use Export edits before closing. Load edits restores one export and replaces the current session. Retain dated backups. This offline tool has no account sync or publication action.

## Scope

The unchanged private/medbank_questions.csv is the master. SHA256SUMS identifies this version. 5,410 unique record IDs across seven books. The reported 5,412 cannot be reconciled by counting rows alone. Merges and omissions can coexist. Do not fabricate two questions.

* Repair (803) covers blank content, invalid keys, malformed or repeated options and unusual choice counts. Some legitimate items may have unusual formats.
* Inspect (978) includes source flags, short stems, missing context, possible explanation mismatches and editorial observations. Three additional cases beyond the 1,778 automated hits are MED1-0001, MED1-0002 and MED1-0003.
* Clinical review (3,629) still needs verification. All items remain private drafts.

The explanation heuristic looks for another complete normalized choice of eight or more characters at the beginning of the rationale. It can miss errors and can flag legitimate discussions of distractors. Verify units, negations, dosing, images, prior case links, answer and reasoning. Separate historical exam keys from updated guidance. Example reference for MED1-0002 is https://ginasthma.org/wp-content/uploads/2026/07/GINA-Summary-Guide-2026-WEB-WMS.pdf#page=28. Confirm local teaching guidance and commercial permissions before release.

## Cursor handoff

Run python3 build.py from this directory to regenerate derived files. Run node smoke.cjs to exercise editor logic in a simulated DOM. For real layout tests install Python Playwright and its Chromium browser and run python3 test.py. Run psql "$DATABASE_URL" -X -f stage.sql with a trusted Supabase database owner in a test project first. The script needs psql, creates a private schema, checks counts and conflicts, and skips identical IDs on retry. Test role denial and rollback before production. No student access or live writes are included.

Keep this folder outside the Vercel web root. records.js contains every answer. Never deploy this editor, commit the master to a public repository or send raw OCR to MedAI. Build authenticated admin revision storage separately. Validate imported edits server-side, retain immutable source IDs and revision history, require clinical approval and rights clearance, then publish approved revisions alone. Never use a proposed key for scoring until approved. Pin attempts to revision IDs.

Product backlog in order
1. Supabase accounts, username, DMC or DIMC and expected exam date. Student roles assigned by server. `arsalanrs005@gmail.com` and `ssarahbatooll@gmail.com` are superadmin. Test isolation on two accounts and two devices.
2. Approved demo subset, tutor and timed sessions, durable per-answer saves with retry IDs, resume, reports, planner, notes, flashcards and moderated discussions. Score server-side. Keep keys out of unanswered responses.
3. AbhiPay only. Both monthly plans unlock every published MCQ. First paid month PKR 1,000 or 2,500 with MedAI. Confirm renewal prices and merchant integration before checkout. Verify payment and process each transaction once.
4. Question-specific MedAI side panel and mobile sheet. Verify model availability and pricing before enabling. Enforce server-side access, usage reservations and a shared USD 5 pilot cap. No funds or credentials supplied in this package.
