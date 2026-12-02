# Execution Plan 9 (`planning/EXECUTION_PLAN_9.md`)

## Goal & Scope

- **Goal:** Add subgroup family-class grouping and filtering (`G54`) to the Taxonomy Explorer so high-cardinality subgroups (e.g., `Typic Haploxerolls`, 32 families) can be grouped or filtered by temperature class, particle size, mineralogy, reaction, and CEC activity; and add a client-side standalone Profile HTML export (`.html`) (`G49`) alongside `Raw OSD (.txt)` and `Parsed JSON (.json)` on every series page.
- **In scope:**
  - **G54 (Data):** Attach compact family-class metadata (`fc: { ps, temp, min, rx, cec }`) onto `family` nodes in `src/index/taxonomy-tree.js`, with unit tests in `test/taxonomy-tree.test.js`.
  - **G54 (UI):** Add a compact `.tax-family-controls` toolbar (Group by + Temperature/Particle-size filters) on subgroup views with `> 1` family in `src/client/taxonomy-app.js` and `src/styles/taxonomy.css`, with unit tests in `test/taxonomy-page.test.js`.
  - **G49 (Export module):** Create browser-safe `src/client/profile-html-export.js` (`buildStandaloneProfileHtml`, `triggerHtmlDownload`) with unit tests in `test/profile-html-export.test.js`.
  - **G49 (Wiring):** Add `"Profile HTML (.html)"` button in `.osd-downloads` (`src/render/series-page.js`), wire click handler in `src/client/profile-interactive.js`, include `profile-html-export.js` in `CLIENT_ASSET_FILES` (`src/cli/build.js`), and add button styling in `src/styles/usdastyle.css`.
- **Out of scope:**
  - Build-time static `.html` export files (avoiding doubling HTML files across 26k+ series).
  - Upstream `SoilProfiles.js` adaptive depth-axis ticks (`G51`).
  - Cross-site URLs / OpenSSURGO / DST integration (`G35`–`G41`).

## Decision Log

- **2026-12-02 (D1 — G49 mechanism):** Client-side Blob download via a `"Profile HTML (.html)"` button in `.osd-downloads` (zero extra build files across 26k+ series), producing a clean self-contained HTML5 document with minimal inline USDA CSS, series metadata, narrative, and inline profile SVG (stripping site nav, compare tray, export toolbars, and scripts).
- **2026-12-02 (D2 — G54 UX):** Attach compact SC family-class fields (`ps`, `temp`, `min`, `rx`, `cec`) to `family` nodes in `taxonomy-tree.json`; on subgroup views with `> 1` family, render a compact toolbar with **Group by** (`None`, `Temperature class`, `Particle size`, `Mineralogy`, `Reaction`, `CEC activity`) and **Filter by** (`Temperature class`, `Particle size`) dropdowns.
- **2026-12-02 (D3 — Planning):** Track `planning/EXECUTION_PLAN_9.md`, `PROMPT_TEMPLATE_9.md`, and `STATE_9.md` in git on `feat/ui-enhancements7` (separate `docs(planning):` commit).

## Wave Table

| Wave | Task ID | Goal | Files in Scope | Depends On | Parallel |
|---|---|---|---|---|---|
| 1 | 9.1.1 | G54 (Data) | `src/index/taxonomy-tree.js`, `test/taxonomy-tree.test.js` | — | Yes (with 9.1.2, 9.1.3) |
| 1 | 9.1.2 | G49 (Module) | `src/client/profile-html-export.js` (new), `test/profile-html-export.test.js` (new) | — | Yes (with 9.1.1, 9.1.3) |
| 1 | 9.1.3 | G54 (UI) | `src/client/taxonomy-app.js`, `src/styles/taxonomy.css`, `test/taxonomy-page.test.js` | — | Yes (with 9.1.1, 9.1.2) |
| 2 | 9.2.1 | G49 (Wiring) | `src/render/series-page.js`, `src/client/profile-interactive.js`, `src/cli/build.js`, `src/styles/usdastyle.css`, `test/series-page.test.js`, `test/build-cli.test.js` | 9.1.2 | Serial |

