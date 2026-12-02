# Project Goals (`planning/GOALS.md`)

Last Updated: 2026-12-02
Source State: `planning/STATE_8.md` (Orchestrations 1–8 complete)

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
- **[G42]** OSD narrative Munsell notations (e.g. `(10YR 4/2)`) render inline color chips via `munsellToHex()` (`src/render/munsell-swatches.js`), sized to cap height, enlarged on hover, and kept on one line with their bracket and notation — completed on `feat/ui-enhancements3` (`a259024`, `dbb4723`, `5342680`); `test/munsell-swatches.test.js` passes.
- **[G43]** Series pages export the profile sketch and the pinned comparison set (shared depth scale) as SVG or 2x PNG in light or dark theme (`src/client/profile-export.js`, `renderExportToolbar()` in `src/render/series-page.js`); dark theme swaps the SoilProfiles.js chrome palette without touching horizon fills; `test/profile-export.test.js` passes and all 8 format/theme/target downloads verified in headless Chrome — completed on `feat/ui-enhancements4`.
- **[G44]**–**[G48]** UI Review Round 5 fixes: green link palette (`#176315`/`#2d4f4a`) with classic blue narrative links & bold nav links, `13px` taxonomy breadcrumbs, competing-series thumbnail name wrapping fix, unified side-by-side home search toolbar + mobile gap fix, glossary `.tax-*` header/toolbar alignment & consistent nav labels, empty strip shards for unplottable letters (`C.json`), and `Makefile` quoting — completed on `feat/ui-enhancements5` (`fbd9481`..`e711c98`).
- **[G50]** 200 cm (`top + 25` if `>= 200`) bottom-depth splice for bottommost `Cr`/`R`/`Cd` contact horizons across profile sketches, color strips, and interactive tooltips (`src/qa/` untouched) — completed in Orchestration 8 on `feat/ui-enhancements6` (`1c12291`).
- **[G52]** KST/DST-aligned taxonomy criteria box styling (stray bullets removed, emphasized leading taxon codes, consistent trailing taxon name + page number styling) — completed in Orchestration 8 on `feat/ui-enhancements6` (`48c251a`).
- **[G53]** Taxonomy tree nodes sorted by KST 2022 taxon code (keying order, `Typic` last) with `OBSOLETE` badge for uncoded order–subgroup taxa and `Unclassified` strictly last — completed in Orchestration 8 on `feat/ui-enhancements6` (`0bdb92e`, `48c251a`).

## Circled Goal (Active)

- **[G56]** *(Orthogonal — live-site harm)* The viewer publishes series pages only for series with an SC (`SCDB.csv`) entry; SKB-only keys are logged at build time instead of rendered (`src/loader/index.js` key set built from `scMap`, SKB as enrichment).
  - Why now: The SC/SKB key union publishes 46 series deleted from SC, including ones deleted for offensive names (their pages returned 200 on the live site, verified 2026-12-02). Makes G61 unnecessary for the viewer.
  - Exit criteria: `make test` passes a loader test asserting SKB-only keys are excluded and reported; after deploy, the deleted series' pages return 404 and the build log lists remaining SKB-only keys (reviewed for legitimate oddball exceptions).
  - First action: Pull `../OSDRegistry` and `../SoilKnowledgeBase` (G57), then count SKB-only keys against current SC before switching the key set.

- **[G35]** Same-origin multi-app URL & deep-link contract (`docs/cross-site-urls.md`) is documented for hosting on `openssurgo.org` as `/` (`soillite`), `/OSD` (`soil-series-viewer`), and `/DST` (`DST`) — with configurable base paths for standalone/GitHub Pages deploys, subpath-safe `sw.js`/`manifest.json` scopes, and `G15` canonical series/taxon URLs (`OSD_Docs/<L>/<NAME>.html` compat + punctuation/casing redirects).
  - Why now: Locking the unified `openssurgo.org` (`/`, `/OSD`, `/DST`) URL & subpath contract eliminates CORS friction for `/api/series/{name}` and immediately unblocks parallel work on `DST` (`G36`), `soillite` (`G37`), outbound/inbound cross-links (`G26`, `G38`, `G40`), live SSURGO series embeds (`G39`), and shared navigation (`G41`).
  - Exit criteria: `docs/cross-site-urls.md` defines canonical `/`, `/OSD`, `/DST` paths, query params, encoding/casing rules, and PWA subpath scopes; `make test` passes canonical slug/redirect tests in `soil-series-viewer`.
  - First action: Hand `[G35]`–`[G41]` to `plan-wave` to lock URL templates against `../DST/index.html` and `../soillite/core/app.py` and draft the cross-repo execution plan.

