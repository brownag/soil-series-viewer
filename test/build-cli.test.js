import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { DEFAULT_SC_PATH, DEFAULT_SKB_DIR, loadCorpus } from "../src/loader/index.js";
import {
  CLIENT_ASSET_FILES,
  buildSite,
  parseCliArgs,
  sourceSnapshotDate,
} from "../src/cli/build.js";

const execFileAsync = promisify(execFile);
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

test("parseCliArgs parses --pagefind flag with false default and preserves other flags", () => {
  const defaults = parseCliArgs([]);
  assert.equal(defaults.pagefind, false);
  assert.equal(defaults.help, false);
  assert.equal(defaults.limit, null);
  assert.equal(defaults.seriesFilter, null);

  const withPagefind = parseCliArgs([
    "--series",
    "AMADOR,MT._AIRY",
    "--limit",
    "2",
    "--out",
    "out-dir",
    "--pagefind",
  ]);
  assert.equal(withPagefind.pagefind, true);
  assert.deepEqual(withPagefind.seriesFilter, ["AMADOR", "MT._AIRY"]);
  assert.equal(withPagefind.limit, 2);
  assert.equal(withPagefind.outDir, "out-dir");
});

test("CLI --help documents --pagefind flag", async () => {
  const { stdout } = await execFileAsync(
    process.execPath,
    [path.join(REPO_ROOT, "src/cli/build.js"), "--help"],
    { cwd: REPO_ROOT }
  );
  assert.match(stdout, /--pagefind/);
});

test("CLIENT_ASSET_FILES includes filter-state.js, fulltext-search.js, profile-html-export.js, and profile-interactive.js in sorted order", () => {
  assert.ok(CLIENT_ASSET_FILES.includes("filter-state.js"));
  assert.ok(CLIENT_ASSET_FILES.includes("fulltext-search.js"));
  assert.ok(CLIENT_ASSET_FILES.includes("profile-html-export.js"));
  assert.ok(CLIENT_ASSET_FILES.includes("profile-interactive.js"));
  const sorted = [...CLIENT_ASSET_FILES].sort();
  assert.deepEqual(CLIENT_ASSET_FILES, sorted);
});

