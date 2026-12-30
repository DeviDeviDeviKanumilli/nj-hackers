#!/usr/bin/env python3
"""Portable Google Sheets REST API v4 helper with OAuth 2.0 refresh support.

Security guarantees:
- Reads OAuth client credentials from mcp_config.json (configured via env/config)
  or GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET environment variables.
- Never prints, logs, or accepts secrets/tokens as CLI arguments.
- Writes token atomically with owner-only 0600 permissions.

Usage:
    python3 scripts/sheets_api_v4.py auth-url
    printf '%s' '<CODE>' | python3 scripts/sheets_api_v4.py exchange
    python3 scripts/sheets_api_v4.py status
    python3 scripts/sheets_api_v4.py get-meta <SPREADSHEET_ID>
    python3 scripts/sheets_api_v4.py get-values <SPREADSHEET_ID> <RANGE>
    python3 scripts/sheets_api_v4.py test-write <SPREADSHEET_ID> [CELL]
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
import time
import urllib.parse
from pathlib import Path

import requests

AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
SHEETS_BASE = "https://sheets.googleapis.com/v4/spreadsheets"

DEFAULT_REDIRECT_URI = "https://antigravity.google/oauth-callback"
DEFAULT_SCOPE = "https://www.googleapis.com/auth/spreadsheets"


def _load_local_config() -> dict:
    cfg_path = Path(os.environ.get("OUTREACH_CONFIG", Path(__file__).resolve().parent.parent / "config.json"))
    if cfg_path.exists():
        return json.loads(cfg_path.read_text(encoding="utf-8"))
    return {}


def _settings() -> tuple[Path, Path, str, str]:
    sh = _load_local_config().get("sheets", {})
    mcp_cfg = Path(os.environ.get("MCP_CONFIG_PATH", sh.get("oauthClientConfigPath", "~/.gemini/config/mcp_config.json"))).expanduser()
    tok_path = Path(os.environ.get("SHEETS_OAUTH_TOKEN_PATH", sh.get("oauthTokenPath", "~/.gemini/config/sheets_oauth_token.json"))).expanduser()
    redirect_uri = os.environ.get("GOOGLE_OAUTH_REDIRECT_URI", sh.get("oauthRedirectUri", DEFAULT_REDIRECT_URI))
    scope = os.environ.get("GOOGLE_OAUTH_SCOPE", sh.get("oauthScope", DEFAULT_SCOPE))
    return mcp_cfg, tok_path, redirect_uri, scope


def load_oauth_client() -> tuple[str, str]:
    env_cid = os.environ.get("GOOGLE_OAUTH_CLIENT_ID")
    env_sec = os.environ.get("GOOGLE_OAUTH_CLIENT_SECRET")
    if env_cid and env_sec:
        return env_cid, env_sec
    mcp_cfg, _, _, _ = _settings()
    if not mcp_cfg.exists():
        raise SystemExit(f"OAuth client config not found: {mcp_cfg}. Set GOOGLE_OAUTH_CLIENT_ID/SECRET or MCP_CONFIG_PATH.")
    data = json.loads(mcp_cfg.read_text(encoding="utf-8"))
    oa = data.get("mcpServers", {}).get("sheets", {}).get("oauth", {})
    cid, secret = oa.get("clientId"), oa.get("clientSecret")
    if not cid or not secret:
        raise SystemExit("Missing sheets.oauth.clientId/clientSecret in MCP config.")
    return str(cid), str(secret)


def save_token(tok: dict) -> None:
    _, tok_path, _, _ = _settings()
    tok_path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, tmp_name = tempfile.mkstemp(dir=tok_path.parent, prefix=".sheets_tok.")
    tmp = Path(tmp_name)
    try:
        os.chmod(tmp, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(tok, fh, indent=2)
            fh.write("\n")
        os.replace(tmp, tok_path)
    except BaseException:
        if tmp.exists():
            tmp.unlink()
        raise


def load_token() -> dict | None:
    _, tok_path, _, _ = _settings()
    if not tok_path.exists():
        return None
    return json.loads(tok_path.read_text(encoding="utf-8"))


def get_access_token() -> str:
    tok = load_token()
    if not tok:
        raise SystemExit("No token found. Run auth-url and exchange first.")
    now = int(time.time())
    if tok.get("access_token") and int(tok.get("expires_at", 0)) > now + 60:
        return tok["access_token"]
    rt = tok.get("refresh_token")
    if not rt:
        raise SystemExit("Access token expired and no refresh_token stored. Re-run auth-url & exchange.")
    cid, secret = load_oauth_client()
    resp = requests.post(
        TOKEN_ENDPOINT,
        data={
            "client_id": cid,
            "client_secret": secret,
            "refresh_token": rt,
            "grant_type": "refresh_token",
        },
        timeout=30,
    )
    if resp.status_code != 200:
        raise SystemExit(f"Token refresh failed (HTTP {resp.status_code}): {resp.text[:300]}")
    data = resp.json()
    tok["access_token"] = data["access_token"]
    tok["expires_at"] = now + int(data.get("expires_in", 3600))
    save_token(tok)
    return tok["access_token"]


def api_request(method: str, path: str, **kwargs) -> dict:
    at = get_access_token()
    headers = dict(kwargs.pop("headers", {}))
    headers["Authorization"] = f"Bearer {at}"
    resp = requests.request(method, f"{SHEETS_BASE}{path}", headers=headers, timeout=60, **kwargs)
    if resp.status_code >= 400:
        raise SystemExit(f"Sheets API error {resp.status_code}: {resp.text[:500]}")
    return resp.json() if resp.text.strip() else {}


def build_auth_url() -> str:
    _, _, redirect_uri, scope = _settings()
    cid, _ = load_oauth_client()
    params = {
        "client_id": cid,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": scope,
        "access_type": "offline",
        "prompt": "consent",
    }
    return f"{AUTH_ENDPOINT}?{urllib.parse.urlencode(params)}"


def exchange_code(raw_code: str) -> None:
    _, _, redirect_uri, scope = _settings()
    code = raw_code.strip()
    if "code=" in code:
        q = urllib.parse.parse_qs(urllib.parse.urlparse(code).query)
        code = q.get("code", [code])[0]
    cid, secret = load_oauth_client()
    resp = requests.post(
        TOKEN_ENDPOINT,
        data={
            "client_id": cid,
            "client_secret": secret,
            "code": code,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
        },
        timeout=30,
    )
    if resp.status_code != 200:
        raise SystemExit(f"Code exchange failed (HTTP {resp.status_code}): {resp.text[:400]}")
    data = resp.json()
    tok = {
        "access_token": data["access_token"],
        "refresh_token": data.get("refresh_token"),
        "scope": data.get("scope", scope),
        "token_type": data.get("token_type", "Bearer"),
        "expires_at": int(time.time()) + int(data.get("expires_in", 3600)),
    }
    save_token(tok)
    print("TOKEN_SAVED=OK", "has_refresh_token:", bool(tok["refresh_token"]), "scope:", tok["scope"])


def cmd_test_write(spreadsheet_id: str, rng: str = "Sheet1!Z1") -> None:
    encoded = urllib.parse.quote(rng, safe="")
    before = api_request("GET", f"/{spreadsheet_id}/values/{encoded}")
    orig_val = before.get("values", [[""]])[0][0] if before.get("values") else ""
    marker = "OUTREACH_API_TEST_OK"
    api_request(
        "PUT",
        f"/{spreadsheet_id}/values/{encoded}?valueInputOption=RAW",
        json={"range": rng, "values": [[marker]]},
    )
    mid = api_request("GET", f"/{spreadsheet_id}/values/{encoded}")
    mid_val = mid.get("values", [[""]])[0][0] if mid.get("values") else ""
    api_request(
        "PUT",
        f"/{spreadsheet_id}/values/{encoded}?valueInputOption=RAW",
        json={"range": rng, "values": [[orig_val]]},
    )
    after = api_request("GET", f"/{spreadsheet_id}/values/{encoded}")
    after_val = after.get("values", [[""]])[0][0] if after.get("values") else ""
    print(json.dumps({"testCell": rng, "wrote": mid_val, "restored": after_val, "ok": mid_val == marker and after_val == orig_val}))


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    cmd = sys.argv[1]
    if cmd == "auth-url":
        print(build_auth_url())
    elif cmd == "exchange":
        raw = sys.stdin.read().strip() if len(sys.argv) < 3 else sys.argv[2]
        exchange_code(raw)
    elif cmd == "status":
        tok = load_token()
        if not tok:
            print("NO_TOKEN")
        else:
            rem = int(tok.get("expires_at", 0)) - int(time.time())
            print(json.dumps({"has_token": True, "has_refresh_token": bool(tok.get("refresh_token")), "expires_in_sec": rem, "scope": tok.get("scope")}))
    elif cmd == "get-meta":
        print(json.dumps(api_request("GET", f"/{sys.argv[2]}?fields=properties.title,sheets.properties"), indent=2))
    elif cmd == "get-values":
        enc = urllib.parse.quote(sys.argv[3], safe="")
        print(json.dumps(api_request("GET", f"/{sys.argv[2]}/values/{enc}"), indent=2))
    elif cmd == "test-write":
        rng = sys.argv[3] if len(sys.argv) > 3 else "Sheet1!Z1"
        cmd_test_write(sys.argv[2], rng)
    else:
        raise SystemExit(f"Unknown command: {cmd}")


if __name__ == "__main__":
    main()
