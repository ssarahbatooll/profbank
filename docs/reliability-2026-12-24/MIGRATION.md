# Migration plan — audit staging

## Current state

Staging review currently uses private files under `editorial/private/staging-2026-12-24/`. Live `pb_items`, student progress, and answer history are unchanged.

## Proposed production-adjacent schema

File: `db/migrations/016_audit_staging.sql`

Adds service-role-only tables:

- `pb_audit_batches`
- `pb_audit_queue`
- `pb_question_proposals`
- `pb_clinical_approvals`

The migration does not alter `pb_items`, `pb_users.progress`, source OCR, or published keys.

## Apply sequence, after owner approval

1. Take a backup of `pb_items`, `pb_question_versions`, `pb_item_revisions`, `pb_users.progress`, and module progress.
2. Apply `016_audit_staging.sql` on a staging database first.
3. Import the private audit CSVs into the new tables.
4. Confirm counts: 5,085 queued, 632 P0, 1,470 P1, 97 key discrepancies, 0 clinically approved.
5. Keep student traffic on the current published bank.
6. Do not publish proposals until a named clinician records approval and the owner authorises release.

## Rollback

File: `db/migrations/016_audit_staging.rollback.sql`

Drops only the four staging tables. It does not restore or rewrite live questions because this migration does not change them.

If a later approved content release has already changed `pb_items`, restore those rows from the pre-release backup and keep historical scores attached to the attempted snapshot.
