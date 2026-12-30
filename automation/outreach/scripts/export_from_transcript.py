#!/usr/bin/env python3
"""Portable, duplicate-safe Zoho Mail snapshot builder from an Antigravity transcript.

Design guarantees:
- Loads existing <output-dir>/mailbox_snapshot.json first so previously fetched
  bodies and metadata are never lost across partial runs or restarts.
- Merges duplicate records field-by-field so sparse records never overwrite richer ones.
- Preserves all 19-digit IDs (accountId, folderId, messageId, threadId, timestamps) as strings.
- Writes atomically with 0600 permissions inside a 0700 directory.
- Never prints message bodies or credentials to stdout.

Usage:
    python3 scripts/export_from_transcript.py --transcript /path/to/transcript_full.jsonl [--config config.json] [--output-dir ./exports]
"""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import os
import re
import tempfile
from pathlib import Path

SAVED_FILE_RE = re.compile(r"saved to:\s*(file:///[^\s]+|/[^\s]+)")
STRING_ID_FIELDS = ("messageId", "threadId", "folderId", "receivedTimeMs", "sentDateInGMTRawMs")


def parse_json_payload(content: str) -> dict | None:
    m = SAVED_FILE_RE.search(content)
    if m:
        p = m.group(1)
        if p.startswith("file://"):
            p = p[len("file://") :]
        try:
            return json.loads(Path(p).read_text(encoding="utf-8"))
        except Exception:
            return None
    idx = content.find("{")
    if idx == -1:
        return None
    try:
        return json.loads(content[idx:])
    except Exception:
        return None


def fmt_epoch_ms(raw: str | None, tz_offset_hours: int) -> tuple[str | None, str | None]:
    if not raw or not str(raw).isdigit():
        return None, None
    ts = int(str(raw)) / 1000.0
    local_tz = dt.timezone(dt.timedelta(hours=tz_offset_hours))
    utc_iso = dt.datetime.fromtimestamp(ts, dt.timezone.utc).isoformat()
    local_iso = dt.datetime.fromtimestamp(ts, local_tz).isoformat()
    return utc_iso, local_iso


def is_meaningful(val) -> bool:
    if val is None:
        return False
    s = str(val)
    return s != "" and s != "Not Provided"


def unescape_opt(val):
    return html.unescape(str(val)) if is_meaningful(val) else None


def merge_normalized(existing: dict | None, incoming: dict) -> dict:
    if existing is None:
        return dict(incoming)
    merged = dict(existing)
    for k, v in incoming.items():
        if k in ("plainContent", "plainContentRaw"):
            if v is not None and (merged.get(k) is None or (merged.get(k) == "" and v != "")):
                merged[k] = v
            continue
        if k == "bodyStatus":
            continue
        if k == "subject":
            if v and (not merged.get(k) or len(str(v)) > len(str(merged[k]))):
                merged[k] = v
            continue
        if k == "folderName":
            if v and v != "Unknown":
                merged[k] = v
            elif not merged.get(k):
                merged[k] = v
            continue
        if is_meaningful(v):
            old = merged.get(k)
            if not is_meaningful(old):
                merged[k] = v
            elif k == "summary" and len(str(v)) > len(str(old)):
                merged[k] = v
            elif k in ("mailDeliveryStatus", "status", "status2", "priority", "flagId", "sizeBytes", "receivedTimeMs"):
                merged[k] = v
    for f in STRING_ID_FIELDS:
        if merged.get(f) is not None:
            merged[f] = str(merged[f])
    merged["bodyStatus"] = "fetched" if merged.get("plainContentRaw") is not None else "pending"
    return merged


