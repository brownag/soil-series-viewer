/**
 * HTML renderer for Official Soil Series Description (OSD) v1 pages.
 * Reproduces legacy NRCS OSD page anatomy with usdastyle.css classes
 * and an optional build-time profile sketch SVG slot.
 */

import { linkSeriesNames } from "./cross-links.js";
import { addMunsellSwatches } from "./munsell-swatches.js";
import { buildTaxonBreadcrumb } from "../index/taxonomy-tree.js";
import { buildPagefindMetaHtml } from "../index/pagefind.js";
import { buildInteractiveProfileData } from "./profile-interactive-data.js";
import { renderPwaHeadTags, renderSwRegisterScript } from "../pwa/generate-pwa.js";

const CROSS_LINK_SECTIONS = new Set([
  "COMPETING SERIES",
  "GEOGRAPHICALLY ASSOCIATED SOILS",
]);

export const NSSH_SECTIONS = [
  "TAXONOMIC CLASS",
  "TYPICAL PEDON",
  "TYPE LOCATION",
  "RANGE IN CHARACTERISTICS",
  "COMPETING SERIES",
  "GEOGRAPHIC SETTING",
  "GEOGRAPHICALLY ASSOCIATED SOILS",
  "DRAINAGE AND PERMEABILITY",
  "USE AND VEGETATION",
  "DISTRIBUTION AND EXTENT",
  "REGIONAL OFFICE",
  "ORIGIN",
  "REMARKS",
  "ADDITIONAL DATA",
];

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Escape special HTML characters in untrusted text/attribute values.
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

/**
 * Encode a local filename for safe use in a relative href attribute.
 * Preserves `@`, `.`, `_`, and `'` while escaping characters like `#` and `?`.
 *
 * @param {string} filename
 * @returns {string}
 */
function encodeHrefFilename(filename) {
  return encodeURI(filename).replaceAll("#", "%23").replaceAll("?", "%3F");
}

/**
 * Format the legacy `LOCATION <NAME> <STATES>` header line with state codes
 * aligned near column 33 (1-based) per NSSH guidelines.
 *
 * @param {string} name
 * @param {string} states
 * @returns {string}
 */
export function formatLocationLine(name, states) {
  const seriesUpper = String(name ?? "").trim().toUpperCase();
  const prefix = `LOCATION ${seriesUpper}`;
  const cleanStates = String(states ?? "").trim();
  if (!cleanStates) {
    return prefix;
  }
  const padWidth = Math.max(1, 32 - prefix.length);
  return `${prefix}${" ".repeat(padWidth)}${cleanStates}`;
}

/**
 * Convert plain multiline text into HTML-escaped lines joined by `<br>`.
 *
 * @param {string} text
 * @returns {string}
 */
function formatMultilineHtml(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => escapeHtml(line))
    .join("<br>\n");
}

/**
 * Convert a section key into a lowercase kebab-case HTML id slug.
 *
 * @param {string} sectionKey
 * @returns {string}
 */
