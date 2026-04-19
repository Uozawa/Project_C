#!/usr/bin/env python3
"""Append one row to records.xlsx and (optionally) commit & push.

Designed to be called by Claude Code on mobile when the user describes a
moment of emotion/body awareness. Also usable manually from a terminal.

Typical use from Claude Code:
    python3 scripts/append.py \\
        --situation "会議前" \\
        --emotion "不安" \\
        --body "胸が重い、呼吸が浅い" \\
        --awareness "反芻していることに気づいた" \\
        --tags "work,morning" \\
        --commit --push
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

from openpyxl import load_workbook

JST = timezone(timedelta(hours=9))

REPO_ROOT = Path(__file__).resolve().parent.parent
XLSX_PATH = REPO_ROOT / "records.xlsx"

DANGER_PREFIXES = ("=", "+", "-", "@")


def sanitize(value: str) -> str:
    """Prefix with apostrophe if the cell would be interpreted as a formula."""
    if value and value[0] in DANGER_PREFIXES:
        return "'" + value
    return value


def append_row(
    situation: str,
    emotion: str,
    body: str,
    awareness: str,
    tags: str,
    timestamp: str | None = None,
) -> str:
    if not XLSX_PATH.exists():
        raise SystemExit(
            f"records.xlsx not found at {XLSX_PATH}. "
            "Run scripts/init_xlsx.py first."
        )

    ts = timestamp or datetime.now(JST).strftime("%Y-%m-%d %H:%M:%S%z")
    wb = load_workbook(XLSX_PATH)
    ws = wb["records"] if "records" in wb.sheetnames else wb.active
    ws.append(
        [
            ts,
            sanitize(situation),
            sanitize(emotion),
            sanitize(body),
            sanitize(awareness),
            sanitize(tags),
        ]
    )
    wb.save(XLSX_PATH)
    return ts


def run_git(args: list[str]) -> None:
    subprocess.run(["git", "-C", str(REPO_ROOT), *args], check=True)


def commit_and_maybe_push(emotion: str, push: bool) -> None:
    run_git(["add", "records.xlsx"])
    status = subprocess.run(
        ["git", "-C", str(REPO_ROOT), "status", "--porcelain", "records.xlsx"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    if not status:
        print("No changes staged; skipping commit.")
        return
    msg = f"log: {emotion}" if emotion else "log: entry"
    run_git(["commit", "-m", msg])
    if push:
        branch = subprocess.run(
            ["git", "-C", str(REPO_ROOT), "branch", "--show-current"],
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()
        run_git(["push", "-u", "origin", branch])


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--situation", default="", help="What was happening")
    parser.add_argument("--emotion", default="", help="Emotion felt")
    parser.add_argument("--body", default="", help="Body sensation")
    parser.add_argument("--awareness", default="", help="Noticed / insight")
    parser.add_argument("--tags", default="", help="Comma-separated tags")
    parser.add_argument(
        "--timestamp",
        default=None,
        help="Override timestamp (default: now in Asia/Tokyo)",
    )
    parser.add_argument("--commit", action="store_true", help="git add & commit")
    parser.add_argument("--push", action="store_true", help="git push (implies --commit)")
    args = parser.parse_args()

    if not any([args.situation, args.emotion, args.body, args.awareness]):
        print("At least one of --situation/--emotion/--body/--awareness is required.")
        return 2

    ts = append_row(
        args.situation,
        args.emotion,
        args.body,
        args.awareness,
        args.tags,
        args.timestamp,
    )
    print(f"Appended row @ {ts}")

    if args.commit or args.push:
        commit_and_maybe_push(args.emotion, push=args.push)
    return 0


if __name__ == "__main__":
    sys.exit(main())
