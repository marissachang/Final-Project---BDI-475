# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-12-14: Building the ten-question sales website

- **Asked:** "please start building the website now"
- **Key question prompts:**
  ```text
  Q1. Which city has the highest median sale price? Show the median sale price of every city.
  Q2. Using all rows (no price rule), which city's mean sale price is furthest above its median, as a percent of the median? Show the mean and median of every city, and explain in one or two sentences what causes the largest gap. Compute the gap as (mean minus median) divided by the median.
  Rank the cities by mean sale price twice: once using all rows, and once using only sales with a sale_price from $10,000 to $5,000,000, inclusive. Which cities change rank, and by how many positions? Rank 1 is the highest mean.
  For each campus area, what was the percent change in median sale price from 2024 to 2025? Which campus area had the largest increase, and which campus areas had a decrease?
  For each campus area, what is the median days on market? Which campus area is the slowest (highest median), and which is the fastest (lowest median)?
  For each campus area, what is the total annual property tax as a percent of the total sale price? Add up tax_annual_amount and add up sale_price for the campus area, then divide the first sum by the second. Use rows with a valid price and a tax_annual_amount greater than 0 and less than 10% of the sale price. A few tax amounts are obvious errors (one is $1,000,000,000), and a single one would distort a sum. Which campus area has the highest tax burden, and which has the lowest?
  For a selected number of bedrooms (exactly that number), which city has the lowest median sale price? Show every city's median sale price and number of sales for that bedroom count.
  Q8. For a selected price range, which city has the shortest median days on market? Show every city's median days on market and the number of sales used.
  Q9. For a selected city and year, how many sales were recorded in each month, January to December? Use all rows with a sale date. Identify the month with the most sales.
  Q10. For a selected campus area, maximum budget, and minimum number of bedrooms, what is the median distance to campus (miles_to_campus), and how many sales meet the conditions?
  ```
- **Agent produced:** Replaced the placeholder with a responsive ten-question site, dynamic Q7–Q10 controls, SVG charts, a CSV-to-JSON preparation script, and documentation of the calculation rules.
- **Checked or changed:** Read the data description sheet and verified the generated JSON contains all 35,442 source rows with the expected fields and numeric types. The first JavaScript syntax check caught a malformed template literal in the Q2 answer; corrected it and reran the syntax check successfully.
