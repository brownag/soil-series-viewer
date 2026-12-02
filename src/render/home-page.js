/**
 * HTML renderer for the soil-series-viewer home page (`index.html`).
 * Produces USDA-styled markup matching `src/styles/home.css` and hydrates
 * via the browser ES module `./assets/home-app.js`.
 */

import { renderPwaHeadTags, renderSwRegisterScript } from "../pwa/generate-pwa.js";

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Facet `<select>` definitions matching `src/index/search-index.js` and
 * `src/client/search-engine.js`.
 */
export const FACET_FIELDS = Object.freeze([
  Object.freeze({ name: "status", label: "Series Status", group: "primary", primary: true }),
  Object.freeze({ name: "order", label: "Taxonomic Order", group: "primary", primary: true }),
  Object.freeze({ name: "suborder", label: "Suborder", group: "primary", primary: true }),
  Object.freeze({ name: "grtgroup", label: "Great Group", group: "primary", primary: true }),
  Object.freeze({ name: "subgrp", label: "Subgroup", group: "primary", primary: true }),
  Object.freeze({ name: "partsize", label: "Particle Size", group: "family", primary: false }),
  Object.freeze({ name: "minalogy", label: "Mineralogy", group: "family", primary: false }),
  Object.freeze({ name: "ceactcl", label: "CEC Activity Class", group: "family", primary: false }),
  Object.freeze({ name: "reaction", label: "Reaction Class", group: "family", primary: false }),
  Object.freeze({ name: "tempcl", label: "Temperature Class", group: "family", primary: false }),
  Object.freeze({ name: "mlraoffice", label: "Regional Office", group: "regional", primary: false }),
  Object.freeze({ name: "state", label: "State / Area", group: "regional", primary: false }),
  Object.freeze({ name: "mlra", label: "MLRA", group: "regional", primary: false }),
]);

/**
 * Escape special HTML characters in text and attribute values.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function renderFacetSelectGroup(field) {
  const selectId = `facet-${field.name}`;
  return [
    `            <div class="facet-group">`,
    `              <label class="facet-label" for="${escapeHtml(selectId)}">${escapeHtml(field.label)}</label>`,
    `              <select id="${escapeHtml(selectId)}" class="facet-select" name="${escapeHtml(field.name)}" data-facet="${escapeHtml(field.name)}">`,
    `                <option value="">All</option>`,
    `              </select>`,
    `            </div>`,
  ].join("\n");
}

/**
 * Render the complete static home page HTML document (`index.html`).
 *
 * @param {object} [options]
 * @param {string} [options.usdaCssHref="./usdastyle.css"]
 * @param {string} [options.homeCssHref="./home.css"]
 * @param {string} [options.appScriptSrc="./assets/home-app.js"]
 * @param {string} [options.title="Official Soil Series Descriptions & Series Classification"]
 * @param {string} [options.subtitle]
 * @param {number|null} [options.totalCount=null]
 * @param {Record<string, string|null>} [options.sourceDates] Upstream snapshot dates keyed `sc`/`osd`/`skb`
 * @returns {string} Complete HTML document
 */
