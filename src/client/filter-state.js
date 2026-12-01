/**
 * Pure ESM filter-state persistence helper for soil-series-viewer.
 * Zero Node-only imports: runs natively in browsers and `node:test`.
 */

import { FACET_KEY_MAP } from "./search-engine.js";

export const FILTER_STORAGE_KEY = "ssv.homeFilters.v1";

const RESERVED_PARAM_KEYS = new Set(["q", "benchmark"]);
const DEFAULT_FACET_NAMES = Object.keys(FACET_KEY_MAP).filter(
  (name) => !RESERVED_PARAM_KEYS.has(name)
);

function buildFacetNameSet(validFacetNames) {
  if (validFacetNames === undefined || validFacetNames === null) {
    return new Set(DEFAULT_FACET_NAMES);
  }
  const source =
    typeof validFacetNames[Symbol.iterator] === "function" &&
    typeof validFacetNames !== "string"
      ? validFacetNames
      : typeof validFacetNames === "object"
        ? Object.keys(validFacetNames)
        : [];
  const names = new Set();
  for (const name of source) {
    if (typeof name === "string" && name.length > 0 && !RESERVED_PARAM_KEYS.has(name)) {
      names.add(name);
    }
  }
  return names;
}

function isTruthyBenchmark(value) {
  return value === true || value === "1" || value === "true";
}

function normalizeFilterState(state, validFacetSet = null) {
  const query = typeof state?.query === "string" ? state.query.trim() : "";
  const benchmark =
    state?.benchmark === true || isTruthyBenchmark(state?.facets?.benchmark);
  const facets = {};

  if (state?.facets && typeof state.facets === "object" && !Array.isArray(state.facets)) {
    for (const [key, value] of Object.entries(state.facets)) {
      if (RESERVED_PARAM_KEYS.has(key)) {
        continue;
      }
      if (validFacetSet && !validFacetSet.has(key)) {
        continue;
      }
      if (typeof value === "string" && value.trim().length > 0) {
        facets[key] = value;
      }
    }
  }

  return { query, facets, benchmark };
}

function isEmptyFilterState(state) {
  return (
    state.query.length === 0 &&
    !state.benchmark &&
    Object.keys(state.facets).length === 0
  );
}

function resolveOption(options, key) {
  if (options && Object.prototype.hasOwnProperty.call(options, key)) {
    return options[key];
  }
  try {
    return globalThis?.[key] ?? null;
  } catch {
    return null;
  }
}

function toSearchParams(search) {
  if (search instanceof URLSearchParams) {
    return new URLSearchParams(search);
  }
  if (typeof search === "string" && search.length > 0) {
    return new URLSearchParams(search);
  }
  return new URLSearchParams();
}

function replaceHistoryParams(nextFilterParams, options) {
  const historyObj = resolveOption(options, "history");
  const locationObj = resolveOption(options, "location");
  if (!locationObj || typeof historyObj?.replaceState !== "function") {
    return;
  }

  let currentParams;
  try {
    currentParams = toSearchParams(locationObj.search);
  } catch {
    currentParams = new URLSearchParams();
  }

  const keysToStrip = new Set([
    ...RESERVED_PARAM_KEYS,
    ...buildFacetNameSet(options?.validFacetNames),
  ]);
  for (const key of keysToStrip) {
    currentParams.delete(key);
  }

  if (nextFilterParams) {
    for (const [key, value] of nextFilterParams.entries()) {
      currentParams.set(key, value);
    }
  }

  const pathname = typeof locationObj.pathname === "string" ? locationObj.pathname : "";
  const hash = typeof locationObj.hash === "string" ? locationObj.hash : "";
  const searchStr = currentParams.toString();
  const nextUrl = `${pathname}${searchStr ? `?${searchStr}` : ""}${hash}`;

  let historyState = null;
  try {
    historyState = historyObj.state ?? null;
  } catch {
    historyState = null;
  }

  try {
    historyObj.replaceState(historyState, "", nextUrl);
  } catch {
    // Ignore history API errors in restricted environments.
  }
}

/**
 * Serialize active filter state into a `URLSearchParams` instance,
 * omitting empty or default values.
 *
 * @param {object} [state]
 * @returns {URLSearchParams}
 */
export function serializeFilterParams(state) {
  const normalized = normalizeFilterState(state, null);
  const params = new URLSearchParams();

  if (normalized.query.length > 0) {
    params.set("q", normalized.query);
  }
  if (normalized.benchmark) {
    params.set("benchmark", "1");
  }
  for (const [key, value] of Object.entries(normalized.facets)) {
    params.set(key, value);
  }

  return params;
}