test("buildSite emits manifest.json, deterministic sw.js, client modules, and interactive/Pagefind series HTML", async (t) => {
  const tmpRoot = await fsp.mkdtemp(path.join(os.tmpdir(), "ssv-build-cli-"));
  t.after(async () => {
    await fsp.rm(tmpRoot, { recursive: true, force: true });
  });

  const outA = path.join(tmpRoot, "site-a");
  const outB = path.join(tmpRoot, "site-b");
  const outC = path.join(tmpRoot, "site-c");

  const summaryA = await buildSite({
    seriesFilter: ["AMADOR", "MT._AIRY"],
    outDir: outA,
  });
  const summaryB = await buildSite({
    seriesFilter: ["AMADOR", "MT._AIRY"],
    outDir: outB,
  });
  const summaryC = await buildSite({
    seriesFilter: ["AMADOR"],
    outDir: outC,
  });

  assert.equal(summaryA.builtCount, 2);
  assert.equal(summaryA.pagefindResult, null);
  assert.ok(summaryA.stripShards >= 2);
  assert.ok(summaryA.taxonomyOrders >= 1);
  assert.ok(summaryA.glossaryTerms >= 1);
  assert.equal(summaryA.qaSummary.totalRecords, 2);

  // manifest.json exists and is valid JSON
  const manifestPath = path.join(outA, "manifest.json");
  assert.ok(fs.existsSync(manifestPath), "manifest.json should exist");
  const manifest = JSON.parse(await fsp.readFile(manifestPath, "utf8"));
  assert.equal(manifest.short_name, "Soil OSD");
  assert.equal(manifest.theme_color, "#1a472a");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);

  // sw.js exists, is syntactically valid JS, and has deterministic CACHE_VERSION
  const swPathA = path.join(outA, "sw.js");
  const swPathB = path.join(outB, "sw.js");
  const swPathC = path.join(outC, "sw.js");
  assert.ok(fs.existsSync(swPathA), "sw.js should exist");

  const [swA, swB, swC] = await Promise.all([
    fsp.readFile(swPathA, "utf8"),
    fsp.readFile(swPathB, "utf8"),
    fsp.readFile(swPathC, "utf8"),
  ]);
  assert.doesNotThrow(() => new Function(swA));

  // Every precached STATIC path must exist, or cache.addAll() rejects and the
  // updated worker never calls skipWaiting() (stuck "waiting" until tabs close).
  const staticPaths = JSON.parse(swA.match(/const STATIC_PATHS = (\[[\s\S]*?\]);/)[1]);
  for (const p of staticPaths) {
    assert.ok(fs.existsSync(path.join(outA, p || "index.html")), `precached path missing from build: ${p}`);
  }

  const versionA = swA.match(/const CACHE_VERSION = "([^"]+)";/)?.[1];
  const versionB = swB.match(/const CACHE_VERSION = "([^"]+)";/)?.[1];
  const versionC = swC.match(/const CACHE_VERSION = "([^"]+)";/)?.[1];
  assert.ok(versionA && versionA.startsWith("v1-2-"), `unexpected CACHE_VERSION: ${versionA}`);
  assert.equal(versionA, versionB, "CACHE_VERSION should be deterministic for identical corpus");
  assert.notEqual(versionA, versionC, "CACHE_VERSION should change when corpus records change");

  // Client interactive & fulltext modules emitted under client/ and assets/
  for (const relPath of [
    "client/filter-state.js",
    "client/fulltext-search.js",
    "client/profile-html-export.js",
    "client/profile-interactive.js",
    "client/strip-svg.js",
    "assets/filter-state.js",
    "assets/fulltext-search.js",
    "assets/profile-html-export.js",
    "assets/profile-interactive.js",
  ]) {
    const fullPath = path.join(outA, relPath);
    assert.ok(fs.existsSync(fullPath), `expected ${relPath} to exist`);
    const stat = await fsp.stat(fullPath);
    assert.ok(stat.size > 0, `${relPath} should be non-empty`);
  }

  // Built series HTML contains data-pagefind-body and valid #osd-profile-data JSON
  const amadorHtml = await fsp.readFile(
    path.join(outA, "OSD_Docs", "A", "AMADOR.html"),
    "utf8"
  );
  assert.ok(amadorHtml.includes("data-pagefind-body"), "series HTML should include data-pagefind-body");
  assert.ok(
    amadorHtml.includes('data-pagefind-meta="series"'),
    "series HTML should include Pagefind series metadata"
  );
  const profileDataMatch = amadorHtml.match(
    /<script type="application\/json" id="osd-profile-data">([\s\S]*?)<\/script>/
  );
  assert.ok(profileDataMatch, "series HTML should embed #osd-profile-data");
  const profileData = JSON.parse(profileDataMatch[1]);
  assert.equal(profileData.key, "AMADOR");
  assert.ok(Array.isArray(profileData.horizons) && profileData.horizons.length > 0);
  assert.ok(amadorHtml.includes('src="../../client/profile-interactive.js"'));
  assert.ok(amadorHtml.includes('data-export-html="AMADOR.html"'));
  assert.ok(amadorHtml.includes('href="../../manifest.json"'));
  assert.ok(amadorHtml.includes("../../sw.js"));

  // Home page includes full-text search panel and PWA integration
  const indexHtml = await fsp.readFile(path.join(outA, "index.html"), "utf8");
  assert.ok(indexHtml.includes('id="fulltext-search-panel"'));
  assert.ok(indexHtml.includes('href="./manifest.json"'));
  assert.ok(indexHtml.includes("./sw.js"));

  // 404.html exists at site root and contains canonical redirector markup
  const notFoundPath = path.join(outA, "404.html");
  assert.ok(fs.existsSync(notFoundPath), "404.html should exist");
  const notFoundHtml = await fsp.readFile(notFoundPath, "utf8");
  assert.ok(notFoundHtml.includes("seriesNameToKey"));
  assert.ok(notFoundHtml.includes('id="nf-not-found"'));
  assert.ok(notFoundHtml.includes('id="nf-home-link"'));
});

test("buildSite invokes pagefindRunner(outDir) when pagefind: true and returns pagefindResult", async (t) => {
  const tmpOut = await fsp.mkdtemp(path.join(os.tmpdir(), "ssv-build-pf-"));
  t.after(async () => {
    await fsp.rm(tmpOut, { recursive: true, force: true });
  });

  const calls = [];
  const summary = await buildSite({
    seriesFilter: ["AMADOR"],
    outDir: tmpOut,
    pagefind: true,
    pagefindRunner: async (targetOutDir) => {
      calls.push({
        outDir: targetOutDir,
        hasIndex: fs.existsSync(path.join(targetOutDir, "index.html")),
        hasSeries: fs.existsSync(path.join(targetOutDir, "OSD_Docs", "A", "AMADOR.html")),
      });
      return { ok: true, skipped: false, indexedPages: 1 };
    },
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].outDir, path.resolve(tmpOut));
  assert.equal(calls[0].hasIndex, true);
  assert.equal(calls[0].hasSeries, true);
  assert.deepEqual(summary.pagefindResult, {
    ok: true,
    skipped: false,
    indexedPages: 1,
  });

  // Missing-binary error in runner degrades gracefully via runPagefind
  const fallbackOut = path.join(tmpOut, "fallback");
  const fallbackSummary = await buildSite({
    seriesFilter: ["AMADOR"],
    outDir: fallbackOut,
    pagefind: true,
    pagefindRunner: async () => {
      const err = new Error("spawn npx ENOENT");
      err.code = "ENOENT";
      throw err;
    },
  });
  assert.equal(fallbackSummary.pagefindResult.ok, false);
  assert.equal(fallbackSummary.pagefindResult.skipped, true);
  assert.match(fallbackSummary.pagefindResult.reason, /ENOENT/);
});

