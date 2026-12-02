# Orchestration 9 State (`planning/STATE_9.md`)

Last Updated: 2026-12-02  
Plan: `planning/EXECUTION_PLAN_9.md`  
Branch: `feat/ui-enhancements7`

## Baseline Checklist
- [x] `make test` green on `feat/ui-enhancements6` (202/202 pass)
- [x] Branch `feat/ui-enhancements7` rebased onto `feat/ui-enhancements6`
- [x] Post-Wave-2 full `make test` green (**213/213** pass)

## Wave Board

| Wave | Task ID | Goal | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1 | 9.1.1 | G54 (Data) — Attach `fc` family-class metadata to `family` nodes | done | `4ca471d` | 7/7 `test/taxonomy-tree.test.js` pass |
| 1 | 9.1.2 | G49 (Module) — Standalone `profile-html-export.js` | done | `ca3a5b1` | 7/7 `test/profile-html-export.test.js` pass |
| 1 | 9.1.3 | G54 (UI) — Subgroup family-class grouping & filtering toolbar | done | `8a62ae1` | 12/12 `test/taxonomy-page.test.js` pass |
| 2 | 9.2.1 | G49 (Wiring) — Wire `.html` export into series pages & build CLI | done | `19c6e76` | 213/213 `make test` pass |

## Task Reports

### 9.1.1 (`4ca471d`)
- **Files:** `src/index/taxonomy-tree.js`, `test/taxonomy-tree.test.js`
- **Summary:** Added compact `fc` (`ps`, `temp`, `min`, `rx`, `cec`, omitting empty/null/`NA`) onto `family` nodes only.
- **Tests:** `node --test test/taxonomy-tree.test.js` — 7 pass, 0 fail.

### 9.1.2 (`ca3a5b1`)
- **Files:** `src/client/profile-html-export.js`, `test/profile-html-export.test.js`
- **Summary:** Created browser-safe `STANDALONE_PROFILE_CSS`, `buildStandaloneProfileHtml`, and `triggerHtmlDownload` (strips `.no-print`, compare/export toolbars, scripts; preserves header, breadcrumb, narrative, inline SVG, Munsell chips).
- **Tests:** `node --test test/profile-html-export.test.js` — 7 pass, 0 fail.

### 9.1.3 (`8a62ae1`)
- **Files:** `src/client/taxonomy-app.js`, `src/styles/taxonomy.css`, `test/taxonomy-page.test.js`
- **Summary:** Exported `FAMILY_CLASS_DIMENSIONS`, `filterFamilyNodes`, `groupFamilyNodes`; added `.tax-family-controls` toolbar (Group by, Temperature, Particle size, Reset) on subgroups with `> 1` family.
- **Tests:** `node --test test/taxonomy-page.test.js` — 12 pass, 0 fail.

### 9.2.1 (`19c6e76`)
- **Files:** `src/render/series-page.js`, `src/client/profile-interactive.js`, `src/cli/build.js`, `src/styles/usdastyle.css`, `test/series-page.test.js`, `test/build-cli.test.js`
- **Summary:** Added `Profile HTML (.html)` button in `.osd-downloads`, wired `[data-export-html]` click handler, added `profile-html-export.js` to `CLIENT_ASSET_FILES`.
- **Tests:** `make test` — 213 pass, 0 fail.
