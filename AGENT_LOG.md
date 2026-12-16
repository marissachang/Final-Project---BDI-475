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

## 2026-12-15: Adding the Insights section

- **Asked:**
  ```text
  Answer both of the following on your site, in a section titled Insights. Each answer should be about 150 to 300 words. There is no single right answer. These are graded generously on whether you are specific and support what you say.

  You do not have to write these by hand. You can prompt your coding agent to write them, for example by asking it to measure how a data-quality problem affects the results for P1, or by telling it what happened while you worked with it for P2. Read what it writes before you merge: the numbers must match your site, and P2 should describe your own experience.

  P1. Data quality (5 points). Pick one data-quality problem from the "Five things that will bite youLinks to an external site." section of the data description sheet (docs/data_description_sheet.mdLinks to an external site.). Explain how you handled the problem and how it changed your analysis results, if it did. Show the effect with numbers, for example a median, a mean, or a ranking before and after your rule, and include at least one chart or table.
  P2. Working with a coding agent (5 points). Discuss how using a coding agent to perform the analysis was different from performing the analysis yourself with pandas or SQL in a Jupyter notebook, and which method you prefer. Use specific examples from this project, such as a step that went faster, a mistake the agent made and how you caught it, or something that would have been harder in a notebook.
  ```
- **Agent produced:** Added an Insights section with two 150–300-word reflections and a table comparing Athens, GA mean, median, mean gap, and rank before and after the valid-price rule. Added a navigation link and documented the section in the README.
- **Checked or changed:** Recomputed the Athens values and valid-price counts from `data/site_sales.json`; verified both written answers are within the requested word range. Loaded the site in a browser and confirmed the section, comparison table, and original Q1 data render.

## 2026-12-16: Final review before submission

- **Asked:** "P2 reads like the agent writing about itself. It says things like \"In this pass, it read the data guide,\" and it mentions a \"local SQLite dataset,\" but your README says the site uses a JSON file. The rubric wants your own experience, with specific examples. Rewrite it in first person with one or two moments from your real workflow, and make sure the tools it names match what you built."
- **Agent produced:** Rewrote P2 around first-person examples from the documented workflow, named the JSON/Python tools used by the site, and added the coding agent and model-selection mode to the README.
- **Checked or changed:** Confirmed P1 has 150–300 words and a comparison table, Q2 explains the leading city's extreme-price tail, and the README names GitHub Copilot with Auto model selection.
