import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { FILTER_STORAGE_KEY } from "../src/client/filter-state.js";
import { initHomeApp } from "../src/client/home-app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HOME_APP_PATH = path.resolve(__dirname, "../src/client/home-app.js");

const FACET_DEFS = [
  ["status", "Series Status"],
  ["order", "Taxonomic Order"],
  ["suborder", "Suborder"],
  ["grtgroup", "Great Group"],
  ["subgrp", "Subgroup"],
  ["state", "State / Area"],
  ["partsize", "Particle Size"],
  ["minalogy", "Mineralogy"],
  ["ceactcl", "CEC Activity Class"],
  ["reaction", "Reaction Class"],
  ["tempcl", "Temperature Class"],
  ["mlraoffice", "Regional Office"],
  ["mlra", "MLRA"],
];

class MockClassList {
  constructor() {
    this._classes = new Set();
  }

  add(...tokens) {
    for (const token of tokens) {
      if (token) {
        this._classes.add(token);
      }
    }
  }

  remove(...tokens) {
    for (const token of tokens) {
      this._classes.delete(token);
    }
  }

  toggle(token, force) {
    if (force === undefined) {
      if (this._classes.has(token)) {
        this._classes.delete(token);
        return false;
      }
      this._classes.add(token);
      return true;
    }
    if (force) {
      this._classes.add(token);
      return true;
    }
    this._classes.delete(token);
    return false;
  }

  contains(token) {
    return this._classes.has(token);
  }
}

class MockElement {
  constructor(tagName, id = "") {
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this.children = [];
    this.parentElement = null;
    this.attributes = {};
    this.listeners = new Map();
    this.classList = new MockClassList();
    this._value = "";
    this.checked = false;
    this.hidden = false;
    this.type = "";
    this.name = "";
    this.textContent = "";
    this._innerHTML = "";
  }

  set className(val) {
    this.classList = new MockClassList();
    for (const part of String(val ?? "").split(/\s+/)) {
      if (part) {
        this.classList.add(part);
      }
    }
  }

  get className() {
    return Array.from(this.classList._classes).join(" ");
  }

  set value(val) {
    const str = String(val ?? "");
    if (this.tagName === "SELECT") {
      const hasOpt = this.children.some((opt) => opt.value === str);
      this._value = hasOpt ? str : "";
      return;
    }
    this._value = str;
  }

  get value() {
    return this._value;
  }

  get options() {
    return this.tagName === "SELECT" ? this.children : [];
  }

  setAttribute(name, val) {
    this.attributes[name] = String(val);
  }

  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attributes, name)
      ? this.attributes[name]
      : null;
  }

  appendChild(child) {
    if (child.tagName === "#FRAGMENT") {
      for (const item of child.children) {
        item.parentElement = this;
        this.children.push(item);
      }
      child.children = [];
    } else {
      child.parentElement = this;
      this.children.push(child);
    }
    return child;
  }

  addEventListener(type, fn) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }
    this.listeners.get(type).push(fn);
  }

  dispatch(type) {
    for (const fn of this.listeners.get(type) || []) {
      fn({ target: this });
    }
  }

  closest(selector) {
    if (selector.startsWith(".")) {
      const cls = selector.slice(1);
      let cur = this;
      while (cur) {
        if (cur.classList.contains(cls)) {
          return cur;
        }
        cur = cur.parentElement;
      }
    }
    return null;
  }

  set innerHTML(html) {
    this._innerHTML = String(html);
    if (html === "") {
      this.children = [];
      return;
    }
    const keyMatch = this._innerHTML.match(/data-series-key="([^"]*)"/);
    if (keyMatch) {
      this.firstElementChild = new MockElement("article");
      this.firstElementChild.setAttribute("data-series-key", keyMatch[1]);
      this.firstElementChild._innerHTML = this._innerHTML;
      const sketchEl = new MockElement("a");
      this.firstElementChild.querySelector = (sel) =>
        sel === ".series-card-sketch" ? sketchEl : null;
      this.firstElementChild.sketchEl = sketchEl;
    }
  }

  get innerHTML() {
    return this._innerHTML;
  }
}

