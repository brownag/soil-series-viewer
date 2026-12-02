# Orchestration 6 Execution Plan (`planning/EXECUTION_PLAN_6.md`)

## Goal & Scope

- **Goal:** Enhance home-page filtering (`G28`, `G29`, `G30`) so users can filter by actual MLRA codes alongside Regional Office (renamed from "MLRA Office"), keep their filter selections across reloads and navigation without re-entering them, and always see clearly which filters are active and why conditional counts reflect active filters.
- **In scope:**
  - **G28:** Rename `mlraoffice` facet label from `MLRA Office` to `Regional Office`; add an active-filter chip bar with per-filter removal and "Clear all"; highlight active filter controls; clarify filtered vs. total result counts and conditional facet counts.
  - **G29:** Persist and restore filter state (`query`, `facets`, `benchmark`) via URL query parameters + `localStorage` fallback (URL params take precedence for shareable/bookmarkable links; `localStorage` restores last filters on bare home URL; "Clear all" resets both).
  - **G30:** Extract multi-valued MLRA codes from SKB `DISTRIBUTION AND EXTENT` text at build time into `data/search-index.json` (`m: string[]`, `facets.mlra`), add multi-valued facet matching/counting in `src/client/search-engine.js`, and expose the `MLRA` `<select>` on the home page.
- **Out of scope:**
  - Fetching NASIS child tables (`Soil Series MLRAs Using`, `Soil Series States Using`) into `OSDRegistry/SC/` (extractor is isolated so a future SC child table can swap/supplement cleanly).
  - SSURGO extent/MLRA aggregation (`G21`–`G25`), legacy URL redirects (`G15`), and fixing pre-existing sibling-repo baseline test drift (`test/profile-sketch.test.js` / corpus count).
- **Verbatim user constraints:**
  - "we want to have MLRA as a filter similar to the 'mlra office' which is actually regional office"
  - "make it so folks do not have to re-do their filters all the time"
  - "it is also a bit unclear at times when a filter is active, so the counts can be not as expected (since they are conditional on active filters)"

## Decision Log

- **2026-12-01 (D1 — G29 Persistence):** Use URL query params + `localStorage` fallback. URL query params take precedence when present (shareable/bookmarkable, survives back-navigation); `localStorage` restores the last filter set on a bare home URL; "Clear all" resets both URL and `localStorage`.
- **2026-12-01 (D2 — G30 MLRA Source):** Parse MLRA codes from SKB `DISTRIBUTION AND EXTENT` at build time via a dedicated `src/index/mlra-extract.js` module into a multi-valued `mlra` facet (`m: string[]`). Isolating extraction keeps it trivial to swap/supplement if `Soil Series MLRAs Using` is added to `OSDRegistry/SC/` later.
- **2026-12-01 (D3 — Execution & Tracking):** Track `planning/EXECUTION_PLAN_6.md`, `PROMPT_TEMPLATE_6.md`, and `STATE_6.md` in git (separate `docs(planning):` commit). Run `flash` workers, escalate to `hydrogen` (pro), max 2–3 concurrent workers per wave.

## Recon & Hazard Notes

- **Target file sizes:** `src/index/search-index.js` (131 L), `src/client/search-engine.js` (295 L), `src/client/home-app.js` (557 L), `src/render/home-page.js` (192 L), `src/styles/home.css` (443 L), `src/cli/build.js` (574 L).
- **Browser invariant:** Files under `src/client/` must contain **zero** `node:*` imports.
- **Asset bundling:** Any new browser module in `src/client/` (here `filter-state.js`) must be added to `CLIENT_ASSET_FILES` in `src/cli/build.js` so it is copied to `dist/assets/` and hashed into the service worker `CACHE_VERSION`.
- **Pre-existing baseline failures on `main` (do not block on these):**
  1. Hardcoded corpus count assertion (`26573` vs `26668`) due to local sibling-repo updates.
  2. `test/profile-sketch.test.js:184` (`expected /class="annotation-leader"/`) due to local upstream `SoilProfiles.js` changes.
  Run targeted `node --test <file>` commands per task for clean green verification.

## Wave & Dependency Table

