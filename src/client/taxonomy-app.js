/**
 * Pure ESM browser Taxonomy Explorer application for soil-series-viewer.
 * Zero Node-only imports: runs natively in browsers and `node:test`.
 */

import { renderStripSvg } from "./strip-svg.js";

export const DEFAULT_TREE_URL = "../data/taxonomy-tree.json";
export const DEFAULT_CRITERIA_URL = "../data/kst-criteria.json";
export const DEFAULT_STRIPS_BASE_URL = "../data/strips";

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const RANK_LABELS = {
  order: "Order",
  suborder: "Suborder",
  greatgroup: "Great Group",
  subgroup: "Subgroup",
  family: "Family",
};

const KST_CODED_RANKS = new Set(["order", "suborder", "greatgroup", "subgroup"]);

export const FAMILY_CLASS_DIMENSIONS = {
  temp: "Temperature class",
  ps: "Particle size",
  min: "Mineralogy",
  rx: "Reaction",
  cec: "CEC activity",
};

/**
 * Escape untrusted text for safe HTML interpolation.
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

function encodeHrefPart(value) {
  return encodeURI(String(value ?? "")).replaceAll("#", "%23").replaceAll("?", "%3F");
}

function formatRankLabel(rank) {
  if (typeof rank !== "string" || rank.length === 0) {
    return "Taxon";
  }
  return RANK_LABELS[rank] ?? rank;
}

function resolveItemLetter(item) {
  const raw =
    typeof item?.l === "string" && item.l.trim().length > 0
      ? item.l.trim()
      : typeof item?.k === "string" && item.k.trim().length > 0
        ? item.k.trim()
        : typeof item?.n === "string"
          ? item.n.trim()
          : "";
  const first = raw.charAt(0).toUpperCase();
  return /^[A-Z]$/.test(first) ? first : "_";
}

function normalizeHashPath(hashPath) {
  if (typeof hashPath !== "string") {
    return "";
  }
  return hashPath.replace(/^#/, "").replace(/^\/+|\/+$/g, "").trim();
}

/**
 * Walk `tree.orders` by `/`-separated slugs (stripping leading `#`).
 *
 * @param {{ orders?: Array<object> }|null|undefined} tree
 * @param {string} [hashPath=""]
 * @returns {{ trail: Array<{ name: string, slug: string, rank: string, code: string|null, hashPath: string }>, node: object|null, children: Array<object>, series: Array<object> }}
 */
export function resolveTaxonPath(tree, hashPath = "") {
  const orders = Array.isArray(tree?.orders) ? tree.orders : [];
  const cleaned = normalizeHashPath(hashPath);

  if (!cleaned) {
    return {
      trail: [],
      node: null,
      children: orders,
      series: [],
    };
  }

  const segments = cleaned
    .split("/")
    .map((seg) => seg.trim())
    .filter((seg) => seg.length > 0);

  if (segments.length === 0) {
    return {
      trail: [],
      node: null,
      children: orders,
      series: [],
    };
  }

  const trail = [];
  const accSlugs = [];
  let currentList = orders;
  let currentNode = null;

  for (const segment of segments) {
    const match = Array.isArray(currentList)
      ? currentList.find((candidate) => candidate && candidate.slug === segment)
      : null;

    if (!match) {
      return {
        trail,
        node: null,
        children: [],
        series: [],
      };
    }

    accSlugs.push(match.slug);
    trail.push({
      name: match.name,
      slug: match.slug,
      rank: match.rank,
      code: match.code ?? null,
      hashPath: accSlugs.join("/"),
    });
    currentNode = match;
    currentList = Array.isArray(match.children) ? match.children : [];
  }

  return {
    trail,
    node: currentNode,
    children: Array.isArray(currentNode?.children) ? currentNode.children : [],
    series: Array.isArray(currentNode?.series) ? currentNode.series : [],
  };
}

/**
 * Render a KST 2022 criteria box (`Chapter X, p. Y — Key Name` + list of escaped clauses),
 * or `""` when `criteriaEntry` is null/empty.
 *
 * @param {object|null|undefined} criteriaEntry
 * @returns {string}
 */
