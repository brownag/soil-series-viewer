import test from "node:test";
import assert from "node:assert/strict";

import {
  MIN_SOIL_PROFILES_VERSION,
  SOIL_PROFILES_VERSION,
  isVersionAtLeast,
} from "../src/lib/soil-profiles.js";

test("isVersionAtLeast compares major.minor.patch versions", () => {
  assert.equal(isVersionAtLeast("0.4.0", "0.4.0"), true);
  assert.equal(isVersionAtLeast("0.10.0", "0.4.0"), true);
  assert.equal(isVersionAtLeast("0.3.9", "0.4.0"), false);
  assert.equal(isVersionAtLeast(null, "0.4.0"), false);
});

test("local SoilProfiles.js version satisfies MIN_SOIL_PROFILES_VERSION", () => {
  assert.equal(
    isVersionAtLeast(SOIL_PROFILES_VERSION, MIN_SOIL_PROFILES_VERSION),
    true,
    `Expected SOIL_PROFILES_VERSION (${SOIL_PROFILES_VERSION}) >= ${MIN_SOIL_PROFILES_VERSION}`
  );
});
