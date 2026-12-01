import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  FILTER_STORAGE_KEY,
  serializeFilterParams,
  parseFilterParams,
  loadFilterState,
  saveFilterState,
  clearFilterState,
} from "../src/client/filter-state.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILTER_STATE_PATH = path.resolve(__dirname, "../src/client/filter-state.js");

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    _map: map,
  };
}

function createMockHistory(location) {
  const calls = [];
  return {
    state: { page: 1 },
    replaceState(state, title, url) {
      calls.push({ state, title, url });
      if (location && typeof url === "string") {
        const hashIdx = url.indexOf("#");
        const beforeHash = hashIdx >= 0 ? url.slice(0, hashIdx) : url;
        const hash = hashIdx >= 0 ? url.slice(hashIdx) : "";
        const qIdx = beforeHash.indexOf("?");
        const pathname = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
        const search = qIdx >= 0 ? beforeHash.slice(qIdx) : "";
        location.pathname = pathname;
        location.search = search;
        location.hash = hash;
      }
    },
    calls,
  };
}

test("src/client/filter-state.js contains zero Node-only imports", async () => {
  const src = await fs.promises.readFile(FILTER_STATE_PATH, "utf8");

  assert.doesNotMatch(src, /from\s+["']node:/);
  assert.doesNotMatch(src, /require\s*\(/);
  assert.doesNotMatch(src, /\bprocess\b/);
  assert.doesNotMatch(src, /\bBuffer\b/);
  assert.equal(FILTER_STORAGE_KEY, "ssv.homeFilters.v1");
});

test("serializeFilterParams encodes active query, benchmark, and facets while omitting defaults", () => {
  const emptyParams = serializeFilterParams({});
  assert.equal(emptyParams.toString(), "");

  const whitespaceParams = serializeFilterParams({
    query: "   ",
    benchmark: false,
    facets: { order: "", state: "  ", reaction: null, tempcl: undefined },
  });
  assert.equal(whitespaceParams.toString(), "");

  const fullParams = serializeFilterParams({
    query: "  MT. AIRY ",
    benchmark: true,
    facets: {
      order: "Inceptisols",
      state: "MD",
      partsize: "",
    },
  });
  assert.equal(fullParams.get("q"), "MT. AIRY");
  assert.equal(fullParams.get("benchmark"), "1");
  assert.equal(fullParams.get("order"), "Inceptisols");
  assert.equal(fullParams.get("state"), "MD");
  assert.equal(fullParams.has("partsize"), false);

  const facetBenchmarkParams = serializeFilterParams({
    query: "",
    facets: { benchmark: true, status: "Established" },
  });
  assert.equal(facetBenchmarkParams.get("benchmark"), "1");
  assert.equal(facetBenchmarkParams.get("status"), "Established");
  assert.equal(facetBenchmarkParams.has("q"), false);
});

test("parseFilterParams parses search strings, validates facet names, and computes hasParams", () => {
  const empty = parseFilterParams("", ["order", "state"]);
  assert.deepEqual(empty, {
    query: "",
    facets: {},
    benchmark: false,
    hasParams: false,
  });

  const unknownOnly = parseFilterParams("?utm_source=docs&foo=bar&q=  &order=", [
    "order",
    "state",
  ]);
  assert.deepEqual(unknownOnly, {
    query: "",
    facets: {},
    benchmark: false,
    hasParams: false,
  });

  const parsed = parseFilterParams(
    "?q=AMADOR&benchmark=1&order=Inceptisols&state=CA&ignored=xyz",
    ["order", "state"]
  );
  assert.deepEqual(parsed, {
    query: "AMADOR",
    facets: { order: "Inceptisols", state: "CA" },
    benchmark: true,
    hasParams: true,
  });

  const noLeadingQuestionMark = parseFilterParams("benchmark=true&status=Established");
  assert.deepEqual(noLeadingQuestionMark, {
    query: "",
    facets: { status: "Established" },
    benchmark: true,
    hasParams: true,
  });
});

test("loadFilterState prefers URL params over storage and falls back cleanly", () => {
  const storage = createMemoryStorage({
    [FILTER_STORAGE_KEY]: JSON.stringify({
      query: "STORED",
      facets: { state: "IA", bogus: "skip" },
      benchmark: false,
    }),
  });

  const fromUrl = loadFilterState({
    search: "?q=URL_SERIES&benchmark=1&order=Mollisols",
    storage,
    validFacetNames: ["order", "state"],
  });
  assert.deepEqual(fromUrl, {
    query: "URL_SERIES",
    facets: { order: "Mollisols" },
    benchmark: true,
  });

  const fromStorage = loadFilterState({
    search: "?utm_campaign=fall",
    storage,
    validFacetNames: ["order", "state"],
  });
  assert.deepEqual(fromStorage, {
    query: "STORED",
    facets: { state: "IA" },
    benchmark: false,
  });
});

test("loadFilterState handles missing, corrupt, non-object, or throwing storage gracefully", () => {
  const corruptStorage = createMemoryStorage({
    [FILTER_STORAGE_KEY]: "{not valid json",
  });
  assert.deepEqual(loadFilterState({ search: "", storage: corruptStorage }), {
    query: "",
    facets: {},
    benchmark: false,
  });

  const arrayStorage = createMemoryStorage({
    [FILTER_STORAGE_KEY]: JSON.stringify(["bad", "shape"]),
  });
  assert.deepEqual(loadFilterState({ search: "", storage: arrayStorage }), {
    query: "",
    facets: {},
    benchmark: false,
  });

  const throwingStorage = {
    getItem() {
      throw new Error("SecurityError: storage blocked");
    },
  };
  assert.deepEqual(loadFilterState({ search: "", storage: throwingStorage }), {
    query: "",
    facets: {},
    benchmark: false,
  });

  assert.deepEqual(loadFilterState({ search: "", storage: null }), {
    query: "",
    facets: {},
    benchmark: false,
  });
});

test("saveFilterState persists storage, updates history URL preserving pathname/hash/other params, and removes key when empty", () => {
  const storage = createMemoryStorage();
  const location = {
    pathname: "/soil-series-viewer/index.html",
    search: "?utm=1&order=Alfisols",
    hash: "#results",
  };
  const history = createMockHistory(location);

  saveFilterState(
    {
      query: "AMADOR",
      facets: { state: "CA" },
      benchmark: true,
    },
    { storage, history, location }
  );

  assert.deepEqual(JSON.parse(storage.getItem(FILTER_STORAGE_KEY)), {
    query: "AMADOR",
    facets: { state: "CA" },
    benchmark: true,
  });
  assert.equal(history.calls.length, 1);
  assert.deepEqual(history.calls[0].state, { page: 1 });
  assert.equal(
    history.calls[0].url,
    "/soil-series-viewer/index.html?utm=1&q=AMADOR&benchmark=1&state=CA#results"
  );

  saveFilterState({ query: "", facets: {}, benchmark: false }, { storage, history, location });

  assert.equal(storage.getItem(FILTER_STORAGE_KEY), null);
  assert.equal(history.calls.length, 2);
  assert.equal(history.calls[1].url, "/soil-series-viewer/index.html?utm=1#results");
});

test("clearFilterState removes storage key and strips filter query params while preserving hash and pathname", () => {
  const storage = createMemoryStorage({
    [FILTER_STORAGE_KEY]: JSON.stringify({
      query: "AMADOR",
      facets: { state: "CA" },
      benchmark: true,
    }),
  });
  const location = {
    pathname: "/index.html",
    search: "?keep=yes&q=AMADOR&benchmark=1&state=CA",
    hash: "#gallery",
  };
  const history = createMockHistory(location);

  clearFilterState({ storage, history, location });

  assert.equal(storage.getItem(FILTER_STORAGE_KEY), null);
  assert.equal(history.calls.length, 1);
  assert.equal(history.calls[0].url, "/index.html?keep=yes#gallery");

  // Also ensure no trailing '?' when no unrelated params remain
  location.search = "?q=AMADOR&order=Mollisols";
  clearFilterState({ storage, history, location });
  assert.equal(history.calls[1].url, "/index.html#gallery");
});

test("saveFilterState and clearFilterState handle missing or throwing storage and history", () => {
  const throwingStorage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("QuotaExceededError");
    },
    removeItem() {
      throw new Error("blocked");
    },
  };
  const throwingHistory = {
    get state() {
      throw new Error("blocked");
    },
    replaceState() {
      throw new Error("SecurityError");
    },
  };
  const location = { pathname: "/", search: "?q=AMADOR", hash: "" };

  assert.doesNotThrow(() => {
    saveFilterState(
      { query: "AMADOR", facets: { state: "CA" }, benchmark: true },
      { storage: throwingStorage, history: throwingHistory, location }
    );
    saveFilterState(
      { query: "", facets: {}, benchmark: false },
      { storage: throwingStorage, history: throwingHistory, location }
    );
    clearFilterState({ storage: throwingStorage, history: throwingHistory, location });
    saveFilterState({ query: "X" }, { storage: null, history: null, location: null });
    clearFilterState({ storage: null, history: null, location: null });
  });
});