function createFullMockDom() {
  const elements = new Map();
  const labelsByFor = new Map();

  for (const id of [
    "series-search",
    "home-status",
    "home-clear-btn",
    "active-filters",
    "gallery-grid",
    "home-empty-state",
    "gallery-more-wrap",
    "gallery-load-more",
    "gallery-sentinel",
  ]) {
    const tag = id === "series-search" ? "input" : "div";
    elements.set(id, new MockElement(tag, id));
  }

  const searchLabel = new MockElement("label");
  searchLabel.textContent = "Series Name:";
  labelsByFor.set("series-search", searchLabel);

  const selectElements = [];
  for (const [name, labelText] of FACET_DEFS) {
    const id = `facet-${name}`;
    const selectEl = new MockElement("select", id);
    selectEl.className = "facet-select";
    selectEl.name = name;
    selectEl.setAttribute("data-facet", name);
    const defaultOpt = new MockElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = "All";
    selectEl.appendChild(defaultOpt);
    elements.set(id, selectEl);
    selectElements.push(selectEl);

    const labelEl = new MockElement("label");
    labelEl.textContent = labelText;
    labelsByFor.set(id, labelEl);
  }

  const benchmarkWrap = new MockElement("div");
  benchmarkWrap.className = "facet-checkbox-row benchmark-toggle";
  const benchmarkEl = new MockElement("input", "facet-benchmark");
  benchmarkEl.type = "checkbox";
  benchmarkEl.name = "benchmark";
  benchmarkEl.setAttribute("data-facet", "benchmark");
  benchmarkWrap.appendChild(benchmarkEl);
  elements.set("facet-benchmark", benchmarkEl);

  const benchmarkLabel = new MockElement("label");
  benchmarkLabel.textContent = "Benchmark series only";
  labelsByFor.set("facet-benchmark", benchmarkLabel);

  const doc = {
    getElementById(id) {
      return elements.get(id) || null;
    },
    querySelector(selector) {
      const match = selector.match(/^label\[for="([^"]+)"\]$/);
      if (match) {
        return labelsByFor.get(match[1]) || null;
      }
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "select[data-facet]") {
        return selectElements;
      }
      return [];
    },
    createElement(tag) {
      return new MockElement(tag);
    },
    createDocumentFragment() {
      return new MockElement("#FRAGMENT");
    },
  };

  return { doc, elements, benchmarkWrap };
}

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, val) {
      map.set(key, String(val));
    },
    removeItem(key) {
      map.delete(key);
    },
    snapshot() {
      return Object.fromEntries(map.entries());
    },
  };
}

function createMockHistoryAndLocation(initialHref = "/index.html") {
  const parsed = new URL(initialHref, "https://example.test");
  const location = {
    pathname: parsed.pathname,
    search: parsed.search,
    hash: parsed.hash,
  };
  const calls = [];
  const history = {
    state: null,
    replaceState(state, _title, nextUrl) {
      calls.push(nextUrl);
      const updated = new URL(nextUrl, "https://example.test");
      location.pathname = updated.pathname;
      location.search = updated.search;
      location.hash = updated.hash;
    },
  };
  return { location, history, calls };
}

const SAMPLE_ITEMS = [
  {
    k: "ANTIGO",
    n: "ANTIGO",
    l: "A",
    s: "Established",
    o: "Alfisols",
    st: "WI",
    mo: "Region 10",
    m: ["90A", "90B"],
    bm: true,
  },
  {
    k: "AMADOR",
    n: "AMADOR",
    l: "A",
    s: "Established",
    o: "Inceptisols",
    st: "CA",
    mo: "Region 2",
    m: ["18"],
    bm: false,
  },
  {
    k: "AUBURN",
    n: "AUBURN",
    l: "A",
    s: "Established",
    o: "Alfisols",
    st: "CA",
    mo: "Region 2",
    m: ["18", "22A"],
    bm: true,
  },
  {
    k: "MUSCATUNE",
    n: "MUSCATUNE",
    l: "M",
    s: "Established",
    o: "Mollisols",
    st: "IA",
    mo: "Region 10",
    m: ["108A"],
    bm: true,
  },
];

function createMockFetch() {
  return async (url) => {
    if (url === "./data/search-index.json") {
      return {
        ok: true,
        async json() {
          return {
            version: 1,
            total: SAMPLE_ITEMS.length,
            facets: {
              status: ["Established"],
              order: ["Alfisols", "Inceptisols", "Mollisols"],
              state: ["CA", "IA", "WI"],
              mlraoffice: ["Region 2", "Region 10"],
              mlra: ["18", "22A", "90A", "90B", "108A"],
            },
            items: SAMPLE_ITEMS,
          };
        },
      };
    }
    return { ok: false, status: 404 };
  };
}