- **[G33]** *(Orthogonal)* `renderProfileSketch()` adopts `SoilProfiles.js 0.4.0` native `horizonLabelLeaders: true` and removes the manual `INSIDE_LABEL_MIN_PX` / `depthAnnotations` / `ANNOTATED_SKETCH_WIDTH` workaround in `src/render/profile-sketch.js`, with unit tests covering thin horizons, long ("alphabet soup") horizon names, and nameless horizons.
  - Why now: `SoilProfiles.js 0.4.0` (`fix/nameless-horizons`) vertically centers inside labels at `>= 12px` and provides native stacked leader labels with auto-sized columns, making the `15px` workaround redundant and slightly out of sync.
  - Exit criteria: `node --test test/profile-sketch.test.js` passes against `SoilProfiles.js 0.4.0` with no manual `depthAnnotations` workaround in `src/render/profile-sketch.js`.
  - First action: Plan and execute Orchestration 7 covering G33, G34, G18 closure, and G15.

- **[G54]** *(Orthogonal — `feat/ui-enhancements7`)* Subgroup views with many families (e.g., `Typic Haploxerolls`, 32 families) provide optional family-class grouping/filtering (particle size, temperature class, mineralogy, reaction, CEC activity) to organize large family lists.
  - Why now: Immediately makes high-cardinality subgroups browsable in the Taxonomy Explorer without scrolling 30+ unsorted family cards.
  - Exit criteria: `taxonomy-tree.json` carries family-class metadata (or client parses it cleanly), subgroup view offers group/filter controls, and `make test` passes.
  - First action: Plan `G54` + `G49` via `plan-wave` (`EXECUTION_PLAN_9.md`) on `feat/ui-enhancements7`.
- **[G49]** *(Orthogonal — `feat/ui-enhancements7`)* Series pages offer a standalone profile HTML export (`.html`) alongside Raw OSD (`.txt`) and Parsed JSON (`.json`), exporting clean, self-contained profile HTML.
  - Why now: Completes the series-page download triad (`.txt`, `.json`, `.html`) cleanly on `feat/ui-enhancements7` in parallel with `G54` (disjoint files).
  - Exit criteria: Series pages provide a working standalone `.html` export with inlined minimal CSS/SVG and unit test coverage; `make test` passes.
  - First action: Lock client-side Blob download vs. build-time `.html` file in `plan-wave` (`EXECUTION_PLAN_9.md`).

## Sequenced Goals (Dependency DAG)

- **[G36]** `../DST` (`humus.rocks/DST`) parses `?taxon=<code>` (and taxon name fallback) on load to preselect/key out the taxon in `index.html`.
  - Depends on: G35
- **[G37]** `../soillite` (`openssurgo.org/`) supports `?series=<name>` frontend deep-linking to zoom/select a series, routes/proxies `/OSD` and `/DST` subpaths cleanly, and exposes same-origin `GET /api/series/{name}` for `/OSD`.
  - Depends on: G35
- **[G26]** `soil-series-viewer` (`/OSD`) series pages and taxonomy explorer nodes render verified "Key it out in DST" deep links to `/DST/?taxon=<code>` (configurable base URL).
  - Depends on: G35, G36
- **[G38]** `soil-series-viewer` (`/OSD`) series pages render verified outbound "View extent on OpenSSURGO" links to `/?series=<name>` (configurable base URL).
  - Depends on: G35, G37
- **[G40]** `../soillite` (`/`) and `../DST` (`/DST`) link series names and taxa back to `/OSD` canonical URLs.
  - Depends on: G35
- **[G39]** `soil-series-viewer` (`/OSD`) series pages progressively enhance with live same-origin extent/summary data from `/api/series/{name}` (with offline/error fallback).
  - Depends on: G37, G38
- **[G41]** Shared cross-site navigation links in header/footer across `soil-series-viewer`, `openssurgo.org`, and `humus.rocks/DST`.
  - Depends on: G35
- **[G34]** CI workflows (`.github/workflows/{test,build-and-deploy}.yml`) and `src/lib/soil-profiles.js` pin or verify the minimum `SoilProfiles.js` ref/version (`>= 0.4.0`) so upstream changes cannot silently drift or break builds.
  - Depends on: None (enables safe CI rollout of G33 once `SoilProfiles.js 0.4.0` is merged/tagged).

