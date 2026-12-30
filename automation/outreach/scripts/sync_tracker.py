#!/usr/bin/env python3
"""Portable reconciliation & Google Sheets sync script (zero email/draft writes).

Reads:
  - <exportsDir>/mailbox_snapshot.json  (built by export_from_transcript.py)
  - Live Google Sheet OR <exportsDir>/tracker_backup.json

Writes:
  - <exportsDir>/reconciled_tracker.csv
  - <exportsDir>/ready_queue.csv
  - With --push-live: updates Sheet1 & Ready Queue while preserving configured
    protected tabs (e.g., Drafts) completely untouched.

Usage:
    python3 scripts/sync_tracker.py --config config.json
    python3 scripts/sync_tracker.py --config config.json --push-live
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import classify_sponsors as cs
import sheets_api_v4 as sapi


def write_csv_private(path: Path, headers: list[str], rows: list[list[str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(headers)
        w.writerows(rows)
    os.chmod(path, 0o600)


def main() -> None:
    ap = argparse.ArgumentParser(description="Reconcile Zoho mailbox snapshot with Google Sheets tracker.")
    ap.add_argument("--config", default=str(Path(__file__).resolve().parent.parent / "config.json"))
    ap.add_argument("--source-range", default="Sheet1!A1:Z1000", help="Tracker range to read when fetching live.")
    ap.add_argument("--push-live", action="store_true", help="Write reconciled tabs back to Google Sheets (requires human review first).")
    args = ap.parse_args()

    cfg = json.loads(Path(args.config).expanduser().read_text(encoding="utf-8"))
    exports_dir = Path(cfg.get("paths", {}).get("exportsDir", "./exports")).expanduser()
    spreadsheet_id = cfg["sheets"]["spreadsheetId"]
    preserve_tabs = set(cfg.get("sheets", {}).get("preserveTabs", ["Drafts"]))
    event_name = cfg.get("event", {}).get("name", "JerseyJams")
    excl_cfg = cfg.get("exclusions", {})

    snap_path = exports_dir / "mailbox_snapshot.json"
    if not snap_path.exists():
        raise SystemExit(f"Missing mailbox snapshot: {snap_path}. Run export_from_transcript.py first.")
    snap = json.loads(snap_path.read_text(encoding="utf-8"))

    drafts = snap.get("folders", {}).get("Drafts", [])
    sent = snap.get("folders", {}).get("Sent", [])
    inbox = snap.get("folders", {}).get("Inbox", [])

    draft_by_email = {e: d for d in drafts for e in cs.extract_emails(d.get("toAddress"))}
    sent_by_email = {e: s for s in sent for e in cs.extract_emails(s.get("toAddress"))}
    inbox_by_thread = {str(m["threadId"]): m for m in inbox if m.get("threadId")}

    # Load tracker rows from live Google Sheet (read-only)
    enc = urllib.parse.quote(args.source_range, safe="")
    sheet_data = sapi.api_request("GET", f"/{spreadsheet_id}/values/{enc}")
    raw_rows = sheet_data.get("values", [])
    if len(raw_rows) < 2:
        raise SystemExit("Tracker sheet appears empty.")

    # Auto-detect header row (row 1 or row 2)
    header_idx = 0 if any("org" in str(c).lower() for c in raw_rows[0]) else 1
    out_headers = [
        "Organization", "Contact", "Status", "Contact Quality",
        "Zoho Message / Draft ID", "Draft Readiness", "Draft Audit Notes",
        "Replied?", "Exclusion / Notes",
    ]
    out_rows: list[list[str]] = []
    ready_rows: list[list[str]] = []

    for r in raw_rows[header_idx + 1 :]:
        if not any(str(c).strip() for c in r):
            continue
        org = str(r[0]).strip() if len(r) > 0 else ""
        # Support either original 5-col layout (Email=col 2) or reconciled 28-col layout (Email=col 3)
        contact = str(r[3] if len(r) >= 10 else (r[2] if len(r) > 2 else "")).strip()
        emails = cs.extract_emails(contact)
        is_excluded, excl_reason = cs.check_exclusion(org, excl_cfg)
        cq = cs.assess_contact_quality(contact)

        matched_sent = next((sent_by_email[e] for e in emails if e in sent_by_email), None)
        matched_draft = next((draft_by_email[e] for e in emails if e in draft_by_email), None)
        replied = "No"

        if is_excluded:
            status = "Excluded"
            mid, da_st, da_notes = "", "N/A (excluded)", ""
        elif matched_sent:
            tid = str(matched_sent.get("threadId") or "")
            replied = "Yes" if tid in inbox_by_thread else "No"
            status = "Response received" if replied == "Yes" else "Contacted"
            mid = f'sent: "{matched_sent["messageId"]}"'
            da_st, da_notes = "Sent", ""
        elif matched_draft:
            status = "Email drafted"
            mid = f'draft: "{matched_draft["messageId"]}"'
            da_st, da_notes = cs.audit_draft(matched_draft, expected_event_name=event_name)
        elif contact.lower().startswith("http"):
            status = "Form identified"
            mid, da_st, da_notes = "", "No Zoho draft", ""
        elif not contact or cq == "Malformed":
            status = "Needs contact research"
            mid, da_st, da_notes = "", "No Zoho draft", ""
        else:
            status = "Ready to draft"
            mid, da_st, da_notes = "", "No Zoho draft", ""

        row = [org, contact, status, cq, mid, da_st, da_notes, replied, excl_reason]
        out_rows.append(row)
        if not is_excluded and emails and status in ("Email drafted", "Ready to draft"):
            ready_rows.append(row)

    write_csv_private(exports_dir / "reconciled_tracker.csv", out_headers, out_rows)
    write_csv_private(exports_dir / "ready_queue.csv", out_headers, ready_rows)
    print(f"Dry-run complete: {len(out_rows)} org rows, {len(ready_rows)} email-ready rows.")

    if not args.push_live:
        print("Pass --push-live after reviewing CSVs to write Reconciliation Check tab to Google Sheets.")
        return

    target_tab = "Reconciliation Check"
    if target_tab in preserve_tabs:
        raise SystemExit(f"Refusing to overwrite protected tab: {target_tab}")

    meta = sapi.api_request("GET", f"/{spreadsheet_id}?fields=sheets.properties(title,sheetId)")
    tabs = {s["properties"]["title"]: s["properties"]["sheetId"] for s in meta["sheets"]}
    if target_tab not in tabs:
        sapi.api_request(
            "POST",
            f"/{spreadsheet_id}:batchUpdate",
            json={"requests": [{"addSheet": {"properties": {"title": target_tab, "gridProperties": {"frozenRowCount": 1}}}}]},
        )
    sapi.api_request("POST", f"/{spreadsheet_id}/values/{urllib.parse.quote(target_tab + '!A1:Z1000', safe='')}:clear", json={})
    sapi.api_request(
        "PUT",
        f"/{spreadsheet_id}/values/{urllib.parse.quote(target_tab + '!A1', safe='')}?valueInputOption=RAW",
        json={"values": [out_headers] + out_rows},
    )
    print(f"Updated '{target_tab}' ({len(out_rows)} rows). Protected tabs untouched: {sorted(preserve_tabs)}")


if __name__ == "__main__":
    main()