function toSectionId(sectionKey) {
  return sectionKey.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/**
 * Extract the introductory text of TYPICAL PEDON preceding the horizon list.
 *
 * @param {string|null} content
 * @param {Array<Record<string, unknown>>} horizons
 * @returns {string}
 */
function extractPedonIntro(content, horizons) {
  if (typeof content !== "string" || content.trim().length === 0) {
    return "";
  }
  const lines = content.split(/\r?\n/);
  if (!Array.isArray(horizons) || horizons.length === 0) {
    return content;
  }
  const firstHorizonName =
    typeof horizons[0]?.name === "string" ? horizons[0].name.trim() : "";
  if (firstHorizonName) {
    const idx = lines.findIndex((line) => {
      const trimmed = line.trimStart();
      if (!trimmed.startsWith(firstHorizonName)) {
        return false;
      }
      const after = trimmed.slice(firstHorizonName.length);
      return /^\s*--/.test(after);
    });
    if (idx !== -1) {
      return lines.slice(0, idx).join("\n").trim();
    }
  }
  return lines[0].trim();
}

/**
 * Render one horizon entry with a bold, indented `.osd-horizon-name` span.
 *
 * @param {Record<string, unknown>} horizon
 * @returns {string}
 */
function renderHorizonHtml(horizon) {
  const name = typeof horizon?.name === "string" ? horizon.name : "";
  const narrative = typeof horizon?.narrative === "string" ? horizon.narrative : "";

  if (name && narrative.startsWith(name)) {
    const rest = narrative.slice(name.length);
    return `<div class="osd-horizon"><span class="osd-horizon-name">    ${escapeHtml(name)}</span>${escapeHtml(rest)}</div>`;
  }
  if (name) {
    const suffix = narrative ? ` ${escapeHtml(narrative)}` : "";
    return `<div class="osd-horizon"><span class="osd-horizon-name">    ${escapeHtml(name)}</span>${suffix}</div>`;
  }
  return `<div class="osd-horizon">${escapeHtml(narrative)}</div>`;
}

/**
 * Render an SVG/PNG export toolbar wired by `src/client/profile-interactive.js`.
 *
 * @param {"sketch"|"compare"} target
 * @param {string} label
 * @param {boolean} [hidden=false]
 * @returns {string}
 */
export function renderExportToolbar(target, label, hidden = false) {
  return (
    `<div class="osd-export no-print" data-export="${target}" data-pagefind-ignore${hidden ? " hidden" : ""}>` +
    `<select class="osd-export-theme" aria-label="Export theme for ${label}">` +
    `<option value="light">Light</option><option value="dark">Dark</option></select>` +
    `<button type="button" data-export-format="svg" aria-label="Download ${label} as SVG">SVG</button>` +
    `<button type="button" data-export-format="png" aria-label="Download ${label} as PNG">PNG</button>` +
    `</div>`
  );
}

/**
 * Render the TYPICAL PEDON section with optional side-by-side profile sketch.
 *
 * @param {string} label
 * @param {string|null} content
 * @param {Array<Record<string, unknown>>} horizons
 * @param {string|null|undefined} sketchSvg
 * @returns {string}
 */
function renderTypicalPedonSection(label, content, horizons, sketchSvg) {
  const hasContent = typeof content === "string" && content.trim().length > 0;
  const hasHorizons = Array.isArray(horizons) && horizons.length > 0;
  const hasSketch = typeof sketchSvg === "string" && sketchSvg.trim().length > 0;

  if (!hasContent && !hasHorizons && !hasSketch) {
    return "";
  }

  const intro = extractPedonIntro(content, horizons);
  const introHtml = intro ? ` ${formatMultilineHtml(intro)}` : "";
  const horizonsHtml = hasHorizons
    ? `\n      ${horizons.map(renderHorizonHtml).join("\n      ")}`
    : "";

  const sketchHtml = hasSketch
    ? `\n    <div class="osd-pedon-sketch">${sketchSvg}${renderExportToolbar("sketch", "profile sketch")}</div>`
    : "";

  return [
    `  <section class="osd-section osd-pedon-layout" id="typical-pedon">`,
    `    <div class="osd-pedon-text">`,
    `      <strong class="osd-section-label">${escapeHtml(label)}:</strong>${addMunsellSwatches(introHtml + horizonsHtml)}`,
    `    </div>${sketchHtml}`,
    `  </section>`,
  ].join("\n");
}

/**
 * Render a standard NSSH narrative section.
 *
 * @param {string} sectionKey
 * @param {string} label
 * @param {string} content
 * @param {object|null} [linkIndex=null]
 * @param {string|null} [selfKey=null]
 * @returns {string}
 */
function renderStandardSection(sectionKey, label, content, linkIndex = null, selfKey = null) {
  const id = toSectionId(sectionKey);
  const body =
    linkIndex && CROSS_LINK_SECTIONS.has(sectionKey)
      ? linkSeriesNames(content, linkIndex, selfKey)
      : formatMultilineHtml(content);
  const separator = content.includes("\n") ? "<br>\n    " : " ";
  return `  <section class="osd-section" id="${escapeHtml(id)}">\n    <strong class="osd-section-label">${escapeHtml(label)}:</strong>${separator}${addMunsellSwatches(body)}\n  </section>`;
}

/**
 * Render a complete v1 HTML page for a joined soil series record.
 *
 * @param {object} record Joined corpus record from `loadCorpus()`
 * @param {object} [options]
 * @param {string} [options.cssHref="../../usdastyle.css"] Stylesheet href
 * @param {string|null} [options.sketchSvg=null] Optional pre-rendered SVG markup
 * @param {boolean} [options.hasTxt=false] Whether `<KEY>.txt` download exists
 * @param {boolean} [options.hasJson] Whether `<KEY>.json` download exists (defaults to `record.hasSkb`)
 * @param {object|null} [options.linkIndex=null] Optional precompiled cross-link index
 * @param {string|null} [options.competingPanelHtml=null] Optional pre-rendered competing-series panel HTML
 * @param {string|null} [options.qaNotesHtml=null] Optional pre-rendered QA notes `<details>` HTML
 * @param {object|null} [options.kstCriteriaIndex=null] Optional KST 2022 criteria index (`{ byCode, codesByName }`)
 * @returns {string} Complete HTML document
 */
function formatBreadcrumbTooltip(item, kstCriteriaIndex) {
  const base = `${item.rank}: ${item.name}`;
  const entry =
    item.code && typeof kstCriteriaIndex?.byCode?.get === "function"
      ? kstCriteriaIndex.byCode.get(item.code)
      : null;
  if (!entry) {
    return base;
  }
  const hasChapter =
    entry.chapter !== null && entry.chapter !== undefined && String(entry.chapter).trim() !== "";
  const hasPage =
    entry.page !== null && entry.page !== undefined && String(entry.page).trim() !== "";
  if (hasChapter && hasPage) {
    return `${base} — KST Ch. ${entry.chapter}, p. ${entry.page}`;
  }
  if (hasChapter) {
    return `${base} — KST Ch. ${entry.chapter}`;
  }
  if (hasPage) {
    return `${base} — KST p. ${entry.page}`;
  }
  return base;
}

export function renderSeriesPage(record, options = {}) {
  if (!record || typeof record !== "object") {
    throw new TypeError("Series record must be an object");
  }

  const {
    cssHref = "../../usdastyle.css",
    sketchSvg = null,
    hasTxt = false,
    hasJson = Boolean(record.hasSkb || record.skbPath),
    linkIndex = null,
    competingPanelHtml = null,
    qaNotesHtml = null,
    kstCriteriaIndex = null,
  } = options;

  const skb = record.skb && typeof record.skb === "object" ? record.skb : null;
  const sc = record.sc && typeof record.sc === "object" ? record.sc : null;
  const horizons = Array.isArray(record.horizons)
    ? record.horizons
    : Array.isArray(skb?.HORIZONS)
      ? skb.HORIZONS
      : [];

  const displayName = String(skb?.SERIES ?? record.name ?? record.key ?? "")
    .trim()
    .toUpperCase();
  const key = String(record.key ?? displayName);
  const states = skb?.STATES ?? sc?.areasymbol ?? "";
  const statusText =
    skb?.STATUS ??
    (record.status && record.status !== "Unclassified"
      ? `${record.status} Series`
      : record.status ?? "");
  const byrev = skb?.BYREV ?? null;
  const revdate = skb?.REVDATE ?? null;
  const overview = skb?.OVERVIEW ?? null;

  const locationLine = formatLocationLine(displayName, states);

  const downloadLinks = [];
  if (hasTxt) {
    const txtFile = `${key}.txt`;
    downloadLinks.push(
      `<a href="${escapeHtml(encodeHrefFilename(txtFile))}" download="${escapeHtml(txtFile)}">Raw OSD (.txt)</a>`
    );
  }
  if (hasJson) {
    const jsonFile = `${key}.json`;
    downloadLinks.push(
      `<a href="${escapeHtml(encodeHrefFilename(jsonFile))}" download="${escapeHtml(jsonFile)}">Parsed JSON (.json)</a>`
    );
  }
  downloadLinks.push(
    `<button type="button" class="osd-download-btn no-print" data-export-html="${escapeHtml(key)}.html">Profile HTML (.html)</button>`
  );
  const downloadsHtml =
    downloadLinks.length > 0
      ? `\n      <div class="osd-downloads">${downloadLinks.join(" ")}</div>`
      : "";

  const metaLines = [
    `      <div class="osd-location">${escapeHtml(locationLine)}</div>`,
  ];
  if (statusText) {
    metaLines.push(`      <div>${escapeHtml(statusText)}</div>`);
  }
  if (byrev) {
    metaLines.push(`      <div>${escapeHtml(byrev)}</div>`);
  }
  if (revdate) {
    metaLines.push(`      <div>${escapeHtml(revdate)}</div>`);
  }

  const hasCompetingPanel =
    typeof competingPanelHtml === "string" && competingPanelHtml.trim().length > 0;
  const wrappedCompetingPanel = hasCompetingPanel
    ? `<div class="osd-competing-ignore" data-pagefind-ignore>\n${competingPanelHtml}\n  </div>`
    : "";
  let insertedCompetingPanel = false;

  const sectionHtmlBlocks = [];
  if (skb) {
    for (const sectionKey of NSSH_SECTIONS) {
      const secObj = skb[sectionKey];
      const label =
        secObj && typeof secObj === "object" && typeof secObj.section === "string" && secObj.section
          ? secObj.section
          : sectionKey;
      const content =
        secObj && typeof secObj === "object" && typeof secObj.content === "string"
          ? secObj.content
          : null;

      if (sectionKey === "TYPICAL PEDON") {
        const block = renderTypicalPedonSection(label, content, horizons, sketchSvg);
        if (block) {
          sectionHtmlBlocks.push(block);
        }
      } else if (content && content.trim().length > 0) {
        sectionHtmlBlocks.push(
          renderStandardSection(sectionKey, label, content, linkIndex, key)
        );
        if (sectionKey === "COMPETING SERIES" && hasCompetingPanel) {
          sectionHtmlBlocks.push(wrappedCompetingPanel);
          insertedCompetingPanel = true;
        }
      }
    }
  } else {
    if (sc?.taxclname) {
      sectionHtmlBlocks.push(
        renderStandardSection("TAXONOMIC CLASS", "TAXONOMIC CLASS", sc.taxclname)
      );
    }
    if (typeof sketchSvg === "string" && sketchSvg.trim().length > 0) {
      sectionHtmlBlocks.push(
        renderTypicalPedonSection("TYPICAL PEDON", null, [], sketchSvg)
      );
    }
    sectionHtmlBlocks.push(
      `  <p class="osd-section">Official Series Description narrative is not available in SoilKnowledgeBase for this series.</p>`
    );
  }

  if (hasCompetingPanel && !insertedCompetingPanel) {
    sectionHtmlBlocks.push(wrappedCompetingPanel);
  }

  const overviewHtml = overview
    ? `\n    <p>${formatMultilineHtml(overview)}</p>`
    : "";

  const sectionsHtml =
    sectionHtmlBlocks.length > 0 ? `\n${sectionHtmlBlocks.join("\n")}` : "";

  const qaHtml =
    typeof qaNotesHtml === "string" && qaNotesHtml.trim().length > 0
      ? `\n      <div class="osd-qa-ignore" data-pagefind-ignore>\n${qaNotesHtml}\n      </div>`
      : "";

  const breadcrumbItems = buildTaxonBreadcrumb(
    record,
    kstCriteriaIndex?.codesByName ?? null
  );
  const breadcrumbHtml =
    breadcrumbItems.length > 0
      ? `\n      <nav class="osd-taxon-breadcrumb no-print" aria-label="Taxonomic classification">${breadcrumbItems
          .map((item) => {
            const tooltip = formatBreadcrumbTooltip(item, kstCriteriaIndex);
            return `<a href="../../taxonomy/index.html#${escapeHtml(item.hashPath)}" title="${escapeHtml(tooltip)}">${escapeHtml(item.name)}</a>`;
          })
          .join(" &rsaquo; ")}</nav>`
      : "";

  const pagefindMetaHtml = buildPagefindMetaHtml(record);
  const pagefindMetaBlock = pagefindMetaHtml
    ? `\n      ${pagefindMetaHtml.replace(/\n/g, "\n      ")}`
    : "";

  const profileDataJson = JSON.stringify(buildInteractiveProfileData(record)).replace(
    /</g,
    "\\u003c"
  );
  const swRegisterHtml = renderSwRegisterScript("../../")
    .replace("<script>", '<script type="text/javascript">')
    .replace(/\n/g, "\n  ");

  return [
    `<!doctype html>`,
    `<html lang="en">`,
    `<head>`,
    `  <meta charset="utf-8">`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1">`,
    `  <title>Official Series Description - ${escapeHtml(displayName)} Series</title>`,
    `  <link rel="stylesheet" href="${escapeHtml(cssHref)}">`,
    `  ${renderPwaHeadTags("../../")}`,
    `</head>`,
    `<body class="cUSDABackground">`,
    `  <main class="osd-page cLightBody">`,
    `    <nav class="osd-chrome no-print" data-pagefind-ignore aria-label="Series links and downloads">`,
    `      <div class="osd-chrome-nav">`,
    `        <a class="osd-home-link" href="../../index.html">&larr; All Series</a>`,
    `        <a href="../../taxonomy/index.html">Taxonomy</a>`,
    `        <a href="../../glossary/index.html">Glossary</a>`,
    `      </div>`,
    `      <span>Official Soil Series Description &mdash; ${escapeHtml(displayName)}</span>${downloadsHtml}`,
    `    </nav>`,
    `    <div class="osd-compare-bar no-print" data-pagefind-ignore>`,
    `      <button type="button" id="osd-compare-toggle" class="osd-compare-toggle no-print" data-pagefind-ignore aria-pressed="false">Pin to Compare</button>`,
    `      <span class="osd-compare-hint">Pin up to 4 series to compare profile strips side by side.</span>`,
    `      ${renderExportToolbar("compare", "pinned comparison", true)}`,
    `    </div>`,
    `    <section id="osd-compare-tray" class="osd-compare-tray no-print" data-pagefind-ignore aria-label="Pinned profile comparison" hidden></section>`,
    `    <div class="osd-content" data-pagefind-body>${pagefindMetaBlock}`,
    `    <header class="osd-header">`,
    `      <div class="osd-meta">`,
    metaLines.join("\n"),
    `      </div>${breadcrumbHtml}`,
    `    </header>`,
    `    <article class="osd-narrative">`,
    `      <h1 class="osd-title">${escapeHtml(displayName)} SERIES</h1>${overviewHtml}${sectionsHtml}${qaHtml}`,
    `    </article>`,
    `    </div>`,
    `    <footer class="osd-footer footertable">`,
    `      <div>National Cooperative Soil Survey</div>`,
    `      <div>U.S.A.</div>`,
    `    </footer>`,
    `  </main>`,
    `  <script type="application/json" id="osd-profile-data">${profileDataJson}</script>`,
    `  <script type="module" src="../../client/profile-interactive.js"></script>`,
    `  ${swRegisterHtml}`,
    `</body>`,
    `</html>`,
    ``,
  ].join("\n");
}
