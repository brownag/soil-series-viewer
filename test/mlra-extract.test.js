import test from "node:test";
import assert from "node:assert/strict";

import {
  compareMlraCodes,
  extractMlras,
  extractMlrasFromText,
} from "../src/index/mlra-extract.js";

test("extractMlrasFromText: parses single and multi-MLRA phrases from spec and corpus", () => {
  assert.deepEqual(
    extractMlrasFromText("Sierra Nevada Foothills of California; MLRA 18. The series is moderately extensive."),
    ["18"]
  );
  assert.deepEqual(
    extractMlrasFromText("Central California; MLRAs 15, 18, and 22A."),
    ["15", "18", "22A"]
  );
  assert.deepEqual(
    extractMlrasFromText("Northern Plains; MLRA 102B and 103."),
    ["102B", "103"]
  );
  assert.deepEqual(
    extractMlrasFromText("California valleys; MLRAs 14, 15, 17, 18."),
    ["14", "15", "17", "18"]
  );
  assert.deepEqual(
    extractMlrasFromText("Southeastern Utah; MLRA is 39 and 48A."),
    ["39", "48A"]
  );
  assert.deepEqual(
    extractMlrasFromText("Canyonlands; MLRAs are 35 and 36."),
    ["35", "36"]
  );
  assert.deepEqual(
    extractMlrasFromText("Mid-Atlantic marshes; MLRA(s)--149A, 153C, 153D."),
    ["149A", "153C", "153D"]
  );
  assert.deepEqual(
    extractMlrasFromText("Central Montana; MLRAs - 43B, 44B, 46, 48A, 58A."),
    ["43B", "44B", "46", "48A", "58A"]
  );
  assert.deepEqual(
    extractMlrasFromText("Maine, New York, and Vermont. (MLRAs 143 and 144B)"),
    ["143", "144B"]
  );
  assert.deepEqual(
    extractMlrasFromText(
      "The northern sections of MLRA 128, Southern Appalachian Ridges and Valleys and MLRA 122 Highland Rim."
    ),
    ["122", "128"]
  );
});

test("extractMlrasFromText: normalizes case, deduplicates, and sorts naturally", () => {
  assert.deepEqual(
    extractMlrasFromText("mlras 103, 22a, 4, 22, 102b, 18, 22b, 22A, 4"),
    ["4", "18", "22", "22A", "22B", "102B", "103"]
  );
  assert.ok(compareMlraCodes("4", "18") < 0);
  assert.ok(compareMlraCodes("22", "22A") < 0);
  assert.ok(compareMlraCodes("22A", "22B") < 0);
  assert.ok(compareMlraCodes("102B", "103") < 0);
});

test("extractMlrasFromText: excludes non-MLRA decimals, acreage numbers, and malformed codes", () => {
  assert.deepEqual(
    extractMlrasFromText("MLRA 39 Land Resource Unit 39.1 above the Mogollon Rim."),
    ["39"]
  );
  assert.deepEqual(
    extractMlrasFromText("Central Utah; LRR E, MLRA 47, LRU 47B; small extent."),
    ["47"]
  );
  assert.deepEqual(
    extractMlrasFromText("About 6,000 acres in MLRA 18."),
    ["18"]
  );
  assert.deepEqual(
    extractMlrasFromText("MLRA 39.1 and MLRA 102AB and MLRA 1234."),
    []
  );
});

test("extractMlrasFromText and extractMlras: return [] on missing or empty input", () => {
  for (const input of [null, undefined, "", "   ", 42, "Extensive in western valleys."]) {
    assert.deepEqual(extractMlrasFromText(input), []);
  }

  assert.deepEqual(extractMlras(null), []);
  assert.deepEqual(extractMlras(undefined), []);
  assert.deepEqual(extractMlras({}), []);
  assert.deepEqual(extractMlras({ skb: {} }), []);
  assert.deepEqual(extractMlras({ skb: { "DISTRIBUTION AND EXTENT": {} } }), []);
  assert.deepEqual(
    extractMlras({
      skb: {
        "DISTRIBUTION AND EXTENT": {
          content: "Northern California; MLRAs 15 and 22A.",
        },
      },
    }),
    ["15", "22A"]
  );
});