/**
 * Parse filter parameters from a URL search string or `URLSearchParams`.
 *
 * @param {string|URLSearchParams} [search=""]
 * @param {Iterable<string>|Record<string, unknown>|null} [validFacetNames]
 * @returns {{ query: string, facets: Record<string, string>, benchmark: boolean, hasParams: boolean }}
 */
export function parseFilterParams(search = "", validFacetNames) {
  const validSet = buildFacetNameSet(validFacetNames);
  const params = toSearchParams(search);

  const rawQuery = params.get("q");
  const query = typeof rawQuery === "string" ? rawQuery.trim() : "";
  const rawBenchmark = params.get("benchmark");
  const benchmark = rawBenchmark === "1" || rawBenchmark === "true";

  const facets = {};
  let hasFacetParams = false;
  for (const [key, value] of params.entries()) {
    if (RESERVED_PARAM_KEYS.has(key)) {
      continue;
    }
    if (validSet.has(key) && typeof value === "string" && value.trim().length > 0) {
      facets[key] = value;
      hasFacetParams = true;
    }
  }

  return {
    query,
    facets,
    benchmark,
    hasParams: query.length > 0 || benchmark || hasFacetParams,
  };
}

/**
 * Load filter state from URL query params if present, otherwise from `storage`,
 * falling back to an empty default state.
 *
 * @param {object} [options]
 * @param {string|URLSearchParams} [options.search]
 * @param {Storage|null} [options.storage]
 * @param {Iterable<string>|Record<string, unknown>|null} [options.validFacetNames]
 * @returns {{ query: string, facets: Record<string, string>, benchmark: boolean }}
 */
export function loadFilterState(options = {}) {
  let searchValue;
  if (options && Object.prototype.hasOwnProperty.call(options, "search")) {
    searchValue = options.search;
  } else {
    const locationObj = resolveOption(options, "location");
    searchValue = typeof locationObj?.search === "string" ? locationObj.search : "";
  }

  const parsed = parseFilterParams(searchValue, options?.validFacetNames);
  if (parsed.hasParams) {
    return {
      query: parsed.query,
      facets: parsed.facets,
      benchmark: parsed.benchmark,
    };
  }

  const storageObj = resolveOption(options, "storage");
  if (typeof storageObj?.getItem === "function") {
    try {
      const raw = storageObj.getItem(FILTER_STORAGE_KEY);
      if (typeof raw === "string" && raw.length > 0) {
        const parsedJson = JSON.parse(raw);
        if (parsedJson && typeof parsedJson === "object" && !Array.isArray(parsedJson)) {
          const validSet = buildFacetNameSet(options?.validFacetNames);
          return normalizeFilterState(parsedJson, validSet);
        }
      }
    } catch {
      // Ignore storage read or JSON parse failures.
    }
  }

  return { query: "", facets: {}, benchmark: false };
}

/**
 * Persist filter state to `storage` (or remove the key when empty) and sync the
 * URL query string via `history.replaceState` while preserving pathname and hash.
 *
 * @param {object} state
 * @param {object} [options]
 * @param {Storage|null} [options.storage]
 * @param {History|null} [options.history]
 * @param {Location|null} [options.location]
 * @param {Iterable<string>|Record<string, unknown>|null} [options.validFacetNames]
 */
export function saveFilterState(state, options = {}) {
  const normalized = normalizeFilterState(state, null);
  const empty = isEmptyFilterState(normalized);
  const storageObj = resolveOption(options, "storage");

  if (storageObj) {
    try {
      if (empty) {
        if (typeof storageObj.removeItem === "function") {
          storageObj.removeItem(FILTER_STORAGE_KEY);
        }
      } else if (typeof storageObj.setItem === "function") {
        storageObj.setItem(FILTER_STORAGE_KEY, JSON.stringify(normalized));
      }
    } catch {
      // Ignore storage quota or private-browsing errors.
    }
  }

  replaceHistoryParams(empty ? null : serializeFilterParams(normalized), options);
}

/**
 * Remove persisted filter state from `storage` and strip filter query params
 * from the URL via `history.replaceState`.
 *
 * @param {object} [options]
 * @param {Storage|null} [options.storage]
 * @param {History|null} [options.history]
 * @param {Location|null} [options.location]
 * @param {Iterable<string>|Record<string, unknown>|null} [options.validFacetNames]
 */
export function clearFilterState(options = {}) {
  const storageObj = resolveOption(options, "storage");
  if (typeof storageObj?.removeItem === "function") {
    try {
      storageObj.removeItem(FILTER_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  replaceHistoryParams(null, options);
}