| Wave | Task | Goal | Depends On | Files in Scope (Disjoint per Wave) |
|---|---|---|---|---|
| 1 | `6.1.1` | G30 (MLRA extractor + search index) | — | `src/index/mlra-extract.js`, `src/index/search-index.js`, `test/mlra-extract.test.js`, `test/index-generators.test.js` |
| 1 | `6.1.2` | G30 (Multi-valued facet engine) | — | `src/client/search-engine.js`, `test/search-engine.test.js` |
| 1 | `6.1.3` | G29 (Filter state persistence helper) | — | `src/client/filter-state.js`, `test/filter-state.test.js` |
| 2 | `6.2.1` | G28 + G30 (Home page HTML & CSS) | `6.1.1` | `src/render/home-page.js`, `src/styles/home.css`, `test/home-page.test.js` |
| 2 | `6.2.2` | G28 + G29 + G30 (Wire `home-app.js` & `build.js`) | `6.1.2`, `6.1.3` | `src/client/home-app.js`, `src/cli/build.js`, `test/home-app.test.js`, `test/build-cli.test.js` |

---

## Task Specs

### Task 6.1.1 — MLRA Extractor & Search Index (`G30`)
- **ID:** `6.1.1`
- **Repo:** `soil-series-viewer`
- **Files in scope:** `src/index/mlra-extract.js` (new), `src/index/search-index.js`, `test/mlra-extract.test.js` (new), `test/index-generators.test.js`
- **Depends on:** None
- **Spec:**
  1. Create `src/index/mlra-extract.js` exporting `extractMlrasFromText(text)` and `extractMlras(record)`.
     - Parse MLRA identifiers from `record.skb?.["DISTRIBUTION AND EXTENT"]?.content` (e.g., `MLRA 18`, `MLRAs 15, 18, and 22A`, `MLRA 102B and 103`, `MLRAs 14, 15, 17, 18`).
     - Normalize codes to uppercase trimmed strings matching `/^\d{1,3}[A-Z]?$/` (e.g., `"18"`, `"22A"`), deduplicated and sorted naturally (numeric prefix then letter suffix).
     - Return `[]` when missing or no MLRA codes match.
  2. Update `src/index/search-index.js`:
     - Add `["mlra", "m"]` to `FACET_FIELDS`.
     - Populate `m: extractMlras(record)` on each item.
     - When accumulating `facetSets`, handle array values (`Array.isArray(value)`) by adding each element to `facetSets[facetName]`.
     - Sort `facets.mlra` naturally (numeric prefix then letter suffix) or standard locale sort (document choice and test it).
- **Constraints:** Do not modify `src/client/*` or `src/render/*`.
- **Grep anchors:** `FACET_FIELDS`, `buildSearchIndex`, `facetSets` in `src/index/search-index.js`.
- **Acceptance & test command:** `node --test test/mlra-extract.test.js test/index-generators.test.js` passes with unit tests covering single MLRA, multiple MLRAs (`and`, commas, semicolons, letter suffixes like `22A`), missing section, and `buildSearchIndex` output.

### Task 6.1.2 — Multi-Valued Facet Support in Search Engine (`G30`)
- **ID:** `6.1.2`
- **Repo:** `soil-series-viewer`
- **Files in scope:** `src/client/search-engine.js`, `test/search-engine.test.js`
- **Depends on:** None
- **Spec:**
  1. Add `mlra: "m"` to `FACET_KEY_MAP` in `src/client/search-engine.js`.
  2. Update facet matching in `matchesFacets` / `filterItems`: if `Array.isArray(item[itemKey])`, match when `item[itemKey].includes(filterValue)`.
  3. Update `computeFacetCounts`: if `Array.isArray(item[itemKey])`, increment the count for each unique value in the array.
- **Constraints:** Zero `node:*` imports in `src/client/search-engine.js`. Do not touch `src/index/*` or `src/client/home-app.js`.
- **Grep anchors:** `FACET_KEY_MAP`, `computeFacetCounts`, `filterItems` in `src/client/search-engine.js`.
- **Acceptance & test command:** `node --test test/search-engine.test.js` passes with tests verifying multi-valued `mlra` filtering, combined `mlra` + `mlraoffice` filtering, and accurate multi-valued facet counts.

### Task 6.1.3 — Filter State Persistence Helper (`G29`)
- **ID:** `6.1.3`
- **Repo:** `soil-series-viewer`
- **Files in scope:** `src/client/filter-state.js` (new), `test/filter-state.test.js` (new)
- **Depends on:** None
- **Spec:**
  1. Create `src/client/filter-state.js` (zero `node:*` imports) exporting:
     - `FILTER_STORAGE_KEY` (e.g., `"ssv.homeFilters.v1"`)
     - `serializeFilterParams(state)` -> `URLSearchParams` (encodes non-empty `q`, `benchmark=1`, and each active facet key=value; omits empty/default values).
     - `parseFilterParams(search, validFacetNames)` -> `{ query, facets, benchmark, hasParams }`.
     - `loadFilterState({ search, storage, validFacetNames })` -> returns URL-parsed state if `hasParams` is true; otherwise attempts `storage.getItem(FILTER_STORAGE_KEY)` JSON parse (wrapped in `try/catch`); otherwise returns empty default state.
     - `saveFilterState(state, { storage, history, location })` -> updates `localStorage` (removing key if state is empty, wrapped in `try/catch`) and calls `history.replaceState` with updated query string (preserving hash and pathname).
     - `clearFilterState({ storage, history, location })` -> removes `FILTER_STORAGE_KEY` from `storage` and strips filter query params via `history.replaceState`.
