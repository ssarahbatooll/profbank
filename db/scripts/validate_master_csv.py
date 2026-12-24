#!/usr/bin/env python3
"""Automated QC report on master CSV (does not modify the file)."""
from __future__ import annotations

import csv
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MASTER = ROOT / "editorial/private/medbank_questions.csv"


def letter_to_index(key: str, n: int) -> int | None:
    key = (key or "").strip().lower()
    if len(key) != 1 or not "a" <= key <= "z":
        return None
    i = ord(key) - 97
    return i if 0 <= i < n else None


def main() -> None:
    digest = hashlib.sha256(MASTER.read_bytes()).hexdigest()
    rows = list(csv.DictReader(MASTER.open(encoding="utf-8-sig")))
    ids = [r["id"] for r in rows]
    dup_ids = [k for k, v in Counter(ids).items() if v > 1]

    structural = 0
    inspect = 0
    key_conflicts = 0
    short_stem = 0
    missing_opts = 0

    for r in rows:
        stem = (r.get("stem") or "").strip()
        if len(stem) < 20:
            short_stem += 1
        try:
            opts = json.loads(r.get("options_json") or "{}")
        except json.JSONDecodeError:
            opts = {}
        letters = [k for k in opts if re.match(r"^[a-e]$", k)]
        values = [opts[k].strip() for k in sorted(letters) if opts.get(k)]
        if len(values) < 3:
            missing_opts += 1
            structural += 1
            continue
        if len(set(v.casefold() for v in values)) != len(values):
            structural += 1
        idx = letter_to_index(r.get("possible_key", ""), len(values))
        if idx is None and r.get("possible_key"):
            key_conflicts += 1
        if r.get("needs_review") == "yes" or (r.get("flags") or "").strip():
            inspect += 1

    print("LockinDoc master CSV validation (read-only)")
    print("sha256:", digest)
    print("rows:", len(rows))
    print("duplicate_ids:", len(dup_ids))
    print("structural_repair_estimate:", structural)
    print("inspect_flagged:", inspect)
    print("short_stem (<20 chars):", short_stem)
    print("key_not_in_options:", key_conflicts)
    print("by_book:", dict(Counter(r["book"] for r in rows)))
    if dup_ids:
        sys.exit(1)


if __name__ == "__main__":
    main()