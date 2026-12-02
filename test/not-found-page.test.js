import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { normalizeBasePath, renderNotFoundPage } from "../src/render/not-found-page.js";

async function run(pathname, { basePath = "/", exists = true } = {}) {
  const html = renderNotFoundPage({ basePath });
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const el = () => ({ hidden: false, href: null });
  const elements = { "nf-status": { ...el(), hidden: true }, "nf-not-found": el() };
  const fetched = [];
  const replaced = [];
  vm.runInNewContext(script, {
    document: { getElementById: (id) => elements[id] },
    location: { pathname, replace: (u) => replaced.push(u) },
    fetch: async (url, opts) => {
      fetched.push(`${opts.method} ${url}`);
      return { ok: exists };
    },
  });
  await new Promise((r) => setImmediate(r));
  return { html, fetched, replaced, notFoundShown: !elements["nf-not-found"].hidden };
}

test("normalizeBasePath", () => {
  assert.equal(normalizeBasePath(), "/");
  assert.equal(normalizeBasePath(""), "/");
  assert.equal(normalizeBasePath("/soil-series-viewer"), "/soil-series-viewer/");
  assert.equal(normalizeBasePath("soil/"), "/soil/");
});

test("404 script redirects series slugs to canonical pages", async () => {
  const cases = [
    ["/amador", "/OSD_Docs/A/AMADOR.html"],
    ["/AMADOR.html", "/OSD_Docs/A/AMADOR.html"],
    ["/san-joaquin", "/OSD_Docs/S/SAN_JOAQUIN.html"],
    ["/osd/S/San%20Joaquin.html", "/OSD_Docs/S/SAN_JOAQUIN.html"],
    ["/osd/m/mt._airy.html", "/OSD_Docs/M/MT._AIRY.html"],
    ["/kana`a", "/OSD_Docs/K/KANA%40A.html"],
    ["/O%27BRIEN", "/OSD_Docs/O/O'BRIEN.html"],
  ];
  for (const [path, target] of cases) {
    const r = await run(path);
    assert.deepEqual(r.replaced, [target], path);
  }
});

test("404 script uses the configured base path", async () => {
  const r = await run("/soil/amador", { basePath: "/soil" });
  assert.deepEqual(r.fetched, ["HEAD /soil/OSD_Docs/A/AMADOR.html"]);
  assert.deepEqual(r.replaced, ["/soil/OSD_Docs/A/AMADOR.html"]);
  assert.match(r.html, /href="\/soil\/index\.html"/);
});

test("404 script shows not-found when no page exists or path is already canonical", async () => {
  const missing = await run("/nonexistent", { exists: false });
  assert.deepEqual(missing.replaced, []);
  assert.equal(missing.notFoundShown, true);

  const canonical = await run("/OSD_Docs/A/AMADOR.html");
  assert.deepEqual(canonical.fetched, []);
  assert.equal(canonical.notFoundShown, true);

  const root = await run("/");
  assert.deepEqual(root.fetched, []);
  assert.equal(root.notFoundShown, true);
});

test("renderNotFoundPage escapes base path and script terminators", () => {
  const html = renderNotFoundPage({ basePath: '/a"</script><x>' });
  assert.equal(html.match(/<\/script>/g).length, 1);
  assert.ok(!html.includes('"<x>'));
});
