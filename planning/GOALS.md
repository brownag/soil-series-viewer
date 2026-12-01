# Project Goals (`planning/GOALS.md`)

Last Updated: 2026-12-01
Source State: `planning/STATE_6.md` (Orchestrations 1–6 complete)

## Completed Goals

- **[G1]** Data loader (`src/loader/`) — completed in Orchestration 1 (`f6af05f`)
- **[G3]** Old-school `usdastyle.css` stylesheet — completed in Orchestration 1 (`6b4f66a`)
- **[G5]** Accurate Munsell-to-hex conversion via upstream `SoilProfiles.js` — completed in Orchestration 1
- **[G2]** Series page v1 + build CLI (`src/render/series-page.js`, `src/cli/build.js`) — completed in Orchestration 1 (`74e31d3`)
- **[G4]** Build-time `SoilProfiles.js` SVG profile sketch on series pages — completed in Orchestration 1 (`bda2e43`, `e048f48`)
- **[G7]** Client-side search, wildcard/fuzzy, and SC facet filter engine + `data/search-index.json` — completed in Orchestration 2 (`28b3cb3`, `80d9d57`)
- **[G6]** Home page virtualized profile gallery + letter-sharded `data/strips/<A..Z>.json` + `home.css` — completed in Orchestration 2 (`f0bd5f5`, `8d0c33c`, `987a8a4`)
- **[G12]** Series cross-links in `COMPETING SERIES` and `GEOGRAPHICALLY ASSOCIATED SOILS` (`src/render/cross-links.js`) — completed in Orchestration 3 (`dfe10c0`, `be7bbe2`, `cbfc082`)
- **[G13]** Same-family competing-series panel from SC `taxclname` with mini strip SVGs (`src/render/competing-panel.js`) — completed in Orchestration 3 (`dfe10c0`, `be7bbe2`, `cbfc082`)
- **[G16]** Display-side SKB/SC data-quality annotations (`<details class="osd-qa-notes no-print">`) + `data/qa-report.json` (`src/qa/`) — completed in Orchestration 3 (`dfe10c0`, `be7bbe2`, `cbfc082`)
- **[G9]** Taxonomy tree explorer (`taxonomy/index.html`, `src/client/taxonomy-app.js`, `data/taxonomy-tree.json`) — completed in Orchestration 4 (`a123d79`, `1f23166`, `0570320`)
- **[G10]** KST 2022 taxon criteria & chapter/page tooltips (`src/index/kst-criteria.js`, `data/kst-criteria.json`) — completed in Orchestration 4 (`a123d79`, `1f23166`, `0570320`)
- **[G11]** Searchable Glossary & Diagnostic Features (`glossary/index.html`, `src/index/glossary.js`, `data/glossary.json`) — completed in Orchestration 4 (`a123d79`, `1f23166`, `0570320`)
- **[G8]** Full-text search via Pagefind (`src/index/pagefind.js`, `src/client/fulltext-search.js`, `--pagefind` CLI) — completed in Orchestration 5 (`0fd3bc0`, `0438e3a`, `fdca2e5`)
- **[G19]** Interactive horizon tooltips & profile comparison (`src/render/profile-interactive-data.js`, `src/client/profile-interactive.js`) — completed in Orchestration 5 (`0fd3bc0`, `0438e3a`, `fdca2e5`)
- **[G20]** Offline/PWA support (`src/pwa/generate-pwa.js`, `manifest.json`, `sw.js`) — completed in Orchestration 5 (`0fd3bc0`, `0438e3a`, `fdca2e5`)
- **[G14]** Incremental build (`--incremental`, `src/cli/incremental-cache.js`), configurable upstream paths (`src/lib/soil-profiles.js`), and GitHub Actions CI + weekly GitHub Pages deploy (`.github/workflows/{test,build-and-deploy}.yml`) — completed (`58b1b3d`, `deceece`)
- **[G28]** Active-filter chip bar with per-filter removal & clear-all, `.is-active` filter control states, clarified conditional count copy, and `MLRA Office` -> `Regional Office` rename — completed in Orchestration 6 (`f83b095`, `4c9441b`)
- **[G29]** Persistent & shareable filter state (URL query params + `localStorage` fallback, `src/client/filter-state.js`) — completed in Orchestration 6 (`7cf31a1`, `4c9441b`)
- **[G30]** Multi-valued MLRA facet filter parsed from SKB `DISTRIBUTION AND EXTENT` (`src/index/mlra-extract.js`, `search-index.js`, `search-engine.js`, `home-page.js`) — completed in Orchestration 6 (`61b29dc`, `8daa846`, `f83b095`, `4c9441b`)

