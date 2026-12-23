#!/usr/bin/env python3
"""Load master CSV into pb_source_records + pb_import_batches (read-only source file)."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import ssl
import sys
import urllib.request
from pathlib import Path

_SSL = ssl.create_default_context()
try:
    import certifi

    _SSL = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    pass

ROOT = Path(__file__).resolve().parents[2]
MASTER = ROOT / "editorial/private/medbank_questions.csv"
SUMS = ROOT / "editorial/SHA256SUMS"

BATCH_SIZE = 100


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def expected_hash() -> str:
    for line in SUMS.read_text().splitlines():
        parts = line.split()
        if len(parts) >= 2 and "medbank_questions.csv" in parts[-1]:
            return parts[0]
    raise SystemExit("SHA256SUMS entry not found")


def rest(method: str, path: str, body: dict | list | None = None):
    url = os.environ["SUPABASE_URL"].rstrip("/") + path
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
        },
    )
    with urllib.request.urlopen(req, timeout=120, context=_SSL) as resp:
        return resp.status


def main() -> None:
    for k in ("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"):
        if not os.environ.get(k):
            raise SystemExit(f"Set {k}")

    digest = sha256_file(MASTER)
    if digest != expected_hash():
        raise SystemExit("Master CSV hash mismatch — refusing import")

    rows = list(csv.DictReader(MASTER.open(encoding="utf-8-sig")))
    label = sys.argv[1] if len(sys.argv) > 1 else "master-import"

    # create batch row
    batch_id_req = urllib.request.Request(
        os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1/pb_import_batches",
        data=json.dumps(
            {
                "label": label,
                "master_sha256": digest,
                "row_count": len(rows),
            }
        ).encode(),
        method="POST",
        headers={
            "apikey": os.environ["SUPABASE_SERVICE_ROLE_KEY"],
            "Authorization": f"Bearer {os.environ['SUPABASE_SERVICE_ROLE_KEY']}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        },
    )
    with urllib.request.urlopen(batch_id_req, timeout=60, context=_SSL) as resp:
        batch = json.loads(resp.read().decode())[0]
    batch_id = batch["id"]

    chunk: list[dict] = []
    inserted = 0
    for r in rows:
        chunk.append(
            {
                "source_id": r["id"],
                "subject": r.get("subject"),
                "book": r.get("book"),
                "topic": r.get("topic"),
                "pdf_file": r.get("pdf_file"),
                "pdf_page": r.get("pdf_page"),
                "stem": r.get("stem"),
                "options_json": r.get("options_json"),
                "possible_key": r.get("possible_key"),
                "explanation": r.get("explanation"),
                "reference": r.get("reference"),
                "flags": r.get("flags"),
                "needs_review": r.get("needs_review"),
                "raw_ocr": r.get("raw_ocr"),
                "import_batch": batch_id,
            }
        )
        if len(chunk) >= BATCH_SIZE:
            rest("POST", "/rest/v1/pb_source_records", chunk)
            inserted += len(chunk)
            print(f"  {inserted}/{len(rows)}", flush=True)
            chunk = []

    if chunk:
        rest("POST", "/rest/v1/pb_source_records", chunk)
        inserted += len(chunk)

    print(f"Import complete: {inserted} source records, batch {batch_id}")


if __name__ == "__main__":
    main()