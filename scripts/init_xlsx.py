#!/usr/bin/env python3
"""Create an empty records.xlsx with just the header row.

Run once to bootstrap the tracker. Safe to re-run: refuses to overwrite an
existing records.xlsx unless --force is passed.
"""
from __future__ import annotations

import argparse
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

HEADERS = [
    "timestamp_iso",
    "situation",
    "emotion",
    "body_sensation",
    "awareness",
    "tags",
]

COLUMN_WIDTHS = [22, 28, 18, 32, 40, 18]


def build_workbook() -> Workbook:
    wb = Workbook()
    ws = wb.active
    ws.title = "records"
    ws.append(HEADERS)

    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill("solid", fgColor="4F6DAD")
    center = Alignment(horizontal="center", vertical="center")
    for idx, _ in enumerate(HEADERS, start=1):
        cell = ws.cell(row=1, column=idx)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = center
        ws.column_dimensions[get_column_letter(idx)].width = COLUMN_WIDTHS[idx - 1]

    ws.freeze_panes = "A2"
    return wb


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--path",
        default=str(Path(__file__).resolve().parent.parent / "records.xlsx"),
        help="Output path for records.xlsx",
    )
    parser.add_argument("--force", action="store_true", help="Overwrite if exists")
    args = parser.parse_args()

    out = Path(args.path)
    if out.exists() and not args.force:
        print(f"{out} already exists. Use --force to overwrite.")
        return 1

    out.parent.mkdir(parents=True, exist_ok=True)
    build_workbook().save(out)
    print(f"Wrote {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