---

## Task Specs

### Task 9.1.1 — Attach family-class metadata to `family` nodes in `taxonomy-tree.js` (G54 Data)
- **Repo:** `/home/andrew/workspace/soil-series-viewer`
- **Files in scope:** `src/index/taxonomy-tree.js`, `test/taxonomy-tree.test.js`
- **Depends on:** None
- **Constraints:** Do not touch `src/client/` or `src/styles/`. Keep `taxonomy-tree.json` compact by omitting empty/null keys.
- **Grep anchors:** `src/index/taxonomy-tree.js`: `TAXONOMY_RANKS`, `buildTaxonomyTree`, `finalizeNode`
- **Spec:**
  1. In `src/index/taxonomy-tree.js`, when creating/updating a `family` rank node, extract non-empty trimmed strings from `record.sc`: `ps` (`taxpartsize`), `temp` (`taxtempcl`), `min` (`taxminalogy`), `rx` (`taxreaction`), `cec` (`taxceactcl`). Store as `node.fc = { ... }` on the `family` node (omit keys that are empty/null/NA; omit `fc` if all 5 are absent).
  2. In `test/taxonomy-tree.test.js`, add unit tests verifying `family` nodes carry `fc` with present SC family-class values and omit missing/NA fields, while non-family nodes do not carry `fc`.
- **Acceptance:** `node --test test/taxonomy-tree.test.js` passes (0 failures).

### Task 9.1.2 — Standalone Profile HTML export module (G49 Module)
- **Repo:** `/home/andrew/workspace/soil-series-viewer`
- **Files in scope:** `src/client/profile-html-export.js` (new), `test/profile-html-export.test.js` (new)
- **Depends on:** None
- **Constraints:** Zero `node:*` imports in `src/client/profile-html-export.js`. Pure ESM, zero external dependencies.
- **Spec:**
  1. Create `src/client/profile-html-export.js` exporting:
     - `STANDALONE_PROFILE_CSS` — compact, self-contained print-ready USDA stylesheet (white page, serif narrative, chrome metadata, `.osd-munsell-chip`, `.osd-profile-float`, `.osd-taxon-breadcrumb`, responsive/print rules).
     - `buildStandaloneProfileHtml(doc, options)` — extracts `title`, `.osd-header` / `.osd-meta`, `.osd-taxon-breadcrumb`, and `.osd-narrative` (including inline profile SVG and Munsell chips), strips any `.no-print`, `.osd-compare-bar`, `.osd-export-toolbar`, `<script>` tags, and interactive-only attributes, and returns a complete, self-contained `<!doctype html>` string with `<style>${STANDALONE_PROFILE_CSS}</style>`.
     - `triggerHtmlDownload(html, filename, doc, urlApi)` — creates a `text/html;charset=utf-8` `Blob`, triggers `<a download="${filename}">` click, and revokes the object URL.
  2. Create `test/profile-html-export.test.js` verifying zero `node:*` imports, standalone HTML output structure, stripping of `.no-print` / `<script>` / `.osd-export-toolbar`, preservation of title/narrative/SVG/Munsell chips, and `triggerHtmlDownload` invocation with mocked `Blob`/`URL`.
- **Acceptance:** `node --test test/profile-html-export.test.js` passes (0 failures).

