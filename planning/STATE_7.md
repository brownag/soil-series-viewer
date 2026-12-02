# Orchestration 7 State (`planning/STATE_7.md`)

Last Updated: 2026-12-01
Plan: `planning/EXECUTION_PLAN_7.md`

## Baseline Checklist
- [x] Local `../SoilProfiles.js` on `fix/nameless-horizons` (`0.4.0` provisional) built in `dist/index.js`
- [x] `node --test test/profile-sketch.test.js` passes (6/6) prior to Wave 1
- [x] `planning/GOALS.md` updated with G33 (Circled), G34 (Sequenced), G15 (Backlog), G18 (core closed)

## Wave Board

| Wave | Task ID | Goal | Status | Commit |
|---|---|---|---|---|
| 1 | 7.1.1 | G33 (`horizonLabelLeaders: true`) | done | `02147ff` |
| 1 | 7.1.2 | G34 (`SOIL_PROFILES_REF` + version guard) | done | `27f90d9` |
| 1 | 7.1.3 | G15 (`src/render/not-found-page.js`) | done | `0d503b6` |
| 2 | 7.2.1 | G15 (emit `404.html` in `build.js`) | done | `17e064d` |

## Task Reports

### 7.1.1
- **Status:** done (`02147ff`)
- **Files:** `src/render/profile-sketch.js`, `test/profile-sketch.test.js`
- **Tests:** `node --test test/profile-sketch.test.js` — 9/9 pass
- **Notes:** Default width set to `200`, manual `15px` / `depthAnnotations` workaround removed, `horizonLabelLeaders: true` enabled. Verified `14.7px` `Bh` gets inside label only, `<12px` gets leader only, long names get leaders, nameless horizons do not throw.

### 7.1.2
- **Status:** done (`27f90d9`)
- **Files:** `src/lib/soil-profiles.js`, `.github/workflows/test.yml`, `.github/workflows/build-and-deploy.yml`, `test/soil-profiles-lib.test.js`
- **Tests:** `node --test test/soil-profiles-lib.test.js` — 5/5 pass
- **Notes:** Exported `MIN_SOIL_PROFILES_VERSION = "0.4.0"`, `SOIL_PROFILES_VERSION`, and `isVersionAtLeast()`. Both CI workflows now pin `SOIL_PROFILES_REF: main` via `--branch "$SOIL_PROFILES_REF"`.

### 7.1.3
- **Status:** done (`0d503b6`)
- **Files:** `src/render/not-found-page.js`, `test/not-found-page.test.js`
- **Tests:** `node --test test/not-found-page.test.js` — 9/9 pass
- **Notes:** Added `resolveCanonicalSeriesPath()`, `deriveBasePath()`, and `renderNotFoundPage()` with zero-dependency inline `HEAD`-probe redirector and fallback home search link. Ready for `7.2.1` integration in `build.js`.

### 7.2.1
- **Status:** done (`17e064d`)
- **Files:** `src/cli/build.js`, `test/build-cli.test.js`
- **Tests:** `node --test test/build-cli.test.js` — 5/5 pass
- **Notes:** Wired `renderNotFoundPage()` into `buildSite()` to emit root `404.html` alongside `index.html`.

## Full Suite Verification
- `node --test test/*.test.js` — 192/193 pass (sole failure is pre-existing local `test/loader.test.js:164` SCDB row count `26573 !== 26668`). Zero regressions.