def normalize_raw(m: dict, folder_map: dict[str, str], tz_offset: int) -> dict:
    mid = str(m["messageId"])
    fid = str(m.get("folderId", ""))
    tid = str(m["threadId"]) if m.get("threadId") is not None else None
    recv_raw = str(m["receivedTime"]) if m.get("receivedTime") is not None else None
    sent_raw = str(m["sentDateInGMT"]) if m.get("sentDateInGMT") is not None else None
    recv_utc, recv_local = fmt_epoch_ms(recv_raw, tz_offset)
    sent_utc, _ = fmt_epoch_ms(sent_raw, tz_offset)
    return {
        "messageId": mid,
        "threadId": tid,
        "folderId": fid,
        "folderName": folder_map.get(fid, "Unknown"),
        "subject": unescape_opt(m.get("subject")) or "",
        "fromAddress": unescape_opt(m.get("fromAddress")),
        "sender": unescape_opt(m.get("sender")),
        "toAddress": unescape_opt(m.get("toAddress")),
        "ccAddress": unescape_opt(m.get("ccAddress")),
        "receivedTimeMs": recv_raw,
        "receivedTimeUTC": recv_utc,
        "receivedTimeLocal": recv_local,
        "sentDateInGMTRawMs": sent_raw,
        "sentDateInGMTRawUTC_caveat_shifted_plus_8h": sent_utc,
        "mailDeliveryStatus": m.get("mailDeliveryStatus"),
        "status": str(m["status"]) if m.get("status") is not None else None,
        "status2": str(m["status2"]) if m.get("status2") is not None else None,
        "priority": str(m["priority"]) if m.get("priority") is not None else None,
        "flagId": str(m["flagId"]) if m.get("flagId") is not None else None,
        "hasAttachment": str(m["hasAttachment"]) if m.get("hasAttachment") is not None else None,
        "hasInline": str(m["hasInline"]) if m.get("hasInline") is not None else None,
        "sizeBytes": str(m["size"]) if m.get("size") is not None else None,
        "summary": unescape_opt(m.get("summary")),
        "plainContent": None,
        "plainContentRaw": None,
        "bodyStatus": "pending",
    }


def write_private_json_atomic(path: Path, payload) -> None:
    fd, tmp_name = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.")
    tmp = Path(tmp_name)
    try:
        os.chmod(tmp, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, indent=2, ensure_ascii=False)
            fh.write("\n")
        os.replace(tmp, path)
    except BaseException:
        if tmp.exists():
            tmp.unlink()
        raise


