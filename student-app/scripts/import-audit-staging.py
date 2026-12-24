#!/usr/bin/env python3
"""Build a file-backed staging review queue from the independent audit CSVs.

Does not write to pb_items, apply source keys, or invent missing content.
"""
from __future__ import annotations

import csv
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "editorial/private/audit-2026-12-24"
OUT = ROOT / "editorial/private/staging-2026-12-24"


def read_csv(name: str) -> list[dict[str, str]]:
    with (AUDIT / name).open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def proposal_for(row: dict[str, str]) -> dict:
    flags = row.get("audit_flags") or ""
    notes = [
        "Proposed for clinician review only. Live pb_items are unchanged.",
        "Source needs_review is an editorial flag, not clinical approval.",
    ]
    action = "priority_review"
    if "SOURCE_LIVE_KEY_MISMATCH" in flags or "SOURCE_KEY_UNRESOLVED" in flags or "SOURCE_KEY_OPTION_MISSING" in flags:
        action = "hold_for_clinical_review"
        notes.append(
            "Live key and source key disagree or the source key is unresolved. "
            "Neither key is applied automatically."
        )
    elif row.get("priority") == "P0_HOLD_CANDIDATE":
        action = "hold_for_clinical_review"
        notes.append("P0 heuristic candidate. Not auto-quarantined.")
    if "EMPTY_STEM" in flags or "SOURCE_STEM_TOO_SHORT" in flags:
        notes.append("Stem text is incomplete. Missing wording is not invented.")
    if "FEWER_THAN_5_OPTIONS" in flags or "SOURCE_KEY_OPTION_MISSING" in flags:
        notes.append("Missing options are not fabricated.")
    if "EXPLANATION_PLACEHOLDER_OR_EMPTY" in flags or "REFERENCE_ONLY_EXPLANATION" in flags:
        notes.append("Explanation and citations require clinician rewrite. None are fabricated.")
    return {
        "question_id": row["question_id"],
        "version": 1,
        "action": action,
        "status": "proposed",
        "proposed_stem": None,
        "proposed_choices": None,
        "proposed_key": None,
        "proposed_explanation": None,
        "proposed_reference": None,
        "expected_content_sha256": row.get("content_sha256"),
        "notes": " ".join(notes),
        "auto_publish": False,
    }


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    triage = read_csv("Published-question-triage.csv")
    unpublished = read_csv("Unpublished-review-queue.csv")
    discrepancies = {row["question_id"] for row in read_csv("Source-key-discrepancies.csv")}
    p0 = {row["question_id"] for row in read_csv("P0-hold-candidates.csv")}

    queue = []
    proposals = []
    for row in triage:
        record = {
            "question_id": row["question_id"],
            "module": row["module"],
            "topic": row["topic"],
            "priority": row["priority"],
            "audit_flags": row.get("audit_flags") or "",
            "source_needs_review": row.get("source_needs_review") or "",
            "live_key": row.get("live_key") or "",
            "source_key": row.get("source_key") or "",
            "live_answer_text": row.get("live_answer_text") or "",
            "option_count": row.get("option_count") or "",
            "source_pdf": row.get("source_pdf") or "",
            "source_page": row.get("source_page") or "",
            "duplicate_stem_ids": row.get("duplicate_stem_ids") or "",
            "clinical_status": "NOT_CLINICALLY_APPROVED",
            "content_sha256": row.get("content_sha256") or "",
            "review_state": "held" if row["question_id"] in p0 else "queued",
            "reviewer_id": None,
            "reviewed_at": None,
            "evidence": "",
            "provenance": "audit-2026-12-24",
            "published": True,
        }
        queue.append(record)
        if row["priority"] in {"P0_HOLD_CANDIDATE", "P1_PRIORITY_REVIEW"} or row["question_id"] in discrepancies:
            proposals.append(proposal_for(row))

    unpublished_queue = []
    for row in unpublished:
        unpublished_queue.append(
            {
                "question_id": row["question_id"],
                "module": row.get("module") or "",
                "reason": row.get("reason") or "",
                "recommendation": row.get("recommendation") or "KEEP_INACTIVE",
                "review_state": "held",
                "clinical_status": "NOT_CLINICALLY_APPROVED",
                "published": False,
                "provenance": "audit-2026-12-24",
            }
        )

    counts = Counter(item["priority"] for item in queue)
    dry_run = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "mode": "staging_dry_run",
        "live_pb_items_mutated": False,
        "auto_published": False,
        "source_keys_applied": False,
        "published_queue": len(queue),
        "unpublished_held": len(unpublished_queue),
        "priority_counts": dict(counts),
        "p0_hold_candidates": len(p0),
        "p1_priority_review": counts.get("P1_PRIORITY_REVIEW", 0),
        "p2_standard_review": counts.get("P2_STANDARD_REVIEW", 0),
        "source_key_discrepancies": len(discrepancies),
        "proposals": len(proposals),
        "clinically_approved": 0,
        "note": (
            "All published items remain NOT_CLINICALLY_APPROVED. "
            "P0 candidates are held in staging only. Production unpublish requires owner approval."
        ),
    }

    (OUT / "queue.json").write_text(json.dumps(queue, indent=2), encoding="utf-8")
    (OUT / "unpublished.json").write_text(json.dumps(unpublished_queue, indent=2), encoding="utf-8")
    (OUT / "proposals.json").write_text(json.dumps(proposals, indent=2), encoding="utf-8")
    (OUT / "dry-run.json").write_text(json.dumps(dry_run, indent=2), encoding="utf-8")
    (OUT / "events.jsonl").write_text("", encoding="utf-8")
    print(json.dumps(dry_run, indent=2))


if __name__ == "__main__":
    main()