export function renderHomePage(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const usdaCssHref = opts.usdaCssHref ?? "./usdastyle.css";
  const homeCssHref = opts.homeCssHref ?? "./home.css";
  const appScriptSrc = opts.appScriptSrc ?? "./assets/home-app.js";
  const title =
    opts.title ?? "Official Soil Series Descriptions & Series Classification";
  const subtitle =
    opts.subtitle ??
    "USDA-NRCS Soil Series Viewer — Search by series name or filter by series classification.";
  const initialStatus =
    typeof opts.totalCount === "number" && Number.isFinite(opts.totalCount)
      ? `Loading ${opts.totalCount.toLocaleString("en-US")} series...`
      : "Loading series index...";

  const SOURCE_LABELS = { sc: "SC", osd: "OSD", skb: "SKB" };
  const snapshotText = Object.entries(opts.sourceDates ?? {})
    .filter(([, date]) => date)
    .map(([src, date]) => escapeHtml(`${SOURCE_LABELS[src] ?? src} ${date}`))
    .join(" &middot; ");
  const snapshotHtml = snapshotText ? `<br>Data snapshots: ${snapshotText}` : "";

  const primaryFacetHtml = FACET_FIELDS.filter((field) => field.group === "primary")
    .map(renderFacetSelectGroup)
    .join("\n");
  const familyFacetHtml = FACET_FIELDS.filter((field) => field.group === "family")
    .map(renderFacetSelectGroup)
    .join("\n");
  const regionalFacetHtml = FACET_FIELDS.filter((field) => field.group === "regional")
    .map(renderFacetSelectGroup)
    .join("\n");

  return [
    `<!doctype html>`,
    `<html lang="en">`,
    `<head>`,
    `  <meta charset="utf-8">`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1">`,
    `  ${renderPwaHeadTags("./")}`,
    `  <title>${escapeHtml(title)}</title>`,
    `  <link rel="stylesheet" href="${escapeHtml(usdaCssHref)}">`,
    `  <link rel="stylesheet" href="${escapeHtml(homeCssHref)}">`,
    `</head>`,
    `<body>`,
    `  <div class="home-page">`,
    `    <header class="home-header">`,
    `      <div class="home-header-bar">`,
    `        <h1 class="home-title">${escapeHtml(title)}</h1>`,
    `      </div>`,
    `      <div class="home-subtitle">${escapeHtml(subtitle)}</div>`,
    `      <nav class="home-header-nav" aria-label="Site navigation">`,
    `        <a href="taxonomy/index.html">Taxonomy</a>`,
    `        <a href="glossary/index.html">Glossary</a>`,
    `      </nav>`,
    `    </header>`,
    `    <section class="home-toolbar" aria-label="Series search and status">`,
    `      <div class="home-search-row">`,
    `        <div class="home-search-group">`,
    `          <div class="home-search-input-row">`,
    `            <label class="home-search-label" for="series-search">Series Name:</label>`,
    `            <input`,
    `              id="series-search"`,
    `              class="home-search-input"`,
    `              type="search"`,
    `              name="q"`,
    `              placeholder="e.g. ANTI*, ?ARGO, muscatune"`,
    `              aria-describedby="series-search-hint"`,
    `              autocomplete="off"`,
    `            >`,
    `          </div>`,
    `          <span id="series-search-hint" class="home-search-hint">Matches series names; supports <code>*</code> (any chars), <code>?</code> (single char), or fuzzy matching.</span>`,
    `        </div>`,
    `        <div id="fulltext-search-panel" class="home-search-group home-fulltext-panel">`,
    `          <div class="home-search-input-row fulltext-controls">`,
    `            <label class="home-search-label" for="fulltext-search-input">Full Text:</label>`,
    `            <input`,
    `              id="fulltext-search-input"`,
    `              class="home-search-input"`,
    `              type="search"`,
    `              data-fulltext-input`,
    `              placeholder="e.g. granitic, argillic, volcanic"`,
    `              aria-describedby="fulltext-search-hint"`,
    `              autocomplete="off"`,
    `            >`,
    `            <button id="fulltext-search-clear" class="home-clear-btn" type="button" data-fulltext-clear>Clear</button>`,
    `          </div>`,
    `          <span id="fulltext-search-hint" class="home-search-hint">Searches full OSD text (horizons, remarks, geographic setting).</span>`,
    `          <div id="fulltext-search-status" class="fulltext-status" data-fulltext-status role="status" aria-live="polite"></div>`,
    `          <div id="fulltext-search-results" class="fulltext-results" data-fulltext-results></div>`,
    `        </div>`,
    `      </div>`,
    `      <div class="home-toolbar-actions">`,
    `        <span id="home-status" class="home-status" role="status" aria-live="polite">${escapeHtml(initialStatus)}</span>`,
    `        <label class="home-batch-label" for="home-batch-size">Per page:</label>`,
    `        <select id="home-batch-size" class="home-batch-select" aria-label="Series per batch">`,
    `          <option value="60" selected>60</option>`,
    `          <option value="120">120</option>`,
    `          <option value="240">240</option>`,
    `          <option value="500">500</option>`,
    `        </select>`,
    `        <button id="home-export-btn" class="home-clear-btn" type="button">Export CSV</button>`,
    `        <button id="home-clear-btn" class="home-clear-btn" type="button">Clear filters</button>`,
    `      </div>`,
    `    </section>`,
    `    <div class="home-layout">`,
    `      <aside class="home-facets" aria-label="Classification facets">`,
    `        <div class="home-facets-header">`,
    `          <span>Filter Classification</span>`,
    `        </div>`,
    `        <div class="home-facets-body">`,
    primaryFacetHtml,
    `          <details class="facet-collapse" open>`,
    `            <summary>Family Facets</summary>`,
    `            <div class="home-facets-body">`,
    familyFacetHtml,
    `            </div>`,
    `          </details>`,
    `          <details class="facet-collapse" open>`,
    `            <summary>Spatial Facets</summary>`,
    `            <div class="home-facets-body">`,
    regionalFacetHtml,
    `            </div>`,
    `          </details>`,
    `          <div class="facet-checkbox-row benchmark-toggle">`,
    `            <input id="facet-benchmark" type="checkbox" name="benchmark" data-facet="benchmark">`,
    `            <label for="facet-benchmark">Benchmark series only</label>`,
    `          </div>`,
    `        </div>`,
    `      </aside>`,
    `      <main class="home-results" aria-label="Soil series gallery">`,
    `        <div id="active-filters" class="active-filters" aria-live="polite" hidden></div>`,
    `        <div id="gallery-grid" class="gallery-grid" aria-busy="true"></div>`,
    `        <div id="home-empty-state" class="home-empty-state" hidden>No soil series match the current search and facet filters.</div>`,
    `        <div id="gallery-more-wrap" class="home-toolbar-actions" hidden>`,
    `          <button id="gallery-load-more" class="home-clear-btn" type="button">Load more series</button>`,
    `          <div id="gallery-sentinel" aria-hidden="true"></div>`,
    `        </div>`,
    `      </main>`,
    `    </div>`,
    `    <footer class="home-footer">USDA-NRCS National Cooperative Soil Survey &mdash; Official Soil Series Descriptions &amp; Series Classification${snapshotHtml}</footer>`,
    `  </div>`,
    `  <script type="module" src="${escapeHtml(appScriptSrc)}"></script>`,
    `  ${renderSwRegisterScript("./")}`,
    `</body>`,
    `</html>`,
    ``,
  ].join("\n");
}