/**
 * Detect KST 2022 outline nesting level (0..4) from a clause prefix:
 *   0: Key item (`A.`, `BAA.`) or taxon result line (`Gelisols, p. 189`)
 *   1: Numbered (`1.`, `2.`)
 *   2: Lowercase letter (`a.`, `b.`)
 *   3: Parenthesized number (`(1)`, `(2)`)
 *   4: Parenthesized letter (`(a)`, `(b)`)
 *
 * @param {string} clause
 * @returns {number}
 */
export function detectClauseLevel(clause) {
  if (typeof clause !== "string") {
    return 0;
  }
  const trimmed = clause.trim();
  if (/^\([a-z]\)\s/i.test(trimmed)) return 4;
  if (/^\(\d+\)\s/.test(trimmed)) return 3;
  if (/^[a-z]\.\s/.test(trimmed)) return 2;
  if (/^\d+\.\s/.test(trimmed)) return 1;
  return 0;
}

function formatCriteriaClauseHtml(clause, isResult) {
  const trimmed = clause.trim();
  if (isResult) {
    const resultMatch = trimmed.match(/^(.+?)(,\s*p\.\s*\d+.*)$/i);
    if (resultMatch) {
      return `<span class="tax-criteria-taxon-name">${escapeHtml(resultMatch[1])}</span><span class="tax-criteria-page">${escapeHtml(resultMatch[2])}</span>`;
    }
  }
  const codeMatch = trimmed.match(/^([A-Z]{2,5}[a-z]?\.)(\s.*)$/);
  if (codeMatch) {
    return `<span class="tax-criteria-code">${escapeHtml(codeMatch[1])}</span>${escapeHtml(codeMatch[2])}`;
  }
  return escapeHtml(clause);
}

