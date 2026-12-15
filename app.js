"use strict";

(() => {
  const PRICE_MIN = 10000;
  const PRICE_MAX = 5000000;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const FIELD = {
    city: 0,
    state: 1,
    campus: 2,
    miles: 3,
    listDate: 4,
    contractDate: 5,
    saleDate: 6,
    price: 7,
    beds: 8,
    tax: 9,
    latitude: 10,
    longitude: 11,
    yearBuilt: 12,
    livingArea: 13,
    garage: 14,
    basement: 15,
    fireplace: 16,
  };
  const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

  const rowsById = (id) => document.getElementById(id);
  const cityName = (row) => `${row[FIELD.city]}, ${row[FIELD.state]}`;
  const isValidPrice = (row) => row[FIELD.price] >= PRICE_MIN && row[FIELD.price] <= PRICE_MAX;
  const escapeHtml = (value) => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
  const money = (value) => Number.isFinite(value) ? currency.format(Math.round(value)) : "—";
  const decimal = (value, places = 1) => Number.isFinite(value)
    ? new Intl.NumberFormat("en-US", { minimumFractionDigits: places, maximumFractionDigits: places }).format(value)
    : "—";
  const percent = (value) => `${decimal(value, 1)}%`;
  const daysBetween = (start, end) => {
    if (!start || !end) return null;
    return (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000;
  };
  const median = (values) => {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  };
  const group = (rows, keyFor) => {
    const groups = new Map();
    for (const row of rows) {
      const key = keyFor(row);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    return groups;
  };
  const setAnswer = (id, html) => { rowsById(id).innerHTML = html; };
  const svgText = (x, y, value, className = "", anchor = "start") =>
    `<text class="${className}" x="${x}" y="${y}" text-anchor="${anchor}">${escapeHtml(value)}</text>`;
  const svgLine = (x1, y1, x2, y2, className = "grid-line") =>
    `<line class="${className}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const svgOpen = (width, height, title, description) =>
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(`${title}. ${description}`)}"><title>${escapeHtml(title)}</title><desc>${escapeHtml(description)}</desc>`;
  const showEmpty = (id, message) => {
    const target = rowsById(id);
    target.innerHTML = `${svgOpen(800, 100, "No matching data", message)}${svgText(25, 55, message, "no-data")}</svg>`;
  };
  const priceClass = (row) => row.value === null || row.lowlight
    ? "bar-neutral"
    : (row.highlight ? "bar-highlight" : "bar");
  const tooltip = (value) => `<title>${escapeHtml(value)}</title>`;

  function renderBars(id, data, options) {
    const target = rowsById(id);
    const width = 1000;
    const left = 300;
    const right = 135;
    const top = 38;
    const rowHeight = 31;
    const height = top + data.length * rowHeight + 42;
    const plotWidth = width - left - right;
    const max = Math.max(0, ...data.map((item) => item.value ?? 0)) || 1;
    let svg = svgOpen(width, height, options.title, options.description);

    for (let tick = 0; tick <= 4; tick += 1) {
      const x = left + (plotWidth * tick) / 4;
      svg += svgLine(x, top - 8, x, height - 31);
      svg += svgText(x, height - 8, options.format((max * tick) / 4), "axis-label", "middle");
    }

    data.forEach((item, index) => {
      const y = top + index * rowHeight;
      const value = item.value;
      const barWidth = value === null ? 0 : (Math.max(0, value) / max) * plotWidth;
      const label = item.label;
      svg += svgText(left - 13, y + 13, label, "city-label", "end");
      if (value !== null) {
        svg += `<rect class="${priceClass(item)}" x="${left}" y="${y}" width="${barWidth}" height="17" rx="3">${tooltip(item.detail || `${label}: ${options.format(value)}`)}</rect>`;
        svg += svgText(Math.min(left + barWidth + 8, width - right + 8), y + 13, options.format(value), "value-label");
      } else {
        svg += svgText(left + 8, y + 13, item.emptyLabel || "—", "axis-label");
      }
    });
    target.innerHTML = `${svg}</svg>`;
  }

  function renderDivergingBars(id, data, options) {
    const width = 1000;
    const left = 300;
    const right = 135;
    const top = 42;
    const rowHeight = 31;
    const height = top + data.length * rowHeight + 42;
    const plotWidth = width - left - right;
    const maxAbs = Math.max(0.1, ...data.map((item) => Math.abs(item.value ?? 0)));
    const center = left + plotWidth / 2;
    const halfWidth = plotWidth / 2;
    let svg = svgOpen(width, height, options.title, options.description);

    [-1, -0.5, 0, 0.5, 1].forEach((fraction) => {
      const x = center + halfWidth * fraction;
      svg += svgLine(x, top - 10, x, height - 30, fraction === 0 ? "grid-line median-line" : "grid-line");
      svg += svgText(x, height - 8, options.format(maxAbs * fraction), "axis-label", "middle");
    });

    data.forEach((item, index) => {
      const y = top + index * rowHeight;
      svg += svgText(left - 13, y + 13, item.label, "city-label", "end");
      if (item.value === null) {
        svg += svgText(center + 8, y + 13, item.emptyLabel || "Not available", "axis-label");
        return;
      }
      const length = (Math.abs(item.value) / maxAbs) * halfWidth;
      const x = item.value < 0 ? center - length : center;
      const cls = item.value < 0 ? "bar-negative" : (item.highlight ? "bar-highlight" : "bar");
      svg += `<rect class="${cls}" x="${x}" y="${y}" width="${length}" height="17" rx="3">${tooltip(item.detail || `${item.label}: ${options.format(item.value)}`)}</rect>`;
      const labelX = item.value < 0 ? Math.max(left + 2, x - 8) : x + length + 8;
      svg += svgText(labelX, y + 13, options.format(item.value), "value-label", item.value < 0 ? "end" : "start");
    });
    rowsById(id).innerHTML = `${svg}</svg>`;
  }

  function renderDumbbells(id, data) {
    const width = 1000;
    const left = 270;
    const right = 95;
    const top = 48;
    const rowHeight = 31;
    const height = top + data.length * rowHeight + 46;
    const plotWidth = width - left - right;
    const values = data.flatMap((item) => [item.mean, item.median]).filter((value) => value > 0);
    const low = Math.min(...values);
    const high = Math.max(...values);
    const logLow = Math.log10(low);
    const logHigh = Math.log10(high);
    const xFor = (value) => left + ((Math.log10(value) - logLow) / ((logHigh - logLow) || 1)) * plotWidth;
    let svg = svgOpen(width, height, "Mean and median sale price by city", "All recorded prices, shown on a logarithmic axis. Green dots are medians and orange dots are means.");

    const powers = [];
    for (let power = Math.floor(logLow); power <= Math.ceil(logHigh); power += 1) {
      const value = 10 ** power;
      if (value >= low && value <= high) powers.push(value);
    }
    if (powers.length < 2) powers.push(low, high);
    [...new Set(powers)].forEach((value) => {
      const x = xFor(value);
      svg += svgLine(x, top - 10, x, height - 33);
      svg += svgText(x, height - 10, money(value), "axis-label", "middle");
    });

    data.forEach((item, index) => {
      const y = top + index * rowHeight + 7;
      const xMedian = xFor(item.median);
      const xMean = xFor(item.mean);
      svg += svgText(left - 16, y + 4, item.label, "city-label", "end");
      svg += svgLine(xMedian, y, xMean, y, "slope-line");
      svg += `<circle class="median-dot" cx="${xMedian}" cy="${y}" r="6">${tooltip(`${item.label} median: ${money(item.median)}`)}</circle>`;
      svg += `<circle class="mean-dot" cx="${xMean}" cy="${y}" r="6">${tooltip(`${item.label} mean: ${money(item.mean)}`)}</circle>`;
    });
    svg += `<circle class="median-dot" cx="${left + 2}" cy="18" r="5"/>${svgText(left + 13, 22, "Median", "axis-label")}`;
    svg += `<circle class="mean-dot" cx="${left + 88}" cy="18" r="5"/>${svgText(left + 99, 22, "Mean", "axis-label")}`;
    rowsById(id).innerHTML = `${svg}</svg>`;
  }

  function renderSlopeChart(id, data) {
    const width = 1000;
    const leftName = 295;
    const first = 435;
    const second = 760;
    const top = 62;
    const rowHeight = 30;
    const height = top + data.length * rowHeight + 27;
    let svg = svgOpen(width, height, "City mean-price ranks before and after the valid-price rule", "Slope chart. Lower rank numbers mean a higher mean sale price. Lines show rank movement from all rows to valid-price rows.");
    svg += svgText(first, 22, "ALL PRICES", "axis-label", "middle");
    svg += svgText(second, 22, "VALID PRICES", "axis-label", "middle");

    data.forEach((item, index) => {
      const y = top + index * rowHeight;
      const yAll = top + (item.allRank - 1) * rowHeight;
      const yValid = top + (item.validRank - 1) * rowHeight;
      const difference = item.allRank - item.validRank;
      const lineClass = difference > 0 ? "slope-line slope-improved" : (difference < 0 ? "slope-line slope-worsened" : "slope-line");
      svg += svgText(leftName, yAll + 4, item.label, "city-label", "end");
      svg += svgLine(first, yAll, second, yValid, lineClass);
      svg += `<circle class="${difference > 0 ? "median-dot" : "mean-dot"}" cx="${first}" cy="${yAll}" r="5">${tooltip(`${item.label}: all rows rank ${item.allRank}`)}</circle>`;
      svg += `<circle class="${difference > 0 ? "median-dot" : "mean-dot"}" cx="${second}" cy="${yValid}" r="5">${tooltip(`${item.label}: valid-price rank ${item.validRank}`)}</circle>`;
      svg += svgText(first - 11, yAll + 4, item.allRank, "value-label", "end");
      svg += svgText(second + 11, yValid + 4, item.validRank, "value-label");
    });
    svg += `<circle class="median-dot" cx="365" cy="${height - 7}" r="5"/>${svgText(375, height - 3, "Improved rank", "axis-label")}`;
    svg += `<circle class="mean-dot" cx="500" cy="${height - 7}" r="5"/>${svgText(510, height - 3, "Lower rank", "axis-label")}`;
    rowsById(id).innerHTML = `${svg}</svg>`;
  }

  function renderLineChart(id, labels, values, title, description) {
    const width = 940;
    const height = 330;
    const left = 65;
    const right = 30;
    const top = 35;
    const bottom = 58;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const max = Math.max(1, ...values);
    const step = Math.max(1, Math.ceil(max / 4));
    const maxAxis = Math.ceil(max / step) * step;
    const xFor = (index) => left + (index * plotWidth) / (values.length - 1);
    const yFor = (value) => top + plotHeight - (value / maxAxis) * plotHeight;
    let svg = svgOpen(width, height, title, description);
    for (let value = 0; value <= maxAxis; value += step) {
      const y = yFor(value);
      svg += svgLine(left, y, width - right, y);
      svg += svgText(left - 10, y + 4, integer.format(value), "axis-label", "end");
    }
    const points = values.map((value, index) => `${xFor(index)},${yFor(value)}`).join(" ");
    svg += `<polyline class="month-line" points="${points}"/>`;
    values.forEach((value, index) => {
      const x = xFor(index);
      const y = yFor(value);
      svg += `<circle class="month-point" cx="${x}" cy="${y}" r="5">${tooltip(`${labels[index]}: ${integer.format(value)} sales`)}</circle>`;
      svg += svgText(x, y - 11, integer.format(value), "value-label", "middle");
      svg += svgText(x, height - 24, labels[index], "axis-label", "middle");
    });
    rowsById(id).innerHTML = `${svg}</svg>`;
  }

  function renderHistogram(id, values, medianValue) {
    if (!values.length) {
      showEmpty(id, "No sales match these settings.");
      return;
    }
    const width = 940;
    const height = 330;
    const left = 65;
    const right = 35;
    const top = 44;
    const bottom = 62;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const binCount = 16;
    const bins = Array(binCount).fill(0);
    for (const value of values) {
      const index = Math.min(binCount - 1, Math.floor(value));
      if (index >= 0) bins[index] += 1;
    }
    const max = Math.max(1, ...bins);
    const step = Math.max(1, Math.ceil(max / 4));
    const maxAxis = Math.ceil(max / step) * step;
    const yFor = (value) => top + plotHeight - (value / maxAxis) * plotHeight;
    const xFor = (distance) => left + (distance / binCount) * plotWidth;
    let svg = svgOpen(width, height, "Distance-to-campus distribution", `Histogram of ${values.length} qualifying sales. The median distance is ${decimal(medianValue)} miles.`);
    for (let value = 0; value <= maxAxis; value += step) {
      const y = yFor(value);
      svg += svgLine(left, y, width - right, y);
      svg += svgText(left - 10, y + 4, integer.format(value), "axis-label", "end");
    }
    const binWidth = plotWidth / binCount;
    bins.forEach((count, index) => {
      const barHeight = (count / maxAxis) * plotHeight;
      const x = left + index * binWidth + 2;
      const y = top + plotHeight - barHeight;
      svg += `<rect class="hist-bar" x="${x}" y="${y}" width="${binWidth - 4}" height="${barHeight}" rx="2">${tooltip(`${index}–${index + 1} miles: ${integer.format(count)} sales`)}</rect>`;
      svg += svgText(x + binWidth / 2, height - 24, `${index}–${index + 1}`, "axis-label", "middle");
    });
    const medianX = xFor(Math.min(binCount, Math.max(0, medianValue)));
    svg += svgLine(medianX, top, medianX, height - bottom, "median-line");
    svg += svgText(Math.min(medianX + 7, width - right), top - 12, `Median ${decimal(medianValue)} mi`, "value-label");
    svg += svgText(width / 2, height - 5, "Miles to campus", "axis-label", "middle");
    rowsById(id).innerHTML = `${svg}</svg>`;
  }

  function renderTable(id, headings, dataRows) {
    if (!dataRows.length) {
      rowsById(id).innerHTML = "";
      return;
    }
    const header = headings.map((heading) => `<th scope="col">${escapeHtml(heading)}</th>`).join("");
    const body = dataRows.map((row) => `<tr>${row.map((cell, index) =>
      `<td data-label="${escapeHtml(headings[index])}">${escapeHtml(cell)}</td>`).join("")}</tr>`).join("");
    rowsById(id).innerHTML = `<table class="result-table"><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
  }

  function validIntegerInput(id) {
    const raw = rowsById(id).value.trim();
    if (!raw) return null;
    const value = Number(raw);
    return Number.isInteger(value) && value >= 0 ? value : null;
  }

  function validNumberInput(id) {
    const raw = rowsById(id).value.trim();
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }

  function initialize(data) {
    const cityGroups = group(data, cityName);
    const campusGroups = group(data, (row) => row[FIELD.campus]);
    const validRows = data.filter(isValidPrice);
    const validCityGroups = group(validRows, cityName);
    const cities = [...cityGroups.keys()].sort((a, b) => a.localeCompare(b));
    const campuses = [...campusGroups.keys()].sort((a, b) => a.localeCompare(b));
    const citySelect = rowsById("q9City");
    const campusSelect = rowsById("q10Campus");
    citySelect.innerHTML = cities.map((city) => `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`).join("");
    campusSelect.innerHTML = campuses.map((campus) => `<option value="${escapeHtml(campus)}">${escapeHtml(campus)}</option>`).join("");
    const years = [...new Set(data
      .filter((row) => row[FIELD.saleDate])
      .map((row) => row[FIELD.saleDate].slice(0, 4)))].sort((a, b) => Number(b) - Number(a));
    rowsById("q9Year").innerHTML = years.map((year) => `<option value="${year}">${year}</option>`).join("");

    const sortedValidPrices = validRows.map((row) => row[FIELD.price]);
    rowsById("saleCount").textContent = integer.format(data.length);
    rowsById("cityCount").textContent = integer.format(cities.length);
    rowsById("campusCount").textContent = integer.format(campuses.length);
    rowsById("overallMedian").textContent = money(median(sortedValidPrices));
    rowsById("loadStatus").textContent = `${integer.format(data.length)} sales loaded · all figures computed from the dataset`;

    renderQ1(validCityGroups);
    renderQ2(cityGroups);
    renderQ3(cityGroups, validCityGroups);
    renderQ4(campusGroups);
    renderQ5(campusGroups);
    renderQ6(campusGroups);
    updateQ7();
    updateQ8();
    updateQ9();
    updateQ10();
    setupExplore(data, cities, campuses);

    rowsById("q7Beds").addEventListener("input", updateQ7);
    ["q8Min", "q8Max"].forEach((id) => rowsById(id).addEventListener("input", updateQ8));
    ["q9City", "q9Year"].forEach((id) => rowsById(id).addEventListener("change", updateQ9));
    ["q10Campus", "q10Budget", "q10Beds"].forEach((id) =>
      rowsById(id).addEventListener(id === "q10Campus" ? "change" : "input", updateQ10));

    function renderQ1(groups) {
      const summaries = [...groups].map(([label, records]) => ({
        label,
        value: median(records.map((row) => row[FIELD.price])),
        count: records.length,
      }));
      const highest = Math.max(...summaries.map((item) => item.value));
      const leaders = summaries.filter((item) => item.value === highest);
      leaders.forEach((item) => { item.highlight = true; });
      setAnswer("q1Answer", `${leaders.map((item) => `<strong>${escapeHtml(item.label)}</strong> leads at <strong>${money(item.value)}</strong>${item.count ? ` across ${integer.format(item.count)} sales` : ""}`).join("; ")}. The chart shows the median for all ${summaries.length} cities.`);
      renderBars("q1Chart", summaries.sort((a, b) => a.value - b.value || a.label.localeCompare(b.label)), {
        title: "Median sale price by city",
        description: "Horizontal bars show each city's median sale price for sales between $10,000 and $5,000,000 inclusive.",
        format: money,
      });
    }

    function renderQ2(groups) {
      const summaries = [...groups].map(([label, records]) => {
        const prices = records.map((row) => row[FIELD.price]);
        const mean = prices.reduce((sum, value) => sum + value, 0) / prices.length;
        const med = median(prices);
        return { label, mean, median: med, gap: ((mean - med) / med) * 100, count: records.length };
      }).filter((item) => Number.isFinite(item.gap));
      const largest = Math.max(...summaries.map((item) => item.gap));
      const leaders = summaries.filter((item) => item.gap === largest);
      const leaderRows = cityGroups.get(leaders[0].label) || [];
      const extremePrices = leaderRows.map((row) => row[FIELD.price]).filter((price) => price > PRICE_MAX);
      const maxPrice = Math.max(...leaderRows.map((row) => row[FIELD.price]));
      let reason;
      if (extremePrices.length) {
        reason = `${integer.format(extremePrices.length)} recorded sale${extremePrices.length === 1 ? "" : "s"} in ${escapeHtml(leaders[0].label)} exceed $5,000,000, with the highest at ${money(maxPrice)}; these high outliers pull the mean upward.`;
      } else {
        reason = `The city’s upper tail of recorded prices raises the mean relative to its median; Q2 intentionally includes every recorded price, including values outside the valid-price range.`;
      }
      setAnswer("q2Answer", `${leaders.map((item) => `<strong>${escapeHtml(item.label)}</strong> has the largest gap at <strong>${percent(item.gap)}</strong> (mean ${money(item.mean)}; median ${money(item.median)})`).join("; ")}. ${reason}`);
      renderDumbbells("q2Chart", summaries.sort((a, b) => b.gap - a.gap));
    }

    function renderQ3(allGroups, validGroups) {
      const means = (groups) => [...groups].map(([label, records]) => ({
        label,
        mean: records.reduce((sum, row) => sum + row[FIELD.price], 0) / records.length,
      }));
      const rank = (items) => items.map((item) => ({
        ...item,
        rank: 1 + items.filter((other) => other.mean > item.mean).length,
      }));
      const allRanks = rank(means(allGroups));
      const validRanks = rank(means(validGroups));
      const validByCity = new Map(validRanks.map((item) => [item.label, item]));
      const changes = allRanks.map((item) => ({
        label: item.label,
        allRank: item.rank,
        validRank: validByCity.get(item.label)?.rank,
        change: item.rank - (validByCity.get(item.label)?.rank ?? item.rank),
      })).filter((item) => item.change !== 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || a.label.localeCompare(b.label));
      if (changes.length) {
        const text = changes.map((item) => {
          const direction = item.change > 0 ? "up" : "down";
          return `<strong>${escapeHtml(item.label)}</strong> ${direction} ${integer.format(Math.abs(item.change))} ${Math.abs(item.change) === 1 ? "place" : "places"} (${item.allRank} → ${item.validRank})`;
        }).join("; ");
        setAnswer("q3Answer", `${changes.length} ${changes.length === 1 ? "city changes" : "cities change"} rank: ${text}. All-row and valid-price rankings use descending mean sale price; tied means share a rank.`);
      } else {
        setAnswer("q3Answer", "No city changes rank between the two price scopes. Tied means share a rank.");
      }
      renderSlopeChart("q3Chart", allRanks.map((item) => ({
        label: item.label,
        allRank: item.rank,
        validRank: validByCity.get(item.label)?.rank ?? item.rank,
      })).sort((a, b) => a.allRank - b.allRank || a.label.localeCompare(b.label)));
    }

    function renderQ4(groups) {
      const dataByCampus = [...groups].map(([label, records]) => {
        const inYear = (year) => records.filter((row) => isValidPrice(row)
          && row[FIELD.saleDate]
          && row[FIELD.saleDate].slice(0, 4) === String(year)).map((row) => row[FIELD.price]);
        const prices24 = inYear(2024);
        const prices25 = inYear(2025);
        const median24 = median(prices24);
        const median25 = median(prices25);
        const change = median24 && median25 ? ((median25 - median24) / median24) * 100 : null;
        return { label, value: change, median24, median25, count24: prices24.length, count25: prices25.length };
      });
      const available = dataByCampus.filter((item) => item.value !== null);
      const maxIncrease = Math.max(...available.map((item) => item.value));
      const leaders = available.filter((item) => item.value === maxIncrease);
      const decreases = available.filter((item) => item.value < 0);
      leaders.forEach((item) => { item.highlight = true; });
      const leadText = leaders.length
        ? `${leaders.map((item) => `<strong>${escapeHtml(item.label)}</strong> had the largest increase at <strong>${percent(item.value)}</strong>`).join("; ")}`
        : "No campus area had an increase";
      const decreaseText = decreases.length
        ? `Decreases: ${decreases.map((item) => `<strong>${escapeHtml(item.label)}</strong> (${percent(item.value)})`).join("; ")}.`
        : "No campus areas had a decrease.";
      setAnswer("q4Answer", `${leadText}. ${decreaseText} Changes compare 2025 median with 2024 median; areas missing sales in either year are marked unavailable.`);
      renderDivergingBars("q4Chart", dataByCampus.sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity)), {
        title: "Change in median sale price by campus area",
        description: "Percent difference between valid-price median sale prices in 2024 and 2025. Positive values are increases; negative values are decreases.",
        format: percent,
      });
    }

    function renderQ5(groups) {
      const dataByCampus = [...groups].map(([label, records]) => {
        const durations = records.filter(isValidPrice)
          .map((row) => daysBetween(row[FIELD.listDate], row[FIELD.contractDate]))
          .filter((value) => value !== null);
        const value = median(durations);
        return {
          label,
          value,
          count: durations.length,
          detail: `${label}: median ${decimal(value)} days, ${integer.format(durations.length)} sales`,
        };
      }).filter((item) => item.value !== null);
      const slowestValue = Math.max(...dataByCampus.map((item) => item.value));
      const fastestValue = Math.min(...dataByCampus.map((item) => item.value));
      const slowest = dataByCampus.filter((item) => item.value === slowestValue);
      const fastest = dataByCampus.filter((item) => item.value === fastestValue);
      slowest.forEach((item) => { item.highlight = true; });
      fastest.forEach((item) => { item.lowlight = true; });
      const result = (items) => items.map((item) => `<strong>${escapeHtml(item.label)}</strong> (${decimal(item.value, 1)} days; ${integer.format(item.count)} sales)`).join("; ");
      setAnswer("q5Answer", `Slowest: ${result(slowest)}. Fastest: ${result(fastest)}. Medians use only sales with both listing and contract dates.`);
      renderBars("q5Chart", dataByCampus.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label)), {
        title: "Median days on market by campus area",
        description: "Median days from listing to contract for valid-price sales with both dates. Hover over bars for the number of sales used.",
        format: (value) => `${decimal(value)} days`,
      });
    }

    function renderQ6(groups) {
      const dataByCampus = [...groups].map(([label, records]) => {
        const included = records.filter((row) => isValidPrice(row)
          && row[FIELD.tax] !== null
          && row[FIELD.tax] > 0
          && row[FIELD.tax] < row[FIELD.price] * 0.1);
        const taxTotal = included.reduce((sum, row) => sum + row[FIELD.tax], 0);
        const saleTotal = included.reduce((sum, row) => sum + row[FIELD.price], 0);
        return { label, value: saleTotal ? (taxTotal / saleTotal) * 100 : null, count: included.length, taxTotal, saleTotal };
      });
      const available = dataByCampus.filter((item) => item.value !== null);
      const highestValue = Math.max(...available.map((item) => item.value));
      const lowestValue = Math.min(...available.map((item) => item.value));
      const highest = available.filter((item) => item.value === highestValue);
      const lowest = available.filter((item) => item.value === lowestValue);
      highest.forEach((item) => { item.highlight = true; });
      lowest.forEach((item) => { item.lowlight = true; });
      const formatWinners = (items) => items.map((item) => `<strong>${escapeHtml(item.label)}</strong> (${percent(item.value)})`).join("; ");
      setAnswer("q6Answer", `Highest tax burden: ${formatWinners(highest)}. Lowest: ${formatWinners(lowest)}. Each ratio is total annual tax divided by total sale price after the stated tax and price filters.`);
      renderBars("q6Chart", dataByCampus.sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity)), {
        title: "Annual property tax burden by campus area",
        description: "Total annual property tax divided by total sale price after filtering out invalid prices and tax amounts outside the specified bounds.",
        format: percent,
      });
    }

    function updateQ7() {
      const beds = validIntegerInput("q7Beds");
      if (beds === null) {
        setAnswer("q7Answer", "Enter a whole number of bedrooms (zero or more).");
        showEmpty("q7Chart", "Enter a whole number of bedrooms to see results.");
        renderTable("q7Table", [], []);
        return;
      }
      const groups = new Map(cities.map((city) => [city, []]));
      for (const row of validRows) {
        if (row[FIELD.beds] === beds) groups.get(cityName(row)).push(row[FIELD.price]);
      }
      const results = [...groups].map(([label, prices]) => ({
        label,
        value: median(prices),
        count: prices.length,
        highlight: false,
        detail: prices.length ? `${label}: median ${money(median(prices))}, ${integer.format(prices.length)} sales` : `${label}: no matching sales`,
      })).sort((a, b) => {
        if (a.value === null && b.value === null) return a.label.localeCompare(b.label);
        if (a.value === null) return 1;
        if (b.value === null) return -1;
        return a.value - b.value || a.label.localeCompare(b.label);
      });
      const priced = results.filter((item) => item.value !== null);
      if (!priced.length) {
        setAnswer("q7Answer", `No valid-price sales have exactly ${beds} bedrooms.`);
      } else {
        const lowest = priced[0].value;
        const leaders = priced.filter((item) => item.value === lowest);
        leaders.forEach((item) => { item.highlight = true; });
        setAnswer("q7Answer", `For exactly ${beds} bedrooms, the lowest median is ${leaders.map((item) => `<strong>${escapeHtml(item.label)}</strong> at <strong>${money(item.value)}</strong> (${integer.format(item.count)} sales)`).join("; ")}. All ${cities.length} cities are listed; cities without matches show no median.`);
      }
      renderBars("q7Chart", results, {
        title: `Median sale price for homes with exactly ${beds} bedrooms`,
        description: "Median valid-price sale by city. Every city is shown, with the matching sale count in the tooltip and table.",
        format: money,
      });
      renderTable("q7Table", ["City", "Median sale price", "Sales"], results.map((item) => [
        item.label,
        item.value === null ? "No matching sales" : money(item.value),
        integer.format(item.count),
      ]));
    }

    function updateQ8() {
      const enteredMin = validNumberInput("q8Min");
      const enteredMax = validNumberInput("q8Max");
      if (enteredMin === null || enteredMax === null) {
        setAnswer("q8Answer", "Enter both a minimum and maximum sale price.");
        showEmpty("q8Chart", "Enter both ends of a price range to see results.");
        renderTable("q8Table", [], []);
        return;
      }
      if (enteredMin > enteredMax) {
        setAnswer("q8Answer", "The minimum price must be less than or equal to the maximum price.");
        showEmpty("q8Chart", "The minimum price is above the maximum price.");
        renderTable("q8Table", [], []);
        return;
      }
      const minPrice = Math.max(PRICE_MIN, enteredMin);
      const maxPrice = Math.min(PRICE_MAX, enteredMax);
      const groupedDays = new Map(cities.map((city) => [city, []]));
      for (const row of data) {
        const price = row[FIELD.price];
        if (price < minPrice || price > maxPrice) continue;
        const duration = daysBetween(row[FIELD.listDate], row[FIELD.contractDate]);
        if (duration !== null) groupedDays.get(cityName(row)).push(duration);
      }
      const results = [...groupedDays].map(([label, durations]) => ({
        label,
        value: median(durations),
        count: durations.length,
        detail: durations.length ? `${label}: median ${decimal(median(durations))} days, ${integer.format(durations.length)} sales` : `${label}: no dated sales in this range`,
      })).sort((a, b) => {
        if (a.value === null && b.value === null) return a.label.localeCompare(b.label);
        if (a.value === null) return 1;
        if (b.value === null) return -1;
        return a.value - b.value || a.label.localeCompare(b.label);
      });
      const withData = results.filter((item) => item.value !== null);
      if (withData.length) {
        withData.filter((item) => item.value === withData[0].value).forEach((item) => { item.highlight = true; });
      }
      const rangeText = minPrice <= maxPrice
        ? `${money(minPrice)}–${money(maxPrice)}`
        : "no overlap with the valid-price range";
      if (withData.length) {
        const shortest = withData[0].value;
        const leaders = withData.filter((item) => item.value === shortest);
        setAnswer("q8Answer", `Within ${rangeText}, the shortest median is ${leaders.map((item) => `<strong>${escapeHtml(item.label)}</strong> at <strong>${decimal(item.value)} days</strong> (${integer.format(item.count)} dated sales)`).join("; ")}. Input bounds are inclusive; the valid-price limits still apply.`);
      } else {
        setAnswer("q8Answer", `No sales with both listing and contract dates match ${rangeText}. The valid-price limits still apply.`);
      }
      renderBars("q8Chart", results, {
        title: "Median days on market by city for the selected price range",
        description: "Median days from listing to contract. Only sales within the inclusive price range and with both dates are included.",
        format: (value) => `${decimal(value)} days`,
      });
      renderTable("q8Table", ["City", "Median days on market", "Sales used"], results.map((item) => [
        item.label,
        item.value === null ? "No matching dated sales" : `${decimal(item.value)} days`,
        integer.format(item.count),
      ]));
    }

    function updateQ9() {
      const selectedCity = citySelect.value;
      const selectedYear = rowsById("q9Year").value;
      const monthly = Array(12).fill(0);
      for (const row of data) {
        const date = row[FIELD.saleDate];
        if (!date || cityName(row) !== selectedCity || date.slice(0, 4) !== selectedYear) continue;
        const month = Number(date.slice(5, 7)) - 1;
        if (month >= 0 && month < 12) monthly[month] += 1;
      }
      const highest = Math.max(...monthly);
      const topMonths = MONTHS.filter((_, index) => monthly[index] === highest);
      if (highest === 0) {
        setAnswer("q9Answer", `No dated sales were recorded for ${escapeHtml(selectedCity)} in ${selectedYear}; every month has 0 sales.`);
      } else {
        setAnswer("q9Answer", `Most sales: ${topMonths.map((month) => `<strong>${month}</strong>`).join(", ")} with <strong>${integer.format(highest)}</strong> closings in ${escapeHtml(selectedCity)} during ${selectedYear}. All 12 months are shown; this question uses all rows with a sale date.`);
      }
      renderLineChart("q9Chart", MONTHS, monthly, `Monthly sales in ${selectedCity}, ${selectedYear}`, "Counts of all rows with a sale date, grouped by sale month. Months without sales are shown as zero.");
    }

    function updateQ10() {
      const campus = campusSelect.value;
      const budgetInput = validNumberInput("q10Budget");
      const beds = validIntegerInput("q10Beds");
      if (budgetInput === null || beds === null) {
        setAnswer("q10Answer", "Enter a maximum budget and a whole-number minimum bedroom count.");
        showEmpty("q10Chart", "Enter a budget and minimum bedroom count to see results.");
        return;
      }
      const budget = Math.min(budgetInput, PRICE_MAX);
      const selected = validRows.filter((row) => row[FIELD.campus] === campus
        && row[FIELD.price] <= budget
        && row[FIELD.beds] >= beds);
      const distances = selected.map((row) => row[FIELD.miles]).filter((value) => value !== null);
      const medianDistance = median(distances);
      if (medianDistance === null) {
        setAnswer("q10Answer", `No valid-price sales in ${escapeHtml(campus)} meet the budget of ${money(budget)} and minimum ${beds} bedrooms.`);
      } else {
        setAnswer("q10Answer", `Median distance: <strong>${decimal(medianDistance)} miles</strong>. <strong>${integer.format(selected.length)} sales</strong> meet the conditions in ${escapeHtml(campus)} (valid prices, budget up to ${money(budget)}, at least ${beds} bedrooms).`);
      }
      renderHistogram("q10Chart", distances, medianDistance);
    }
  }

  function setupExplore(sales, cityNames, campusNames) {
    const ids = {
      campus: "filterCampus",
      city: "filterCity",
      year: "filterYear",
      beds: "filterBeds",
      minPrice: "filterPriceMin",
      maxPrice: "filterPriceMax",
      minArea: "filterAreaMin",
      maxArea: "filterAreaMax",
      minAreaRange: "filterAreaMinRange",
      maxAreaRange: "filterAreaMaxRange",
      garage: "filterGarage",
      basement: "filterBasement",
      fireplace: "filterFireplace",
      compareA: "compareCityA",
      compareB: "compareCityB",
    };
    const maxArea = Math.max(...sales.map((row) => row[FIELD.livingArea] ?? 0));
    const years = [...new Set(sales.map((row) => row[FIELD.saleDate]?.slice(0, 4)).filter(Boolean))]
      .sort((a, b) => Number(b) - Number(a));
    const addOptions = (id, values, allLabel) => {
      rowsById(id).innerHTML = `${allLabel ? `<option value="">${escapeHtml(allLabel)}</option>` : ""}${values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("")}`;
    };
    addOptions(ids.campus, campusNames, "All campus areas");
    addOptions(ids.city, cityNames, "All cities");
    addOptions(ids.year, years, "All years");
    addOptions(ids.beds, [...new Set(sales.map((row) => row[FIELD.beds]).filter((value) => value !== null))].sort((a, b) => a - b), "Any bedroom count");
    addOptions(ids.compareA, cityNames);
    addOptions(ids.compareB, cityNames);
    rowsById(ids.compareA).value = cityNames[0] ?? "";
    rowsById(ids.compareB).value = cityNames.at(-1) ?? "";
    [ids.maxAreaRange, ids.maxArea].forEach((id) => {
      rowsById(id).max = String(maxArea);
      rowsById(id).value = String(maxArea);
    });

    const queryKeys = {
      campus: "campus",
      city: "city",
      year: "year",
      beds: "beds",
      minPrice: "pmin",
      maxPrice: "pmax",
      minArea: "amin",
      maxArea: "amax",
      garage: "garage",
      basement: "basement",
      fireplace: "fireplace",
      compareA: "compareA",
      compareB: "compareB",
    };
    const params = new URLSearchParams(window.location.search);
    Object.entries(queryKeys).forEach(([key, queryKey]) => {
      const value = params.get(queryKey);
      if (value === null) return;
      const control = rowsById(ids[key]);
      if (control.tagName === "SELECT") {
        if ([...control.options].some((option) => option.value === value)) control.value = value;
      } else if (Number.isFinite(Number(value))) {
        control.value = value;
      }
    });
    if (!params.has("compareA")) rowsById(ids.compareA).value = cityNames[0] ?? "";
    if (!params.has("compareB")) rowsById(ids.compareB).value = cityNames.at(-1) ?? "";
    const areaLow = Number(rowsById(ids.minArea).value);
    const areaHigh = Number(rowsById(ids.maxArea).value);
    rowsById(ids.minAreaRange).value = String(Math.max(0, Math.min(maxArea, areaLow)));
    rowsById(ids.maxAreaRange).value = String(Math.max(0, Math.min(maxArea, areaHigh)));

    const featureIndexes = { garage: FIELD.garage, basement: FIELD.basement, fireplace: FIELD.fireplace };
    const inputValue = (key) => rowsById(ids[key]).value;
    const currentBounds = () => ({
      minPrice: Number(inputValue("minPrice")),
      maxPrice: Number(inputValue("maxPrice")),
      minArea: Number(inputValue("minArea")),
      maxArea: Number(inputValue("maxArea")),
    });
    const matchesFeature = (row, key) => {
      const selection = inputValue(key);
      if (selection === "any") return true;
      const value = row[featureIndexes[key]];
      if (selection === "unknown") return value === null;
      return value === (selection === "yes" ? 1 : 0);
    };
    const filterSales = (ignoreLocations = false) => {
      const bounds = currentBounds();
      if (Object.values(bounds).some((value) => !Number.isFinite(value))
        || bounds.minPrice > bounds.maxPrice
        || bounds.minArea > bounds.maxArea) return [];
      return sales.filter((row) => {
        const price = row[FIELD.price];
        if (price < PRICE_MIN || price > PRICE_MAX || price < bounds.minPrice || price > bounds.maxPrice) return false;
        if (!ignoreLocations) {
          if (inputValue("campus") && row[FIELD.campus] !== inputValue("campus")) return false;
          if (inputValue("city") && cityName(row) !== inputValue("city")) return false;
        }
        if (inputValue("year") && row[FIELD.saleDate]?.slice(0, 4) !== inputValue("year")) return false;
        if (inputValue("beds") && row[FIELD.beds] !== Number(inputValue("beds"))) return false;
        const area = row[FIELD.livingArea];
        if (area === null || area < bounds.minArea || area > bounds.maxArea) return false;
        return matchesFeature(row, "garage")
          && matchesFeature(row, "basement")
          && matchesFeature(row, "fireplace");
      });
    };
    const summarize = (records) => ({
      count: records.length,
      medianPrice: median(records.map((row) => row[FIELD.price])),
      medianDays: median(records
        .map((row) => daysBetween(row[FIELD.listDate], row[FIELD.contractDate]))
        .filter((value) => value !== null)),
      medianMiles: median(records.map((row) => row[FIELD.miles]).filter((value) => value !== null)),
    });
    const tableColumns = [
      { key: "city", label: "City" },
      { key: "sales", label: "Sales" },
      { key: "medianPrice", label: "Median price" },
      { key: "medianDays", label: "Median days" },
      { key: "medianArea", label: "Median living area" },
      { key: "medianMiles", label: "Median miles" },
    ];
    let sortKey = "sales";
    let sortDirection = -1;
    let exploreRows = [];
    let map = null;
    const markers = new Map();

    const updateShareUrl = () => {
      const next = new URLSearchParams();
      Object.entries(queryKeys).forEach(([key, queryKey]) => next.set(queryKey, inputValue(key)));
      window.history.replaceState(null, "", `${window.location.pathname}?${next.toString()}${window.location.hash}`);
    };
    const renderResultsTable = (records) => {
      const summaries = [...group(records, cityName)].map(([city, items]) => ({
        city,
        sales: items.length,
        medianPrice: median(items.map((row) => row[FIELD.price])),
        medianDays: median(items.map((row) => daysBetween(row[FIELD.listDate], row[FIELD.contractDate])).filter((value) => value !== null)),
        medianArea: median(items.map((row) => row[FIELD.livingArea]).filter((value) => value !== null)),
        medianMiles: median(items.map((row) => row[FIELD.miles]).filter((value) => value !== null)),
      }));
      summaries.sort((a, b) => {
        const first = a[sortKey];
        const second = b[sortKey];
        if (first === null || second === null) return first === second ? 0 : (first === null ? 1 : -1);
        return (typeof first === "string" ? first.localeCompare(second) : first - second) * sortDirection;
      });
      const format = (key, value) => {
        if (value === null) return "—";
        if (key === "sales") return integer.format(value);
        if (key === "medianPrice") return money(value);
        if (key === "medianDays") return `${decimal(value)} days`;
        if (key === "medianArea") return `${integer.format(value)} sq ft`;
        if (key === "medianMiles") return `${decimal(value)} mi`;
        return value;
      };
      const header = tableColumns.map(({ key, label }) => {
        const direction = sortKey === key ? (sortDirection > 0 ? "ascending" : "descending") : "none";
        const indicator = sortKey === key ? (sortDirection > 0 ? " ↑" : " ↓") : "";
        return `<th scope="col" aria-sort="${direction}"><button type="button" class="sort-button" data-sort="${key}">${label}${indicator}</button></th>`;
      }).join("");
      const body = summaries.length
        ? summaries.map((item) => `<tr>${tableColumns.map(({ key, label }) => `<td data-label="${escapeHtml(label)}">${escapeHtml(format(key, item[key]))}</td>`).join("")}</tr>`).join("")
        : '<tr><td class="empty-cell" colspan="6">No sales match these filters.</td></tr>';
      rowsById("exploreTable").innerHTML = `<table class="result-table explore-results-table"><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
      rowsById("exploreTable").querySelectorAll("[data-sort]").forEach((button) => {
        button.addEventListener("click", () => {
          const nextKey = button.dataset.sort;
          sortDirection = sortKey === nextKey ? sortDirection * -1 : (nextKey === "city" ? 1 : -1);
          sortKey = nextKey;
          renderResultsTable(exploreRows);
        });
      });
    };
    const updateComparison = () => {
      const candidates = filterSales(true);
      const citiesToCompare = [inputValue("compareA"), inputValue("compareB")];
      rowsById("comparisonResults").innerHTML = citiesToCompare.map((city, index) => {
        const stats = summarize(candidates.filter((row) => cityName(row) === city));
        return `<article class="comparison-card"><p class="eyebrow">CITY ${index + 1}</p><h4>${escapeHtml(city)}</h4><dl><div><dt>Median sale</dt><dd>${money(stats.medianPrice)}</dd></div><div><dt>Sales</dt><dd>${integer.format(stats.count)}</dd></div></dl></article>`;
      }).join("");
    };

    const updateMarkers = (records) => {
      if (!map) return;
      const counts = new Map();
      records.forEach((row) => {
        const city = cityName(row);
        counts.set(city, (counts.get(city) ?? 0) + 1);
      });
      markers.forEach((marker, city) => {
        const selected = inputValue("city") === city;
        const active = !inputValue("city") || selected;
        const count = counts.get(city) ?? 0;
        marker.setStyle({
          fillColor: selected ? "#d48150" : "#357856",
          color: selected ? "#854622" : "#ffffff",
          fillOpacity: active && count ? 0.9 : 0.3,
          opacity: active && count ? 1 : 0.55,
        });
        marker.setPopupContent(`<strong>${escapeHtml(city)}</strong><br>${integer.format(count)} matching sales`);
      });
    };
    const initializeMap = () => {
      const points = [...group(sales, cityName)].map(([city, records]) => ({
        city,
        latitude: median(records.map((row) => row[FIELD.latitude]).filter(Number.isFinite)),
        longitude: median(records.map((row) => row[FIELD.longitude]).filter(Number.isFinite)),
      })).filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
      if (!window.L) {
        rowsById("exploreMap").hidden = true;
        rowsById("mapFallback").hidden = false;
        rowsById("mapFallback").innerHTML = `<p>The interactive map could not load. Select a city to filter Explore:</p>${points.map((point) => `<button type="button" data-map-city="${escapeHtml(point.city)}">${escapeHtml(point.city)}</button>`).join("")}`;
        rowsById("mapFallback").querySelectorAll("[data-map-city]").forEach((button) => {
          button.addEventListener("click", () => {
            rowsById(ids.city).value = button.dataset.mapCity;
            updateExplore();
          });
        });
        return;
      }
      map = window.L.map("exploreMap", { scrollWheelZoom: false });
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      points.forEach((point) => {
        const marker = window.L.circleMarker([point.latitude, point.longitude], {
          radius: 8,
          fillColor: "#357856",
          color: "#ffffff",
          weight: 2,
          fillOpacity: 0.9,
        }).addTo(map);
        marker.bindPopup(`<strong>${escapeHtml(point.city)}</strong>`);
        marker.on("click", () => {
          rowsById(ids.city).value = point.city;
          updateExplore();
          marker.openPopup();
        });
        markers.set(point.city, marker);
      });
      map.fitBounds(window.L.latLngBounds(points.map((point) => [point.latitude, point.longitude])), { padding: [24, 24] });
      window.setTimeout(() => map.invalidateSize(), 100);
    };

    const updateExplore = () => {
      const bounds = currentBounds();
      if (bounds.minPrice > bounds.maxPrice || bounds.minArea > bounds.maxArea) {
        rowsById("exploreCount").textContent = "0";
        rowsById("exploreMedianPrice").textContent = "—";
        rowsById("exploreMedianDays").textContent = "—";
        rowsById("exploreMedianMiles").textContent = "—";
        rowsById("exploreTable").innerHTML = '<p class="empty-results">Minimum values must not exceed maximum values.</p>';
        exploreRows = [];
        updateComparison();
        updateMarkers([]);
        updateShareUrl();
        return;
      }
      exploreRows = filterSales();
      const stats = summarize(exploreRows);
      rowsById("exploreCount").textContent = integer.format(stats.count);
      rowsById("exploreMedianPrice").textContent = money(stats.medianPrice);
      rowsById("exploreMedianDays").textContent = stats.medianDays === null ? "—" : `${decimal(stats.medianDays)} days`;
      rowsById("exploreMedianMiles").textContent = stats.medianMiles === null ? "—" : `${decimal(stats.medianMiles)} mi`;
      renderResultsTable(exploreRows);
      updateComparison();
      updateMarkers(exploreRows);
      updateShareUrl();
    };
    const syncAreaRange = (changed) => {
      let minimum = Number(rowsById(ids.minArea).value);
      let maximum = Number(rowsById(ids.maxArea).value);
      minimum = Math.max(0, Math.min(maxArea, Number.isFinite(minimum) ? minimum : 0));
      maximum = Math.max(0, Math.min(maxArea, Number.isFinite(maximum) ? maximum : maxArea));
      if (minimum > maximum) {
        if (changed === "min") maximum = minimum;
        else minimum = maximum;
      }
      rowsById(ids.minArea).value = String(minimum);
      rowsById(ids.maxArea).value = String(maximum);
      rowsById(ids.minAreaRange).value = String(minimum);
      rowsById(ids.maxAreaRange).value = String(maximum);
      updateExplore();
    };
    const setTheme = (dark) => {
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      rowsById("themeToggle").textContent = dark ? "Light mode" : "Dark mode";
      rowsById("themeToggle").setAttribute("aria-pressed", String(dark));
      if (map) window.setTimeout(() => map.invalidateSize(), 100);
    };

    initializeMap();
    updateExplore();
    ["campus", "city", "year", "beds", "minPrice", "maxPrice", "garage", "basement", "fireplace"].forEach((key) => {
      rowsById(ids[key]).addEventListener("input", updateExplore);
      rowsById(ids[key]).addEventListener("change", updateExplore);
    });
    rowsById(ids.minArea).addEventListener("input", () => syncAreaRange("min"));
    rowsById(ids.maxArea).addEventListener("input", () => syncAreaRange("max"));
    rowsById(ids.minAreaRange).addEventListener("input", () => {
      rowsById(ids.minArea).value = rowsById(ids.minAreaRange).value;
      syncAreaRange("min");
    });
    rowsById(ids.maxAreaRange).addEventListener("input", () => {
      rowsById(ids.maxArea).value = rowsById(ids.maxAreaRange).value;
      syncAreaRange("max");
    });
    ["compareA", "compareB"].forEach((key) => rowsById(ids[key]).addEventListener("change", () => {
      updateComparison();
      updateShareUrl();
    }));
    rowsById("resetExplore").addEventListener("click", () => {
      rowsById(ids.campus).value = "";
      rowsById(ids.city).value = "";
      rowsById(ids.year).value = "";
      rowsById(ids.beds).value = "";
      rowsById(ids.minPrice).value = String(PRICE_MIN);
      rowsById(ids.maxPrice).value = String(PRICE_MAX);
      rowsById(ids.minArea).value = "0";
      rowsById(ids.maxArea).value = String(maxArea);
      rowsById(ids.minAreaRange).value = "0";
      rowsById(ids.maxAreaRange).value = String(maxArea);
      ["garage", "basement", "fireplace"].forEach((key) => { rowsById(ids[key]).value = "any"; });
      updateExplore();
    });
    rowsById("shareView").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        rowsById("shareView").textContent = "Link copied";
      } catch (error) {
        console.error("Could not copy the shareable filter URL.", error);
        rowsById("shareView").textContent = "Copy the address above";
      }
      window.setTimeout(() => { rowsById("shareView").textContent = "Copy share link"; }, 2200);
    });
    rowsById("themeToggle").addEventListener("click", () => {
      setTheme(document.documentElement.dataset.theme !== "dark");
    });
    setTheme(document.documentElement.dataset.theme === "dark");
  }

  fetch("data/site_sales.json")
    .then((response) => {
      if (!response.ok) throw new Error(`Dataset request failed (${response.status}).`);
      return response.json();
    })
    .then((data) => {
      if (!Array.isArray(data) || data.some((row) => !Array.isArray(row) || row.length !== 17)) {
        throw new Error("The generated sales file has an unexpected format.");
      }
      initialize(data);
    })
    .catch((error) => {
      console.error("Could not load the home-sales data.", error);
      rowsById("loadStatus").textContent = "The sales data could not be loaded. Please reload the page or check the published data file.";
      for (let question = 1; question <= 10; question += 1) {
        setAnswer(`q${question}Answer`, "Results are unavailable because the sales dataset could not be loaded.");
      }
    });
})();
