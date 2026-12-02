# Execution Plan 8 (`planning/EXECUTION_PLAN_8.md`)

## Goal & Scope

- **Goal:** Polish KST 2022 criteria rendering in the Taxonomy Explorer (`G52`) to match KST/DST visual conventions (removing stray left-edge bullet points, emphasizing leading taxon codes such as `FEE.`, and styling trailing taxon names and page references consistently), sort taxonomy tree nodes by KST 2022 taxon code with an `OBSOLETE` badge for uncoded taxa (`G53`), and splice a standard `200 cm` bottom depth (`top + 25` when `top >= 200`) for bottommost `Cr`/`R`/`Cd` (paralithic, lithic, densic) contact horizons missing a bottom depth (`G50`) consistently across profile sketches, color strips, and interactive tooltips.
- **In scope:**
  - **G52:** Restyle KST 2022 criteria box in `src/client/taxonomy-app.js` (`renderCriteriaHtml`) and `src/styles/taxonomy.css` (`.tax-criteria-*`), with unit tests in `test/taxonomy-page.test.js`.
  - **G53:** Sort taxonomy tree nodes (`order` through `subgroup`) by KST 2022 `code` in `src/index/taxonomy-tree.js` (uncoded/obsolete taxa last), and display an `OBSOLETE` badge in `renderTaxonCardHtml()` (`src/client/taxonomy-app.js`, `src/styles/taxonomy.css`) in lieu of a KST code.
  - **G50:** Add shared bottom-depth splice helper in `src/render/profile-sketch.js` for bottommost `Cr`/`R`/`Cd` contacts missing a bottom depth (`200 cm`, or `top + 25` when `top >= 200`), wire it into `src/index/color-strips.js` and `src/render/profile-interactive-data.js`, with unit tests in `test/profile-sketch.test.js` and `test/index-generators.test.js`.
- **Out of scope:**
  - Standalone profile HTML export (`G49` — deferred to next plan).
  - Subgroup family-class grouping/filtering (`G54` — deferred to next plan).
  - Upstream `SoilProfiles.js` adaptive depth-axis tick interval (`G51` — external watch).
  - Cross-site URLs / OpenSSURGO / DST integration (`G35`–`G41`).
  - Suppressing or altering display-side QA notes in `src/qa/` (raw SKB missing bottom depths remain reported).
- **Verbatim constraints:**
  - "the styling of the taxonomy criteria in the taxonomy tree view is weird. there are bullet points off on the left side, and the overall look and feel of the criteria doesnt look like KST and DST. it would be nice to have consistent styling of the taxon names that follow the criteria (including page number for order to great group). also it would be good to add emphasis to the taxon code i.e. FEE in 'FEE. Other Usterts.'"
  - "lets do just 52 and 50 for now, if top depth is >= 200, which is probably pretty rare do +25."
  - Match `/^\d*(?:C[rd]|R)\d*$/` on the bottommost horizon, apply across sketch + strips + interactive tooltips, and keep `src/qa/` reporting raw missing bottom depths.

## Decision Log

- **2026-12-02 (D1 — Scope):** Execute `G52` and `G50` together in Orchestration 8; defer `G49` (profile HTML export) to a subsequent plan.
- **2026-12-02 (D2 — G50 depth splice rule):** For the bottommost horizon in a pedon, if `top` is a finite number, `bottom` is missing/invalid (`!isFiniteNumber(bottom)` or `bottom <= top`), and the horizon designation matches `/^\d*(?:C[rd]|R)\d*$/` (e.g., `Cr`, `2Cr`, `R`, `2R`, `Cd`, `2Cd`, `Cr1`), splice `bottom = top >= 200 ? top + 25 : 200`. Apply consistently in `profile-sketch.js`, `color-strips.js`, and `profile-interactive-data.js`; leave `src/qa/` unchanged.
- **2026-12-02 (D3 — Planning & execution):** Track `planning/EXECUTION_PLAN_8.md`, `PROMPT_TEMPLATE_8.md`, and `STATE_8.md` in git (separate `docs(planning):` commit). Run Wave 1 (`8.1.1` and `8.1.2`) in parallel (pairwise-disjoint files), with `make test` green before committing.

## Recon & Hazard Notes

