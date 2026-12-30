#!/usr/bin/env python3
"""Reusable sponsorship classification, exclusion rules, and draft audit helpers.

Contains zero private correspondence, contacts, tokens, or real mailbox IDs.
"""

from __future__ import annotations

import re

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")

DEFAULT_QUANT_EXCLUSIONS = {"hrt", "jane street", "optiver"}
DEFAULT_3DPRINT_EXCLUSIONS = {"bambu lab", "elegoo", "formlabs", "creality"}

VALID_STATUSES = [
    "Not started",
    "Needs contact research",
    "Ready to draft",
    "Email drafted",
    "Form identified",
    "Form submitted",
    "Contacted",
    "Response received",
    "In-kind offered",
    "Financial sponsorship offered",
    "Confirmed",
    "Declined",
    "Excluded",
]

FINANCIAL_TIERS = [
    "Realistic for JerseyJams",
    "Possible but uncertain",
    "Better suited to future events",
    "Not primarily cash",
    "Excluded",
]

GENERIC_PREFIXES = ("press@", "pr@", "media@", "support@", "info@", "sales@", "customerservice@", "store@", "hello@")
DEDICATED_PREFIXES = (
    "help-events@", "partner@", "partners@", "education@", "education-partnership@",
    "community@", "communitymanagers@", "giving@", "grantsandgiving@", "philanthropy",
    "corporatepartnerships@", "socialimpact@", "sponsors", "events@", "developer-relations@",
)


def extract_emails(text: str | None) -> list[str]:
    return [e.lower() for e in EMAIL_RE.findall(str(text or ""))]


def check_exclusion(org: str, exclusions_cfg: dict | None = None) -> tuple[bool, str]:
    ol = org.lower().strip()
    cfg = exclusions_cfg or {}
    quant = {s.lower().strip() for s in cfg.get("quantTrading", DEFAULT_QUANT_EXCLUSIONS)}
    p3d = {s.lower().strip() for s in cfg.get("threeDPrinting", DEFAULT_3DPRINT_EXCLUSIONS)}
    custom = {s.lower().strip() for s in cfg.get("custom", [])}
    if ol in quant:
        return True, "Excluded: quantitative trading firm."
    if ol in p3d:
        return True, "Excluded: 3D printing company."
    if ol in custom:
        return True, "Excluded per organizer instruction."
    return False, ""


def assess_contact_quality(contact: str) -> str:
    c = (contact or "").strip()
    if not c:
        return "Missing"
    if c.startswith("@") or "coolemail@cool" in c.lower():
        return "Malformed"
    emails = extract_emails(c)
    if emails:
        e = emails[0]
        if any(e.startswith(p) for p in GENERIC_PREFIXES):
            return "Generic email"
        if any(p in e for p in DEDICATED_PREFIXES):
            return "Dedicated / strong email"
        if re.match(r"^[a-z]+(\.[a-z]+)?@", e) and not e.startswith(("team@", "brand")):
            return "Named / direct email"
        return "Standard email"
    if c.lower().startswith("http"):
        if any(k in c.lower() for k in ("hackathons", "sponsorship", "education", "grant", "apply", "forms.gle")):
            return "Dedicated form URL"
        return "Generic contact URL"
    return "Form label (URL missing)"


def audit_draft(draft: dict, expected_event_name: str = "JerseyJams") -> tuple[str, str]:
    """Audit a Zoho draft record without mutating it."""
    if draft.get("bodyStatus") != "fetched":
        notes = ["Body pending fetch."]
        to_low = (draft.get("toAddress") or "").lower()
        if any(p in to_low for p in GENERIC_PREFIXES):
            notes.append("Generic/PR recipient email.")
        return "Not fully audited (body pending)", " ".join(notes)

    to_raw = draft.get("toAddress") or ""
    subj = draft.get("subject") or ""
    body = draft.get("plainContent") or ""
    low = body.lower()
    issues = []

    if "____" in body or "[smthn" in low or "idk bro" in low or "[what they get" in low:
        issues.append("Unresolved placeholders or informal sign-off.")
    if not to_raw.strip():
        issues.append("Missing To address.")
    if not subj.strip():
        issues.append("Missing subject line.")
    if "12 hour" in low or "12-hour" in low:
        issues.append("Duration mismatch ('12 hour' vs week-long).")
    if expected_event_name.lower().rstrip("s") in (body + " " + subj).lower() and expected_event_name.lower() not in (body + " " + subj).lower():
        issues.append(f"Event name variant (standardize on '{expected_event_name}').")
    if "250–400" in body or "250-400" in body:
        issues.append("Attendance claim '250–400' vs '~250'.")
    if "ai era" in low:
        issues.append("Generic 'AI era' boilerplate.")
    if any(p in low for p in ("pointer to the right contact", "wrong address", "no partnerships address", "general pr address", "press address")):
        issues.append("Draft flags generic/wrong contact address.")
    if subj and any(k in subj.lower() for k in ("?", "vs.", "survive", "weird", "who tops", "works on my machine")):
        issues.append("Gimmicky subject line — simplify.")
    if "one-page prospectus" in low:
        issues.append("Verify prospectus PDF/link is ready.")

    if not to_raw.strip() and not subj.strip():
        return "Needs major revision / delete", " ".join(issues)
    if any("wrong contact" in x or "AI era" in x for x in issues):
        return "Needs substantial revision", " ".join(issues)
    if issues:
        return "Nearly ready (minor edits)", " ".join(issues)
    return "Ready for human review", "Clean."
