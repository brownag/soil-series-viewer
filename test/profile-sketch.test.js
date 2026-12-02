import test from "node:test";
import assert from "node:assert/strict";

import { munsellToHex } from "../src/lib/soil-profiles.js";
import { loadCorpus } from "../src/loader/index.js";
import {
  CONTACT_HORIZON_RE,
  renderProfileSketch,
  resolvePlottableHorizons,
} from "../src/render/profile-sketch.js";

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

test("renderProfileSketch: thin horizons (< 12px) get leader labels without inside labels", () => {
  const record = {
    key: "THIN_LEADER_TEST",
    name: "THIN_LEADER_TEST",
    horizons: [
      { name: "A", top: 0, bottom: 60, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
      // 4 cm on a 150 cm pedon at 320 px (240 px plot area) is 6.4 px (< 12 px inside threshold)
      { name: "Bt1", top: 60, bottom: 64, moist_hue: "10YR", moist_value: 5, moist_chroma: 4 },
      { name: "C", top: 64, bottom: 150, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 },
    ],
  };

  // Pin the height so the thin horizon stays under the 12 px inside-label threshold.
  const { svg } = renderProfileSketch(record, { height: 320 });

  assert.match(svg, /class="horizon-leader"/, "expected a leader line for the thin Bt1 horizon");
  assert.match(svg, />Bt1<\/text>/, "expected the thin horizon ID to be drawn as a leader label");
  assert.doesNotMatch(
    svg,
    /font-weight="bold"[^>]*>Bt1<\/text>/,
    "thin horizon must not also draw an inside bold label"
  );
  assert.equal((svg.match(/>Bt1<\/text>/g) || []).length, 1);

  // Thick horizons keep their inside label and do not get a leader.
  assert.match(svg, /font-weight="bold"[^>]*>A<\/text>/);
  assert.match(svg, /font-weight="bold"[^>]*>C<\/text>/);
  const leaderCount = (svg.match(/class="horizon-leader"/g) || []).length;
  assert.equal(leaderCount, 1, "only the thin horizon should get a leader");
});

test("renderProfileSketch: 14.7px-tall horizon gets inside label and no duplicate leader", () => {
  const record = {
    key: "BLACKLOCK_LIKE",
    name: "BLACKLOCK_LIKE",
    horizons: [
      { name: "A", top: 0, bottom: 10, moist_hue: "10YR", moist_value: 3, moist_chroma: 1 },
      // 6.125 cm on a 100 cm pedon at 320 px (240 px plot area) is exactly 14.7 px
      { name: "Bh", top: 10, bottom: 16.125, moist_hue: "10YR", moist_value: 2, moist_chroma: 1 },
      { name: "C", top: 16.125, bottom: 100, moist_hue: "2.5Y", moist_value: 6, moist_chroma: 3 },
    ],
  };

  const { svg } = renderProfileSketch(record, { height: 320 });

  assert.match(svg, /font-weight="bold"[^>]*>Bh<\/text>/, "14.7px Bh horizon should label inside");
  assert.equal((svg.match(/>Bh<\/text>/g) || []).length, 1, "Bh must not be duplicated");
  assert.doesNotMatch(
    svg,
    /class="horizon-leader"/,
    "14.7px Bh horizon must not emit a leader line"
  );
});

test("renderProfileSketch: long horizon name gets leader label cleanly", () => {
  const record = {
    key: "LONG_NAME_TEST",
    name: "LONG_NAME_TEST",
    horizons: [
      { name: "A", top: 0, bottom: 20, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
      { name: "2Btkqmb1", top: 20, bottom: 60, moist_hue: "7.5YR", moist_value: 5, moist_chroma: 6 },
      { name: "C", top: 60, bottom: 100, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 3 },
    ],
  };

  const { svg } = renderProfileSketch(record);

  assert.match(svg, /width="200"/);
  assert.match(svg, /class="horizon-leader"/, "expected leader line for long 2Btkqmb1 name");
  assert.match(svg, />2Btkqmb1<\/text>/, "expected leader label for 2Btkqmb1");
  assert.doesNotMatch(
    svg,
    /font-weight="bold"[^>]*>2Btkqmb1<\/text>/,
    "long horizon name must not overflow inside the profile bar"
  );
  assert.equal((svg.match(/class="horizon-leader"/g) || []).length, 1);
  assert.match(svg, /font-weight="bold"[^>]*>A<\/text>/);
  assert.match(svg, /font-weight="bold"[^>]*>C<\/text>/);
});

test("renderProfileSketch: nameless horizons render without throwing", () => {
  const record = {
    key: "NAMELESS_TEST",
    name: "NAMELESS_TEST",
    horizons: [
      { name: "", top: 0, bottom: 2, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
      { name: undefined, top: 2, bottom: 5, moist_hue: "10YR", moist_value: 5, moist_chroma: 3 },
      { name: "", top: 5, bottom: 50, moist_hue: "10YR", moist_value: 6, moist_chroma: 3 },
      { name: undefined, top: 50, bottom: 100, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 },
    ],
  };

  const { svg, omittedHorizons } = renderProfileSketch(record, { height: 320 });

  assert.deepEqual(omittedHorizons, []);
  assert.equal(typeof svg, "string");
  assert.match(svg, /^<svg\b/);
  assert.match(svg, /<\/svg>$/);
  assert.doesNotMatch(svg, /class="horizon-leader"/);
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

test("resolvePlottableHorizons & renderProfileSketch: splices 200 cm bottom onto bottommost Cr/R/Cd contacts only", () => {
  const crColor = munsellToHex("2.5Y", 7, 4);
  const aColor = munsellToHex("10YR", 4, 2);
  assert.ok(crColor && aColor);

  // 1. Bottommost Cr (top 48, bottom null -> 200)
  const rawCr = { name: "Cr", top: 48, bottom: null, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 };
  const crHorizons = [
    { name: "A", top: 0, bottom: 48, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
    rawCr,
  ];
  const resolvedCr = resolvePlottableHorizons(crHorizons);
  assert.equal(resolvedCr.length, 2);
  assert.equal(resolvedCr[1].bottom, 200);
  assert.equal(rawCr.bottom, null, "must not mutate original raw horizon object");

  const crSketch = renderProfileSketch({ key: "CR_SPLICE", name: "CR_SPLICE", horizons: crHorizons });
  assert.deepEqual(crSketch.omittedHorizons, []);
  assert.ok(crSketch.svg.includes(`fill="${crColor}"`));
  assert.match(crSketch.svg, />Cr<\/text>/);
  assert.match(crSketch.svg, /height="640"/, "spliced 200 cm depth scales sketch height to 640 px cap");

  // 2. Bottommost 2R (top 210, bottom null -> 235)
  const twoRHorizons = [
    { name: "A", top: 0, bottom: 210, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
    { name: "2R", top: 210, bottom: null, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 },
  ];
  const resolvedTwoR = resolvePlottableHorizons(twoRHorizons);
  assert.equal(resolvedTwoR.length, 2);
  assert.equal(resolvedTwoR[1].bottom, 235);

  const twoRSketch = renderProfileSketch({ key: "TWOR_SPLICE", name: "TWOR_SPLICE", horizons: twoRHorizons });
  assert.deepEqual(twoRSketch.omittedHorizons, []);
  assert.match(twoRSketch.svg, />2R<\/text>/);

  // 3. Bottommost Cd (top 120, bottom null -> 200)
  const cdHorizons = [
    { name: "A", top: 0, bottom: 120, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
    { name: "Cd", top: 120, bottom: null, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 },
  ];
  const resolvedCd = resolvePlottableHorizons(cdHorizons);
  assert.equal(resolvedCd.length, 2);
  assert.equal(resolvedCd[1].bottom, 200);

  const cdSketch = renderProfileSketch({ key: "CD_SPLICE", name: "CD_SPLICE", horizons: cdHorizons });
  assert.deepEqual(cdSketch.omittedHorizons, []);
  assert.match(cdSketch.svg, />Cd<\/text>/);

  // 4. Non-contact bottommost C (bottom null -> omitted)
  const bottomC = { name: "C", top: 60, bottom: null, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 };
  const cHorizons = [
    { name: "A", top: 0, bottom: 60, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
    bottomC,
  ];
  assert.equal(resolvePlottableHorizons(cHorizons).length, 1);
  const cSketch = renderProfileSketch({ key: "C_OMIT", name: "C_OMIT", horizons: cHorizons });
  assert.deepEqual(cSketch.omittedHorizons, [bottomC]);
  assert.doesNotMatch(cSketch.svg, />C<\/text>/);

  // 5. Non-bottommost Cr (bottom null -> omitted)
  const midCr = { name: "Cr", top: 48, bottom: null, moist_hue: "2.5Y", moist_value: 7, moist_chroma: 4 };
  const midCrHorizons = [
    { name: "A", top: 0, bottom: 48, moist_hue: "10YR", moist_value: 4, moist_chroma: 2 },
    midCr,
    { name: "R", top: 100, bottom: 150, moist_hue: "10YR", moist_value: 5, moist_chroma: 3 },
  ];
  assert.deepEqual(
    resolvePlottableHorizons(midCrHorizons).map((h) => h.name),
    ["A", "R"]
  );
  const midCrSketch = renderProfileSketch({ key: "MID_CR_OMIT", name: "MID_CR_OMIT", horizons: midCrHorizons });
  assert.deepEqual(midCrSketch.omittedHorizons, [midCr]);
  assert.doesNotMatch(midCrSketch.svg, />Cr<\/text>/);

  assert.ok(CONTACT_HORIZON_RE.test("Cr"));
  assert.ok(CONTACT_HORIZON_RE.test("2R"));
  assert.ok(CONTACT_HORIZON_RE.test("Cd1"));
  assert.ok(!CONTACT_HORIZON_RE.test("C"));
});