- **File sizes:** `src/client/taxonomy-app.js` (646 lines), `src/styles/taxonomy.css` (564 lines), `src/render/profile-sketch.js` (219 lines), `src/index/color-strips.js` (90 lines), `src/render/profile-interactive-data.js` (122 lines).
- **Root cause of stray bullets in `G52`:** `usdastyle.css:65-67` sets `li { list-style-type: disc; }` globally, and `.tax-criteria-clauses` (`taxonomy.css:162`) does not set `list-style: none; padding-left: 0;`, causing bullets to protrude onto the left border of `.tax-criteria-box`.
- **Shared horizon helper in `G50`:** `profile-sketch.js`, `color-strips.js`, and `profile-interactive-data.js` all already import `isPlottableHorizon` from `src/render/profile-sketch.js`. Exporting a shared `resolvePlottableHorizons(rawHorizons)` (or `spliceContactBottomDepth`) from `src/render/profile-sketch.js` keeps all three consumers 100% consistent with zero duplicated logic.
- **Browser-safety invariant:** `src/client/taxonomy-app.js` must contain zero `node:*` imports.

## Wave Table

| Wave | Task ID | Goal | Files in Scope | Depends On | Parallel |
|---|---|---|---|---|---|
| 1 | 8.1.1 | G52, G53 (UI) | `src/client/taxonomy-app.js`, `src/styles/taxonomy.css`, `test/taxonomy-page.test.js` | — | Yes (with 8.1.2, 8.1.3) |
| 1 | 8.1.2 | G50 | `src/render/profile-sketch.js`, `src/index/color-strips.js`, `src/render/profile-interactive-data.js`, `test/profile-sketch.test.js`, `test/index-generators.test.js` | — | Yes (with 8.1.1, 8.1.3) |
| 1 | 8.1.3 | G53 (Tree) | `src/index/taxonomy-tree.js`, `test/taxonomy-tree.test.js` | — | Yes (with 8.1.1, 8.1.2) |

---

## Task Specs

### Task 8.1.1 — KST/DST-aligned taxonomy criteria box styling (G52)
- **Repo:** `/home/andrew/workspace/soil-series-viewer`
- **Files in scope:** `src/client/taxonomy-app.js`, `src/styles/taxonomy.css`, `test/taxonomy-page.test.js`
- **Depends on:** None
- **Constraints:** Do not touch `src/styles/usdastyle.css` or any `src/render/` files. Zero `node:*` imports in `src/client/taxonomy-app.js`.
- **Grep anchors:**
  - `src/client/taxonomy-app.js`: `renderCriteriaHtml`, `tax-criteria-clauses`, `tax-criteria-clause-result`
  - `src/styles/taxonomy.css`: `.tax-criteria-box`, `.tax-criteria-clauses`, `.tax-criteria-clause-result`
  - `test/taxonomy-page.test.js`: `renderCriteriaHtml`
- **Spec:**
  1. In `src/client/taxonomy-app.js` (`renderCriteriaHtml` and `renderTaxonCardHtml`):
     - Format leading KST taxon codes (e.g., `FEE.` in `"FEE. Other Usterts."`, `JEJ.` in `"JEJ. Other Udalfs."`, or `A.` / `1.` / `a.` clause keys) by wrapping the leading taxon code token (`^[A-Z]{2,5}[a-z]?\.\s`) in `<span class="tax-criteria-code">...</span>` (HTML-escaped).
     - Format trailing taxon-result lines (e.g., `"Hapludalfs, p. 90"` where `clause.isResult` or matching taxon + `, p. <N>`) consistently: wrap the taxon name in `<span class="tax-criteria-taxon-name">...</span>` and the page reference (`, p. 90`) in `<span class="tax-criteria-page">...</span>` so order through great group results have uniform KST/DST typography.
     - In `renderTaxonCardHtml`: when `node.code` is missing on a rank in `["order", "suborder", "greatgroup", "subgroup"]` (and not `Unclassified`), render `<span class="tax-card-code tax-card-code--obsolete" title="Not in 2022 Keys to Soil Taxonomy">OBSOLETE</span>` in lieu of a KST code.
  2. In `src/styles/taxonomy.css`:
     - Set `.tax-criteria-clauses { list-style: none; margin: 0; padding-left: 0; }` (and `.tax-criteria-clauses li { list-style: none; }`) to eliminate the stray left-edge bullets.
     - Style `.tax-criteria-box` with clean KST/DST hierarchy indentation per `data-level="0..4"`, subtle clause spacing, bold/green `.tax-criteria-code`, and consistent bold-italic `.tax-criteria-taxon-name` + muted `.tax-criteria-page`.
     - Add `.tax-card-code--obsolete` (muted neutral/amber-gray badge with >= 4.5:1 contrast, e.g., `#6b6b6b` background with `#ffffff` text).
  3. In `test/taxonomy-page.test.js`:
     - Add assertions verifying `renderCriteriaHtml` wraps leading taxon codes (`FEE.`) in `.tax-criteria-code`, wraps trailing taxon name + page number (`Hapludalfs, p. 90`) in `.tax-criteria-taxon-name` / `.tax-criteria-page`, and escapes HTML safely.
     - Verify `renderTaxonCardHtml` renders `.tax-card-code--obsolete` (`OBSOLETE`) for uncoded order–subgroup nodes and omits it for `family` or `Unclassified` nodes.
     - Verify `taxonomy.css` sets `list-style: none` on `.tax-criteria-clauses`.
