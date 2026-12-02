import { test } from "node:test";
import assert from "node:assert/strict";

import {
  EXPORT_THEMES,
  applyExportTheme,
  exportFilename,
  renderComparisonExportSvg,
} from "../src/client/profile-export.js";
import { renderProfileSketch } from "../src/render/profile-sketch.js";
import { renderExportToolbar } from "../src/render/series-page.js";

const L = EXPORT_THEMES.light;
const D = EXPORT_THEMES.dark;

test("applyExportTheme swaps chrome colors to dark but keeps horizon fills", () => {
  // Horizon fill deliberately equals the light text color to prove it is not swapped.
  const svg =
    `<svg style="background:${L.bg}; border:1px solid ${L.border};">` +
    `<text fill="${L.text}">0</text>` +
    `<rect fill="${L.text}" data-horizon-id="x_hz_a_0"></rect>` +
    `<text fill="#ffffff">A</text></svg>`;
  const out = applyExportTheme(svg, "dark");
  assert.ok(out.includes(`background:${D.bg}`));
  assert.ok(out.includes(`solid ${D.border}`));
  assert.ok(out.includes(`<text fill="${D.text}">0</text>`));
  assert.ok(out.includes(`<rect fill="${L.text}" data-horizon-id="x_hz_a_0">`));
  assert.ok(out.includes(`<text fill="#ffffff">A</text>`));
  assert.equal(applyExportTheme(svg, "light"), svg);
});

test("applyExportTheme re-themes a real SoilProfiles.js sketch", () => {
  const { svg } = renderProfileSketch({
    name: "TEST",
    horizons: [{ name: "Ap", top: 0, bottom: 20, moist_hue: "10YR", moist_value: 3, moist_chroma: 2 }],
  });
  const dark = applyExportTheme(svg, "dark");
  assert.ok(svg.includes(L.bg), "sketch still uses SoilProfiles light theme");
  assert.ok(!dark.includes(L.bg));
  assert.ok(dark.includes(D.bg));
  assert.ok(dark.includes(D.text));
});

test("renderComparisonExportSvg draws all profiles on a shared depth scale", () => {
  const profiles = [
    { key: "AMADOR", name: "Amador", horizons: [{ name: "A", top: 0, bottom: 50, color: "#554636" }] },
    { key: "DEEP", name: "Deep <&>", horizons: [{ name: "Bt", top: 0, bottom: 100, color: "bad" }] },
    { key: "EMPTY", name: "Empty", horizons: [] },
  ];
  const svg = renderComparisonExportSvg(profiles, { theme: "dark" });
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="360"/);
  assert.ok(svg.includes(`fill="${D.bg}"`));
  assert.ok(svg.includes("Deep &lt;&amp;&gt;"));
  assert.ok(svg.includes('fill="#cccccc"'), "invalid color falls back");
  assert.ok(!svg.includes("Empty"));
  // 4 px/cm: 50 cm horizon is half the height of the 100 cm one.
  assert.ok(svg.includes('height="200" fill="#554636"'));
  assert.ok(svg.includes('height="400" fill="#cccccc"'));
  assert.equal(renderComparisonExportSvg([]), "");
  assert.ok(renderComparisonExportSvg(profiles).includes(`fill="${L.bg}"`));
});

test("exportFilename sanitizes parts", () => {
  assert.equal(exportFilename(["compare", "O'NEILL", "A B", "", "dark"]), "compare_O_NEILL_A_B_dark");
});

test("renderExportToolbar emits theme select and SVG/PNG buttons", () => {
  const html = renderExportToolbar("compare", "pinned comparison", true);
  assert.ok(html.includes('data-export="compare"'));
  assert.ok(html.includes(" hidden>"));
  assert.ok(html.includes('data-export-format="svg"'));
  assert.ok(html.includes('data-export-format="png"'));
  assert.ok(html.includes('<option value="dark">'));
});
