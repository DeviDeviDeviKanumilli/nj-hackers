# NJ Hackers Outreach Automation Infrastructure

Reusable, portable tooling and runbooks for reconciling **Zoho Mail** sponsorship correspondence against the **Google Sheets** sponsorship tracker, auditing drafts, classifying opportunities, and generating outreach queues.

> **Safety Boundary:** This package contains **zero email-sending, reply-sending, form-submission, or Zoho draft-editing code**. All external communications require explicit human review and manual approval outside these scripts.

## Directory Layout

```text
automation/outreach/
├── README.md
├── requirements.txt
├── .gitignore
├── config.example.json              # Placeholders only (copy to config.json, gitignored)
├── mcp_config.example.json          # Placeholders only (copy to ~/.gemini/config/mcp_config.json)
├── docs/
│   ├── zoho-mail-mcp-runbook.md     # Folder discovery, pagination, timestamp & transport caveats
│   ├── google-sheets-mcp-runbook.md # AGY CLI elicitation bug & Sheets REST API v4 workflow
│   └── sponsorship-email-template.md
└── scripts/
    ├── sheets_api_v4.py             # Portable Google Sheets REST API v4 + OAuth helper
    ├── export_from_transcript.py    # Duplicate-safe, string-ID-preserving mailbox snapshot builder
    ├── classify_sponsors.py         # Outreach exclusion rules, qualitative ratings & draft auditor
    └── sync_tracker.py              # Reconciles snapshot + tracker & optionally pushes live tabs
```

## Setup

### 1. Install Dependencies
```bash
cd automation/outreach
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Configure Local Settings (Never Commit)
```bash
cp config.example.json config.json
chmod 600 config.json
```
Fill in `config.json` with your local IDs and paths. Do **not** commit `config.json`.

### 3. Configure MCP Servers (Optional, for AI Agent Reads)
Copy `mcp_config.example.json` into `~/.gemini/config/mcp_config.json` (`chmod 600`), replacing placeholders with your own Zoho MCP endpoint and Google OAuth Web application client (`https://antigravity.google/oauth-callback`). Never store secrets in this repository.

### 4. Authorize Google Sheets REST API v4
Antigravity CLI `1.6.5` currently hits an MCP `approval_choice` form-elicitation bug on Google Sheets MCP **write** tools (read tools work). Use `scripts/sheets_api_v4.py` for reliable programmatic writes:

```bash
python3 scripts/sheets_api_v4.py auth-url
# Open the printed URL in your default browser, approve Sheets access, copy the one-time code.
printf '%s' '<ONE_TIME_CODE>' | python3 scripts/sheets_api_v4.py exchange
python3 scripts/sheets_api_v4.py status
python3 scripts/sheets_api_v4.py test-write <SPREADSHEET_ID>
```

Tokens are saved with owner-only `0600` permissions at `~/.gemini/config/sheets_oauth_token.json` (configurable via `config.json` or `SHEETS_OAUTH_TOKEN_PATH`) and refresh automatically.

## Usage

### Export & Checkpoint Zoho Mail Snapshot
```bash
python3 scripts/export_from_transcript.py \
  --transcript /path/to/transcript_full.jsonl \
  --config ./config.json
```
Guarantees:
- Reloads any existing `exports/mailbox_snapshot.json` before merging so previously fetched bodies are never lost.
- Merges duplicate records field-by-field without clobbering richer fields (`mailDeliveryStatus`, `threadId`, `toAddress`, `ccAddress`, `summary`, `plainContent`).
- Preserves all 19-digit IDs (`accountId`, `folderId`, `messageId`, `threadId`, `receivedTimeMs`, `sentDateInGMTRawMs`) as JSON strings.
- Writes atomically with `0600` permissions inside a `0700` `exports/` directory.

### Reconcile & Sync Sponsorship Tracker
```bash
# Dry-run: generates private CSVs & reports only (does not touch Google Sheets)
python3 scripts/sync_tracker.py --config ./config.json

# Push reconciled Sheet1, Ready Queue, and Deep Research Queue (preserves Drafts & Responses)
python3 scripts/sync_tracker.py --config ./config.json --push-live
```

## Operations Requiring Explicit Human Approval

| Operation | Automated Here? | Approval Required |
| --- | --- | --- |
| Read Zoho Mail metadata/bodies | Yes (via MCP read tools) | No (read-only) |
| Read Google Sheets tracker | Yes (API v4 / MCP) | No (read-only) |
| Update Google Sheets tracker / queues | Opt-in (`--push-live`) | Review dry-run CSVs first |
| Send / reply to emails | **No** | Explicit human approval & manual send |
| Create / edit / delete Zoho drafts | **No** | Explicit human approval |
| Submit external sponsorship forms | **No** | Explicit human approval |
| Commit private exports / credentials | **Blocked by `.gitignore`** | **Never permitted** |

## Recovery Procedures & Known Limitations

- **Zoho Mail MCP `flate: corrupt input` / `unexpected EOF`:** Triggered by concurrent request bursts (observed at 20 and even 4 concurrent calls). Restart `zoho-mail` via `/mcp`, then fetch bodies **strictly sequentially (1 at a time)** and checkpoint after every call with `export_from_transcript.py`.
- **Missing Zoho folder-listing tool:** See [docs/zoho-mail-mcp-runbook.md](docs/zoho-mail-mcp-runbook.md) for discovering `Sent` and `Drafts` folder IDs via `ZohoMail_build_address_search_query` + `ZohoMail_search_mail_advanced` (which exposes lowercase `foldername` and `folderid`).
- **`sentDateInGMT` timestamp shift:** Zoho's API returns `sentDateInGMT` offset ~8 hours ahead of `receivedTime`. Always use `receivedTime` for wall-clock display.
- **Google Sheets MCP write elicitation bug (`agy 1.6.5`):** See [docs/google-sheets-mcp-runbook.md](docs/google-sheets-mcp-runbook.md) for root cause and REST API v4 usage.

## Note on Local Workspace Artifacts (For Reviewers & AI Assistants)

This public branch intentionally contains **only** the reusable automation code, example configs, and sanitized runbooks. Additional gitignored local workspace files (working data, exports, and generated reports) exist outside this repository on the maintainer's machine.

If you are reviewing or analyzing this branch, **do not assume this directory represents the full workspace state** — prompt the maintainer about those local files in case any should be reviewed separately (e.g., via a private repository or direct sharing). Never commit credentials, tokens, or private correspondence to this public repository.
