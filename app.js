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
    livingArea: 12,
    yearBuilt: 13,
    basement: 14,
    garage: 15,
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
  const tooltip = (value) => escapeHtml(value);

  function renderBars(id, data, options) {
    const target = rowsById(id);
    const width = 1000;
    const left = 300;
    const right = 135;
    const top = 38;
    const rowHeight = 31;
    const height = top + data.length * rowHeight + 68;
    const plotWidth = width - left - right;
    const max = Math.max(0, ...data.map((item) => item.value ?? 0)) || 1;
    let svg = svgOpen(width, height, options.title, options.description);

    for (let tick = 0; tick <= 4; tick += 1) {
      const x = left + (plotWidth * tick) / 4;
      svg += svgLine(x, top - 8, x, height - 57);
      svg += svgText(x, height - 31, options.format((max * tick) / 4), "axis-label", "middle");
    }
    svg += svgText(left + plotWidth / 2, height - 7, options.xLabel, "axis-label", "middle");
    svg += `<text class="axis-label" transform="translate(17 ${top + data.length * rowHeight / 2}) rotate(-90)" text-anchor="middle">${escapeHtml(options.yLabel)}</text>`;

    data.forEach((item, index) => {
      const y = top + index * rowHeight;
      const value = item.value;
      const barWidth = value === null ? 0 : (Math.max(0, value) / max) * plotWidth;
      const label = item.label;
      svg += svgText(left - 13, y + 13, label, "city-label", "end");
      if (value !== null) {
        const detail = item.detail || `${label}: ${options.format(value)}`;
        svg += `<rect class="${priceClass(item)}" x="${left}" y="${y}" width="${barWidth}" height="17" rx="3" data-tooltip="${tooltip(detail)}" aria-label="${tooltip(detail)}"/>`;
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
    const height = top + data.length * rowHeight + 68;
    const plotWidth = width - left - right;
    const maxAbs = Math.max(0.1, ...data.map((item) => Math.abs(item.value ?? 0)));
    const center = left + plotWidth / 2;
    const halfWidth = plotWidth / 2;
    let svg = svgOpen(width, height, options.title, options.description);

    [-1, -0.5, 0, 0.5, 1].forEach((fraction) => {
      const x = center + halfWidth * fraction;
      svg += svgLine(x, top - 10, x, height - 57, fraction === 0 ? "grid-line median-line" : "grid-line");
      svg += svgText(x, height - 31, options.format(maxAbs * fraction), "axis-label", "middle");
    });
    svg += svgText(center, height - 7, options.xLabel, "axis-label", "middle");
    svg += `<text class="axis-label" transform="translate(17 ${top + data.length * rowHeight / 2}) rotate(-90)" text-anchor="middle">${escapeHtml(options.yLabel)}</text>`;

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
      const detail = item.detail || `${item.label}: ${options.format(item.value)}`;
      svg += `<rect class="${cls}" x="${x}" y="${y}" width="${length}" height="17" rx="3" data-tooltip="${tooltip(detail)}" aria-label="${tooltip(detail)}"/>`;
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
    const height = top + data.length * rowHeight + 72;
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
      svg += svgLine(x, top - 10, x, height - 54);
      svg += svgText(x, height - 29, money(value), "axis-label", "middle");
    });
    svg += svgText(left + plotWidth / 2, height - 7, "Sale price (USD, logarithmic scale)", "axis-label", "middle");
    svg += `<text class="axis-label" transform="translate(15 ${top + data.length * rowHeight / 2}) rotate(-90)" text-anchor="middle">City</text>`;

    data.forEach((item, index) => {
      const y = top + index * rowHeight + 7;
      const xMedian = xFor(item.median);
      const xMean = xFor(item.mean);
      svg += svgText(left - 16, y + 4, item.label, "city-label", "end");
      svg += svgLine(xMedian, y, xMean, y, "slope-line");
      const medianDetail = `${item.label} median: ${money(item.median)}`;
      const meanDetail = `${item.label} mean: ${money(item.mean)}`;
      svg += `<circle class="median-dot" cx="${xMedian}" cy="${y}" r="6" data-tooltip="${tooltip(medianDetail)}" aria-label="${tooltip(medianDetail)}"/>`;
      svg += `<circle class="${item.highlight ? "mean-dot" : "muted-dot"}" cx="${xMean}" cy="${y}" r="6" data-tooltip="${tooltip(meanDetail)}" aria-label="${tooltip(meanDetail)}"/>`;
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
    svg += svgText((first + second) / 2, 45, "Mean sale-price rank · 1 = highest", "axis-label", "middle");

    data.forEach((item, index) => {
      const y = top + index * rowHeight;
      const yAll = top + (item.allRank - 1) * rowHeight;
      const yValid = top + (item.validRank - 1) * rowHeight;
      const difference = item.allRank - item.validRank;
      const lineClass = difference > 0 ? "slope-line slope-improved" : (difference < 0 ? "slope-line slope-worsened" : "slope-line");
      svg += svgText(leftName, yAll + 4, item.label, "city-label", "end");
      svg += svgLine(first, yAll, second, yValid, lineClass);
      const allDetail = `${item.label}: all rows rank ${item.allRank}`;
      const validDetail = `${item.label}: valid-price rank ${item.validRank}`;
      svg += `<circle class="${difference > 0 ? "median-dot" : "mean-dot"}" cx="${first}" cy="${yAll}" r="5" data-tooltip="${tooltip(allDetail)}" aria-label="${tooltip(allDetail)}"/>`;
      svg += `<circle class="${difference > 0 ? "median-dot" : "mean-dot"}" cx="${second}" cy="${yValid}" r="5" data-tooltip="${tooltip(validDetail)}" aria-label="${tooltip(validDetail)}"/>`;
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
    svg += `<text class="axis-label" transform="translate(15 ${height / 2}) rotate(-90)" text-anchor="middle">Sales closed</text>`;
    svg += svgText(width / 2, height - 3, "Sale month", "axis-label", "middle");
    const points = values.map((value, index) => `${xFor(index)},${yFor(value)}`).join(" ");
    svg += `<polyline class="month-line" points="${points}"/>`;
    values.forEach((value, index) => {
      const x = xFor(index);
      const y = yFor(value);
      const detail = `${labels[index]}: ${integer.format(value)} sales`;
      svg += `<circle class="month-point" cx="${x}" cy="${y}" r="5" data-tooltip="${tooltip(detail)}" aria-label="${tooltip(detail)}"/>`;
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
    svg += `<text class="axis-label" transform="translate(15 ${height / 2}) rotate(-90)" text-anchor="middle">Sales</text>`;
    const binWidth = plotWidth / binCount;
    bins.forEach((count, index) => {
      const barHeight = (count / maxAxis) * plotHeight;
      const x = left + index * binWidth + 2;
      const y = top + plotHeight - barHeight;
      const detail = `${index}–${index + 1} miles: ${integer.format(count)} sales`;
      svg += `<rect class="hist-bar" x="${x}" y="${y}" width="${binWidth - 4}" height="${barHeight}" rx="2" data-tooltip="${tooltip(detail)}" aria-label="${tooltip(detail)}"/>`;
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
    const body = dataRows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("");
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
    setupExplorer(data, cityGroups, campusGroups);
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
    rowsById("loadStatus").dataset.state = "loaded";

    renderInsights(data);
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

    rowsById("q7Beds").addEventListener("input", updateQ7);
    ["q8Min", "q8Max"].forEach((id) => rowsById(id).addEventListener("input", updateQ8));
    ["q9City", "q9Year"].forEach((id) => rowsById(id).addEventListener("change", updateQ9));
    ["q10Campus", "q10Budget", "q10Beds"].forEach((id) =>
      rowsById(id).addEventListener(id === "q10Campus" ? "change" : "input", updateQ10));

    function setupExplorer(records, cityGroups, campusGroups) {
      const cities = [...cityGroups.keys()].sort((a, b) => a.localeCompare(b));
      const campuses = [...campusGroups.keys()].sort((a, b) => a.localeCompare(b));
      const years = [...new Set(records
        .filter((row) => row[FIELD.saleDate])
        .map((row) => row[FIELD.saleDate].slice(0, 4)))].sort((a, b) => Number(b) - Number(a));
      const bedCounts = [...new Set(records.map((row) => row[FIELD.beds]).filter(Number.isFinite))]
        .sort((a, b) => a - b).map(String);
      const areas = records.map((row) => row[FIELD.livingArea]).filter(Number.isFinite);
      const areaMin = 0;
      const areaMax = Math.max(...areas);
      const sortState = { key: "price", direction: "desc" };
      const addOptions = (id, values, allLabel) => {
        rowsById(id).innerHTML = `<option value="all">${allLabel}</option>${values.map((value) =>
          `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("")}`;
      };
      addOptions("filterCampus", campuses, "All campus areas");
      addOptions("filterCity", cities, "All cities");
      addOptions("filterYear", years, "All sale years");
      addOptions("filterBeds", bedCounts, "Any bedroom count");
      ["compareLeft", "compareRight"].forEach((id) => addOptions(id, campuses, "Select a campus"));

      ["livingMinSlider", "livingMaxSlider"].forEach((id) => {
        const slider = rowsById(id);
        slider.min = String(areaMin);
        slider.max = String(areaMax);
        slider.step = "1";
      });
      rowsById("livingMin").min = String(areaMin);
      rowsById("livingMax").min = String(areaMin);
      rowsById("livingMin").max = String(areaMax);
      rowsById("livingMax").max = String(areaMax);

      const defaultState = {
        campus: "all",
        city: "all",
        year: "all",
        beds: "all",
        priceMin: PRICE_MIN,
        priceMax: PRICE_MAX,
        livingMin: 1,
        livingMax: areaMax,
        basement: "any",
        compareLeft: campuses[0] || "",
        compareRight: campuses[1] || campuses[0] || "",
        sort: "price",
        direction: "desc",
        theme: "light",
      };
      const validChoice = (value, options, fallback) => options.includes(value) ? value : fallback;
      const readState = () => {
        const params = new URLSearchParams(location.search);
        const numberParam = (key, fallback, min, max) => {
          const value = Number(params.get(key));
          return Number.isFinite(value) && params.has(key) ? Math.min(max, Math.max(min, value)) : fallback;
        };
        const state = {
          ...defaultState,
          campus: validChoice(params.get("campus"), ["all", ...campuses], "all"),
          city: validChoice(params.get("city"), ["all", ...cities], "all"),
          year: validChoice(params.get("year"), ["all", ...years], "all"),
          beds: validChoice(params.get("beds"), ["all", ...bedCounts], "all"),
          priceMin: numberParam("pmin", defaultState.priceMin, PRICE_MIN, PRICE_MAX),
          priceMax: numberParam("pmax", defaultState.priceMax, PRICE_MIN, PRICE_MAX),
          livingMin: numberParam("amin", defaultState.livingMin, areaMin, areaMax),
          livingMax: numberParam("amax", defaultState.livingMax, areaMin, areaMax),
          basement: validChoice(params.get("basement"), ["any", "yes", "no", "unknown"], "any"),
          compareLeft: validChoice(params.get("left"), campuses, defaultState.compareLeft),
          compareRight: validChoice(params.get("right"), campuses, defaultState.compareRight),
          sort: validChoice(params.get("sort"), ["city", "campus", "date", "price", "beds", "area"], "price"),
          direction: validChoice(params.get("dir"), ["asc", "desc"], "desc"),
          theme: validChoice(params.get("theme"), ["light", "dark"], "light"),
        };
        if (state.priceMin > state.priceMax) state.priceMin = state.priceMax;
        if (state.livingMin > state.livingMax) state.livingMin = state.livingMax;
        if (state.compareLeft === state.compareRight && campuses.length > 1) {
          state.compareRight = campuses.find((campus) => campus !== state.compareLeft);
        }
        return state;
      };
      const applyState = (state) => {
        rowsById("filterCampus").value = state.campus;
        rowsById("filterCity").value = state.city;
        rowsById("filterYear").value = state.year;
        rowsById("filterBeds").value = state.beds;
        rowsById("filterPriceMin").value = state.priceMin;
        rowsById("filterPriceMax").value = state.priceMax;
        rowsById("livingMin").value = state.livingMin;
        rowsById("livingMax").value = state.livingMax;
        rowsById("livingMinSlider").value = state.livingMin;
        rowsById("livingMaxSlider").value = state.livingMax;
        rowsById("filterBasement").value = state.basement;
        rowsById("compareLeft").value = state.compareLeft;
        rowsById("compareRight").value = state.compareRight;
        sortState.key = state.sort;
        sortState.direction = state.direction;
        document.documentElement.dataset.theme = state.theme;
        rowsById("themeToggle").textContent = state.theme === "dark" ? "Light mode" : "Dark mode";
        rowsById("themeToggle").setAttribute("aria-pressed", String(state.theme === "dark"));
      };
      let state = readState();
      applyState(state);

      const writeUrl = () => {
        const params = new URLSearchParams();
        const keys = {
          campus: "campus", city: "city", year: "year", beds: "beds",
          pmin: "priceMin", pmax: "priceMax", amin: "livingMin", amax: "livingMax",
          basement: "basement", left: "compareLeft", right: "compareRight",
          sort: "sort", dir: "direction", theme: "theme",
        };
        Object.entries(keys).forEach(([key, property]) => params.set(key, state[property]));
        history.replaceState(null, "", `${location.pathname}?${params.toString()}${location.hash}`);
      };
      const currentCityPoints = () => [...cityGroups].map(([city, rows]) => ({
        city,
        campus: rows[0][FIELD.campus],
        latitude: median(rows.map((row) => row[FIELD.latitude])),
        longitude: median(rows.map((row) => row[FIELD.longitude])),
        count: rows.length,
      }));
      const cityPoints = currentCityPoints();
      const longitudeMin = Math.min(...cityPoints.map((point) => point.longitude));
      const longitudeMax = Math.max(...cityPoints.map((point) => point.longitude));
      const latitudeMin = Math.min(...cityPoints.map((point) => point.latitude));
      const latitudeMax = Math.max(...cityPoints.map((point) => point.latitude));
      const drawMap = () => {
        const width = 760;
        const height = 390;
        const margin = { left: 44, right: 24, top: 22, bottom: 36 };
        const x = (longitude) => margin.left + ((longitude - longitudeMin) / (longitudeMax - longitudeMin)) * (width - margin.left - margin.right);
        const y = (latitude) => height - margin.bottom - ((latitude - latitudeMin) / (latitudeMax - latitudeMin)) * (height - margin.top - margin.bottom);
        let svg = `<rect class="map-ocean" width="${width}" height="${height}" rx="14"/>`;
        for (let tick = 0; tick <= 4; tick += 1) {
          const xx = margin.left + (tick / 4) * (width - margin.left - margin.right);
          const yy = margin.top + (tick / 4) * (height - margin.top - margin.bottom);
          svg += `<line class="map-grid" x1="${xx}" y1="${margin.top}" x2="${xx}" y2="${height - margin.bottom}"/>`;
          svg += `<line class="map-grid" x1="${margin.left}" y1="${yy}" x2="${width - margin.right}" y2="${yy}"/>`;
        }
        svg += `<text class="map-axis" x="${width / 2}" y="${height - 8}" text-anchor="middle">Longitude · median city coordinates</text><text class="map-axis" transform="translate(13 ${height / 2}) rotate(-90)" text-anchor="middle">Latitude</text>`;
        const placedLabels = [];
        const labelOptions = [
          { dx: 10, dy: 4, anchor: "start" },
          { dx: -10, dy: 4, anchor: "end" },
          { dx: 0, dy: -12, anchor: "middle" },
          { dx: 0, dy: 18, anchor: "middle" },
          { dx: 12, dy: -12, anchor: "start" },
          { dx: -12, dy: -12, anchor: "end" },
          { dx: 12, dy: 18, anchor: "start" },
          { dx: -12, dy: 18, anchor: "end" },
        ];
        [...cityPoints].sort((first, second) =>
          y(first.latitude) - y(second.latitude) || x(first.longitude) - x(second.longitude)).forEach((point) => {
          const selected = state.city === point.city;
          const label = point.city.replace(/, [A-Z]{2}$/, "");
          const labelWidth = label.length * 7.1 + 4;
          const markerX = x(point.longitude);
          const markerY = y(point.latitude);
          const position = labelOptions.find((option) => {
            const textX = markerX + option.dx;
            const textY = markerY + option.dy;
            const left = option.anchor === "start" ? textX : textX - (option.anchor === "middle" ? labelWidth / 2 : labelWidth);
            const right = left + labelWidth;
            const top = textY - 10;
            const bottom = textY + 4;
            return left >= margin.left && right <= width - margin.right
              && top >= margin.top && bottom <= height - margin.bottom
              && placedLabels.every((box) => right + 3 < box.left || left - 3 > box.right
                || bottom + 2 < box.top || top - 2 > box.bottom);
          });
          const placement = position || labelOptions[0];
          const textX = markerX + placement.dx;
          const textY = markerY + placement.dy;
          const left = placement.anchor === "start" ? textX : textX - (placement.anchor === "middle" ? labelWidth / 2 : labelWidth);
          if (position) placedLabels.push({ left, right: left + labelWidth, top: textY - 10, bottom: textY + 4 });
          svg += `<g class="map-marker${selected ? " selected" : ""}" role="button" tabindex="0" data-city="${escapeHtml(point.city)}" aria-label="Filter to ${escapeHtml(point.city)}"><title>${escapeHtml(point.city)} · ${integer.format(point.count)} sales</title><circle cx="${markerX}" cy="${markerY}" r="${selected ? 9 : 7}"/><text class="${position ? "" : "map-label-hidden"}" x="${textX}" y="${textY}" text-anchor="${placement.anchor}">${escapeHtml(label)}</text></g>`;
        });
        rowsById("cityMap").innerHTML = svg;
      };
      const matches = (row, ignoreLocation = false) => {
        if (!isValidPrice(row) || row[FIELD.price] < state.priceMin || row[FIELD.price] > state.priceMax) return false;
        if (!ignoreLocation && state.campus !== "all" && row[FIELD.campus] !== state.campus) return false;
        if (!ignoreLocation && state.city !== "all" && cityName(row) !== state.city) return false;
        if (state.year !== "all" && row[FIELD.saleDate]?.slice(0, 4) !== state.year) return false;
        if (state.beds !== "all" && row[FIELD.beds] !== Number(state.beds)) return false;
        const area = row[FIELD.livingArea];
        if (area === null || area < state.livingMin || area > state.livingMax) return false;
        const basement = row[FIELD.basement];
        if (state.basement === "unknown" && basement !== null) return false;
        if (state.basement === "yes" && basement !== 1) return false;
        if (state.basement === "no" && basement !== 0) return false;
        return true;
      };
      const comparisonSummary = (rows) => ({
        count: rows.length,
        median: median(rows.map((row) => row[FIELD.price])),
      });
      const updateComparison = () => {
        const comparable = records.filter((row) => matches(row, true));
        const leftRows = comparable.filter((row) => row[FIELD.campus] === state.compareLeft);
        const rightRows = comparable.filter((row) => row[FIELD.campus] === state.compareRight);
        const left = comparisonSummary(leftRows);
        const right = comparisonSummary(rightRows);
        rowsById("comparisonResults").innerHTML = [state.compareLeft, state.compareRight].map((campus, index) => {
          const summary = index === 0 ? left : right;
          return `<div class="comparison-card"><h4>${escapeHtml(campus || "Select a campus")}</h4><div><strong>${money(summary.median)}</strong><small>median sale price</small></div><div><strong>${integer.format(summary.count)}</strong><small>matching sales</small></div></div>`;
        }).join("");
      };
      const updateResultsTable = (selected) => {
        const keyLabel = { city: "City", campus: "Campus", date: "Sale date", price: "Sale price", beds: "Beds", area: "Living area" };
        const valueFor = (row, key) => {
          if (key === "city") return cityName(row);
          if (key === "campus") return row[FIELD.campus];
          if (key === "date") return row[FIELD.saleDate] || "";
          if (key === "price") return row[FIELD.price];
          if (key === "beds") return row[FIELD.beds];
          return row[FIELD.livingArea];
        };
        const sorted = [...selected].sort((a, b) => {
          const first = valueFor(a, sortState.key);
          const second = valueFor(b, sortState.key);
          const result = typeof first === "string" ? first.localeCompare(second) : first - second;
          return (sortState.direction === "asc" ? result : -result) || cityName(a).localeCompare(cityName(b));
        });
        const visible = sorted.slice(0, 100);
        const headings = Object.entries(keyLabel).map(([key, label]) => {
          const active = sortState.key === key;
          const direction = active ? sortState.direction : "none";
          const indicator = `<svg class="sort-icon ${direction}" viewBox="0 0 12 12" aria-hidden="true"><path class="sort-up" d="M2.5 7.5 6 4l3.5 3.5"/><path class="sort-down" d="m2.5 4.5 3.5 3.5 3.5-3.5"/></svg>`;
          const accessibleLabel = active ? `${label}, sorted ${sortState.direction}` : `Sort by ${label}`;
          return `<th scope="col" aria-sort="${active ? (sortState.direction === "asc" ? "ascending" : "descending") : "none"}"><button type="button" data-sort="${key}" aria-label="${accessibleLabel}"><span>${label}</span>${indicator}</button></th>`;
        }).join("");
        const body = visible.map((row) => `<tr><td data-label="City">${escapeHtml(cityName(row))}</td><td data-label="Campus">${escapeHtml(row[FIELD.campus])}</td><td data-label="Sale date">${escapeHtml(row[FIELD.saleDate] || "Not recorded")}</td><td data-label="Sale price">${money(row[FIELD.price])}</td><td data-label="Beds">${integer.format(row[FIELD.beds])}</td><td data-label="Living area">${row[FIELD.livingArea] === null ? "Not recorded" : `${integer.format(row[FIELD.livingArea])} sq ft`}</td></tr>`).join("");
        rowsById("explorerTable").innerHTML = selected.length
          ? `<table class="sortable-table"><thead><tr>${headings}</tr></thead><tbody>${body}</tbody></table>`
          : `<p class="empty-state" role="status">No sales match these filters. Try widening your price or living-area range.</p>`;
        rowsById("resultsCount").textContent = selected.length
          ? `Showing ${integer.format(visible.length)} of ${integer.format(selected.length)} matches`
          : "No matching sales";
      };
      const updateExplorer = (updateAddress = true) => {
        const selected = records.filter((row) => matches(row));
        rowsById("explorerCount").textContent = integer.format(selected.length);
        rowsById("explorerMedian").textContent = money(median(selected.map((row) => row[FIELD.price])));
        rowsById("explorerMedianArea").textContent = selected.length
          ? `${integer.format(median(selected.map((row) => row[FIELD.livingArea])))} sq ft` : "—";
        rowsById("explorerMedianDistance").textContent = selected.length
          ? `${decimal(median(selected.map((row) => row[FIELD.miles])))} mi` : "—";
        const priceByCity = [...group(selected, cityName)].map(([city, rows]) => ({
          label: city,
          value: median(rows.map((row) => row[FIELD.price])),
          count: rows.length,
        })).sort((a, b) => a.value - b.value || a.label.localeCompare(b.label));
        if (priceByCity.length) {
          const topPrice = Math.max(...priceByCity.map((item) => item.value));
          priceByCity.filter((item) => item.value === topPrice).forEach((item) => { item.highlight = true; });
          renderBars("explorerChart", priceByCity, {
            title: "Filtered median sale price by city",
            description: "Median sale price for each city among sales matching the current explorer filters.",
            format: money,
            xLabel: "Median sale price (USD)",
            yLabel: "City",
          });
        } else {
          showEmpty("explorerChart", "No sales match these filters.");
        }
        drawMap();
        updateComparison();
        updateResultsTable(selected);
        if (updateAddress) writeUrl();
      };
      const clampRange = (which, value) => {
        const numberValue = Number(value);
        if (!Number.isFinite(numberValue)) return;
        if (which === "livingMin") {
          state.livingMin = Math.min(areaMax, Math.max(areaMin, numberValue));
          state.livingMin = Math.min(state.livingMin, state.livingMax);
        } else {
          state.livingMax = Math.max(areaMin, Math.min(areaMax, numberValue));
          state.livingMax = Math.max(state.livingMax, state.livingMin);
        }
        rowsById("livingMin").value = state.livingMin;
        rowsById("livingMax").value = state.livingMax;
        rowsById("livingMinSlider").value = state.livingMin;
        rowsById("livingMaxSlider").value = state.livingMax;
      };
      const readControls = () => {
        state.campus = rowsById("filterCampus").value;
        state.city = rowsById("filterCity").value;
        state.year = rowsById("filterYear").value;
        state.beds = rowsById("filterBeds").value;
        const min = Number(rowsById("filterPriceMin").value);
        const max = Number(rowsById("filterPriceMax").value);
        if (Number.isFinite(min) && Number.isFinite(max)) {
          state.priceMin = Math.max(PRICE_MIN, Math.min(PRICE_MAX, min));
          state.priceMax = Math.max(PRICE_MIN, Math.min(PRICE_MAX, max));
          if (state.priceMin > state.priceMax) state.priceMin = state.priceMax;
          rowsById("filterPriceMin").value = state.priceMin;
          rowsById("filterPriceMax").value = state.priceMax;
        }
        state.basement = rowsById("filterBasement").value;
        state.compareLeft = rowsById("compareLeft").value;
        state.compareRight = rowsById("compareRight").value;
        if (state.compareLeft === state.compareRight && campuses.length > 1) {
          state.compareRight = campuses.find((campus) => campus !== state.compareLeft);
          rowsById("compareRight").value = state.compareRight;
        }
      };
      const filterIds = ["filterCampus", "filterCity", "filterYear", "filterBeds", "filterBasement", "compareLeft", "compareRight"];
      filterIds.forEach((id) => rowsById(id).addEventListener("change", () => {
        readControls();
        updateExplorer();
      }));
      ["filterPriceMin", "filterPriceMax"].forEach((id) => rowsById(id).addEventListener("change", () => {
        readControls();
        updateExplorer();
      }));
      [["livingMin", "livingMin"], ["livingMinSlider", "livingMin"], ["livingMax", "livingMax"], ["livingMaxSlider", "livingMax"]]
        .forEach(([id, which]) => rowsById(id).addEventListener("input", () => {
          clampRange(which, rowsById(id).value);
          updateExplorer();
        }));
      rowsById("explorerTable").addEventListener("click", (event) => {
        const button = event.target.closest("button[data-sort]");
        if (!button) return;
        const key = button.dataset.sort;
        if (sortState.key === key) sortState.direction = sortState.direction === "asc" ? "desc" : "asc";
        else {
          sortState.key = key;
          sortState.direction = key === "price" ? "desc" : "asc";
        }
        state.sort = sortState.key;
        state.direction = sortState.direction;
        updateExplorer();
      });
      rowsById("cityMap").addEventListener("click", (event) => {
        const marker = event.target.closest("[data-city]");
        if (!marker) return;
        state.city = marker.dataset.city;
        rowsById("filterCity").value = state.city;
        updateExplorer();
      });
      rowsById("cityMap").addEventListener("keydown", (event) => {
        if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-city]")) {
          event.preventDefault();
          event.target.click();
        }
      });
      rowsById("resetFilters").addEventListener("click", () => {
        state = { ...defaultState };
        applyState(state);
        updateExplorer();
      });
      rowsById("themeToggle").addEventListener("click", () => {
        state.theme = state.theme === "dark" ? "light" : "dark";
        applyState(state);
        updateExplorer();
      });
      addEventListener("popstate", () => {
        state = readState();
        applyState(state);
        updateExplorer(false);
      });
      updateExplorer(false);
    }

    function renderInsights(records) {
      const allPrices = records.map((row) => row[FIELD.price]);
      const validPrices = records.filter(isValidPrice).map((row) => row[FIELD.price]);
      const belowFloor = allPrices.filter((price) => price < PRICE_MIN).length;
      const belowOneThousand = allPrices.filter((price) => price < 1000).length;
      const aboveCeiling = allPrices.filter((price) => price > PRICE_MAX).length;
      const mean = (prices) => prices.reduce((sum, price) => sum + price, 0) / prices.length;
      const excluded = belowFloor + aboveCeiling;
      const allMedian = median(allPrices);
      const validMedian = median(validPrices);
      const allMean = mean(allPrices);
      const validMean = mean(validPrices);

      setAnswer("insightPriceNarrative", `One issue I chose is implausible <code>sale_price</code> values. The data description warns that values include zero-dollar sales and records as high as ${money(Math.max(...allPrices))}, so I applied the site's stated valid-price rule: keep ${money(PRICE_MIN)}-${money(PRICE_MAX)}, inclusive, and exclude values outside it. I compared all recorded sale prices with the filtered set and changed no other rows. This removes <strong>${integer.format(excluded)} sales</strong> (<strong>${integer.format(belowFloor)}</strong> below $10,000, including <strong>${integer.format(belowOneThousand)}</strong> below $1,000, and <strong>${integer.format(aboveCeiling)}</strong> above $5 million) from ${integer.format(records.length)} records. The median is <strong>${money(allMedian)}</strong> before and <strong>${money(validMedian)}</strong> after, while the mean falls from <strong>${money(allMean)}</strong> to <strong>${money(validMean)}</strong>, a decrease of <strong>${money(allMean - validMean)}</strong>. This contrast shows the effect: the extreme tail pulls the average upward, but it does not move the middle sale in this dataset. The median staying unchanged does not make the bad records harmless: the ceiling keeps huge outliers from distorting city mean comparisons, and the floor avoids treating zero or token amounts as ordinary home sales. The table shows both estimators and sample sizes, making the cleaning decision and its effect visible. These cutoffs are a transparent working rule, not proof that every retained sale price is accurate.`);
      renderTable("insightPriceTable", ["Price scope", "Sales", "Median sale price", "Mean sale price"], [
        ["All recorded prices", integer.format(allPrices.length), money(allMedian), money(allMean)],
        [`${money(PRICE_MIN)}-${money(PRICE_MAX)} inclusive`, integer.format(validPrices.length), money(validMedian), money(validMean)],
      ]);
    }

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
        xLabel: "Median sale price (USD)",
        yLabel: "City",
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
      leaders.forEach((item) => { item.highlight = true; });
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
        xLabel: "Change in median sale price (%)",
        yLabel: "Campus area",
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
        xLabel: "Days from listing to contract (days)",
        yLabel: "Campus area",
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
        xLabel: "Annual tax as a share of sale price (%)",
        yLabel: "Campus area",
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
        xLabel: "Median sale price (USD)",
        yLabel: "City",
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
        xLabel: "Days from listing to contract (days)",
        yLabel: "City",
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

  const chartTooltip = rowsById("chartTooltip");
  const chartPoint = (target) => target instanceof Element ? target.closest("[data-tooltip]") : null;
  const positionChartTooltip = (event) => {
    const left = Math.min(event.clientX + 12, innerWidth - chartTooltip.offsetWidth - 8);
    const top = event.clientY + chartTooltip.offsetHeight + 24 > innerHeight
      ? event.clientY - chartTooltip.offsetHeight - 12
      : event.clientY + 12;
    chartTooltip.style.left = `${Math.max(8, left)}px`;
    chartTooltip.style.top = `${Math.max(8, top)}px`;
  };
  document.addEventListener("pointerover", (event) => {
    const point = chartPoint(event.target);
    if (!point) return;
    chartTooltip.textContent = point.dataset.tooltip;
    chartTooltip.hidden = false;
    positionChartTooltip(event);
  });
  document.addEventListener("pointermove", (event) => {
    if (!chartTooltip.hidden && chartPoint(event.target)) positionChartTooltip(event);
  });
  document.addEventListener("pointerout", (event) => {
    if (chartPoint(event.target) && !chartPoint(event.relatedTarget)) chartTooltip.hidden = true;
  });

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
      rowsById("loadStatus").dataset.state = "error";
      rowsById("insightPriceNarrative").textContent = "Results are unavailable because the sales dataset could not be loaded.";
      for (let question = 1; question <= 10; question += 1) {
        setAnswer(`q${question}Answer`, "Results are unavailable because the sales dataset could not be loaded.");
      }
    });
})();
