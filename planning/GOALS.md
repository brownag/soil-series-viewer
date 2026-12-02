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
- **[G31]** Full-text OSD search wired into main gallery, facets, active-filter chips, and CSV export (`src/client/fulltext-search.js`, `src/client/home-app.js`) — completed (`7960a72`)
- **[G32]** Configurable gallery batch size (`#home-batch-size`), `IntersectionObserver` auto-load, and RFC 4180 CSV export (`#home-export-btn`) — completed (`e3a3079`, `3f00078`)

## Circled Goal (Active)

- **[G33]** `renderProfileSketch()` adopts `SoilProfiles.js 0.4.0` native `horizonLabelLeaders: true` and removes the manual `INSIDE_LABEL_MIN_PX` / `depthAnnotations` / `ANNOTATED_SKETCH_WIDTH` workaround in `src/render/profile-sketch.js`, with unit tests covering thin horizons, long ("alphabet soup") horizon names, and nameless horizons.
  - Why now: `SoilProfiles.js 0.4.0` (`fix/nameless-horizons`) vertically centers inside labels at `>= 12px` and provides native stacked leader labels with auto-sized columns, making the `15px` workaround redundant and slightly out of sync.
  - Exit criteria: `node --test test/profile-sketch.test.js` passes against `SoilProfiles.js 0.4.0` with no manual `depthAnnotations` workaround in `src/render/profile-sketch.js`.
  - First action: Plan and execute Orchestration 7 covering G33, G34, G18 closure, and G15.

## Sequenced Goals (Dependency DAG)

- **[G34]** CI workflows (`.github/workflows/{test,build-and-deploy}.yml`) and `src/lib/soil-profiles.js` pin or verify the minimum `SoilProfiles.js` ref/version (`>= 0.4.0`) so upstream changes cannot silently drift or break builds.
  - Depends on: None (enables safe CI rollout of G33 once `SoilProfiles.js 0.4.0` is merged/tagged).

## Independent Backlog

- **[G15]** Hosting and URL scheme serves canonical slugs with URL rewriting for `OSD_Docs/<L>/<NAME>.html` compatibility and redirects for punctuation/casing edge cases.
  - Depends on: G2 (complete)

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

- **[G18]** `SoilProfiles.js` vendored bundle sync in external repos (`soillite`, `geolibre-plugin-soillite`).
  - Status: Blocked / External Watch (core `SoilProfiles.js` items — `parseOSDJson` nested `HORIZONS`, `leader: true` annotations, and `horizonLabelLeaders` for thin/narrow horizons — completed in `SoilProfiles.js` `0.3.1`/`0.4.0`).
  - Reason: Vendored bundle updates live in external repositories outside `soil-series-viewer`.

- **[G26]** "Key it out" deep link into DST preselecting the series taxon.
  - Status: Blocked / External Watch
  - Reason: Upstream DST does not yet support `?taxon=<code>` URL state.
- **[G27]** Structured Range in Characteristics (RIC) tables on series pages.
  - Status: Blocked / External Watch
  - Reason: Waiting on upstream SKB `osd-ric-dev2` branch merge to `main`.
- **[G17]** Upstream SKB fixes (rupture/structure regex, preserve blank lines, unnest `HORIZONS`) as PRs.
  - Status: Pruned (partially addressed upstream: initial SKB update fixed regex patterns for rupture resistance, cementation, and structure qualifiers)
  - Reason: §0 decision uses SKB output as is; remaining known defects are documented in `docs/research/skb-issues.md` and handled on the display side (G1, G16).