- **Constraints:** Zero `node:*` imports. Must gracefully handle missing/throwing `storage` or `history` (e.g., private browsing or Node test env).
- **Grep anchors:** None (new module).
- **Acceptance & test command:** `node --test test/filter-state.test.js` passes with tests for URL precedence over `localStorage`, `localStorage` fallback on bare URL, corrupt/throwing storage resilience, and `clearFilterState`.

### Task 6.2.1 — Home Page Markup & CSS (`G28` + `G30`)
- **ID:** `6.2.1`
- **Repo:** `soil-series-viewer`
- **Files in scope:** `src/render/home-page.js`, `src/styles/home.css`, `test/home-page.test.js`
- **Depends on:** `6.1.1`
- **Spec:**
  1. In `src/render/home-page.js`:
     - Rename `{ name: "mlraoffice", label: "MLRA Office", primary: false }` to `{ name: "mlraoffice", label: "Regional Office", primary: false }`.
     - Add `{ name: "mlra", label: "MLRA", primary: false }` to `FACET_FIELDS`.
     - Add an active-filter bar container `<div id="active-filters" class="active-filters" aria-live="polite" hidden></div>` between the filter controls and the result status/gallery.
  2. In `src/styles/home.css`:
     - Style `.active-filters` (flex wrap bar), `.filter-chip` (pill badge with label + value), `.filter-chip-remove` (accessible `×` button), and `.active-filters-clear` button.
     - Style `.facet-select.is-active` and `.benchmark-toggle.is-active` so active filter controls are visually distinct.
  3. Update `test/home-page.test.js` to assert 13 facet selects (including `mlra` and `Regional Office` label) and `#active-filters` container.
- **Constraints:** Do not touch `src/client/home-app.js` or `src/cli/build.js`.
- **Grep anchors:** `FACET_FIELDS`, `renderFacetSelectGroup`, `renderHomePage` in `src/render/home-page.js`.
- **Acceptance & test command:** `node --test test/home-page.test.js` passes.

### Task 6.2.2 — Wire Active Filters, Conditional Counts, Persistence & MLRA in `home-app.js` & `build.js` (`G28` + `G29` + `G30`)
- **ID:** `6.2.2`
- **Repo:** `soil-series-viewer`
- **Files in scope:** `src/client/home-app.js`, `src/cli/build.js`, `test/home-app.test.js`, `test/build-cli.test.js`
- **Depends on:** `6.1.2`, `6.1.3`
- **Spec:**
  1. In `src/cli/build.js`, add `"filter-state.js"` to `CLIENT_ASSET_FILES` (in sorted order).
  2. In `src/client/home-app.js`:
     - Import `loadFilterState`, `saveFilterState`, `clearFilterState` from `./filter-state.js`.
     - On `initHomeApp()`, restore initial filter state via `loadFilterState()` (using `window.location.search`, `window.localStorage`, and the `<select data-facet>` names) and sync DOM inputs before the first render.
     - On any query/facet/benchmark change, call `saveFilterState()`.
     - Render active-filter chips into `#active-filters` (one chip per active query, facet, or benchmark toggle, using the human-readable `<label>` text, with a remove button that clears just that filter) plus a "Clear all" button when ≥1 filter is active; hide `#active-filters` when no filters are active.
     - Toggle `.is-active` on each `<select>` / benchmark toggle when its filter is active.
     - Clarify result-count status text when filters are active (e.g., `Showing X of Y series (N active filter(s) — facet counts reflect active filters)`).
     - Ensure the existing "Clear filters" button also calls `clearFilterState()`.
  3. Update `test/home-app.test.js` and `test/build-cli.test.js` to cover state restoration, chip rendering & single-chip removal, active-filter count copy, and `CLIENT_ASSET_FILES` inclusion.
- **Constraints:** Zero `node:*` imports in `src/client/home-app.js`. Do not touch `src/render/home-page.js` or `src/styles/home.css`.
- **Grep anchors:** `CLIENT_ASSET_FILES` in `src/cli/build.js`; `initHomeApp`, `applyFilters`, `clearBtn` in `src/client/home-app.js`.
- **Acceptance & test command:** `node --test test/home-app.test.js test/build-cli.test.js` passes.
