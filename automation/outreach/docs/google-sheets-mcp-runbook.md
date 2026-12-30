# Google Sheets MCP & REST API v4 Runbook

> Generic operational guide. Store OAuth client secrets and tokens exclusively in `~/.gemini/config/` (`0600` permissions). Never commit credentials or spreadsheet exports.

## Known Antigravity CLI `1.6.5` Blocker (MCP Write Tools)

Google Workspace/Sheets MCP `/mcp/v1` endpoints use **MCP Form Elicitation / Multi Round-Trip Requests (MRTR)** to request an interactive `approval_choice` decision before executing mutations. In `agy 1.6.5`, calling `sheets.update_spreadsheet` or `sheets.update_values` fails client-side with:

> `multi round-trip: fulfilling input request "approval_choice": elicitation result content does not match requested schema: validating root: required: missing properties: ["approval_choice"]`

Read tools (`get_spreadsheet`, `get_values`) work reliably. Restarting MCP or starting a new session does **not** resolve this harness-level gap.

## Reusable REST API v4 Workflow

Use `scripts/sheets_api_v4.py`, which reuses your existing Google OAuth Web application client (`https://antigravity.google/oauth-callback`) with scope `https://www.googleapis.com/auth/spreadsheets`:

```bash
# 1. Generate browser authorization URL
python3 scripts/sheets_api_v4.py auth-url

# 2. Exchange one-time code via stdin (saves 0600 token with refresh_token)
printf '%s' '<ONE_TIME_CODE>' | python3 scripts/sheets_api_v4.py exchange

# 3. Verify token health & run minimal reversible write test
python3 scripts/sheets_api_v4.py status
python3 scripts/sheets_api_v4.py test-write <SPREADSHEET_ID> Sheet1!Z1
```

## Recommended Spreadsheet Tabs

- **`Sheet1`** — Master tracker with frozen headers/ID columns, basic filter, readable widths, and dropdowns (`Status`, `Financial Tier`, `Outreach Effort`, `Overall Priority`).
- **`Responses`** — Inbound sponsor/judge/partner replies with `Have we responded?` verified strictly from actual outgoing Sent correspondence (never inferred from read status).
- **`Ready Queue`** — Low-effort standardized email outreach grouped by `Financial — Direct`, `In-Kind`, `Promotional`, and `Mentorship / Judging`.
- **`Deep Research Queue`** — Strategic/major prospects requiring individualized research before outreach.
- **`Drafts`** — Preserved untouched as historical copy reference.
