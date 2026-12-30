# Zoho Mail MCP Runbook

> Generic operational guide. Store actual account IDs, folder IDs, and MCP URL tokens only in local, gitignored config (`~/.gemini/config/mcp_config.json` with `0600` permissions and local `config.json`).

## Folder Discovery Procedure (No Folder-Listing Tool Available)

The Zoho Mail MCP toolset does not expose a List Folders or List Labels API. To discover `Inbox`, `Sent`, and `Drafts` folder IDs reliably:

1. Call `ZohoMail_list_accounts` to retrieve `accountId` and `emailAddress`.
2. Call `ZohoMail_build_address_search_query` with `from: "<OUTREACH_EMAIL>"`, `operator: "OR"`.
3. Run `ZohoMail_search_mail_advanced` with the returned `mcpquery` (`limit: 25`). Each result entry contains **lowercase** `foldername` (`"Sent"`, `"Drafts"`, etc.) and `folderid`. If a folder hasn't appeared on page 1, paginate using the trailing cursor object (`lastIndexedTime`, `lastMessageId`) while `hasMoreResults == "true"`.
4. Cross-check Sent by comparing `ZohoMail_list_mails(includeSent=false)` (Inbox only) vs `includeSent=true` (Inbox + Sent).
5. Enumerate each folder via `ZohoMail_list_mails(folderId="<ID>", sortBy="time", sortOrder=false, start=1, limit=200)`. Confirm completeness with one follow-up call at `start = total + 1` returning `messages == []`.

## Timestamp Caveat

- **`receivedTime` (epoch ms string):** Matches the true wall-clock timestamp displayed in Zoho Web. Use `receivedTime` as the authoritative timestamp.
- **`sentDateInGMT` (epoch ms string):** Offset roughly **+8 hours** ahead of `receivedTime` in Zoho's API response. Keep the raw value for audit purposes, but do not display it as UTC directly.

## Known Limitations & Recovery Procedures

1. **String IDs only:** Zoho `accountId`, `folderId`, `messageId`, and `threadId` values are 19-digit identifiers that exceed JavaScript safe-integer precision. Always preserve them as JSON strings.
2. **`systemLabel` rejects strings:** `ZohoMail_build_meta_search_query` returns HTTP 400 (`systemLabel value should be a valid long value`) for `"SENT"` or `"DRAFT"`.
3. **Empty folders cannot be discovered via search:** At least one message must exist in a folder before search reveals its `folderid`.
4. **Alias caveat:** Drafts composed under an alias must be queried by passing all aliases comma-separated in `from`.
5. **HTML entities:** `subject`, `summary`, `toAddress`, `ccAddress`, and occasionally `plainContent` contain HTML entities (`&#39;`, `&quot;`, `&lt;`, `&gt;`). Decode with `html.unescape()` for display.
6. **Concurrent request transport failures (`flate: corrupt input` / `unexpected EOF`):**
   - Large parallel bursts (20 concurrent calls) and even 4 concurrent calls can break Zoho's HTTP deflate stream.
   - Antigravity CLI then caches `zoho-mail` as failed until restarted via `/mcp` → `zoho-mail` → **Restart**.
   - **Recovery:** Restart `zoho-mail`, fetch message bodies **strictly sequentially (1 at a time)**, and checkpoint after every call with `scripts/export_from_transcript.py`.
7. **Safety rule:** Never call `ZohoMail_send_mail`, `ZohoMail_reply_to_mail`, or `ZohoMail_save_mail_draft` without explicit human approval.
