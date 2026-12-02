import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

import {
  deriveBasePath,
  escapeHtml,
  renderNotFoundPage,
  resolveCanonicalSeriesPath,
} from "../src/render/not-found-page.js";

test("resolveCanonicalSeriesPath: shorthand series slugs", () => {
  assert.equal(resolveCanonicalSeriesPath("/amador"), "OSD_Docs/A/AMADOR.html");
  assert.equal(resolveCanonicalSeriesPath("/amador/"), "OSD_Docs/A/AMADOR.html");
  assert.equal(
    resolveCanonicalSeriesPath("/amador.html"),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(resolveCanonicalSeriesPath("/AMADOR"), "OSD_Docs/A/AMADOR.html");
  assert.equal(resolveCanonicalSeriesPath("amador"), "OSD_Docs/A/AMADOR.html");
  assert.equal(
    resolveCanonicalSeriesPath("/amador?tab=profile#horizons"),
    "OSD_Docs/A/AMADOR.html"
  );
});

test("resolveCanonicalSeriesPath: legacy OSD_Docs and osd paths", () => {
  assert.equal(
    resolveCanonicalSeriesPath("/OSD_Docs/a/amador.html"),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/osd/a/amador.html"),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/OSD/A/amador"),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/osd_docs/amador.html"),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/osd/S/San%20Joaquin.html"),
    "OSD_Docs/S/SAN_JOAQUIN.html"
  );
});

test("resolveCanonicalSeriesPath: spaces, hyphens, underscores, and punctuation", () => {
  assert.equal(
    resolveCanonicalSeriesPath("/OSD_Docs/S/SAN%20JOAQUIN.html"),
    "OSD_Docs/S/SAN_JOAQUIN.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/san-joaquin"),
    "OSD_Docs/S/SAN_JOAQUIN.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/san_joaquin"),
    "OSD_Docs/S/SAN_JOAQUIN.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/san--__ joaquin"),
    "OSD_Docs/S/SAN_JOAQUIN.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/st.%20clair!"),
    "OSD_Docs/S/ST._CLAIR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/osd/m/mt._airy.html"),
    "OSD_Docs/M/MT._AIRY.html"
  );
  assert.equal(resolveCanonicalSeriesPath("/kana`a"), "OSD_Docs/K/KANA%40A.html");
  assert.equal(
    resolveCanonicalSeriesPath("/osd/o/O%27BRIEN.html"),
    "OSD_Docs/O/O'BRIEN.html"
  );
});

test("resolveCanonicalSeriesPath: GitHub Pages basePath handling", () => {
  assert.equal(
    resolveCanonicalSeriesPath("/soil-series-viewer/amador", "/soil-series-viewer"),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath(
      "/soil-series-viewer/amador/",
      "/soil-series-viewer/"
    ),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath(
      "/soil-series-viewer/OSD_Docs/a/amador.html",
      "/soil-series-viewer/"
    ),
    "OSD_Docs/A/AMADOR.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath(
      "/soil-series-viewer/osd/S/San%20Joaquin.html",
      "/soil-series-viewer"
    ),
    "OSD_Docs/S/SAN_JOAQUIN.html"
  );
  assert.equal(
    resolveCanonicalSeriesPath("/soil-series-viewer", "/soil-series-viewer"),
    null
  );
  assert.equal(
    resolveCanonicalSeriesPath("/soil-series-viewer/", "/soil-series-viewer/"),
    null
  );
  assert.equal(
    resolveCanonicalSeriesPath("/other-site/amador", "/soil-series-viewer"),
    null
  );
});

test("resolveCanonicalSeriesPath: returns null for non-series and invalid paths", () => {
  const nonSeries = [
    "",
    "/",
    null,
    undefined,
    123,
    "/index.html",
    "/404.html",
    "/taxonomy",
    "/taxonomy/index.html",
    "/glossary",
    "/glossary/index.html",
    "/data/search-index.json",
    "/assets/home-app.js",
    "/styles/home.css",
    "/client/home-app.js",
    "/pagefind/pagefind.js",
    "/manifest.json",
    "/sw.js",
    "/123",
    "/404",
    "/_amador",
    "/---",
    "/foo/bar",
    "/osd/a",
    "/osd/1/amador.html",
    "/OSD_Docs/A/index.html",
  ];

  for (const input of nonSeries) {
    assert.equal(
      resolveCanonicalSeriesPath(input),
      null,
      `Expected null for ${String(input)}`
    );
  }
});

test("deriveBasePath: detects root, OSD prefix, and GitHub Pages repo subpaths", () => {
  assert.equal(deriveBasePath("/amador", "example.com"), "/");
  assert.equal(deriveBasePath("//attacker.example/osd/a/amador", "example.com"), "/attacker.example/");
  assert.equal(deriveBasePath("/OSD_Docs/a/amador.html", "example.com"), "/");
  assert.equal(
    deriveBasePath("/soil-series-viewer/amador", "ncss-tech.github.io"),
    "/soil-series-viewer/"
  );
  assert.equal(
    deriveBasePath(
      "/soil-series-viewer/OSD_Docs/a/amador.html",
      "ncss-tech.github.io"
    ),
    "/soil-series-viewer/"
  );
  assert.equal(
    deriveBasePath("/soil-series-viewer/OSD_Docs/a/amador.html", "example.com"),
    "/soil-series-viewer/"
  );
  assert.equal(deriveBasePath("/amador", "ncss-tech.github.io"), "/");
});

