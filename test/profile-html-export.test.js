import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { munsellToHex } from "../src/lib/soil-profiles.js";
import {
  STANDALONE_PROFILE_CSS,
  buildStandaloneProfileHtml,
  triggerHtmlDownload,
} from "../src/client/profile-html-export.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_MODULE_PATH = path.resolve(__dirname, "../src/client/profile-html-export.js");

test("src/client/profile-html-export.js has zero node:* imports or Node globals", async () => {
  const src = await fs.readFile(CLIENT_MODULE_PATH, "utf8");

  assert.doesNotMatch(src, /from\s+["']node:/);
  assert.doesNotMatch(src, /import\s+["']node:/);
  assert.doesNotMatch(src, /require\s*\(/);
  assert.doesNotMatch(src, /\bprocess\b/);
  assert.doesNotMatch(src, /\bBuffer\b/);
});

test("STANDALONE_PROFILE_CSS includes print-ready USDA styling rules", () => {
  assert.equal(typeof STANDALONE_PROFILE_CSS, "string");
  assert.ok(STANDALONE_PROFILE_CSS.includes("#ffffff"));
  assert.ok(STANDALONE_PROFILE_CSS.includes("Georgia"));
  assert.ok(STANDALONE_PROFILE_CSS.includes("Verdana"));
  assert.ok(STANDALONE_PROFILE_CSS.includes(".osd-munsell-chip"));
  assert.ok(STANDALONE_PROFILE_CSS.includes(".munsell-chip"));
  assert.ok(STANDALONE_PROFILE_CSS.includes(".osd-profile-float"));
  assert.ok(STANDALONE_PROFILE_CSS.includes(".osd-pedon-layout"));
  assert.ok(STANDALONE_PROFILE_CSS.includes(".osd-taxon-breadcrumb"));
  assert.ok(STANDALONE_PROFILE_CSS.includes("@media (max-width: 767px)"));
  assert.ok(STANDALONE_PROFILE_CSS.includes("@media print"));
  assert.ok(STANDALONE_PROFILE_CSS.includes("print-color-adjust: exact"));
});

test("buildStandaloneProfileHtml builds self-contained HTML and strips interactive/non-print elements", () => {
  const chipColor = munsellToHex("10YR", 4, 2);
  const headerHtml = [
    `<header class="osd-header">`,
    `  <div class="osd-meta">`,
    `    <div class="osd-location">LOCATION AMADOR             CA</div>`,
    `    <div>Established Series</div>`,
    `  </div>`,
    `  <nav class="osd-taxon-breadcrumb no-print" aria-label="Taxonomic classification"><a href="../../taxonomy/index.html#Inceptisols">Inceptisols</a> &rsaquo; Typic Haploxerepts</nav>`,
    `  <div class="osd-downloads no-print"><a href="AMADOR.txt">Raw OSD (.txt)</a></div>`,
    `</header>`,
  ].join("\n");

  const narrativeHtml = [
    `<article class="osd-narrative" data-pagefind-body>`,
    `  <h1 class="osd-title">AMADOR SERIES</h1>`,
    `  <section class="osd-section osd-pedon-layout" id="typical-pedon">`,
    `    <div class="osd-pedon-text">`,
    `      <strong class="osd-section-label">TYPICAL PEDON:</strong>`,
    `      <div class="osd-horizon"><span class="osd-horizon-name">    A</span>--0 to 15 cm; <span class="munsell-notation">(<span class="munsell-chip osd-munsell-chip" style="background-color:${chipColor}" title="10YR 4/2"></span>10YR 4/2)</span> loam.</div>`,
    `    </div>`,
    `    <div class="osd-pedon-sketch osd-profile-float">`,
    `      <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="40" height="50" fill="${chipColor}" tabindex="0" onclick="alert(1)" data-horizon-id="h0"></rect></svg>`,
    `      <div class="osd-export no-print" data-export="sketch" data-pagefind-ignore><button type="button">SVG</button></div>`,
    `      <div class="osd-export-toolbar"><span>Export</span></div>`,
    `      <div class="osd-horizon-tooltip" hidden>Tooltip</div>`,
    `    </div>`,
    `  </section>`,
    `  <div class="osd-compare-bar no-print"><button type="button">Pin to Compare</button></div>`,
    `  <div class="no-print"><div class="nested">Interactive Banner</div></div>`,
    `  <script>window.__injected = true;</script>`,
    `  <script type="application/json" id="osd-profile-data">{"key":"AMADOR"}</script>`,
    `</article>`,
  ].join("\n");

  const elements = {
    ".osd-header": { outerHTML: headerHtml },
    ".osd-meta": { outerHTML: `<div class="osd-meta">...</div>` },
    ".osd-taxon-breadcrumb": {
      outerHTML: `<nav class="osd-taxon-breadcrumb no-print">Inceptisols</nav>`,
    },
    ".osd-narrative": { outerHTML: narrativeHtml },
  };

  const doc = {
    title: "Official Series Description - AMADOR Series",
    documentElement: { lang: "en" },
    querySelector(selector) {
      return elements[selector] ?? null;
    },
  };

  const html = buildStandaloneProfileHtml(doc);

  assert.match(html, /^<!doctype html>/i);
  assert.ok(html.includes("<html lang=\"en\">"));
  assert.ok(html.includes("<title>Official Series Description - AMADOR Series</title>"));
  assert.ok(html.includes(`<style>\n${STANDALONE_PROFILE_CSS}\n  </style>`));

  // Preserved content
  assert.ok(html.includes("LOCATION AMADOR"));
  assert.ok(html.includes("Established Series"));
  assert.ok(html.includes("osd-taxon-breadcrumb"));
  assert.ok(html.includes("Typic Haploxerepts"));
  assert.ok(html.includes("AMADOR SERIES"));
  assert.ok(html.includes("<svg viewBox=\"0 0 120 200\""));
  assert.ok(html.includes("munsell-chip"));
  assert.ok(html.includes("osd-munsell-chip"));
  assert.ok(html.includes(chipColor));

  // Stripped content & interactive attributes
  assert.ok(!html.includes("Interactive Banner"));
  assert.ok(!html.includes("Raw OSD (.txt)"));
  assert.ok(!html.includes("Pin to Compare"));
  assert.ok(!html.includes("osd-compare-bar"));
  assert.ok(!html.includes("osd-export-toolbar"));
  assert.ok(!html.includes("data-export=\"sketch\""));
  assert.ok(!html.includes("osd-horizon-tooltip"));
  assert.ok(!html.includes("<script"));
  assert.ok(!html.includes("__injected"));
  assert.ok(!html.includes("osd-profile-data"));
  assert.ok(!html.includes("data-pagefind-body"));
  assert.ok(!html.includes("tabindex="));
  assert.ok(!html.includes("onclick="));

  // Breadcrumb retains its semantic class without `no-print`
  const bodyHtml = html.slice(html.indexOf("<body>"));
  assert.match(bodyHtml, /<nav class="osd-taxon-breadcrumb"/);
  assert.ok(!bodyHtml.includes("no-print"));
  assert.equal((bodyHtml.match(/osd-taxon-breadcrumb/g) || []).length, 1);
});

test("buildStandaloneProfileHtml supports DOM cloneNode removal, standalone meta/breadcrumb, and options", () => {
  let removedCount = 0;
  let removedAttrs = [];
  let classRemoved = null;

  const removableNode = (cls) => ({
    className: cls,
    remove() {
      removedCount += 1;
    },
  });

  const breadcrumbNode = {
    className: "osd-taxon-breadcrumb no-print",
    classList: {
      remove(token) {
        classRemoved = token;
      },
    },
    remove() {
      throw new Error("Breadcrumb should not be removed");
    },
  };

  const clonedNarrative = {
    outerHTML: `<article class="osd-narrative"><p>Clean pedon text</p></article>`,
    querySelectorAll(selector) {
      if (selector.includes("script")) {
        return [removableNode("no-print"), removableNode("osd-export-toolbar"), breadcrumbNode];
      }
      return [
        {
          removeAttribute(attr) {
            removedAttrs.push(attr);
          },
          getAttributeNames() {
            return ["data-pagefind-body", "onclick"];
          },
        },
      ];
    },
    removeAttribute(attr) {
      removedAttrs.push(attr);
    },
    getAttributeNames() {
      return ["tabindex"];
    },
  };

  const doc = {
    title: "",
    documentElement: { lang: "en" },
    querySelector(selector) {
      if (selector === ".osd-meta") {
        return { innerHTML: `<div>LOCATION TEST</div>` };
      }
      if (selector === ".osd-taxon-breadcrumb") {
        return { innerHTML: `Alfisols &rsaquo; Udalfs` };
      }
      if (selector === ".osd-narrative") {
        return {
          cloneNode(deep) {
            assert.equal(deep, true);
            return clonedNarrative;
          },
        };
      }
      return null;
    },
  };

  const html = buildStandaloneProfileHtml(doc, {
    title: "Test & <Series>",
    lang: "en-US",
  });

  assert.equal(removedCount, 2);
  assert.equal(classRemoved, "no-print");
  assert.ok(removedAttrs.includes("data-pagefind-body"));
  assert.ok(removedAttrs.includes("onclick"));
  assert.ok(removedAttrs.includes("tabindex"));
  assert.ok(html.includes('<html lang="en-US">'));
  assert.ok(html.includes("<title>Test &amp; &lt;Series&gt;</title>"));
  assert.ok(html.includes('<header class="osd-header">'));
  assert.ok(html.includes('<div class="osd-meta"><div>LOCATION TEST</div></div>'));
  assert.ok(html.includes('<nav class="osd-taxon-breadcrumb">Alfisols &rsaquo; Udalfs</nav>'));
  assert.ok(html.includes("<p>Clean pedon text</p>"));
});

test("buildStandaloneProfileHtml throws TypeError when doc lacks querySelector", () => {
  assert.throws(() => buildStandaloneProfileHtml(null), TypeError);
  assert.throws(() => buildStandaloneProfileHtml({}), TypeError);
});

test("triggerHtmlDownload creates a UTF-8 HTML Blob, clicks download link, and revokes URL", () => {
  const createdBlobs = [];
  const createdUrls = [];
  const revokedUrls = [];
  const appendedNodes = [];
  const events = [];

  class MockBlob {
    constructor(parts, options) {
      this.parts = parts;
      this.options = options;
      createdBlobs.push(this);
    }
  }

  const mockUrlApi = {
    createObjectURL(blob) {
      const url = `blob:mock-${createdUrls.length + 1}`;
      createdUrls.push({ url, blob });
      return url;
    },
    revokeObjectURL(url) {
      revokedUrls.push(url);
    },
  };

  const linkEl = {
    tagName: "A",
    href: "",
    download: "",
    click() {
      events.push({ type: "click", href: this.href, download: this.download });
    },
    remove() {
      events.push({ type: "remove" });
    },
  };

  const mockDoc = {
    createElement(tag) {
      assert.equal(tag, "a");
      return linkEl;
    },
    body: {
      appendChild(node) {
        appendedNodes.push(node);
        events.push({ type: "append" });
      },
    },
  };

  const ok = triggerHtmlDownload("<!doctype html><html></html>", "AMADOR.html", mockDoc, mockUrlApi, MockBlob);

  assert.equal(ok, true);
  assert.equal(createdBlobs.length, 1);
  assert.deepEqual(createdBlobs[0].parts, ["<!doctype html><html></html>"]);
  assert.deepEqual(createdBlobs[0].options, { type: "text/html;charset=utf-8" });
  assert.equal(appendedNodes.length, 1);
  assert.deepEqual(events, [
    { type: "append" },
    { type: "click", href: "blob:mock-1", download: "AMADOR.html" },
    { type: "remove" },
  ]);
  assert.deepEqual(revokedUrls, ["blob:mock-1"]);
});

test("triggerHtmlDownload returns false when DOM or URL APIs are unavailable", () => {
  assert.equal(triggerHtmlDownload("<html></html>", "test.html", null, null, null), false);
});

test("buildStandaloneProfileHtml preserves narrative words like only/one and unwraps relative links", () => {
  const doc = {
    title: "AMADOR SERIES",
    querySelector(selector) {
      if (selector === ".osd-narrative") {
        return {
          outerHTML:
            '<div class="osd-narrative" onclick="alert(1)">' +
            '<p>These soils occur only on one terrace. Competing: <a href="../A/AUBURN.html">AUBURN</a> ' +
            'and <a href="https://example.org/ref">Ref</a>.</p>' +
            "</div>",
        };
      }
      return null;
    },
  };
  const html = buildStandaloneProfileHtml(doc);
  assert.ok(html.includes("These soils occur only on one terrace."));
  assert.ok(!html.includes("onclick"));
  assert.ok(!html.includes("../A/AUBURN.html"));
  assert.ok(html.includes("<span>AUBURN</span>"));
  assert.ok(html.includes('href="https://example.org/ref"'));
});