- **[G57]** Local `../OSDRegistry` / `../SoilKnowledgeBase` clones match upstream (local `SCDB.csv` was 2025-09-15; upstream refreshed 2026-11-30), and the build records each source's snapshot date in `data/qa-report.json` and the site footer.
  - Depends on: None (first action of G56; unblocks G58, G59 measurements on current data).
- **[G58]** `data/qa-report.json` (`src/qa/detect.js`) flags Established series with null SC `mlraoffice`, attaching the office named in the OSD "SSRO responsible" line as evidence (279 such series in NASIS on 2026-12-02: 164 AK, 178 established 2024–2026).
  - Depends on: G57
- **[G59]** When SC `mlraoffice` is null, the Regional Office facet falls back to the OSD SSRO line, labeled as derived (e.g. "Southwest (from OSD)"), never overriding a non-null SC value.
  - Depends on: G58 (evidence list); requires an explicit data-policy exception for display-side derivation.

## Independent Backlog

- **[G55]** Multi-valued spatial & family facets: support all states and MLRAs where a series is used (beyond type-location `areasymbol` only) as well as multi-valued mineralogy and "taxonomic family other" criteria, sourced from SCDB child-table snapshots and/or OSD header first-line state parsing.
  - Depends on: G30 (complete); evaluate SCDB child-table snapshot availability vs. OSD header parsing.
- **[G15]** Hosting and URL scheme serves canonical slugs with URL rewriting for `OSD_Docs/<L>/<NAME>.html` compatibility and redirects for punctuation/casing edge cases.
  - Depends on: G2 (complete)

- **[G60]** `../OSDRegistry` weekly refresh (`refresh_registry()`) removes `OSD/*.txt` for series absent from `SC/SCDB.csv`, and `DELETED.md` lists each removed name with its last commit (git history remains the archive).
  - Depends on: None (separate repo; viewer protection comes from G56).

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

- **[G51]** Deep-pedon depth-axis tick labels (`HICO`, 1,203 cm) render without overlap via an adaptive `tickInterval` option in upstream `SoilProfiles.js` (`TODO_20261202-1.md` U1).
  - Status: Blocked / External Watch
  - Reason: Requires an adaptive tick-interval option in upstream `SoilProfiles.js` (`renderStaticSVG`).
- **[G18]** `SoilProfiles.js` vendored bundle sync in external repos (`soillite`, `geolibre-plugin-soillite`).
  - Status: Blocked / External Watch (core `SoilProfiles.js` items — `parseOSDJson` nested `HORIZONS`, `leader: true` annotations, and `horizonLabelLeaders` for thin/narrow horizons — completed in `SoilProfiles.js` `0.3.1`/`0.4.0`).
  - Reason: Vendored bundle updates live in external repositories outside `soil-series-viewer`.

- **[G27]** Structured Range in Characteristics (RIC) tables on series pages.
  - Status: Blocked / External Watch
  - Reason: Waiting on upstream SKB `osd-ric-dev2` branch merge to `main`.
- **[G17]** Upstream SKB fixes (rupture/structure regex, preserve blank lines, unnest `HORIZONS`) as PRs.
  - Status: Pruned (partially addressed upstream: initial SKB update fixed regex patterns for rupture resistance, cementation, and structure qualifiers)
  - Reason: §0 decision uses SKB output as is; remaining known defects are documented in `docs/research/skb-issues.md` and handled on the display side (G1, G16).

- **[G62]** NASIS SC Update tool writes `soilseries.mlraoffice` for established series (region shows assigned in the tool, e.g. Southwest, but the column is blank).
  - Status: Blocked / External Watch
  - Reason: NASIS-side defect; report with the 279-series list (from G58) and one Southwest example. Viewer impact is mitigated by G58/G59.
- **[G61]** `../SoilKnowledgeBase` drops JSON for series deleted from SC.
  - Status: Blocked / External Watch
  - Reason: Upstream repo; G56 makes it unnecessary for the viewer.
- **[G63]** "Special Projects" appears as a Regional Office facet value.
  - Status: Pruned
  - Reason: NASIS `get_soilseries_from_NASISWebReport` returns 0 series with `mlraoffice` code 14 (verified 2026-12-02); SP series are coded to other regions or null. OSDRegistry's osdquery region ID 44372 only drives the OSD `.txt` download.