### Task 9.1.3 — Subgroup family-class grouping & filtering UI (G54 UI)
- **Repo:** `/home/andrew/workspace/soil-series-viewer`
- **Files in scope:** `src/client/taxonomy-app.js`, `src/styles/taxonomy.css`, `test/taxonomy-page.test.js`
- **Depends on:** None
- **Constraints:** Zero `node:*` imports in `src/client/taxonomy-app.js`. Do not touch `src/index/` or `src/render/`.
- **Grep anchors:** `src/client/taxonomy-app.js`: `renderTaxonCardHtml`, `initTaxonomyApp`, `childrenEl`
- **Spec:**
  1. In `src/client/taxonomy-app.js`, export pure helpers:
     - `FAMILY_CLASS_DIMENSIONS` (`temp`: "Temperature class", `ps`: "Particle size", `min`: "Mineralogy", `rx`: "Reaction", `cec`: "CEC activity").
     - `filterFamilyNodes(nodes, filters)` — filters `family` nodes by selected `temp` and/or `ps` (matching `node.fc?.[key]`).
     - `groupFamilyNodes(nodes, groupBy)` — when `groupBy` is a valid dimension key, groups nodes by `node.fc?.[groupBy] || "Unspecified"` sorted alphabetically (with `"Unspecified"` last); returns `Array<{ label: string, nodes: Array }>`.
  2. In `initTaxonomyApp`, when rendering a `subgroup` node with `node.children.length > 1` (where children have `rank === "family"`), render a `.tax-family-controls` toolbar above `.tax-grid` with:
     - `Group by` `<select>` (`None`, `Temperature class`, `Particle size`, `Mineralogy`, `Reaction`, `CEC activity`).
     - `Temperature` and `Particle size` filter `<select>`s (populated from distinct values present in that subgroup's families).
     - Reset button when any filter/grouping is active.
     - When grouped, render each group under a `<h3 class="tax-family-group-heading">` (`${label} (${nodes.length})`) followed by its `.tax-grid`.
  3. In `src/styles/taxonomy.css`, style `.tax-family-controls`, `.tax-family-control`, and `.tax-family-group-heading` matching the green USDA theme and mobile wrapping.
  4. In `test/taxonomy-page.test.js`, add unit tests for `filterFamilyNodes`, `groupFamilyNodes`, and subgroup toolbar rendering.
- **Acceptance:** `node --test test/taxonomy-page.test.js` passes (0 failures).

### Task 9.2.1 — Wire Profile HTML export into series pages & build CLI (G49 Wiring)
- **Repo:** `/home/andrew/workspace/soil-series-viewer`
- **Files in scope:** `src/render/series-page.js`, `src/client/profile-interactive.js`, `src/cli/build.js`, `src/styles/usdastyle.css`, `test/series-page.test.js`, `test/build-cli.test.js`
- **Depends on:** `9.1.2`
- **Constraints:** Zero `node:*` imports in `src/client/profile-interactive.js`. Keep `CLIENT_ASSET_FILES` sorted alphabetically.
- **Grep anchors:**
  - `src/render/series-page.js`: `osd-downloads`, `Raw OSD (.txt)`, `Parsed JSON (.json)`
  - `src/cli/build.js`: `CLIENT_ASSET_FILES`
  - `src/client/profile-interactive.js`: `initProfileInteractive`
- **Spec:**
  1. In `src/render/series-page.js`, add `<button type="button" class="osd-download-btn no-print" data-export-html="${escapeHtml(seriesKey)}.html">Profile HTML (.html)</button>` inside `.osd-downloads` alongside `Raw OSD (.txt)` and `Parsed JSON (.json)`.
  2. In `src/styles/usdastyle.css`, style `.osd-download-btn` as a clean inline link-style button matching `.osd-downloads a` (green `--usda-link`, underline on hover, pointer cursor, zero border/background).
  3. In `src/client/profile-interactive.js`, import `buildStandaloneProfileHtml` and `triggerHtmlDownload` from `./profile-html-export.js` and bind click on `[data-export-html]` to download `${filename}`.
  4. In `src/cli/build.js`, add `"profile-html-export.js"` to `CLIENT_ASSET_FILES` (in sorted order).
  5. Update `test/series-page.test.js` and `test/build-cli.test.js` to assert the `[data-export-html]` button and `CLIENT_ASSET_FILES` inclusion.
- **Acceptance:** `make test` passes (0 failures).