test("renderNotFoundPage: produces self-contained HTML5 with safe redirect script and fallback", () => {
  const html = renderNotFoundPage();

  assert.match(html, /^<!doctype html>/i);
  assert.ok(html.includes('<html lang="en">'));
  assert.ok(html.includes('<meta charset="utf-8">'));
  assert.ok(html.includes("Soil series not found"));
  assert.ok(html.includes('href="index.html"'));
  assert.ok(html.includes("<script>"));
  assert.ok(html.includes('method: "HEAD"'));
  assert.ok(html.includes("loc.replace("));
  assert.ok(html.includes("textContent"));
  assert.ok(html.includes("encodeURIComponent"));
  assert.equal(html.includes("innerHTML"), false);
  assert.equal(/<script\s+src=/i.test(html), false);
  assert.equal(/<link\s+rel="stylesheet"/i.test(html), false);

  const custom = renderNotFoundPage({
    title: 'Not Found <"Test">',
    basePath: "/soil-series-viewer",
  });
  assert.ok(
    custom.includes("<title>Not Found &lt;&quot;Test&quot;&gt;</title>")
  );
  assert.ok(custom.includes('href="/soil-series-viewer/index.html"'));
  assert.equal(escapeHtml("A&B"), "A&amp;B");
});

function extractInlineScript(html) {
  const match = html.match(/<script>\n([\s\S]*?)\n\s*<\/script>/);
  assert.ok(match, "Expected inline <script> block in rendered HTML");
  return match[1];
}

function createMockElement(initialAttrs = {}) {
  const attrs = { ...initialAttrs };
  return {
    hidden: false,
    textContent: "",
    setAttribute(name, value) {
      attrs[name] = String(value);
    },
    getAttribute(name) {
      return attrs[name] ?? null;
    },
  };
}

async function runInlineScript({
  pathname,
  hostname = "example.com",
  fetchImpl,
  renderOptions,
}) {
  const html = renderNotFoundPage(renderOptions);
  const script = extractInlineScript(html);

  const elements = {
    "nf-home-link": createMockElement({ href: "index.html" }),
    "nf-status": createMockElement(),
    "nf-not-found": createMockElement(),
    "nf-requested-path": createMockElement(),
  };

  const replaced = [];
  const fetched = [];

  const context = {
    window: {
      location: {
        pathname,
        hostname,
        replace(url) {
          replaced.push(url);
        },
      },
    },
    document: {
      getElementById(id) {
        return elements[id] ?? null;
      },
    },
    fetch(url, init) {
      fetched.push({ url, method: init && init.method });
      return fetchImpl(url, init);
    },
  };

  vm.runInNewContext(script, context);
  await new Promise((resolve) => setTimeout(resolve, 0));

  return { elements, replaced, fetched };
}

test("renderNotFoundPage inline script: redirects valid shorthand and GitHub Pages paths via HEAD", async () => {
  const rootRes = await runInlineScript({
    pathname: "/amador",
    fetchImpl: async () => ({ ok: true, status: 200 }),
  });
  assert.deepEqual(rootRes.fetched, [
    { url: "/OSD_Docs/A/AMADOR.html", method: "HEAD" },
  ]);
  assert.deepEqual(rootRes.replaced, ["/OSD_Docs/A/AMADOR.html"]);
  assert.equal(
    rootRes.elements["nf-home-link"].getAttribute("href"),
    "/index.html"
  );

  const ghRes = await runInlineScript({
    pathname: "/soil-series-viewer/osd/S/San%20Joaquin.html",
    hostname: "ncss-tech.github.io",
    fetchImpl: async () => ({ ok: true, status: 200 }),
  });
  assert.deepEqual(ghRes.fetched, [
    {
      url: "/soil-series-viewer/OSD_Docs/S/SAN_JOAQUIN.html",
      method: "HEAD",
    },
  ]);
  assert.deepEqual(ghRes.replaced, [
    "/soil-series-viewer/OSD_Docs/S/SAN_JOAQUIN.html",
  ]);
  assert.equal(
    ghRes.elements["nf-home-link"].getAttribute("href"),
    "/soil-series-viewer/index.html"
  );
});

test("renderNotFoundPage inline script: shows not-found fallback when HEAD fails, path matches canonical, or path is non-series", async () => {
  const missingRes = await runInlineScript({
    pathname: "/nosuchseries",
    fetchImpl: async () => ({ ok: false, status: 404 }),
  });
  assert.equal(missingRes.fetched.length, 1);
  assert.deepEqual(missingRes.replaced, []);
  assert.equal(missingRes.elements["nf-not-found"].hidden, false);
  assert.equal(
    missingRes.elements["nf-requested-path"].textContent,
    "/nosuchseries"
  );

  const alreadyCanonicalRes = await runInlineScript({
    pathname: "/OSD_Docs/M/MISSING.html",
    fetchImpl: async () => ({ ok: true, status: 200 }),
  });
  assert.equal(alreadyCanonicalRes.fetched.length, 0);
  assert.deepEqual(alreadyCanonicalRes.replaced, []);
  assert.equal(alreadyCanonicalRes.elements["nf-not-found"].hidden, false);

  const nonSeriesRes = await runInlineScript({
    pathname: "/taxonomy",
    fetchImpl: async () => ({ ok: true, status: 200 }),
  });
  assert.equal(nonSeriesRes.fetched.length, 0);
  assert.deepEqual(nonSeriesRes.replaced, []);
  assert.equal(nonSeriesRes.elements["nf-not-found"].hidden, false);
});