export function renderCriteriaHtml(criteriaEntry) {
  if (!criteriaEntry || typeof criteriaEntry !== "object") {
    return "";
  }

  const clauses = Array.isArray(criteriaEntry.clauses)
    ? criteriaEntry.clauses.filter((c) => typeof c === "string" && c.trim().length > 0)
    : [];

  const metaParts = [];
  if (criteriaEntry.chapter !== null && criteriaEntry.chapter !== undefined && criteriaEntry.chapter !== "") {
    metaParts.push(`Chapter ${criteriaEntry.chapter}`);
  }
  if (criteriaEntry.page !== null && criteriaEntry.page !== undefined && criteriaEntry.page !== "") {
    metaParts.push(`p. ${criteriaEntry.page}`);
  }

  const locationPart = metaParts.join(", ");
  const keyName = typeof criteriaEntry.key === "string" ? criteriaEntry.key.trim() : "";
  let metaLine = "";
  if (locationPart && keyName) {
    metaLine = `${locationPart} — ${keyName}`;
  } else if (locationPart) {
    metaLine = locationPart;
  } else if (keyName) {
    metaLine = keyName;
  }

  if (clauses.length === 0 && !metaLine) {
    return "";
  }

  const titleName = typeof criteriaEntry.name === "string" ? criteriaEntry.name.trim() : "";
  const code = typeof criteriaEntry.code === "string" ? criteriaEntry.code.trim() : "";
  const headingText = titleName
    ? `Keys to Soil Taxonomy (2022): ${titleName}${code ? ` (${code})` : ""}`
    : "Keys to Soil Taxonomy (2022)";

  const clausesHtml =
    clauses.length > 0
      ? [
          `  <ul class="tax-criteria-clauses">`,
          ...clauses.map((clause) => {
            const level = detectClauseLevel(clause);
            const isResult = level === 0 && /,\s*p\.\s*\d+/i.test(clause);
            const cls = isResult
              ? "tax-criteria-clause tax-criteria-clause-result"
              : "tax-criteria-clause";
            return `    <li class="${cls}" data-level="${level}">${formatCriteriaClauseHtml(clause, isResult)}</li>`;
          }),
          `  </ul>`,
        ].join("\n")
      : "";

  return [
    `<div class="tax-criteria-box">`,
    `  <div class="tax-criteria-header">`,
    `    <h2 class="tax-criteria-title">${escapeHtml(headingText)}</h2>`,
    `  </div>`,
    metaLine ? `  <div class="tax-criteria-meta">${escapeHtml(metaLine)}</div>` : "",
    clausesHtml,
    `</div>`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Render a subordinate taxon card `<a class="tax-card" href="#${hashPath}">`.
 *
 * @param {object} child
 * @param {string} [parentHashPath=""]
 * @returns {string}
 */
export function renderTaxonCardHtml(child, parentHashPath = "") {
  const cleanParent = normalizeHashPath(parentHashPath);
  const slug = typeof child?.slug === "string" ? child.slug : "";
  const hashPath = cleanParent ? `${cleanParent}/${slug}` : slug;
  const name = typeof child?.name === "string" && child.name.length > 0 ? child.name : slug;
  const rank = typeof child?.rank === "string" ? child.rank : "";
  const rankLabel = formatRankLabel(rank);
  const code = typeof child?.code === "string" && child.code.trim().length > 0 ? child.code.trim() : "";
  const count = Number.isFinite(Number(child?.count)) ? Number(child.count) : 0;
  const countLabel = `${count.toLocaleString("en-US")} ${count === 1 ? "series" : "series"}`;

  const isObsolete =
    !code && KST_CODED_RANKS.has(rank) && name.trim().toLowerCase() !== "unclassified";
  const codeHtml = code
    ? `<span class="tax-card-code">${escapeHtml(code)}</span>`
    : isObsolete
      ? `<span class="tax-card-code tax-card-code--obsolete" title="Not in 2022 Keys to Soil Taxonomy">OBSOLETE</span>`
      : "";

  return [
    `<a class="tax-card" href="#${escapeHtml(hashPath)}" data-rank="${escapeHtml(rank)}">`,
    `  <div class="tax-card-header">`,
    `    <span class="tax-card-rank">${escapeHtml(rankLabel)}</span>`,
    codeHtml ? `    ${codeHtml}` : "",
    `  </div>`,
    `  <div class="tax-card-name">${escapeHtml(name)}</div>`,
    `  <div class="tax-card-count">${escapeHtml(countLabel)}</div>`,
    `</a>`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Filter family taxon nodes by selected temperature class and/or particle size.
 *
 * @param {Array<object>} nodes
 * @param {{ temp?: string, ps?: string }|null|undefined} [filters={}]
 * @returns {Array<object>}
 */
export function filterFamilyNodes(nodes, filters = {}) {
  if (!Array.isArray(nodes)) {
    return [];
  }
  const temp = typeof filters?.temp === "string" ? filters.temp.trim() : "";
  const ps = typeof filters?.ps === "string" ? filters.ps.trim() : "";
  if (!temp && !ps) {
    return nodes.slice();
  }
  return nodes.filter((node) => {
    const fc = node?.fc;
    if (temp && fc?.temp !== temp) {
      return false;
    }
    if (ps && fc?.ps !== ps) {
      return false;
    }
    return true;
  });
}

/**
 * Group family taxon nodes by a valid family-class dimension key,
 * sorted alphabetically with "Unspecified" last.
 *
 * @param {Array<object>} nodes
 * @param {string} [groupBy=""]
 * @returns {Array<{ label: string, nodes: Array<object> }>}
 */
export function groupFamilyNodes(nodes, groupBy = "") {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return [];
  }
  if (typeof groupBy !== "string" || !Object.hasOwn(FAMILY_CLASS_DIMENSIONS, groupBy)) {
    return [{ label: "", nodes: nodes.slice() }];
  }

  const groups = new Map();
  for (const node of nodes) {
    const raw = node?.fc?.[groupBy];
    const label = typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : "Unspecified";
    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label).push(node);
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => {
      if (a === b) return 0;
      if (a === "Unspecified") return 1;
      if (b === "Unspecified") return -1;
      return a.localeCompare(b);
    })
    .map(([label, groupNodes]) => ({ label, nodes: groupNodes }));
}

function isSubgroupWithFamilies(node, children) {
  return (
    node?.rank === "subgroup" &&
    Array.isArray(children) &&
    children.length > 1 &&
    children.every((child) => child?.rank === "family")
  );
}

function collectDistinctFamilyValues(nodes, key) {
  const values = new Set();
  for (const node of nodes) {
    const raw = node?.fc?.[key];
    if (typeof raw === "string" && raw.trim().length > 0) {
      values.add(raw.trim());
    }
  }
  return Array.from(values).sort((a, b) => a.localeCompare(b));
}

function renderSelectOptionsHtml(options, selectedValue, defaultLabel) {
  const parts = [
    `<option value=""${selectedValue === "" ? " selected" : ""}>${escapeHtml(defaultLabel)}</option>`,
  ];
  for (const { value, label } of options) {
    const selectedAttr = value === selectedValue ? " selected" : "";
    parts.push(`<option value="${escapeHtml(value)}"${selectedAttr}>${escapeHtml(label)}</option>`);
  }
  return parts.join("");
}

function renderFamilyControlsHtml(families, familyView) {
  const groupOptions = Object.entries(FAMILY_CLASS_DIMENSIONS).map(([value, label]) => ({
    value,
    label,
  }));
  const tempOptions = collectDistinctFamilyValues(families, "temp").map((v) => ({
    value: v,
    label: v,
  }));
  const psOptions = collectDistinctFamilyValues(families, "ps").map((v) => ({
    value: v,
    label: v,
  }));

  const hasActive = Boolean(familyView.groupBy || familyView.temp || familyView.ps);
  const resetHtml = hasActive
    ? `  <button type="button" class="tax-family-reset" id="tax-family-reset">Reset</button>`
    : "";

  return [
    `<div class="tax-family-controls" role="region" aria-label="Family class controls">`,
    `  <div class="tax-family-control">`,
    `    <label for="tax-family-group">Group by</label>`,
    `    <select id="tax-family-group">${renderSelectOptionsHtml(groupOptions, familyView.groupBy, "None")}</select>`,
    `  </div>`,
    `  <div class="tax-family-control">`,
    `    <label for="tax-family-temp">Temperature</label>`,
    `    <select id="tax-family-temp">${renderSelectOptionsHtml(tempOptions, familyView.temp, "All")}</select>`,
    `  </div>`,
    `  <div class="tax-family-control">`,
    `    <label for="tax-family-ps">Particle size</label>`,
    `    <select id="tax-family-ps">${renderSelectOptionsHtml(psOptions, familyView.ps, "All")}</select>`,
    `  </div>`,
    resetHtml,
    `</div>`,
  ]
    .filter(Boolean)
    .join("\n");
}

function renderSubgroupFamiliesHtml(families, parentHashPath, familyView) {
  const filtered = filterFamilyNodes(families, familyView);
  const headingCount =
    filtered.length < families.length
      ? `${filtered.length.toLocaleString("en-US")} of ${families.length.toLocaleString("en-US")}`
      : families.length.toLocaleString("en-US");
  const headingHtml = `<h2 class="tax-section-heading">${escapeHtml(`Subordinate Taxa (${headingCount})`)}</h2>`;
  const controlsHtml = renderFamilyControlsHtml(families, familyView);

  let bodyHtml = "";
  if (filtered.length === 0) {
    bodyHtml = `<div class="tax-empty">No families match the current filters.</div>`;
  } else if (Object.hasOwn(FAMILY_CLASS_DIMENSIONS, familyView.groupBy)) {
    const groups = groupFamilyNodes(filtered, familyView.groupBy);
    bodyHtml = groups
      .map(({ label, nodes }) => {
        const cardsHtml = nodes.map((child) => renderTaxonCardHtml(child, parentHashPath)).join("\n");
        return [
          `<h3 class="tax-family-group-heading">${escapeHtml(label)} (${nodes.length.toLocaleString("en-US")})</h3>`,
          `<div class="tax-grid">`,
          cardsHtml,
          `</div>`,
        ].join("\n");
      })
      .join("\n");
  } else {
    const cardsHtml = filtered.map((child) => renderTaxonCardHtml(child, parentHashPath)).join("\n");
    bodyHtml = `<div class="tax-grid">\n${cardsHtml}\n</div>`;
  }

  return `${headingHtml}\n${controlsHtml}\n${bodyHtml}`;
}

/**
 * Render a member series card `<a class="tax-series-card" href="../OSD_Docs/${l}/${encodedKey}.html">`
 * with a compact 32x84 SVG color strip, series name, and optional status badge.
 *
 * @param {object} seriesItem
 * @param {Array<object>|null} [stripHorizons=null]
 * @returns {string}
 */
export function renderMemberSeriesCardHtml(seriesItem, stripHorizons = null) {
  const key =
    typeof seriesItem?.k === "string" && seriesItem.k.length > 0
      ? seriesItem.k
      : String(seriesItem?.n ?? "");
  const name =
    typeof seriesItem?.n === "string" && seriesItem.n.length > 0 ? seriesItem.n : key;
  const letter = resolveItemLetter(seriesItem);
  const status =
    typeof seriesItem?.s === "string" && seriesItem.s.trim().length > 0
      ? seriesItem.s.trim()
      : "";
  const href = `../OSD_Docs/${encodeHrefPart(letter)}/${encodeHrefPart(key)}.html`;
  const svg = renderStripSvg(stripHorizons, {
    width: 32,
    height: 84,
    label: `${name} soil profile color strip`,
  });

  const statusHtml = status
    ? `    <span class="tax-series-card-status">${escapeHtml(status)}</span>`
    : "";

  return [
    `<a class="tax-series-card" href="${escapeHtml(href)}" data-series-key="${escapeHtml(key)}" data-shard-letter="${escapeHtml(letter)}">`,
    `  <span class="tax-series-card-strip" aria-hidden="true">${svg}</span>`,
    `  <span class="tax-series-card-meta">`,
    `    <span class="tax-series-card-name">${escapeHtml(name)}</span>`,
    statusHtml,
    `  </span>`,
    `</a>`,
  ]
    .filter(Boolean)
    .join("\n");
}

function createStripShardLoader(fetchFn, stripsBaseUrl = DEFAULT_STRIPS_BASE_URL) {
  const shardPromises = new Map();
  const resolvedShards = new Map();
  const baseUrl = String(stripsBaseUrl || DEFAULT_STRIPS_BASE_URL).replace(/\/+$/, "");

  function normalizeLetter(letter) {
    const first = typeof letter === "string" ? letter.trim().charAt(0).toUpperCase() : "";
    return /^[A-Z]$/.test(first) ? first : "_";
  }

  function loadShard(letter) {
    const normalized = normalizeLetter(letter);
    if (shardPromises.has(normalized)) {
      return shardPromises.get(normalized);
    }

    const promise = (async () => {
      if (typeof fetchFn !== "function") {
        resolvedShards.set(normalized, {});
        return {};
      }
      try {
        const url = `${baseUrl}/${encodeURIComponent(normalized)}.json`;
        const response = await fetchFn(url);
        if (!response || !response.ok) {
          resolvedShards.set(normalized, {});
          return {};
        }
        const data = await response.json();
        const shard = data && typeof data === "object" ? data : {};
        resolvedShards.set(normalized, shard);
        return shard;
      } catch {
        resolvedShards.set(normalized, {});
        return {};
      }
    })();

    shardPromises.set(normalized, promise);
    return promise;
  }

  return {
    loadShard,
    getCachedHorizons(letter, key) {
      const shard = resolvedShards.get(normalizeLetter(letter));
      const horizons = shard && key ? shard[key] : null;
      return Array.isArray(horizons) ? horizons : null;
    },
    hasCachedShard(letter) {
      return shardPromises.has(normalizeLetter(letter));
    },
  };
}

function renderBreadcrumbsHtml(trail, hasUnknownPath = false) {
  const parts = [];
  if (trail.length === 0 && !hasUnknownPath) {
    parts.push(`<span class="tax-breadcrumb-current" aria-current="page">All Soil Orders</span>`);
  } else {
    parts.push(`<a href="#">All Soil Orders</a>`);
  }

  for (let i = 0; i < trail.length; i++) {
    const crumb = trail[i];
    const isLast = i === trail.length - 1 && !hasUnknownPath;
    parts.push(`<span class="tax-breadcrumb-sep" aria-hidden="true">/</span>`);
    if (isLast) {
      parts.push(
        `<span class="tax-breadcrumb-current" aria-current="page">${escapeHtml(crumb.name)}</span>`
      );
    } else {
      parts.push(`<a href="#${escapeHtml(crumb.hashPath)}">${escapeHtml(crumb.name)}</a>`);
    }
  }

  return parts.join(" ");
}

async function safeFetchJson(fetchFn, url, fallback = null) {
  if (typeof fetchFn !== "function") {
    return fallback;
  }
  try {
    const response = await fetchFn(url);
    if (!response || !response.ok) {
      return fallback;
    }
    const data = await response.json();
    return data && typeof data === "object" ? data : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Initialize the Taxonomy Explorer client app against DOM and fetch environment.
 *
 * @param {object} [options={}]
 * @param {Document} [options.document]
 * @param {Document} [options.doc]
 * @param {Window|object} [options.window]
 * @param {Window|object} [options.win]
 * @param {typeof fetch} [options.fetch]
 * @param {string} [options.treeUrl="../data/taxonomy-tree.json"]
 * @param {string} [options.criteriaUrl="../data/kst-criteria.json"]
 * @param {string} [options.stripsBaseUrl="../data/strips"]
 * @returns {Promise<object|null>}
 */
export async function initTaxonomyApp(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const doc = opts.document ?? opts.doc ?? globalThis.document;
  if (!doc || typeof doc.getElementById !== "function") {
    return null;
  }

  const appEl = doc.getElementById("taxonomy-app");
  if (!appEl) {
    return null;
  }

  const win = opts.window ?? opts.win ?? globalThis.window ?? globalThis;
  const fetchFn =
    typeof opts.fetch === "function"
      ? opts.fetch
      : typeof win?.fetch === "function"
        ? win.fetch.bind(win)
        : typeof globalThis.fetch === "function"
          ? globalThis.fetch.bind(globalThis)
          : null;

  const treeUrl = opts.treeUrl ?? win?.TAXONOMY_TREE_URL ?? DEFAULT_TREE_URL;
  const criteriaUrl = opts.criteriaUrl ?? win?.KST_CRITERIA_URL ?? DEFAULT_CRITERIA_URL;
  const stripsBaseUrl = opts.stripsBaseUrl ?? win?.TAXONOMY_STRIPS_BASE_URL ?? DEFAULT_STRIPS_BASE_URL;

  const breadcrumbsEl = doc.getElementById("tax-breadcrumbs");
  const criteriaEl = doc.getElementById("tax-criteria");
  const childrenEl = doc.getElementById("tax-children");
  const seriesEl = doc.getElementById("tax-series");
  const statusEl = doc.getElementById("tax-status");

  const stripLoader = createStripShardLoader(fetchFn, stripsBaseUrl);
  const state = {
    tree: { totalSeries: 0, classifiedSeries: 0, orders: [] },
    criteria: {},
    renderEpoch: 0,
    familyView: {
      subgroupHash: "",
      groupBy: "",
      temp: "",
      ps: "",
    },
  };

  function wireFamilyControls() {
    if (!childrenEl) {
      return;
    }
    const getControl = (id) =>
      typeof childrenEl.querySelector === "function"
        ? childrenEl.querySelector(`#${id}`)
        : doc.getElementById(id);

    for (const [id, field] of [
      ["tax-family-group", "groupBy"],
      ["tax-family-temp", "temp"],
      ["tax-family-ps", "ps"],
    ]) {
      const selectEl = getControl(id);
      if (selectEl && typeof selectEl.addEventListener === "function") {
        selectEl.addEventListener("change", () => {
          state.familyView[field] = typeof selectEl.value === "string" ? selectEl.value : "";
          renderRoute();
          const nextEl = getControl(id);
          if (nextEl && typeof nextEl.focus === "function") {
            nextEl.focus();
          }
        });
      }
    }

    const resetEl = getControl("tax-family-reset");
    if (resetEl && typeof resetEl.addEventListener === "function") {
      resetEl.addEventListener("click", () => {
        state.familyView.groupBy = "";
        state.familyView.temp = "";
        state.familyView.ps = "";
        renderRoute();
        const fallbackEl = getControl("tax-family-group");
        if (fallbackEl && typeof fallbackEl.focus === "function") {
          fallbackEl.focus();
        }
      });
    }
  }

  function hydrateSeriesStrips(seriesList, epoch) {
    if (!seriesEl || !Array.isArray(seriesList) || seriesList.length === 0) {
      return;
    }

    const byLetter = new Map();
    for (const item of seriesList) {
      const letter = resolveItemLetter(item);
      if (!byLetter.has(letter)) {
        byLetter.set(letter, []);
      }
      byLetter.get(letter).push(item);
    }

    for (const [letter, items] of byLetter.entries()) {
      void stripLoader.loadShard(letter).then((shard) => {
        if (state.renderEpoch !== epoch) {
          return;
        }
        if (typeof seriesEl.querySelectorAll === "function") {
          const cards = seriesEl.querySelectorAll(`[data-shard-letter="${letter}"]`);
          for (const card of cards) {
            const key = card.getAttribute ? card.getAttribute("data-series-key") : "";
            const horizons = key && Array.isArray(shard[key]) ? shard[key] : null;
            if (!horizons) {
              continue;
            }
            const stripWrap = card.querySelector ? card.querySelector(".tax-series-card-strip") : null;
            if (stripWrap) {
              const nameEl = card.querySelector(".tax-series-card-name");
              const labelName = nameEl?.textContent || key;
              stripWrap.innerHTML = renderStripSvg(horizons, {
                width: 32,
                height: 84,
                label: `${labelName} soil profile color strip`,
              });
            }
          }
          return;
        }

        // Fallback for minimal mock DOM without querySelectorAll
        const heading = `<h2 class="tax-section-heading">Member Soil Series (${seriesList.length.toLocaleString("en-US")})</h2>`;
        const cardsHtml = seriesList
          .map((it) =>
            renderMemberSeriesCardHtml(
              it,
              stripLoader.getCachedHorizons(resolveItemLetter(it), it.k)
            )
          )
          .join("\n");
        seriesEl.innerHTML = `${heading}\n<div class="tax-series-grid">\n${cardsHtml}\n</div>`;
      });
    }
  }

  function renderRoute() {
    state.renderEpoch += 1;
    const epoch = state.renderEpoch;
    const rawHash = win?.location?.hash ?? "";
    const cleanedHash = normalizeHashPath(rawHash);
    if (state.familyView.subgroupHash !== cleanedHash) {
      state.familyView = {
        subgroupHash: cleanedHash,
        groupBy: "",
        temp: "",
        ps: "",
      };
    }
    const resolved = resolveTaxonPath(state.tree, cleanedHash);
    const isUnknownPath = cleanedHash.length > 0 && resolved.node === null;

    if (breadcrumbsEl) {
      breadcrumbsEl.innerHTML = renderBreadcrumbsHtml(resolved.trail, isUnknownPath);
    }

    if (statusEl) {
      if (isUnknownPath) {
        statusEl.textContent = `Taxon path "#${cleanedHash}" was not found.`;
      } else if (!resolved.node) {
        const orderCount = resolved.children.length;
        const classified = Number(state.tree.classifiedSeries ?? 0).toLocaleString("en-US");
        const total = Number(state.tree.totalSeries ?? 0).toLocaleString("en-US");
        statusEl.textContent = `Showing ${orderCount} soil orders (${classified} classified of ${total} series)`;
      } else {
        const rankLabel = formatRankLabel(resolved.node.rank);
        const codePart = resolved.node.code ? `, KST ${resolved.node.code}` : "";
        const count = Number(resolved.node.count ?? 0).toLocaleString("en-US");
        statusEl.textContent = `${resolved.node.name} (${rankLabel}${codePart}) — ${count} series`;
      }
    }

    if (criteriaEl) {
      const code = resolved.node?.code;
      const entry = code && state.criteria && Object.hasOwn(state.criteria, code)
        ? state.criteria[code]
        : null;
      const criteriaHtml = renderCriteriaHtml(entry);
      criteriaEl.innerHTML = criteriaHtml;
      criteriaEl.hidden = criteriaHtml.length === 0;
    }

    if (childrenEl) {
      if (isUnknownPath) {
        childrenEl.innerHTML = `<div class="tax-empty">No matching taxon found. <a href="#">Return to all soil orders</a>.</div>`;
        childrenEl.hidden = false;
      } else if (resolved.children.length > 0) {
        const parentHashPath = resolved.node
          ? resolved.trail.map((t) => t.slug).join("/")
          : "";
        if (isSubgroupWithFamilies(resolved.node, resolved.children)) {
          childrenEl.innerHTML = renderSubgroupFamiliesHtml(
            resolved.children,
            parentHashPath,
            state.familyView
          );
          childrenEl.hidden = false;
          wireFamilyControls();
        } else {
          const headingText = resolved.node
            ? `Subordinate Taxa (${resolved.children.length.toLocaleString("en-US")})`
            : `Soil Orders (${resolved.children.length.toLocaleString("en-US")})`;
          const cardsHtml = resolved.children
            .map((child) => renderTaxonCardHtml(child, parentHashPath))
            .join("\n");
          childrenEl.innerHTML = `<h2 class="tax-section-heading">${escapeHtml(headingText)}</h2>\n<div class="tax-grid">\n${cardsHtml}\n</div>`;
          childrenEl.hidden = false;
        }
      } else {
        childrenEl.innerHTML = "";
        childrenEl.hidden = true;
      }
    }

    if (seriesEl) {
      if (resolved.series.length > 0) {
        const heading = `<h2 class="tax-section-heading">Member Soil Series (${resolved.series.length.toLocaleString("en-US")})</h2>`;
        const cardsHtml = resolved.series
          .map((item) => renderMemberSeriesCardHtml(item, null))
          .join("\n");
        seriesEl.innerHTML = `${heading}\n<div class="tax-series-grid">\n${cardsHtml}\n</div>`;
        seriesEl.hidden = false;
        hydrateSeriesStrips(resolved.series, epoch);
      } else {
        seriesEl.innerHTML = "";
        seriesEl.hidden = true;
      }
    }
  }

  const onHashChange = () => {
    renderRoute();
  };

  if (typeof win?.addEventListener === "function") {
    win.addEventListener("hashchange", onHashChange);
  }

  const [treeData, criteriaData] = await Promise.all([
    safeFetchJson(fetchFn, treeUrl, null),
    safeFetchJson(fetchFn, criteriaUrl, {}),
  ]);

  if (!treeData || !Array.isArray(treeData.orders)) {
    if (statusEl) {
      statusEl.textContent = "Unable to load taxonomy tree.";
    }
  } else {
    state.tree = treeData;
    state.criteria = criteriaData && typeof criteriaData === "object" ? criteriaData : {};
    renderRoute();
  }

  return {
    state,
    renderRoute,
    stripLoader,
    destroy() {
      if (typeof win?.removeEventListener === "function") {
        win.removeEventListener("hashchange", onHashChange);
      }
    },
  };
}

if (typeof document !== "undefined") {
  const autoStart = () => {
    if (document.getElementById("taxonomy-app")) {
      void initTaxonomyApp();
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart);
  } else {
    autoStart();
  }
}
