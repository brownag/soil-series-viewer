# Orchestration 8 State (`planning/STATE_8.md`)

Last Updated: 2026-12-02  
Plan: `planning/EXECUTION_PLAN_8.md`  
Branch: `feat/ui-enhancements6`

## Baseline Checklist
- [x] `make test` green on `feat/ui-enhancements5` (197/197 pass)
- [x] New branch `feat/ui-enhancements6` created and rebased onto `feat/ui-enhancements5`
- [x] Post-Wave-1 full `make test` green (**200/200** pass)

## Wave Board

| Wave | Task ID | Goal | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1 | 8.1.1 | G52, G53 (UI) — KST/DST criteria styling + `OBSOLETE` badge | done | `48c251a` | 9/9 `test/taxonomy-page.test.js` pass |
| 1 | 8.1.2 | G50 — 200 cm bottom-depth splice for `Cr`/`R`/`Cd` contacts | done | `1c12291` | 22/22 targeted + 12/12 QA tests pass |
| 1 | 8.1.3 | G53 (Tree) — Sort taxonomy tree by KST 2022 taxon code | done | `0bdb92e` | 6/6 `test/taxonomy-tree.test.js` pass |

## Task Reports

### 8.1.1 (`48c251a`)
- **Status:** done
- **Files:** `src/client/taxonomy-app.js`, `src/styles/taxonomy.css`, `test/taxonomy-page.test.js`
- **Summary:** Added `formatCriteriaClauseHtml` (`.tax-criteria-code` for leading KST codes like `FEE.`, `.tax-criteria-taxon-name` + `.tax-criteria-page` for trailing taxon results), removed stray bullets with `list-style: none` on `.tax-criteria-clauses`, and added `.tax-card-code--obsolete` (`OBSOLETE`) for uncoded order–subgroup nodes.
- **Tests:** `node --test test/taxonomy-page.test.js` — 9 pass, 0 fail.

### 8.1.2 (`1c12291`)
- **Status:** done
- **Files:** `src/render/profile-sketch.js`, `src/index/color-strips.js`, `src/render/profile-interactive-data.js`, `test/profile-sketch.test.js`, `test/index-generators.test.js`
- **Summary:** Exported `CONTACT_HORIZON_RE` and `resolvePlottableHorizons` (`bottom = top >= 200 ? top + 25 : 200` for bottommost `Cr`/`R`/`Cd` contacts missing a valid bottom depth) and wired it into profile sketches, color strips, and interactive profile data; `src/qa/` untouched.
- **Tests:** `node --test test/profile-sketch.test.js test/index-generators.test.js test/profile-interactive.test.js test/qa.test.js` — 34 pass, 0 fail.

### 8.1.3 (`0bdb92e`)
- **Status:** done
- **Files:** `src/index/taxonomy-tree.js`, `test/taxonomy-tree.test.js`
- **Summary:** Added `compareTaxonomyNodes` sorting coded nodes by ascending ASCII KST 2022 `code` (keying order, `Typic` last), uncoded/obsolete nodes alphabetically after coded nodes, and `Unclassified` strictly last.
- **Tests:** `node --test test/taxonomy-tree.test.js` — 6 pass, 0 fail.
