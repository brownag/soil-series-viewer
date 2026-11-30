import test from "node:test";
import assert from "node:assert/strict";

import { munsellToHex } from "../src/lib/soil-profiles.js";
import { loadCorpus } from "../src/loader/index.js";
import { renderProfileSketch } from "../src/render/profile-sketch.js";

test("renderProfileSketch: AMADOR renders valid SVG with accurate 10YR fills", async () => {
  const { records } = await loadCorpus({ seriesFilter: ["AMADOR"] });
  assert.equal(records.length, 1);

  const { svg, omittedHorizons } = renderProfileSketch(records[0]);

  assert.deepEqual(omittedHorizons, []);
  assert.equal(typeof svg, "string");
  assert.match(svg, /^<svg\b/);
  assert.match(svg, /<\/svg>$/);
  assert.match(svg, /width="200"/);
  // Height follows depth: 4 px per cm plus 80 px padding, between 320 and 640.
  const amadorMaxDepth = Math.max(...records[0].horizons.map((h) => Number(h.bottom)));
  assert.match(svg, new RegExp(`height="${Math.min(640, Math.max(320, amadorMaxDepth * 4 + 80))}"`));

  // AMADOR A horizon is 10YR 4/2 moist (not the old 5YR-collapsed #6e5f4d)
  const expected10YR42 = munsellToHex("10YR", 4, 2);
  assert.ok(expected10YR42, "expected munsellToHex('10YR', 4, 2) to return a hex color");
  assert.notEqual(expected10YR42, "#6e5f4d", "munsellToHex('10YR', 4, 2) must not equal old #6e5f4d");
  assert.ok(svg.includes(`fill="${expected10YR42}"`), `expected accurate 10YR 4/2 fill ${expected10YR42}`);
  assert.ok(!svg.includes('fill="#6e5f4d"'), "must not use old collapsed 5YR fill #6e5f4d");

  // Bw1/Bw2 are 10YR 5/3 moist and Cr is 2.5Y 7/4 moist
  const bwColor = munsellToHex("10YR", 5, 3);
  const crColor = munsellToHex("2.5Y", 7, 4);
  assert.ok(bwColor && svg.includes(`fill="${bwColor}"`), `expected Bw fill ${bwColor}`);
  assert.ok(crColor && svg.includes(`fill="${crColor}"`), `expected Cr fill ${crColor}`);

  for (const label of ["A", "Bw1", "Bw2", "Cr"]) {
    assert.ok(svg.includes(`>${label}<`), `expected horizon label ${label}`);
  }
});

test("renderProfileSketch: SKB-9 fallback uses moist, then dry, then #cccccc", () => {
  const dryOnlyColor = munsellToHex("10YR", 7, 2);
  assert.ok(dryOnlyColor);

  const record = {
    key: "FALLBACK_TEST",
    name: "FALLBACK_TEST",
    horizons: [
      {
        name: "A",
        top: 0,
        bottom: 20,
        moist_hue: "10YR",
        moist_value: 4,
        moist_chroma: 2,
        dry_hue: "10YR",
        dry_value: 7,
        dry_chroma: 2,
      },
      {
        name: "Bw",
        top: 20,
        bottom: 45,
        moist_hue: null,
        moist_value: null,
        moist_chroma: null,
        dry_hue: "10YR",
        dry_value: 7,
        dry_chroma: 2,
      },
      {
        name: "C1",
        top: 45,
        bottom: 70,
        // Partial moist triplet (missing value/chroma) + no dry -> must fall back to #cccccc, not 10YR 0/0
        moist_hue: "10YR",
        moist_value: null,
        moist_chroma: null,
        dry_hue: null,
        dry_value: null,
        dry_chroma: null,
      },
      {
        name: "C2",
        top: 70,
        bottom: 100,
        moist_hue: null,
        moist_value: null,
        moist_chroma: null,
        dry_hue: null,
        dry_value: null,
        dry_chroma: null,
      },
    ],
  };

  const { svg, omittedHorizons } = renderProfileSketch(record);
  assert.deepEqual(omittedHorizons, []);
  assert.equal(typeof svg, "string");

  const fills = Array.from(svg.matchAll(/<rect\b[^>]*data-horizon-id="[^"]+"[^>]*>/g)).map(
    (m) => m[0].match(/\bfill="([^"]+)"/)?.[1]
  );

  const expected10YR42 = munsellToHex("10YR", 4, 2);
  assert.ok(expected10YR42);
  assert.notEqual(expected10YR42, "#6e5f4d");
  assert.deepEqual(fills, [expected10YR42, dryOnlyColor, "#cccccc", "#cccccc"]);
});