test("src/client/home-app.js contains zero Node-only imports", async () => {
  const src = await fs.readFile(HOME_APP_PATH, "utf8");
  assert.doesNotMatch(src, /from\s+["']node:/);
  assert.doesNotMatch(src, /require\s*\(/);
  assert.doesNotMatch(src, /\bprocess\b/);
  assert.doesNotMatch(src, /\bBuffer\b/);
});

test("initHomeApp restores URL filter state over localStorage, renders chips, highlights active controls, and clarifies conditional counts", async () => {
  const { doc, elements, benchmarkWrap } = createFullMockDom();
  const storage = createMockStorage({
    [FILTER_STORAGE_KEY]: JSON.stringify({
      query: "MUSCATUNE",
      facets: { order: "Mollisols" },
      benchmark: false,
    }),
  });
  const { location, history } = createMockHistoryAndLocation(
    "/index.html?q=AU*&mlraoffice=Region+2&mlra=18&benchmark=1"
  );

  const controller = await initHomeApp(doc, {
    fetch: createMockFetch(),
    localStorage: storage,
    location,
    history,
  });

  // URL took precedence over localStorage and synced DOM inputs before/on initial render
  assert.equal(elements.get("series-search").value, "AU*");
  assert.equal(elements.get("facet-mlraoffice").value, "Region 2");
  assert.equal(elements.get("facet-mlra").value, "18");
  assert.equal(elements.get("facet-order").value, "");
  assert.equal(elements.get("facet-benchmark").checked, true);

  // Filtered to AUBURN only
  const grid = elements.get("gallery-grid");
  assert.equal(grid.children.length, 1);
  assert.equal(grid.children[0].getAttribute("data-series-key"), "AUBURN");

  // Status text explains active filters and conditional counts
  assert.equal(
    elements.get("home-status").textContent,
    "Showing 1 of 4 series (4 active filters — facet counts reflect active filters)"
  );

  // Conditional facet counts reflect AUBURN only
  const orderOpts = elements
    .get("facet-order")
    .children.map((opt) => ({ value: opt.value, text: opt.textContent }));
  assert.deepEqual(orderOpts, [
    { value: "", text: "All" },
    { value: "Alfisols", text: "Alfisols (1)" },
    { value: "Inceptisols", text: "Inceptisols (0)" },
    { value: "Mollisols", text: "Mollisols (0)" },
  ]);

  // .is-active toggled on active controls only
  assert.equal(elements.get("facet-mlraoffice").classList.contains("is-active"), true);
  assert.equal(elements.get("facet-mlra").classList.contains("is-active"), true);
  assert.equal(elements.get("facet-order").classList.contains("is-active"), false);
  assert.equal(benchmarkWrap.classList.contains("is-active"), true);

  // Active filter chips rendered using human-readable <label> text + Clear all button
  const activeBar = elements.get("active-filters");
  assert.equal(activeBar.hidden, false);
  const chips = activeBar.children.filter((el) => el.classList.contains("filter-chip"));
  assert.equal(chips.length, 4);
  const chipLabels = chips.map((chip) => chip.children[0].textContent);
  assert.deepEqual(chipLabels, [
    "Series Name: AU*",
    "Regional Office: Region 2",
    "MLRA: 18",
    "Benchmark series only",
  ]);
  const clearAllBtn = activeBar.children.find((el) =>
    el.classList.contains("active-filters-clear")
  );
  assert.ok(clearAllBtn);
  assert.equal(clearAllBtn.textContent, "Clear all");

  controller.destroy();
});

test("initHomeApp falls back to localStorage on bare URL and persists subsequent filter changes", async () => {
  const { doc, elements } = createFullMockDom();
  const storage = createMockStorage({
    [FILTER_STORAGE_KEY]: JSON.stringify({
      query: "",
      facets: { mlra: "18" },
      benchmark: false,
    }),
  });
  const { location, history } = createMockHistoryAndLocation("/index.html#results");

  const controller = await initHomeApp(doc, {
    fetch: createMockFetch(),
    localStorage: storage,
    location,
    history,
  });

  // Restored mlra=18 matches AMADOR and AUBURN
  assert.equal(elements.get("facet-mlra").value, "18");
  assert.equal(elements.get("gallery-grid").children.length, 2);
  assert.equal(
    elements.get("home-status").textContent,
    "Showing 2 of 4 series (1 active filter — facet counts reflect active filters)"
  );

  // User adds query filter -> saves to localStorage & history.replaceState preserving hash
  const searchInput = elements.get("series-search");
  searchInput.value = "AMA*";
  searchInput.dispatch("input");

  assert.equal(elements.get("gallery-grid").children.length, 1);
  assert.equal(
    elements.get("home-status").textContent,
    "Showing 1 of 4 series (2 active filters — facet counts reflect active filters)"
  );

  const saved = JSON.parse(storage.getItem(FILTER_STORAGE_KEY));
  assert.deepEqual(saved, {
    query: "AMA*",
    facets: { mlra: "18" },
    benchmark: false,
  });
  assert.equal(location.hash, "#results");
  const updatedParams = new URLSearchParams(location.search);
  assert.equal(updatedParams.get("q"), "AMA*");
  assert.equal(updatedParams.get("mlra"), "18");

  controller.destroy();
});

test("single-chip removal clears only that filter and Clear buttons reset storage and URL", async () => {
  const { doc, elements, benchmarkWrap } = createFullMockDom();
  const storage = createMockStorage();
  const { location, history } = createMockHistoryAndLocation(
    "/index.html?keep=1&mlra=18&benchmark=1#top"
  );

  const controller = await initHomeApp(doc, {
    fetch: createMockFetch(),
    localStorage: storage,
    location,
    history,
  });

  const activeBar = elements.get("active-filters");
  assert.equal(activeBar.hidden, false);
  assert.equal(elements.get("gallery-grid").children.length, 1); // AUBURN

  // Remove only the benchmark chip
  const benchmarkChip = activeBar.children.find(
    (el) => el.getAttribute("data-filter-key") === "benchmark"
  );
  assert.ok(benchmarkChip);
  const benchmarkRemoveBtn = benchmarkChip.children[1];
  benchmarkRemoveBtn.dispatch("click");

  // mlra=18 remains active -> AMADOR + AUBURN
  assert.equal(elements.get("facet-benchmark").checked, false);
  assert.equal(benchmarkWrap.classList.contains("is-active"), false);
  assert.equal(elements.get("facet-mlra").value, "18");
  assert.equal(elements.get("facet-mlra").classList.contains("is-active"), true);
  assert.equal(elements.get("gallery-grid").children.length, 2);
  assert.equal(
    elements.get("home-status").textContent,
    "Showing 2 of 4 series (1 active filter — facet counts reflect active filters)"
  );
  assert.deepEqual(JSON.parse(storage.getItem(FILTER_STORAGE_KEY)), {
    query: "",
    facets: { mlra: "18" },
    benchmark: false,
  });
  assert.equal(location.search, "?keep=1&mlra=18");
  assert.equal(location.hash, "#top");

  // Clear all via #home-clear-btn resets everything and calls clearFilterState()
  elements.get("home-clear-btn").dispatch("click");
  assert.equal(elements.get("facet-mlra").value, "");
  assert.equal(elements.get("facet-mlra").classList.contains("is-active"), false);
  assert.equal(activeBar.hidden, true);
  assert.equal(activeBar.children.length, 0);
  assert.equal(elements.get("gallery-grid").children.length, 4);
  assert.equal(elements.get("home-status").textContent, "Showing 4 series");
  assert.equal(storage.getItem(FILTER_STORAGE_KEY), null);
  assert.equal(location.search, "?keep=1");
  assert.equal(location.hash, "#top");

  controller.destroy();
});

test("Clear all button inside #active-filters clears all filters and persisted state", async () => {
  const { doc, elements } = createFullMockDom();
  const storage = createMockStorage();
  const { location, history } = createMockHistoryAndLocation("/index.html?q=ANTI*");

  const controller = await initHomeApp(doc, {
    fetch: createMockFetch(),
    localStorage: storage,
    location,
    history,
  });

  const activeBar = elements.get("active-filters");
  const clearAllBtn = activeBar.children.find((el) =>
    el.classList.contains("active-filters-clear")
  );
  assert.ok(clearAllBtn);

  clearAllBtn.dispatch("click");
  assert.equal(elements.get("series-search").value, "");
  assert.equal(activeBar.hidden, true);
  assert.equal(elements.get("home-status").textContent, "Showing 4 series");
  assert.equal(storage.getItem(FILTER_STORAGE_KEY), null);
  assert.equal(location.search, "");

  controller.destroy();
});
