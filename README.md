# Fieldnotes: College-town home sales

An interactive, data-driven look at home sale prices, market speed, property taxes, and campus proximity across college-town communities.

## What this site is for

The site answers ten business questions about 35,442 recorded home sales across 18 cities and towns and 11 campus areas. Questions Q1–Q6 show fixed results; Q7–Q10 recalculate their charts and written answers as visitors change the inputs. The Explore dashboard provides shareable filters, key statistics, a city map, side-by-side comparison, and sortable summaries; these filters do not alter Q1–Q6 or the individually controlled Q7–Q10. An Insights section explains the effect of the valid-price rule and reflects on the coding-agent workflow.

## Live site

https://marissachang.github.io/Final-Project---BDI-475/

## Data notes

The source is `data/college_town_home_sales.csv`. The site reads `data/site_sales.json`, generated from that source by `scripts/build_site_data.py`. To regenerate it with Python 3:

```sh
python3 scripts/build_site_data.py
```

The generated file keeps one entry per source row and includes only fields used by the questions and Explore controls. City map markers are placed at the median latitude and longitude of that city's sales. Missing values are retained as null; blank feature flags are displayed as Unknown. No source dataset file is changed.

“Valid price” means `sale_price` from $10,000 to $5,000,000 inclusive. Q1, Q4–Q8, and Q10 use valid-price sales. Q2 uses all prices to compare each city's mean and median. Q3 ranks city means both with all prices and with valid prices. Q9 counts all rows with a `sale_date`. City means city and state together; campus area means the `university` column. Medians are used unless a question asks for a mean or a sum.

Days on market is `contract_date` minus `list_date`, in days; rows missing either date are excluded, never treated as zero. Q4 uses the year in `sale_date`. Q6 includes only valid-price rows with annual tax greater than zero and less than 10% of the sale price, then divides the total annual tax by total sale price. Q8 uses an inclusive visitor-entered price range, intersected with the valid-price limits, and counts only rows with both dates. Q10 includes valid-price sales at or below the selected maximum budget and with at least the selected bedroom count. In Explore, numeric range filters exclude rows missing that measurement; feature filters preserve missing garage, basement, and fireplace values as Unknown.

Repeated street addresses remain separate sales; `listing_id` is the dataset key. The source also contains implausible prices, incomplete listing/contract dates, and problematic fields such as `home_type` and assessed value. The site does not use address deduplication, assessed value as sale price, or `home_type` to classify homes. See `docs/data_description_sheet.md` for source details and warnings.

## Tools used

Plain HTML, CSS, and JavaScript for the site and SVG charts; Python 3 standard library (`csv`, `json`, and `pathlib`) to create the compact site data file. Leaflet is loaded from its public CDN for the interactive map, with OpenStreetMap tiles and attribution. No framework, build step, or server-side code is used.

Coding agent/model: GitHub Copilot; model: Auto (dynamically selected).

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