test("renderProfileSketch: SKB-10 omits missing/invalid depths and returns null svg when none remain", () => {
  const missingTop = { name: "O", top: null, bottom: 5, moist_hue: "10YR", moist_value: 3, moist_chroma: 2 };
  const missingBottom = { name: "Bt", top: 20, bottom: null, moist_hue: "10YR", moist_value: 5, moist_chroma: 4 };
  const zeroThickness = { name: "C1", top: 30, bottom: 30, moist_hue: "10YR", moist_value: 6, moist_chroma: 2 };
  const inverted = { name: "C2", top: 50, bottom: 40, moist_hue: "10YR", moist_value: 6, moist_chroma: 2 };
  const valid = { name: "A", top: 5, bottom: 20, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 };

  const partialRecord = {
    key: "FRYINGPAN_SYNTH",
    name: "FRYINGPAN_SYNTH",
    horizons: [missingTop, valid, missingBottom, zeroThickness, inverted],
  };

  const partialResult = renderProfileSketch(partialRecord);
  assert.equal(typeof partialResult.svg, "string");
  assert.match(partialResult.svg, /^<svg\b/);
  assert.equal(partialResult.omittedHorizons.length, 4);
  assert.deepEqual(partialResult.omittedHorizons, [
    missingTop,
    missingBottom,
    zeroThickness,
    inverted,
  ]);
  assert.ok(partialResult.svg.includes(">A<"));
  assert.ok(!partialResult.svg.includes(">Bt<"));

  const unplottableRecord = {
    key: "NO_PLOTTABLE",
    name: "NO_PLOTTABLE",
    horizons: [missingTop, missingBottom, zeroThickness, inverted],
  };
  const emptyResult = renderProfileSketch(unplottableRecord);
  assert.equal(emptyResult.svg, null);
  assert.equal(emptyResult.omittedHorizons.length, 4);

  const noHorizonsResult = renderProfileSketch({ key: "EMPTY", name: "EMPTY", horizons: [] });
  assert.equal(noHorizonsResult.svg, null);
  assert.deepEqual(noHorizonsResult.omittedHorizons, []);
});

test("renderProfileSketch: forwards width, height, and mode options to renderStaticSVG", () => {
  const record = {
    key: "CUSTOM_OPTS",
    name: "CUSTOM_OPTS",
    horizons: [
      {
        name: "A",
        top: 0,
        bottom: 25,
        moist_hue: "10YR",
        moist_value: 4,
        moist_chroma: 2,
      },
    ],
  };

  const { svg, omittedHorizons } = renderProfileSketch(record, {
    width: 45,
    height: 200,
    mode: "thumbnail",
  });

  const expected10YR42 = munsellToHex("10YR", 4, 2);
  assert.ok(expected10YR42);
  assert.notEqual(expected10YR42, "#6e5f4d");
  assert.deepEqual(omittedHorizons, []);
  assert.match(svg, /width="45"/);
  assert.match(svg, /height="200"/);
  assert.ok(svg.includes(`fill="${expected10YR42}"`));
  // Thumbnail mode omits the depth axis label "Depth (cm)"
  assert.ok(!svg.includes("Depth (cm)"));
});

test("renderProfileSketch: thin horizons get leader labels, thick horizons stay inside", () => {
  const record = {
    key: "THIN_LEADER_TEST",
    name: "THIN_LEADER_TEST",
    horizons: [
      { name: "A", top: 0, bottom: 60, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
      // 4 cm on a 150 cm pedon at 320 px is about 6 px, below the 8 px inside-label threshold
      { name: "Bt1", top: 60, bottom: 64, moist_hue: "10YR", moist_value: 5, moist_chroma: 4 },
      { name: "C", top: 65, bottom: 150, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 },
    ],
  };

  // Pin the height so the thin horizon stays under the 8 px inside-label threshold.
  const { svg } = renderProfileSketch(record, { height: 320 });

  assert.match(svg, /class="annotation-leader"/, "expected a leader line for the thin Bt1 horizon");
  assert.match(svg, />Bt1<\/text>/, "expected the thin horizon ID to be drawn as a leader label");
  // Thick horizons keep their inside label and do not get a leader.
  assert.match(svg, />A<\/text>/);
  assert.match(svg, />C<\/text>/);
  const leaderCount = (svg.match(/class="annotation-leader"/g) || []).length;
  assert.equal(leaderCount, 1, "only the thin horizon should get a leader");
});

test("renderProfileSketch: sketch height scales with profile depth, minimum 320", () => {
  const horizonsTo = (bottom) => [
    { name: "A", top: 0, bottom: bottom / 2, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
    { name: "C", top: bottom / 2, bottom, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 },
  ];
  const heightOf = (svg) => Number(svg.match(/<svg width="\d+" height="(\d+)"/)[1]);

  const shallow = renderProfileSketch({ key: "SHALLOW", name: "SHALLOW", horizons: horizonsTo(60) }).svg;
  const deep = renderProfileSketch({ key: "DEEP", name: "DEEP", horizons: horizonsTo(150) }).svg;

  assert.equal(heightOf(shallow), 60 * 4 + 80, "60 cm profile scales to 320 px");
  const short = renderProfileSketch({ key: "SHORT", name: "SHORT", horizons: horizonsTo(20) }).svg;
  assert.equal(heightOf(short), 320, "shallow profiles keep the 320 px minimum");
  assert.ok(heightOf(deep) > heightOf(shallow), "a 150 cm profile must be taller than a 60 cm one");
  // 5 px per cm of depth plus 40 px padding top and bottom.
  assert.equal(heightOf(deep), 640, "150 cm profile hits the 640 px cap");
  const mid = renderProfileSketch({ key: "MID", name: "MID", horizons: horizonsTo(100) }).svg;
  assert.equal(heightOf(mid), 100 * 4 + 80, "100 cm profile is inside the scaling region");
  const veryDeep = renderProfileSketch({ key: "VDEEP", name: "VDEEP", horizons: horizonsTo(200) }).svg;
  assert.equal(heightOf(veryDeep), 640, "200 cm profile stays at the 640 px cap");
});
