# TODO

## Goal
Show more horizon IDs on the series profile sketch by (a) making the sketch taller and (b) adding opt-in leader labels to SoilProfiles.js depth annotations, released as SoilProfiles.js 0.3.1 on npm, and consumed here.

## Decisions (from user answers)
- Branch in this repo: `feat/profile-sketch-labels`, created from freshly fetched `origin/main` (7d754cb).
- Upstream work: branch `feat/annotation-leaders` in `brownag/SoilProfiles.js`, from `origin/main` (3c3df26), pushed and opened as a PR. No direct push to `main`.
- Upstream version: `0.3.1` (patch; leader mode is opt-in, so default output is unchanged).
- Sibling checkout `/home/andrew/workspace/SoilProfiles.js`: switch to `main` fast-forward only, rebuild `dist/`. Leave `feat/munsell-low-value-fit` and its untracked files untouched.
- Sketch height: scale with profile depth, `height = max(320, maxDepth * k)`, with `k` chosen by checking the rendered output (starting value 5).
- Planning artifacts (this `TODO.md`, progress notes) are tracked, as in `planning/`. Planning commits use `docs(planning):`.
- Publishing to npm requires a separate explicit "publish" from the user; it is not covered by this plan's approval.

## Tasks

### 1. Branches and baseline
- [x] In this repo, `git fetch origin` and confirm local `main` fast-forwards to `origin/main` (7d754cb); update `main` only with `git merge --ff-only`
- [x] Create `feat/profile-sketch-labels` from `main`; confirm working tree is clean first (currently clean on `fix/home-pagefind-basepath`, which is left as is)
- [x] Run `make test` on the new branch; record the baseline pass count
- [x] In the sibling checkout, confirm it is clean apart from the known untracked files, then `git fetch origin` and `git switch main` followed by `git merge --ff-only origin/main` (expect `3c3df26` or later)
- [x] Run the upstream build and test commands on `main` to record a baseline (`npm test`, `npm run build`)

### 2. Upstream: leader-label tests (SoilProfiles.js)
- [x] Create branch `feat/annotation-leaders` from `main` in the sibling checkout
- [x] Read `tests/annotations.test.ts` and `src/render/annotations.ts` to match existing test style and annotation API
- [x] Add failing tests in `tests/annotations.test.ts`: (a) a depth-range annotation with `leader: true` emits a line from the horizon midpoint to the label column; (b) labels that would overlap are spaced vertically; (c) without `leader`, output is unchanged from `main`
- [x] Confirm the new tests fail before implementation

### 3. Upstream: implement leader labels
- [x] Add an opt-in `leader` flag (and optionally a label column offset option) to the depth annotation type in `src/core/types.ts`
- [x] In `src/render/annotations.ts`, when `leader` is set, draw a short line from the horizon midpoint (inside the profile's right edge) to the label column, and place the label at the adjusted y position
- [x] Add a simple vertical-spacing pass so labels in the same column do not overlap
- [x] Make the new tests pass; `npm test` passes in full
- [x] Add a NEWS.md entry for 0.3.1 describing the leader option and that defaults are unchanged
- [x] Commit: `feat(annotations): add opt-in leader lines for depth annotations`
- [x] Commit: `docs: note leader labels in 0.3.1 NEWS` (if not already in the feature commit)

### 4. Upstream: version, PR, and build (no publish yet)
- [x] Bump `package.json` version to `0.3.1` in the same branch (separate commit: `chore(release): 0.3.1`)
- [x] Run `npm run build` and confirm `dist/index.js` and `dist/render/annotations.js` contain the leader code
- [ ] Push `feat/annotation-leaders` to `origin` and open a PR against `main` with `gh pr create`, using a body without attribution trailers
- [ ] Stop and report the PR URL; wait for the user to approve merge and npm publish before continuing

### 5. Upstream: publish (only after explicit user approval)
- [ ] After the PR is merged, `git switch main`, `git fetch origin`, and `git merge --ff-only origin/main` in the sibling checkout
- [ ] Publish `soilprofiles@0.3.1` to npm (user runs or explicitly approves the command)
- [ ] Tag `v0.3.1` and push the tag (only after approval)

### 6. Consume leaders in the viewer (this repo)
- [x] Rebuild the sibling `dist/` from `main` at the released version so `SOIL_PROFILES_PATH` points at it
- [x] Add a test in `test/` that `renderProfileSketch` emits depth annotations with leader lines for horizons too thin to label inside (`hHeight <= 8`)
- [x] Update `src/render/profile-sketch.js` to pass each horizon as a depth annotation with `leader: true` for thin horizons only
- [x] Confirm the new test fails before the change and passes after
- [x] Commit: `feat(sketch): label thin horizons with leader lines`

### 7. Taller sketch
- [x] Replace the fixed `height=320` default in `DEFAULT_SKETCH_OPTIONS` with a depth-scaled height: `height = max(320, maxDepth * k)`
- [x] Add a test that a 150 cm profile renders taller than a 60 cm profile, and that the minimum height is kept
- [x] Check `.osd-pedon-sketch` CSS in `src/styles/usdastyle.css` and the mobile breakpoint so the taller sketch does not overflow
- [x] Build the site (`make build-sample`) and inspect a series page with thin horizons in a browser or by reading the SVG; record which IDs now show
- [x] Commit: `feat(sketch): scale sketch height with profile depth`

### 8. Verification and wrap-up
- [ ] Run `make test` in this repo; all tests pass
- [ ] Add a `docs(planning):` commit marking tasks done in this `TODO.md`
- [ ] Report the branch, the PR URL, and the commit list to the user

## Discovered Tasks
- Sketch column CSS (`.osd-pedon-sketch` width 140px -> 200px) needed so the 200 px SVG is not scaled down; done in the depth-scaled height commit.
- `origin/main` of this repo moved to `fb3cc4e` (PR #1 merge) after the plan was written; branch was created from that.
- Sibling `origin/main` is `3c3df26`; the upstream branch `feat/annotation-leaders` is built from it.

## Status (as of this run)
- Done: tasks 1, 2, 3, 6, 7, and the local parts of 4 (version 0.3.1 bump and build).
- Stopped before task 4 push/PR and task 5 (npm publish, tag): the skill rules require explicit user approval for push, PR and publish.

## Notes
- Upstream `depthAnnotations` already exist (commit 570d783 "feat: annotations"); leader lines do not exist in 0.3.0 or `origin/main`. This plan adds them as opt-in.
- Upstream `origin/main` has a `v0.3.0` tag. The sibling `package.json` on `main` should say 0.3.0 before the 0.3.1 bump; confirm when switching branches.
- Publishing to npm and tagging are outward-facing and need explicit user approval (task 5).
- The viewer's CI clones upstream from GitHub, so the viewer depends on the release/merge being on `main` before CI can pick up leaders.