def main() -> None:
    ap = argparse.ArgumentParser(description="Export deduplicated Zoho Mail snapshot from transcript.")
    ap.add_argument("--transcript", required=True, help="Path to transcript_full.jsonl or transcript.jsonl")
    ap.add_argument("--config", default=str(Path(__file__).resolve().parent.parent / "config.json"), help="Path to local config.json")
    ap.add_argument("--output-dir", default=None, help="Directory for snapshot exports (overrides config.paths.exportsDir)")
    args = ap.parse_args()

    cfg_path = Path(args.config).expanduser()
    cfg = json.loads(cfg_path.read_text(encoding="utf-8")) if cfg_path.exists() else {}
    zcfg = cfg.get("zoho", {})
    account_id = str(zcfg.get("accountId", "<CONFIGURE_IN_CONFIG_JSON>"))
    account_email = str(zcfg.get("accountEmail", "<CONFIGURE_IN_CONFIG_JSON>"))
    tz_offset = int(zcfg.get("timezoneOffsetHours", -5))
    raw_fmap = zcfg.get("folderIds", {})
    folder_map = {str(v): str(k) for k, v in raw_fmap.items() if v and not str(v).startswith("<")}

    out_dir = Path(args.output_dir or cfg.get("paths", {}).get("exportsDir", "./exports")).expanduser()
    out_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chmod(out_dir, 0o700)

    records: dict[str, dict] = {}
    pagination: dict[str, list[dict]] = {}
    preserved = 0

    snap_path = out_dir / "mailbox_snapshot.json"
    if snap_path.exists():
        old = json.loads(snap_path.read_text(encoding="utf-8"))
        for items in (old.get("folders") or {}).values():
            if not isinstance(items, list):
                continue
            for r in items:
                if r.get("plainContentRaw") is not None:
                    preserved += 1
                mid = str(r["messageId"])
                records[mid] = merge_normalized(records.get(mid), r)
        for k, v in ((old.get("metadata") or {}).get("paginationVerification") or {}).items():
            if isinstance(v, list):
                pagination[k] = list(v)

    tx_path = Path(args.transcript).expanduser()
    if not tx_path.exists():
        raise SystemExit(f"Transcript not found: {tx_path}")

    pending_calls: list[dict] = []
    dups = 0
    new_bodies = 0
    for line in tx_path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        rec = json.loads(line)
        if rec.get("type") == "PLANNER_RESPONSE" and rec.get("tool_calls"):
            pending_calls = list(rec["tool_calls"])
        elif rec.get("type") == "GENERIC" and pending_calls:
            call = pending_calls.pop(0)
            if call.get("name") != "call_mcp_tool":
                continue
            cargs = call.get("args", {})
            if cargs.get("ServerName") != "zoho-mail":
                continue
            tool = cargs.get("ToolName")
            targs = cargs.get("Arguments") or {}
            payload = parse_json_payload(rec.get("content", ""))
            if not payload or payload.get("status") != "success":
                continue

            if tool == "ZohoMail_list_mails":
                qp = targs.get("query_params") or {}
                fid = str(qp.get("folderId", ""))
                msgs = ((payload.get("data") or {}).get("data") or {}).get("messages")
                if not isinstance(msgs, list):
                    continue
                if fid in folder_map:
                    pagination.setdefault(folder_map[fid], []).append(
                        {"start": qp.get("start", 1), "limit": qp.get("limit", 10), "returned": len(msgs)}
                    )
                for m in msgs:
                    mid = str(m["messageId"])
                    if mid in records:
                        dups += 1
                    records[mid] = merge_normalized(records.get(mid), normalize_raw(m, folder_map, tz_offset))
            elif tool == "ZohoMail_get_mail":
                m = (payload.get("data") or {}).get("data")
                if isinstance(m, dict) and m.get("messageId"):
                    mid = str(m["messageId"])
                    records[mid] = merge_normalized(records.get(mid), normalize_raw(m, folder_map, tz_offset))
            elif tool == "ZohoMail_get_mail_plain_content":
                mid = str((targs.get("path_variables") or {}).get("messageId", ""))
                plain = ((payload.get("data") or {}).get("data") or {}).get("plainContent")
                if mid and plain is not None:
                    ps = str(plain)
                    ex = records.get(mid)
                    had = ex is not None and ex.get("plainContentRaw") is not None
                    body_rec = {
                        "messageId": mid,
                        "plainContent": html.unescape(ps),
                        "plainContentRaw": ps,
                        "bodyStatus": "fetched",
                    }
                    records[mid] = merge_normalized(ex, body_rec)
                    if not had:
                        new_bodies += 1

    folders: dict[str, list[dict]] = {"Inbox": [], "Sent": [], "Drafts": []}
    for r in records.values():
        for f in STRING_ID_FIELDS:
            if r.get(f) is not None:
                r[f] = str(r[f])
        r["bodyStatus"] = "fetched" if r.get("plainContentRaw") is not None else "pending"
        fn = r.get("folderName", "Unknown")
        folders.setdefault(fn, []).append(r)

    for lst in folders.values():
        lst.sort(key=lambda r: int(r.get("receivedTimeMs") or "0"), reverse=True)

    pending_draft_ids = [r["messageId"] for r in folders.get("Drafts", []) if r["bodyStatus"] != "fetched"]
    meta = {
        "exportedAtUTC": dt.datetime.now(dt.timezone.utc).isoformat(),
        "accountId": account_id,
        "accountEmail": account_email,
        "idEncoding": "string",
        "counts": {
            "totalUnique": len(records),
            "Inbox": len(folders.get("Inbox", [])),
            "Sent": len(folders.get("Sent", [])),
            "Drafts": len(folders.get("Drafts", [])),
            "bodiesFetched": sum(1 for r in records.values() if r["bodyStatus"] == "fetched"),
            "bodiesPending": sum(1 for r in records.values() if r["bodyStatus"] != "fetched"),
        },
        "exporterAudit": {
            "preservedBodiesFromPriorSnapshot": preserved,
            "newBodiesApplied": new_bodies,
            "duplicateListHitsMerged": dups,
        },
        "paginationVerification": pagination,
        "pendingDraftIds": pending_draft_ids,
    }

    write_private_json_atomic(out_dir / "summary.json", meta)
    write_private_json_atomic(out_dir / "pending_draft_ids.json", pending_draft_ids)
    for fn, items in folders.items():
        if fn in ("Inbox", "Sent", "Drafts") or items:
            write_private_json_atomic(out_dir / f"{fn.lower()}.json", items)
    write_private_json_atomic(out_dir / "mailbox_snapshot.json", {"metadata": meta, "folders": folders})
    print(json.dumps(meta["counts"], indent=2))
    print("Exporter audit:", json.dumps(meta["exporterAudit"]))


if __name__ == "__main__":
    main()