## Circled Goal (Active)

- **[G31]** Full-text OSD search integrates directly into the main Home gallery, filtering the virtualized series grid by Pagefind matching series keys so full-text queries combine seamlessly with all 13 classification/regional facets, profile strips, active-filter chips, and persistent filter state (with optional excerpt preview).
  - Why now: Removes the cramped `<details>` drawer and 25-result pagination friction for broad OSD queries by reusing the virtualized gallery and facet engine.
  - Exit criteria: Entering a full-text query filters the main gallery and facet counts, shows an active-filter chip, persists in URL/`localStorage`, and degrades gracefully when the Pagefind index is absent; `make test` targeted suites pass.
  - First action: Check how Pagefind result URLs map to series keys (`osd/<L>/<KEY>.html` -> `<KEY>`) in `src/client/fulltext-search.js` and `src/client/home-app.js`.

## Sequenced Goals (Dependency DAG)

- **[G32]** Home gallery supports configurable batch size with auto-load on scroll (IntersectionObserver) and one-click export of currently matching series (at minimum series names as `.txt`/`.csv`, plus optional SC taxonomy/MLRA columns).
  - Depends on: G31 (so exported results automatically include full-text + facet filtered matches)

## Independent Backlog

- **[G15]** Hosting and URL scheme serves canonical slugs with URL rewriting for `OSD_Docs/<L>/<NAME>.html` compatibility and redirects for punctuation/casing edge cases.
  - Depends on: G2 (complete)
- **[G18]** `SoilProfiles.js` upstream fixes:
  - Update `parseOSDJson` to unwrap nested `HORIZONS` and sync vendored bundles in `soillite` and `geolibre-plugin-soillite`.
  - Implement `leader: true` annotation rendering (`class="annotation-leader"` lines + vertical de-overlapping for adjacent thin horizons).
  - Handle long "alphabet soup" horizon designations (`name.length > 5`, e.g., `2Btkqmb1`) by auto-widening `profileWidth` or suppressing inside text and routing to a right-hand leader label.

## Deferred

- **[G21]** Series extent map and survey-area list from SSURGO (`mupolygon`, `area_series`) or `series-extent` FlatGeobuf.
  - Trigger: Decision to add SSURGO DuckDB (126 GB) or `series-extent` FGB as a post-v1 build input.
- **[G22]** Siblings panel computed from SSURGO map-unit co-occurrence.
  - Trigger: G21 SSURGO build infrastructure in place.
- **[G23]** Geomorphic position and parent-material proportion charts from SSURGO.
  - Trigger: G21 SSURGO build infrastructure in place.
- **[G24]** MLRA, ecosite, and NCCPI summaries per series from SSURGO.
  - Trigger: G21 SSURGO build infrastructure in place.
- **[G25]** Climate summaries (PRISM) per series extent.
  - Trigger: G21 extent polygons + external PRISM raster pipeline approved.

## Blocked / Pruned

- **[G26]** "Key it out" deep link into DST preselecting the series taxon.
  - Status: Blocked / External Watch
  - Reason: Upstream DST does not yet support `?taxon=<code>` URL state.
- **[G27]** Structured Range in Characteristics (RIC) tables on series pages.
  - Status: Blocked / External Watch
  - Reason: Waiting on upstream SKB `osd-ric-dev2` branch merge to `main`.
- **[G17]** Upstream SKB fixes (rupture/structure regex, preserve blank lines, unnest `HORIZONS`) as PRs.
  - Status: Pruned (partially addressed upstream: initial SKB update fixed regex patterns for rupture resistance, cementation, and structure qualifiers)
  - Reason: §0 decision uses SKB output as is; remaining known defects are documented in `docs/research/skb-issues.md` and handled on the display side (G1, G16).
