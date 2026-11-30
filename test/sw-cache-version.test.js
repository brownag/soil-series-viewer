import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { computeCacheVersion } from "../src/cli/build.js";

const RECORDS = [{ key: "AMADOR" }, { key: "MT._AIRY" }];

test("computeCacheVersion changes when a static client file changes", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "sw-version-test-"));
  try {
    const file = path.join(dir, "home-app.js");
    await fs.writeFile(file, "export const v = 1;\n");

    const before = computeCacheVersion(RECORDS, { staticFiles: [file] });
    assert.equal(computeCacheVersion(RECORDS, { staticFiles: [file] }), before);

    await fs.writeFile(file, "export const v = 2;\n");
    const after = computeCacheVersion(RECORDS, { staticFiles: [file] });
    assert.notEqual(after, before);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("computeCacheVersion keeps the record-based prefix", () => {
  const version = computeCacheVersion(RECORDS, { staticFiles: [] });
  assert.match(version, /^v1-2-[0-9a-f]{8}$/);
});

test("computeCacheVersion without static files still depends on series keys", () => {
  const a = computeCacheVersion(RECORDS);
  const b = computeCacheVersion([{ key: "OTHER" }]);
  assert.notEqual(a, b);
});
