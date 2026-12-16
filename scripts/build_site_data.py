#!/usr/bin/env python3
"""Build the compact browser dataset used by the home-sales website."""

import csv
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "college_town_home_sales.csv"
OUTPUT = ROOT / "data" / "site_sales.json"

FIELDS = (
    "city",
    "state",
    "university",
    "miles_to_campus",
    "list_date",
    "contract_date",
    "sale_date",
    "sale_price",
    "beds",
    "tax_annual_amount",
    "latitude",
    "longitude",
    "living_area_sqft",
    "year_built",
    "has_basement",
    "has_garage",
    "has_fireplace",
)


def number(value, kind):
    if value == "":
        return None
    return kind(value)


def main():
    rows = []
    with SOURCE.open(newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source)
        missing_fields = set(FIELDS) - set(reader.fieldnames or ())
        if missing_fields:
            raise ValueError(f"CSV is missing required columns: {sorted(missing_fields)}")

        for row in reader:
            rows.append(
                [
                    row["city"],
                    row["state"],
                    row["university"],
                    number(row["miles_to_campus"], float),
                    row["list_date"] or None,
                    row["contract_date"] or None,
                    row["sale_date"] or None,
                    number(row["sale_price"], int),
                    number(row["beds"], int),
                    number(row["tax_annual_amount"], float),
                    number(row["latitude"], float),
                    number(row["longitude"], float),
                    number(row["living_area_sqft"], int),
                    number(row["year_built"], int),
                    number(row["has_basement"], int),
                    number(row["has_garage"], int),
                    number(row["has_fireplace"], int),
                ]
            )

    OUTPUT.write_text(
        json.dumps(rows, separators=(",", ":"), ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(rows):,} sales to {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
