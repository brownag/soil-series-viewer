/**
 * Pure ESM browser full-text OSD search client powered by Pagefind.
 * Zero Node-only imports: runs natively in browsers and `node:test`.
 */

export const DEFAULT_PAGEFIND_PATH = "./pagefind/pagefind.js";
export const DEFAULT_UNAVAILABLE_MESSAGE =
  "Full-text OSD search index is unavailable. Rebuild the site with --pagefind to enable it.";

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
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

/**
 * Sanitize an excerpt string by escaping all HTML while preserving exact
 * Pagefind `<mark>` and `</mark>` highlight tags.
 *
 * @param {unknown} excerpt
 * @returns {string}
 */
function sanitizeExcerptHtml(excerpt) {
  if (typeof excerpt !== "string" || excerpt.length === 0) {
    return "";
  }
  return escapeHtml(excerpt)
    .replace(/&lt;mark&gt;/gi, "<mark>")
    .replace(/&lt;\/mark&gt;/gi, "</mark>");
}

/**
 * Sanitize a URL for safe `href` interpolation.
 *
 * @param {unknown} rawUrl
 * @returns {string}
 */
function sanitizeHref(rawUrl) {
  if (typeof rawUrl !== "string") {
    return "#";
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return "#";
  }
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return "#";
  }
  return trimmed;
}

/**
 * Return the first non-empty trimmed string from candidate values.
 *
 * @param {...unknown} candidates
 * @returns {string}
 */
function firstNonEmpty(...candidates) {
  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const trimmed = candidate.trim();
      if (trimmed.length > 0) {
        return trimmed;
      }
    }
  }
  return "";
}

/**
 * Resolve the Pagefind entry module against a page base URL.
 *
 * Dynamic `import()` resolves a relative specifier against the module that
 * calls it, so a page-relative path such as `./pagefind/pagefind.js` breaks when
 * the caller lives in `assets/`. Resolve it against the page instead.
 *
 * @param {string} baseUrl Page URL, e.g. `document.baseURI`.
 * @returns {string|null} Absolute URL to `pagefind/pagefind.js`, or null if `baseUrl` is unusable.
 */
/**
 * Extract the canonical series key from a Pagefind OSD URL such as
 * `/soil-series-viewer/osd/A/AMADOR.html` -> `"AMADOR"`.
 *
 * @param {unknown} rawUrl
 * @returns {string|null}
 */
