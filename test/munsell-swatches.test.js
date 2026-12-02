import test from "node:test";
import assert from "node:assert/strict";

import { munsellToHex } from "../src/lib/soil-profiles.js";
import { addMunsellSwatches } from "../src/render/munsell-swatches.js";

const chips = (html) => [...html.matchAll(/background-color:(#[0-9a-f]{6})/gi)].map((m) => m[1]);

test("addMunsellSwatches chips hued, no-space, neutral, and shared-hue notations", () => {
  const html = addMunsellSwatches(
    "dark grayish brown (10YR 4/2) loam, grayish brown (10YR5/2) dry; black (N 2/); mottles 2.5Y 6/4 and 5/3",
  );
  assert.deepEqual(chips(html), [
    munsellToHex("10YR", 4, 2),
    munsellToHex("10YR", 5, 2),
    munsellToHex("N", 2, 0),
    munsellToHex("2.5Y", 6, 4),
    munsellToHex("2.5Y", 5, 3),
  ]);
  assert.match(html, /<span class="munsell-notation">\(<span class="munsell-chip"[^>]*><\/span>10YR 4\/2<\/span>\)/);
  assert.match(html, /and <span class="munsell-notation"><span class="munsell-chip"[^>]*><\/span>5\/3<\/span>/);
});

test("addMunsellSwatches chips neutral hue with null or zero chroma", () => {
  const html = addMunsellSwatches("gray (N 5/), gray (N 5/0) dry, (N6/0)");
  const n5 = munsellToHex("N", 5, 0);
  assert.deepEqual(chips(html), [n5, n5, munsellToHex("N", 6, 0)]);
  assert.match(html, /title="N 5\/"/);
  assert.match(html, /title="N 5\/0"/);
});

test("addMunsellSwatches chips neutral hue with null or zero chroma", () => {
  const html = addMunsellSwatches("gray (N 5/), gray (N 5/0) dry, (N6/0)");
  const n5 = munsellToHex("N", 5, 0);
  assert.deepEqual(chips(html), [n5, n5, munsellToHex("N", 6, 0)]);
  assert.match(html, /title="N 5\/"/);
  assert.match(html, /title="N 5\/0"/);
});

test("addMunsellSwatches ignores typos, fractions, dates, and PLSS aliquots", () => {
  const text = "(910YR 4/2); cracks 1/2 inch; revised 2/2018; N1/2 of sec. 12; 10YR 4/2, 1/4 inch";
  const html = addMunsellSwatches(text);
  assert.equal(chips(html).length, 1);
  assert.equal(html.replace(/<[^>]+>/g, ""), text);
});
