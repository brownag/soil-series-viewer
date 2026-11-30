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
- [x] Create branch `fix/home-pagefind-basepath` from `main`; confirm the working tree is clean before branching
- [x] Run `make test` on the untouched branch: 1 test failing (D1); after D1 fix, 154 of 154 pass

### 2. Failing test for the path bug
- [x] Add a test in `test/pagefind.test.js` that builds the home page's default Pagefind URL from a page base (`https://example.test/soil-series-viewer/`) and asserts it resolves to `.../soil-series-viewer/pagefind/pagefind.js`, not `.../assets/pagefind/...`
- [x] Confirm the new test fails before the fix
- [x] Commit the failing test together with the fix in task 3 (no separate red commit)

### 3. Resolve the Pagefind URL against the page, not the module
- [x] In `src/client/home-app.js`, compute the default `basePath` with `resolvePagefindBasePath(doc.baseURI)` (new helper), keeping `HOME_APP_PAGEFIND_PATH` as an override
- [x] Keep `DEFAULT_PAGEFIND_PATH` in `src/client/fulltext-search.js` working for direct callers, and document in its JSDoc that relative paths resolve against the module URL
- [x] Run the new test and `make test`; both must pass
- [x] Commit: `fix(search): resolve Pagefind index against page base URL`

### 4. Service worker
- [x] (Adjusted, see D2) Pagefind files are not added to the precache list: `addAll` would fail install when no index exists, and the fetch handler already caches Pagefind fragments network-first once fetched
- [x] Bump the cache version: now includes a hash of the static client JS and CSS (see D2); covered by `test/sw-cache-version.test.js`
- [x] (Covered by D2) Update the cache-version tests
- [x] Run `make test`; must pass
- [x] Commit: `fix(pwa): bump service worker cache version when static assets change` (860f95c)

### 5. Make the deploy guarantee explicit
- [x] In `.github/workflows/build-and-deploy.yml`, after the Pagefind step, add a guard step that fails the job if `dist/pagefind/pagefind.js` or `dist/pagefind/pagefind-entry.json` is missing
- [x] Extend `test/ci-workflows.test.js` to assert the guard step exists and runs after the Pagefind step
- [x] Run `make test`; must pass
- [x] Commit: `ci: fail deploy when Pagefind index is missing` (a8b5c96)

### 6. Local end-to-end verification
- [x] Run `make build-sample` then `make pagefind` (or `npx --yes pagefind --site dist`) and confirm `dist/pagefind/pagefind.js` exists
- [x] Browser check via Chrome DevTools protocol on a sample build: "temperature" returns 2 matching pages (AMADOR, MT. AIRY); the page requests `/pagefind/pagefind-entry.json` and no `/assets/pagefind` request. Same probe on `main` returns "index unavailable" with a 404 on `/assets/pagefind/pagefind.js`. Note: port 8080 was occupied by another process, so tests used 8091 and 8092
- [x] Recorded: SW `CACHE_VERSION` differs (`v1-2-24e2e3ec` fixed vs `v1-2-0e1d77a3` main); no commit needed

### 7. Pre-merge review handoff
- [ ] Push is NOT part of this plan. Stop after the local commits and report the branch name, commit list, and test results to the user for review
- [ ] Update this file's task checkboxes as each task completes

## Discovered Tasks
- **D2 (task 4 scope):** Service worker cache is cache-first for `client/*.js`, but `CACHE_VERSION` came only from series keys, so JS fixes never reached returning visitors. Changed `computeCacheVersion` in `src/cli/build.js` to also hash the static client JS and CSS, and exported it. Pagefind files are not precached (see task 4).
- **D1 (resolved in bc3b59b; was blocking task 1 baseline):** `make test` already fails on `main` before any change. Failing test: `test/pagefind.test.js` "runPagefind default CLI runner gracefully skips when pagefind binary is unavailable". Cause: with `npx --no-install`, npm prints `npm ERR! canceled` and `isMissingBinaryError()` in `src/index/pagefind.js` does not match it, so `skipped` is `false`. Proposed fix: add `npm ERR! canceled` (and `canceled` generally) to the regex in `isMissingBinaryError()`, with a unit test using that stderr. Needs approval before work, because it is outside the approved plan.

## Notes
- Branch: `fix/home-pagefind-basepath`, based on `main`. The user reviews and merges into `main`. No push, PR, or remote action without explicit instruction.
- Planning artifacts are tracked. Commit the approved `TODO.md` as `docs(planning): add TODO for Pagefind full-text search fix` before task 1. Status updates are separate `docs(planning):` commits.
- Archive on completion to `planning/TODO_20261130-1.md` (the existing archive is `planning/TODO_20261127-1.md`, so the next sequence for 2026-11-30 is 1). Commit the move as `docs(planning):`.
- Service worker template and generator are under `src/pwa/`; the built `dist/sw.js` is generated, not edited by hand.
- Known risk: a stale service worker in users' browsers may keep serving old `home-app.js` until the cache version changes. Task 4 addresses this.
