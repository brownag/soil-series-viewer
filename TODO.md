# TODO

## Goal
Make the Full Text search on https://humus.rocks/soil-series-viewer/ load the Pagefind index, so queries return OSD pages.

## Root Cause (verified against the live site)
- `https://humus.rocks/soil-series-viewer/pagefind/pagefind.js` returns 200 and the index holds 26,714 pages.
- `src/client/fulltext-search.js` defines `DEFAULT_PAGEFIND_PATH = "./pagefind/pagefind.js"` and imports it with `import(basePath)`. A dynamic import resolves relative to the calling module, so from `assets/fulltext-search.js` the path becomes `/soil-series-viewer/assets/pagefind/pagefind.js`.
- That URL returns 404. `loadPagefind()` catches the error and returns `null`, so the panel shows the "index unavailable" message.
- `src/client/home-app.js` does not pass a `basePath` unless `HOME_APP_PAGEFIND_PATH` is set, so the broken default is used in production.
- The CI workflow already runs `npx --yes pagefind --site dist` before the Pages upload, so the index is already deployed. The deploy problem is the path, not a missing index.

## Tasks

### 1. Branch and baseline
- [ ] Create branch `fix/home-pagefind-basepath` from `main`; confirm the working tree is clean before branching
- [ ] Run `make test` on the untouched branch and record the pass count in the task notes

### 2. Failing test for the path bug
- [ ] Add a test in `test/pagefind.test.js` that builds the home page's default Pagefind URL from a page base (`https://example.test/soil-series-viewer/`) and asserts it resolves to `.../soil-series-viewer/pagefind/pagefind.js`, not `.../assets/pagefind/...`
- [ ] Confirm the new test fails before the fix
- [ ] Commit the failing test together with the fix in task 3 (no separate red commit)

### 3. Resolve the Pagefind URL against the page, not the module
- [ ] In `src/client/home-app.js`, compute the default `fulltextOptions.basePath` from the document base (`new URL("pagefind/pagefind.js", doc.baseURI).href`), keeping `HOME_APP_PAGEFIND_PATH` as an override
- [ ] Keep `DEFAULT_PAGEFIND_PATH` in `src/client/fulltext-search.js` working for direct callers, and document in its JSDoc that relative paths resolve against the module URL
- [ ] Run the new test and `make test`; both must pass
- [ ] Commit: `fix(search): resolve Pagefind index against page base URL`

### 4. Service worker
- [ ] In `src/pwa/generate-pwa.js` and the `sw.js` template, add `pagefind/pagefind.js` and `pagefind/pagefind-entry.json` to the cache list so offline Full Text search keeps working; the static cache-add must not fail if they are missing (drop them from `addAll`, or cache them lazily)
- [ ] Bump the cache version by changing the generated `CACHE_VERSION` input (the existing record-hash scheme already does this when data changes; confirm it still changes)
- [ ] Update `test/pwa.test.js` and `test/pwa-pages.test.js` to assert the new entries
- [ ] Run `make test`; must pass
- [ ] Commit: `fix(pwa): cache Pagefind index for offline full-text search`

### 5. Make the deploy guarantee explicit
- [ ] In `.github/workflows/build-and-deploy.yml`, after the Pagefind step, add a guard step that fails the job if `dist/pagefind/pagefind.js` or `dist/pagefind/pagefind-entry.json` is missing
- [ ] Extend `test/ci-workflows.test.js` to assert the guard step exists and runs after the Pagefind step
- [ ] Run `make test`; must pass
- [ ] Commit: `ci: fail deploy when Pagefind index is missing`

### 6. Local end-to-end verification
- [ ] Run `make build-sample` then `make pagefind` (or `npx --yes pagefind --site dist`) and confirm `dist/pagefind/pagefind.js` exists
- [ ] Run `make serve` in the background; with a headless browser, load `http://localhost:8080/` and search for a term known to appear in a series description. Confirm results render and the browser console has no 404 for pagefind files. If no headless browser is available, state that and verify with `curl` on the served paths instead
- [ ] Record the verification output in the task notes; no commit

### 7. Pre-merge review handoff
- [ ] Push is NOT part of this plan. Stop after the local commits and report the branch name, commit list, and test results to the user for review
- [ ] Update this file's task checkboxes as each task completes

## Discovered Tasks
- **D1 (blocks task 1 baseline):** `make test` already fails on `main` before any change. Failing test: `test/pagefind.test.js` "runPagefind default CLI runner gracefully skips when pagefind binary is unavailable". Cause: with `npx --no-install`, npm prints `npm ERR! canceled` and `isMissingBinaryError()` in `src/index/pagefind.js` does not match it, so `skipped` is `false`. Proposed fix: add `npm ERR! canceled` (and `canceled` generally) to the regex in `isMissingBinaryError()`, with a unit test using that stderr. Needs approval before work, because it is outside the approved plan.

## Notes
- Branch: `fix/home-pagefind-basepath`, based on `main`. The user reviews and merges into `main`. No push, PR, or remote action without explicit instruction.
- Planning artifacts are tracked. Commit the approved `TODO.md` as `docs(planning): add TODO for Pagefind full-text search fix` before task 1. Status updates are separate `docs(planning):` commits.
- Archive on completion to `planning/TODO_20261130-1.md` (the existing archive is `planning/TODO_20261127-1.md`, so the next sequence for 2026-11-30 is 1). Commit the move as `docs(planning):`.
- Service worker template and generator are under `src/pwa/`; the built `dist/sw.js` is generated, not edited by hand.
- Known risk: a stale service worker in users' browsers may keep serving old `home-app.js` until the cache version changes. Task 4 addresses this.
