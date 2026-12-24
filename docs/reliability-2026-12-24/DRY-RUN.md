# LockinDoc academic reliability dry-run — 24 December 2026

This is a staging report. It is not a production release request approval, and it is not a claim that the published bank is medically correct.

## Preflight

- Live published items: 5,085
- Live inactive items: 40
- Audit triage rows: 5,085
- Missing IDs: 0
- Extra live IDs: 0
- Content-hash mismatches: 0
- Drift: none
- Master CSV SHA-256 unchanged: `4b8c6b08c5a9f740f2b07e6dc8085f369d3048cf98739b63faed1e7d14c5b8d2`

The live bank still matches the independent audit snapshot. No re-export was required.

## Staging queue

Imported from the audit CSVs into `editorial/private/staging-2026-12-24/` only.

| Queue | Count |
| --- | ---: |
| Published items staged | 5,085 |
| P0 hold candidates | 632 |
| P1 priority review | 1,470 |
| P2 standard review | 2,983 |
| Source vs live key discrepancies | 97 |
| Unpublished held | 365 |
| Draft proposals | 2,102 |
| Clinically approved | 0 |

P0 items are marked `held` in staging. They remain published in live `pb_items` until the owner approves any unpublish list.

## What was not done

- No live `pb_items` rows were updated, unpublished, or deleted.
- No source answer key was applied over a live key.
- No missing stem, option, explanation, or citation was invented.
- No AI-generated correction was published.
- Migration `016_audit_staging.sql` was written and not applied.
- `needs_review` remains an editorial flag, not clinician approval.

## Discrepancy handling

All 97 source-key discrepancies stay on hold for clinical review. The live key is displayed beside the source key. Neither key is treated as automatically correct.

## Owner decision needed

1. Whether to apply staging migration 016.
2. Whether any known unusable questions should be unpublished after clinician review.
3. Whether the current latency is acceptable for a staging sign-off.
4. Explicit production approval. None is requested until those decisions are made.