test("G56: SKB-only series are reported, not published, and pruned from a restored OSD_Docs", async (t) => {
  const tmpRoot = await fsp.mkdtemp(path.join(os.tmpdir(), "ssv-build-g56-"));
  t.after(() => fsp.rm(tmpRoot, { recursive: true, force: true }));

  // Fixture: SC lists only AMADOR; SKB also has DROPPED (deleted from SC).
  const scLines = (await fsp.readFile(DEFAULT_SC_PATH, "utf8")).split("\n");
  const amadorLine = scLines.find((l) => l.includes(',"AMADOR",'));
  assert.ok(amadorLine, "Expected AMADOR row in SCDB.csv");
  const scPath = path.join(tmpRoot, "SCDB.csv");
  await fsp.writeFile(scPath, [scLines[0], amadorLine].join("\n") + "\n");
  const skbDir = path.join(tmpRoot, "skb");
  const amadorJson = path.join(DEFAULT_SKB_DIR, "A/AMADOR.json");
  for (const rel of ["A/AMADOR.json", "D/DROPPED.json"]) {
    await fsp.mkdir(path.join(skbDir, path.dirname(rel)), { recursive: true });
    await fsp.copyFile(amadorJson, path.join(skbDir, rel));
  }

  const { records, report } = await loadCorpus({ scPath, skbDir });
  assert.deepEqual(records.map((r) => r.key), ["AMADOR"]);
  assert.deepEqual(report.skbOnlyKeys, ["DROPPED"]);
  const filtered = await loadCorpus({ scPath, skbDir, seriesFilter: ["DROPPED"] });
  assert.equal(filtered.records.length, 0);

  // Simulate an incremental cache restored from a build that published DROPPED.
  const outDir = path.join(tmpRoot, "dist");
  const stale = ["html", "txt", "json"].map((ext) => path.join(outDir, "OSD_Docs/D", `DROPPED.${ext}`));
  await fsp.mkdir(path.join(outDir, "OSD_Docs/D"), { recursive: true });
  await Promise.all(stale.map((f) => fsp.writeFile(f, "stale")));

  const summary = await buildSite({ scPath, skbDir, outDir, incremental: true });
  assert.deepEqual(summary.prunedKeys, ["DROPPED"]);
  assert.ok(stale.every((f) => !fs.existsSync(f)));
  assert.ok(fs.existsSync(path.join(outDir, "OSD_Docs/A/AMADOR.html")));
  const cache = JSON.parse(await fsp.readFile(path.join(outDir, ".build-cache.json"), "utf8"));
  assert.deepEqual(Object.keys(cache.hashes), ["AMADOR"]);

  // When a previously published series is pruned, retained cached pages rebuild
  // so competing-series and cross-links do not point to deleted pages.
  await fsp.writeFile(path.join(outDir, "OSD_Docs/D/DROPPED2.html"), "stale");
  const rebuildSummary = await buildSite({ scPath, skbDir, outDir, incremental: true });
  assert.deepEqual(rebuildSummary.prunedKeys, ["DROPPED2"]);
  assert.equal(rebuildSummary.rebuiltCount, 1);
  assert.equal(rebuildSummary.skippedCount, 0);

  // G57: fixture sources are not git checkouts, so snapshot dates are null.
  const qa = JSON.parse(await fsp.readFile(path.join(outDir, "data/qa-report.json"), "utf8"));
  assert.equal(qa.sourceDates.sc, null);
  assert.equal(qa.sourceDates.skb, null);
});

test("G57: sourceSnapshotDate reads the last git commit date of a file or directory", () => {
  assert.match(sourceSnapshotDate(path.join(REPO_ROOT, "package.json")), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(sourceSnapshotDate(path.join(REPO_ROOT, "src")), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(sourceSnapshotDate(os.tmpdir()), null);
  assert.equal(sourceSnapshotDate(path.join(REPO_ROOT, "no-such-file")), null);
});
