/**
 * Configurable CJS loader wrapper for upstream SoilProfiles.js.
 * Resolves `process.env.SOIL_PROFILES_PATH` when set, falling back to the
 * default sibling workspace build at `/home/andrew/workspace/SoilProfiles.js/dist/index.js`.
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

export const DEFAULT_SOIL_PROFILES_PATH =
  process.env.SOIL_PROFILES_PATH ||
  "/home/andrew/workspace/SoilProfiles.js/dist/index.js";

export const MIN_SOIL_PROFILES_VERSION = "0.4.0";

function readSoilProfilesVersion(entryPath) {
  try {
    const pkgPath = path.resolve(path.dirname(entryPath), "..", "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    return typeof pkg?.version === "string" && pkg.version.trim()
      ? pkg.version.trim()
      : null;
  } catch {
    return null;
  }
}

export const SOIL_PROFILES_VERSION = readSoilProfilesVersion(
  DEFAULT_SOIL_PROFILES_PATH
);

function parseSemver(version) {
  if (typeof version !== "string") return null;
  const match = version.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(-[^+]+)?/);
  return match
    ? [Number(match[1]), Number(match[2]), Number(match[3]), Boolean(match[4])]
    : null;
}

/**
 * Compare two `major.minor.patch` version strings (`actual >= minimum`).
 */
export function isVersionAtLeast(actual, minimum) {
  const a = parseSemver(actual);
  const b = parseSemver(minimum);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  // ponytail: a prerelease sorts below its release; prerelease identifiers are
  // not ordered against each other (fine while the minimum is a plain release).
  return !a[3] || b[3];
}

const require = createRequire(import.meta.url);
const soilProfiles = require(DEFAULT_SOIL_PROFILES_PATH);

export const {
  DATA_MAPS,
  SoilProfile,
  SoilProfileCollection,
  mapToHorizon,
  munsellToHex,
  renderStaticSVG,
} = soilProfiles;