export function extractSeriesKeyFromUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim().length === 0) {
    return null;
  }
  const clean = rawUrl.split(/[?#]/)[0];
  const match = clean.match(/(?:^|\/)(?:osd|OSD_Docs)\/[^/]+\/([^/]+)\.html$/i);
  if (!match) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function resolvePagefindBasePath(baseUrl) {
  if (typeof baseUrl !== "string" || baseUrl.trim().length === 0) {
    return null;
  }
  try {
    return new URL("pagefind/pagefind.js", baseUrl).href;
  } catch {
    return null;
  }
}

/**
 * Dynamically import a generated Pagefind module and call `init()` if present.
 * Returns `null` if the index is unavailable or fails to initialize.
 *
 * @param {string} [basePath="./pagefind/pagefind.js"]
 * @returns {Promise<object|null>}
 */
export async function loadPagefind(basePath = DEFAULT_PAGEFIND_PATH) {
  if (typeof basePath !== "string" || basePath.trim().length === 0) {
    return null;
  }

  try {
    const mod = await import(basePath);
    const pf = mod?.default && typeof mod.default.search === "function" ? mod.default : mod;
    if (!pf || typeof pf.search !== "function") {
      return null;
    }
    if (typeof pf.init === "function") {
      await pf.init();
    }
    return pf;
  } catch {
    return null;
  }
}

/**
 * Run a Pagefind full-text query and resolve the top `limit` result records.
 *
 * @param {object|null|undefined} pagefind
 * @param {string} query
 * @param {{ limit?: number }} [options]
 * @returns {Promise<Array<{ url: string, title: string, excerpt: string, meta: Record<string, string> }>>}
 */
/**
 * Resolve a slice of raw Pagefind result handles into normalized result objects.
 *
 * @param {Array<any>} rawResults
 * @param {number} [offset=0]
 * @param {number} [count=25]
 * @returns {Promise<Array<{ url: string, title: string, excerpt: string, meta: Record<string, string> }>>}
 */
export async function resolvePagefindBatch(rawResults, offset = 0, count = 25) {
  if (!Array.isArray(rawResults) || rawResults.length === 0) {
    return [];
  }
  const start = Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0;
  const size = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  if (size === 0 || start >= rawResults.length) {
    return [];
  }

  const slice = rawResults.slice(start, start + size);
  const resolved = await Promise.all(
    slice.map((entry) => (typeof entry?.data === "function" ? entry.data() : entry))
  );

  const normalized = [];
  for (const data of resolved) {
    if (!data || typeof data !== "object") {
      continue;
    }
    const url = typeof data.url === "string" ? data.url : "";
    const meta = data.meta && typeof data.meta === "object" ? { ...data.meta } : {};
    const title = firstNonEmpty(meta.title, meta.series, data.title, url) || "Untitled";
    const excerpt = typeof data.excerpt === "string" ? data.excerpt : "";
    normalized.push({ url, title, excerpt, meta });
  }
  return normalized;
}

export async function searchFullText(pagefind, query, options = {}) {
  const trimmed = typeof query === "string" ? query.trim() : "";
  if (!trimmed || !pagefind || typeof pagefind.search !== "function") {
    return [];
  }

  const opts = options && typeof options === "object" ? options : {};
  const rawLimit = opts.limit ?? 25;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 0;
  if (limit === 0) {
    return [];
  }

  const searchResponse = await pagefind.search(trimmed);
  const rawResults = Array.isArray(searchResponse?.results) ? searchResponse.results : [];
  return resolvePagefindBatch(rawResults, 0, limit);
}

/**
 * Render HTML markup for full-text search results.
 * Escapes all untrusted HTML while preserving `<mark>` and `</mark>` highlights
 * inside Pagefind excerpts.
 *
 * @param {Array<{ url?: string, title?: string, excerpt?: string, meta?: Record<string, unknown> }>} results
 * @param {string} [query=""]
 * @returns {string}
 */
export function renderFullTextResultsHtml(results, query = "") {
  const trimmedQuery = typeof query === "string" ? query.trim() : "";
  if (!Array.isArray(results) || results.length === 0) {
    if (!trimmedQuery) {
      return "";
    }
    return `<p class="fulltext-empty">No matching OSD pages found for &quot;${escapeHtml(trimmedQuery)}&quot;.</p>`;
  }

  const itemsHtml = results.map((result) => {
    const href = sanitizeHref(result?.url);
    const meta = result?.meta && typeof result.meta === "object" ? result.meta : {};
    const title = firstNonEmpty(result?.title, meta.title, meta.series, href) || "Untitled";
    const excerptHtml = sanitizeExcerptHtml(result?.excerpt);

    const badges = [];
    for (const key of ["series", "order", "state", "status"]) {
      const val = typeof meta[key] === "string" ? meta[key].trim() : "";
      if (val && !(key === "series" && val.toUpperCase() === title.toUpperCase())) {
        badges.push(`<span class="fulltext-result-badge">${escapeHtml(val)}</span>`);
      }
    }

    const metaHtml =
      badges.length > 0 ? `\n    <div class="fulltext-result-meta">${badges.join(" ")}</div>` : "";
    const excerptBlock = excerptHtml
      ? `\n    <p class="fulltext-result-excerpt">${excerptHtml}</p>`
      : "";

    return [
      `  <li class="fulltext-result-item">`,
      `    <a class="fulltext-result-link" href="${escapeHtml(href)}">${escapeHtml(title)}</a>${metaHtml}${excerptBlock}`,
      `  </li>`,
    ].join("\n");
  });

  return [`<ul class="fulltext-results-list">`, ...itemsHtml, `</ul>`].join("\n");
}

function queryChild(rootEl, selectors) {
  if (!rootEl || typeof rootEl.querySelector !== "function") {
    return null;
  }
  for (const selector of selectors) {
    const el = rootEl.querySelector(selector);
    if (el) {
      return el;
    }
  }
  return null;
}

/**
 * Initialize a full-text OSD search panel inside `rootEl`.
 * Wires input events with debouncing, unavailable-index messaging, and result rendering.
 *
 * @param {Element|null|undefined} rootEl
 * @param {{
 *   basePath?: string,
 *   pagefind?: object|null,
 *   loader?: () => Promise<object|null>,
 *   debounceMs?: number,
 *   limit?: number,
 *   unavailableMessage?: string,
 *   inputEl?: Element|null,
 *   statusEl?: Element|null,
 *   resultsEl?: Element|null,
 *   clearBtn?: Element|null,
 * }} [options]
 * @returns {Promise<object|null>}
 */
export async function initFullTextSearch(rootEl, options = {}) {
  if (!rootEl || typeof rootEl !== "object") {
    return null;
  }

  const opts = options && typeof options === "object" ? options : {};
  const basePath =
    typeof opts.basePath === "string" && opts.basePath.length > 0
      ? opts.basePath
      : DEFAULT_PAGEFIND_PATH;
  const debounceMs =
    Number.isFinite(opts.debounceMs) && opts.debounceMs >= 0 ? opts.debounceMs : 200;
  const limit = Number.isFinite(opts.limit) && opts.limit > 0 ? Math.floor(opts.limit) : 100;
  const onResultsChange =
    typeof opts.onResultsChange === "function" ? opts.onResultsChange : null;
  const unavailableMessage =
    typeof opts.unavailableMessage === "string" && opts.unavailableMessage.length > 0
      ? opts.unavailableMessage
      : DEFAULT_UNAVAILABLE_MESSAGE;

  let inputEl =
    opts.inputEl ??
    queryChild(rootEl, [
      "[data-fulltext-input]",
      "#fulltext-search-input",
      "input[type='search']",
      "input[type='text']",
      "input",
    ]);
  let statusEl =
    opts.statusEl ??
    queryChild(rootEl, [
      "[data-fulltext-status]",
      "#fulltext-search-status",
      ".fulltext-status",
      "[role='status']",
    ]);
  let resultsEl =
    opts.resultsEl ??
    queryChild(rootEl, [
      "[data-fulltext-results]",
      "#fulltext-search-results",
      ".fulltext-results",
    ]);
  let clearBtn =
    opts.clearBtn ??
    queryChild(rootEl, [
      "[data-fulltext-clear]",
      "#fulltext-search-clear",
      "button[type='reset']",
    ]);

  // If mounted on an empty container with innerHTML + querySelector support, scaffold default UI.
  if (!inputEl && !resultsEl && typeof rootEl.querySelector === "function") {
    rootEl.innerHTML = [
      `<div class="fulltext-controls">`,
      `  <input type="search" data-fulltext-input placeholder="Search full OSD text (horizons, remarks, setting)..." autocomplete="off">`,
      `  <button type="button" data-fulltext-clear>Clear</button>`,
      `</div>`,
      `<div class="fulltext-status" data-fulltext-status role="status" aria-live="polite"></div>`,
      `<div class="fulltext-results" data-fulltext-results></div>`,
    ].join("\n");
    inputEl = rootEl.querySelector("[data-fulltext-input]");
    statusEl = rootEl.querySelector("[data-fulltext-status]");
    resultsEl = rootEl.querySelector("[data-fulltext-results]");
    clearBtn = rootEl.querySelector("[data-fulltext-clear]");
  }

  let pfInstance = opts.pagefind !== undefined ? opts.pagefind : undefined;
  let loadPromise = null;
  let debounceTimer = null;
  let searchEpoch = 0;

  async function ensurePagefind() {
    if (pfInstance !== undefined) {
      return pfInstance;
    }
    if (!loadPromise) {
      const loader =
        typeof opts.loader === "function" ? opts.loader : () => loadPagefind(basePath);
      loadPromise = Promise.resolve()
        .then(() => loader())
        .then((pf) => {
          pfInstance = pf || null;
          return pfInstance;
        })
        .catch(() => {
          pfInstance = null;
          return null;
        });
    }
    return loadPromise;
  }

  function setStatus(text) {
    if (statusEl) {
      statusEl.textContent = text;
    }
  }

  function setResultsHtml(html) {
    if (resultsEl) {
      resultsEl.innerHTML = html;
    }
  }

  let pendingRawResults = [];
  let loadedResults = [];
  let activeQuery = "";

  function renderCurrentResults() {
    const total = pendingRawResults.length;
    const shown = loadedResults.length;
    const remaining = Math.max(0, total - shown);
    const noun = total === 1 ? "page" : "pages";
    if (remaining > 0) {
      setStatus(
        `Showing ${shown.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} matching OSD ${noun} for "${activeQuery}".`
      );
    } else {
      setStatus(`Found ${shown.toLocaleString("en-US")} matching OSD ${noun} for "${activeQuery}".`);
    }
    const listHtml = renderFullTextResultsHtml(loadedResults, activeQuery);
    const moreHtml =
      remaining > 0
        ? `\n<div class="fulltext-more-wrap"><button type="button" class="home-clear-btn fulltext-more-btn" data-fulltext-more>Show more results (${remaining.toLocaleString("en-US")} remaining)</button></div>`
        : "";
    setResultsHtml(`${listHtml}${moreHtml}`);
    if (onResultsChange) {
      const keys = new Set();
      for (const item of loadedResults) {
        const key = extractSeriesKeyFromUrl(item?.url);
        if (key) {
          keys.add(key);
        }
      }
      onResultsChange({ query: activeQuery, keys, total, loaded: shown });
    }
  }

  let loadingMore = false;

  async function loadMore() {
    const epoch = searchEpoch;
    if (loadingMore || loadedResults.length >= pendingRawResults.length) {
      return loadedResults;
    }
    loadingMore = true;
    try {
      const nextBatch = await resolvePagefindBatch(pendingRawResults, loadedResults.length, limit);
      if (epoch !== searchEpoch) {
        return [];
      }
      loadedResults = loadedResults.concat(nextBatch);
      renderCurrentResults();
      return loadedResults;
    } catch {
      if (epoch === searchEpoch) {
        setStatus("Failed to load additional full-text results.");
      }
      return loadedResults;
    } finally {
      if (epoch === searchEpoch) {
        loadingMore = false;
      }
    }
  }

  async function runSearch(rawQuery) {
    const epoch = ++searchEpoch;
    const query = typeof rawQuery === "string" ? rawQuery.trim() : "";
    loadingMore = false;
    pendingRawResults = [];
    loadedResults = [];
    activeQuery = query;

    const pf = await ensurePagefind();
    if (epoch !== searchEpoch) {
      return [];
    }

    if (!pf) {
      setStatus(unavailableMessage);
      setResultsHtml("");
      return [];
    }

    if (!query) {
      setStatus("Enter keywords to search full OSD descriptions.");
      setResultsHtml("");
      if (onResultsChange) {
        onResultsChange({ query: "", keys: null, total: 0, loaded: 0 });
      }
      return [];
    }

    setStatus(`Searching for "${query}"...`);
    try {
      const searchResponse = await pf.search(query);
      if (epoch !== searchEpoch) {
        return [];
      }
      const rawList = Array.isArray(searchResponse?.results) ? searchResponse.results : [];
      const firstBatch = await resolvePagefindBatch(rawList, 0, limit);
      if (epoch !== searchEpoch) {
        return [];
      }
      pendingRawResults = rawList;
      loadedResults = firstBatch;
      renderCurrentResults();
      return loadedResults;
    } catch {
      if (epoch !== searchEpoch) {
        return [];
      }
      setStatus("Full-text search failed.");
      setResultsHtml("");
      return [];
    }
  }

  function clear() {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    searchEpoch += 1;
    loadingMore = false;
    pendingRawResults = [];
    loadedResults = [];
    activeQuery = "";
    if (inputEl) {
      inputEl.value = "";
    }
    setResultsHtml("");
    if (onResultsChange) {
      onResultsChange({ query: "", keys: null, total: 0, loaded: 0 });
    }
    if (pfInstance === null) {
      setStatus(unavailableMessage);
    } else {
      setStatus("Enter keywords to search full OSD descriptions.");
    }
  }

  const onResultsClick = (event) => {
    const target = event?.target;
    const btn =
      typeof target?.closest === "function" ? target.closest("[data-fulltext-more]") : null;
    if (btn) {
      void loadMore();
    }
  };
  if (resultsEl && typeof resultsEl.addEventListener === "function") {
    resultsEl.addEventListener("click", onResultsClick);
  }

  const onInput = () => {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    const query = inputEl ? inputEl.value : "";
    if (!query || !query.trim()) {
      void runSearch("");
      return;
    }
    if (debounceMs === 0) {
      void runSearch(query);
      return;
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void runSearch(query);
    }, debounceMs);
  };

  const onClear = () => {
    clear();
  };

  if (inputEl && typeof inputEl.addEventListener === "function") {
    inputEl.addEventListener("input", onInput);
  }
  if (clearBtn && typeof clearBtn.addEventListener === "function") {
    clearBtn.addEventListener("click", onClear);
  }

  const pf = await ensurePagefind();
  if (!pf) {
    setStatus(unavailableMessage);
  } else if (inputEl && typeof inputEl.value === "string" && inputEl.value.trim()) {
    await runSearch(inputEl.value);
  } else {
    setStatus("Full-text OSD search ready.");
  }

  return {
    runSearch,
    loadMore,
    clear,
    getPagefind: () => pfInstance ?? null,
    destroy() {
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      if (inputEl && typeof inputEl.removeEventListener === "function") {
        inputEl.removeEventListener("input", onInput);
      }
      if (clearBtn && typeof clearBtn.removeEventListener === "function") {
        clearBtn.removeEventListener("click", onClear);
      }
      if (resultsEl && typeof resultsEl.removeEventListener === "function") {
        resultsEl.removeEventListener("click", onResultsClick);
      }
    },
  };
}