- **Acceptance:** `node --test test/taxonomy-page.test.js` passes (0 failures).

### Task 8.1.2 — 200 cm bottom-depth splice for bottommost `Cr`/`R`/`Cd` contacts (G50)
- **Repo:** `/home/andrew/workspace/soil-series-viewer`
- **Files in scope:** `src/render/profile-sketch.js`, `src/index/color-strips.js`, `src/render/profile-interactive-data.js`, `test/profile-sketch.test.js`, `test/index-generators.test.js`
- **Depends on:** None
- **Constraints:** Do not touch `src/qa/` (QA notes must still report raw missing bottom depths). Do not hardcode Munsell hex literals in tests (use `munsellToHex()`).
- **Grep anchors:**
  - `src/render/profile-sketch.js`: `isPlottableHorizon`, `renderProfileSketch`
  - `src/index/color-strips.js`: `isPlottableHorizon`, `buildColorStripShards`
  - `src/render/profile-interactive-data.js`: `isPlottableHorizon`, `buildInteractiveProfileData`
- **Spec:**
  1. In `src/render/profile-sketch.js`:
     - Export `CONTACT_HORIZON_RE = /^\d*(?:C[rd]|R)\d*$/` and `resolvePlottableHorizons(rawHorizons)` (keeping `isPlottableHorizon` exported for backwards compatibility).
     - In `resolvePlottableHorizons(rawHorizons)`: iterate horizons; if a horizon passes `isPlottableHorizon(h)`, keep it as-is. If it is the **last** horizon in `rawHorizons`, has finite numeric `top >= 0`, lacks a valid `bottom > top`, and `CONTACT_HORIZON_RE.test((h.name || "").trim())` is true, return a shallow copy with `bottom: h.top >= 200 ? h.top + 25 : 200`.
     - Use `resolvePlottableHorizons` inside `renderProfileSketch()`.
  2. In `src/index/color-strips.js` and `src/render/profile-interactive-data.js`:
     - Import and use `resolvePlottableHorizons` instead of raw `isPlottableHorizon` filtering so profile sketches, gallery/competing color strips, and interactive tooltips all render the spliced contact horizon identically.
  3. In `test/profile-sketch.test.js` and `test/index-generators.test.js`:
     - Add unit tests covering:
       - Bottommost `Cr` (`top: 48, bottom: null`) -> spliced `bottom: 200`.
       - Bottommost `2R` (`top: 210, bottom: null`) -> spliced `bottom: 235` (`top + 25`).
       - Bottommost `Cd` (`top: 120, bottom: null`) -> spliced `bottom: 200`.
       - Non-contact bottommost horizon (e.g., `C` or `Bw` with `bottom: null`) -> still omitted.
       - Non-bottommost `Cr` with `bottom: null` -> still omitted.
       - Color strips (`buildColorStripShards`) include the spliced contact horizon.
- **Acceptance:** `node --test test/profile-sketch.test.js test/index-generators.test.js test/profile-interactive-data.test.js` passes (0 failures).

### Task 8.1.3 — Sort taxonomy tree nodes by KST 2022 taxon code (G53)
- **Repo:** `/home/andrew/workspace/soil-series-viewer`
- **Files in scope:** `src/index/taxonomy-tree.js`, `test/taxonomy-tree.test.js`
- **Depends on:** None
- **Constraints:** Do not touch `src/client/` or `src/styles/`. Keep `Unclassified` sorted last.
- **Grep anchors:**
  - `src/index/taxonomy-tree.js`: `buildTaxonomyTree`, `localeCompare`, `sort`
  - `test/taxonomy-tree.test.js`: `buildTaxonomyTree`
- **Spec:**
  1. In `src/index/taxonomy-tree.js`:
     - Sort child nodes at each rank by KST `code` ascending (case-sensitive ASCII / keying order, so e.g. `JEJA`..`JEJZ` and `Typic` last) when `code` is present.
     - Nodes without a `code` (obsolete taxa, `family` nodes, or `Unclassified`) sort after coded nodes, ordered case-insensitively by `name` (with `Unclassified` always last).
  2. In `test/taxonomy-tree.test.js`:
     - Add unit tests verifying coded nodes sort in KST code order (e.g. `AA` before `AB`, `JEJA` before `JEJZd` Typic), uncoded/obsolete taxa sort after coded taxa alphabetically, and `Unclassified` remains last.
- **Acceptance:** `node --test test/taxonomy-tree.test.js` passes (0 failures).
