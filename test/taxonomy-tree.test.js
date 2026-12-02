import test from "node:test";
import assert from "node:assert/strict";

import { loadCorpus } from "../src/loader/index.js";
import {
  slugifyTaxon,
  buildTaxonomyTree,
  buildTaxonBreadcrumb,
} from "../src/index/taxonomy-tree.js";

test("slugifyTaxon: converts strings to kebab-case and handles edge cases", () => {
  assert.equal(slugifyTaxon("Inceptisols"), "inceptisols");
  assert.equal(slugifyTaxon("  Typic Haploxerepts  "), "typic-haploxerepts");
  assert.equal(
    slugifyTaxon("LOAMY, MIXED, SUPERACTIVE, THERMIC, SHALLOW TYPIC HAPLOXEREPTS"),
    "loamy-mixed-superactive-thermic-shallow-typic-haploxerepts"
  );
  assert.equal(slugifyTaxon("---Fine / Loamy-Skeletal (12)!---"), "fine-loamy-skeletal-12");
  assert.equal(slugifyTaxon(""), "");
  assert.equal(slugifyTaxon("   ---   "), "");
  assert.equal(slugifyTaxon(null), "");
  assert.equal(slugifyTaxon(undefined), "");
  assert.equal(slugifyTaxon(42), "");
});

test("buildTaxonomyTree: groups, counts, sorts case-insensitively, attaches KST codes, and handles missing ranks/unclassified", () => {
  const kstMap = new Map([
    ["inceptisols", "F"],
    ["alfisols", "E"],
    ["xeralfs", "EE"],
    ["haploxeralfs", "EED"],
    ["typic haploxeralfs", "EEDF"],
  ]);

  const records = [
    {
      key: "Z_SERIES",
      name: "z_series",
      letter: "Z",
      status: "Established",
      sc: {
        taxorder: "Inceptisols",
        taxsuborder: "Xerepts",
        taxgrtgroup: "Haploxerepts",
        taxsubgrp: "Typic Haploxerepts",
        taxclname: "Loamy, mixed, thermic Typic Haploxerepts",
      },
    },
    {
      key: "ALPHA",
      name: "Alpha",
      letter: "A",
      status: "Tentative",
      sc: {
        taxorder: "Inceptisols",
        taxsuborder: "Xerepts",
        taxgrtgroup: "Haploxerepts",
        taxsubgrp: "Typic Haploxerepts",
        taxclname: "Loamy, mixed, thermic Typic Haploxerepts",
      },
    },
    {
      key: "BETA",
      name: "BETA",
      letter: "B",
      status: "Established",
      sc: {
        taxorder: "Alfisols",
        taxsuborder: "xeralfs",
        taxgrtgroup: "Haploxeralfs",
        taxsubgrp: "Typic Haploxeralfs",
        taxclname: "Fine, smectitic, mesic Typic Haploxeralfs",
      },
    },
    {
      key: "NO_FAMILY",
      name: "No Family",
      letter: "N",
      status: "Tentative",
      sc: {
        taxorder: "Alfisols",
        taxsuborder: "xeralfs",
        taxgrtgroup: "Haploxeralfs",
        taxsubgrp: "Typic Haploxeralfs",
        taxclname: null,
      },
    },
    {
      key: "ORDER_ONLY",
      name: "Order Only",
      letter: "O",
      status: "Established",
      sc: {
        taxorder: "Entisols",
        taxsuborder: "",
        taxgrtgroup: "Orthents", // ignored because suborder is missing
      },
    },
    {
      key: "SKB_ONLY",
      name: "SKB ONLY",
      letter: "S",
      status: "Unclassified",
      sc: null,
    },
    {
      key: "EMPTY_ORDER",
      name: "EMPTY ORDER",
      letter: "E",
      status: "Tentative",
      sc: {
        taxorder: "   ",
      },
    },
  ];

  const tree = buildTaxonomyTree(records, { kstCodesByName: kstMap });

  assert.equal(tree.totalSeries, 7);
  assert.equal(tree.classifiedSeries, 5);
  assert.deepEqual(
    tree.orders.map((o) => o.name),
    ["Alfisols", "Inceptisols", "Entisols"]
  );

  // Alfisols: 2 series under Typic Haploxeralfs (1 with family, 1 missing family)
  const alfisols = tree.orders[0];
  assert.equal(alfisols.rank, "order");
  assert.equal(alfisols.slug, "alfisols");
  assert.equal(alfisols.code, "E");
  assert.equal(alfisols.count, 2);
  assert.equal(alfisols.series, undefined);

  const xeralfs = alfisols.children[0];
  assert.equal(xeralfs.code, "EE");
  assert.equal(xeralfs.count, 2);

  const haploxeralfs = xeralfs.children[0];
  assert.equal(haploxeralfs.code, "EED");
  assert.equal(haploxeralfs.count, 2);

  const typicHaploxeralfs = haploxeralfs.children[0];
  assert.equal(typicHaploxeralfs.code, "EEDF");
  assert.equal(typicHaploxeralfs.count, 2);
  assert.deepEqual(typicHaploxeralfs.series, [
    { k: "NO_FAMILY", n: "No Family", l: "N", s: "Tentative" },
  ]);
  assert.equal(typicHaploxeralfs.children.length, 1);
  assert.equal(typicHaploxeralfs.children[0].rank, "family");
  assert.equal(typicHaploxeralfs.children[0].code, null);
  assert.equal(typicHaploxeralfs.children[0].count, 1);
  assert.deepEqual(typicHaploxeralfs.children[0].series, [
    { k: "BETA", n: "BETA", l: "B", s: "Established" },
  ]);

  // Inceptisols: two series in same family sorted case-insensitively by n
  const inceptisols = tree.orders[1];
  assert.equal(inceptisols.code, "F");
  assert.equal(inceptisols.count, 2);
  const family =
    inceptisols.children[0].children[0].children[0].children[0];
  assert.equal(family.rank, "family");
  assert.equal(family.count, 2);
  assert.equal(family.children, undefined);
  assert.deepEqual(family.series, [
    { k: "ALPHA", n: "Alpha", l: "A", s: "Tentative" },
    { k: "Z_SERIES", n: "z_series", l: "Z", s: "Established" },
  ]);

  // Entisols: uncoded order sorts after coded orders, stops at order rank when suborder is missing
  const entisols = tree.orders[2];
  assert.equal(entisols.rank, "order");
  assert.equal(entisols.code, null);
  assert.equal(entisols.count, 1);
  assert.equal(entisols.children, undefined);
  assert.deepEqual(entisols.series, [
    { k: "ORDER_ONLY", n: "Order Only", l: "O", s: "Established" },
  ]);
});

test("buildTaxonomyTree: accepts plain object for kstCodesByName, sorts mixed-case children, and validates input", () => {
  const tree = buildTaxonomyTree(
    [
      {
        key: "S1",
        name: "S1",
        letter: "S",
        status: "Established",
        sc: { taxorder: "Mollisols", taxsuborder: "xerolls" },
      },
      {
        key: "S2",
        name: "S2",
        letter: "S",
        status: "Established",
        sc: { taxorder: "Mollisols", taxsuborder: "Albolls" },
      },
      {
        key: "S3",
        name: "S3",
        letter: "S",
        status: "Established",
        sc: { taxorder: "Mollisols", taxsuborder: "Udolls" },
      },
    ],
    {
      kstCodesByName: {
        mollisols: "I",
        albolls: "IA",
      },
    }
  );

  assert.equal(tree.orders[0].code, "I");
  assert.deepEqual(
    tree.orders[0].children.map((c) => c.name),
    ["Albolls", "Udolls", "xerolls"]
  );
  assert.equal(tree.orders[0].children[0].code, "IA");
  assert.equal(tree.orders[0].children[1].code, null);

  assert.throws(() => buildTaxonomyTree(null), TypeError);
  assert.throws(() => buildTaxonomyTree([null]), TypeError);
});

test("buildTaxonomyTree: sorts coded nodes in ASCII KST order, uncoded alphabetically after coded, and Unclassified last", () => {
  const kstMap = new Map([
    ["spodosols", "J"],
    ["aquods", "JA"],
    ["cryods", "JB"],
    ["humods", "JD"],
    ["orthods", "JE"],
    ["haplorthods", "JEJ"],
    ["alorthods", "AA"],
    ["belorthods", "AB"],
    ["aquic haplorthods", "JEJA"],
    ["humic haplorthods", "JEJZZ"],
    ["oxyaquic haplorthods", "JEJZa"],
    ["typic haplorthods", "JEJZd"],
  ]);

  const records = [
    // Orders: uncoded "Zebraorders" and "Unclassified" alongside coded "Spodosols"
    {
      key: "R_UNCLASS",
      name: "R_UNCLASS",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Unclassified" },
    },
    {
      key: "R_ZEBRA",
      name: "R_ZEBRA",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Zebraorders" },
    },
    {
      key: "R_OBSOLETE_ORDER",
      name: "R_OBSOLETE_ORDER",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Archaicorders" },
    },
    // Suborders under Spodosols: coded AA, AB, JE, obsolete uncoded, and Unclassified
    {
      key: "R_SUB_UNCLASS",
      name: "R_SUB_UNCLASS",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Spodosols", taxsuborder: "Unclassified" },
    },
    {
      key: "R_SUB_OBSOLETE",
      name: "R_SUB_OBSOLETE",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Spodosols", taxsuborder: "Zebrods" },
    },
    {
      key: "R_SUB_OBSOLETE_A",
      name: "R_SUB_OBSOLETE_A",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Spodosols", taxsuborder: "Andods" },
    },
    {
      key: "R_SUB_AB",
      name: "R_SUB_AB",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Spodosols", taxsuborder: "Belorthods" },
    },
    {
      key: "R_SUB_AA",
      name: "R_SUB_AA",
      letter: "R",
      status: "Established",
      sc: { taxorder: "Spodosols", taxsuborder: "Alorthods" },
    },
    // Subgroups under Orthods -> Haplorthods: coded case-sensitive ASCII + uncoded + Unclassified
    {
      key: "R_SG_TYP",
      name: "R_SG_TYP",
      letter: "R",
      status: "Established",
      sc: {
        taxorder: "Spodosols",
        taxsuborder: "Orthods",
        taxgrtgroup: "Haplorthods",
        taxsubgrp: "Typic Haplorthods",
      },
    },
    {
      key: "R_SG_OXY",
      name: "R_SG_OXY",
      letter: "R",
      status: "Established",
      sc: {
        taxorder: "Spodosols",
        taxsuborder: "Orthods",
        taxgrtgroup: "Haplorthods",
        taxsubgrp: "Oxyaquic Haplorthods",
      },
    },
    {
      key: "R_SG_HUM",
      name: "R_SG_HUM",
      letter: "R",
      status: "Established",
      sc: {
        taxorder: "Spodosols",
        taxsuborder: "Orthods",
        taxgrtgroup: "Haplorthods",
        taxsubgrp: "Humic Haplorthods",
      },
    },
    {
      key: "R_SG_AQU",
      name: "R_SG_AQU",
      letter: "R",
      status: "Established",
      sc: {
        taxorder: "Spodosols",
        taxsuborder: "Orthods",
        taxgrtgroup: "Haplorthods",
        taxsubgrp: "Aquic Haplorthods",
      },
    },
    {
      key: "R_SG_OBS",
      name: "R_SG_OBS",
      letter: "R",
      status: "Established",
      sc: {
        taxorder: "Spodosols",
        taxsuborder: "Orthods",
        taxgrtgroup: "Haplorthods",
        taxsubgrp: "Zebraic Haplorthods",
      },
    },
    {
      key: "R_SG_OBS_A",
      name: "R_SG_OBS_A",
      letter: "R",
      status: "Established",
      sc: {
        taxorder: "Spodosols",
        taxsuborder: "Orthods",
        taxgrtgroup: "Haplorthods",
        taxsubgrp: "Albic Haplorthods",
      },
    },
    {
      key: "R_SG_UNCLASS",
      name: "R_SG_UNCLASS",
      letter: "R",
      status: "Established",
      sc: {
        taxorder: "Spodosols",
        taxsuborder: "Orthods",
        taxgrtgroup: "Haplorthods",
        taxsubgrp: "Unclassified",
      },
    },
  ];

  const tree = buildTaxonomyTree(records, { kstCodesByName: kstMap });

  assert.deepEqual(
    tree.orders.map((o) => [o.name, o.code]),
    [
      ["Spodosols", "J"],
      ["Archaicorders", null],
      ["Zebraorders", null],
      ["Unclassified", null],
    ]
  );

  const spodosols = tree.orders[0];
  assert.deepEqual(
    spodosols.children.map((c) => [c.name, c.code]),
    [
      ["Alorthods", "AA"],
      ["Belorthods", "AB"],
      ["Orthods", "JE"],
      ["Andods", null],
      ["Zebrods", null],
      ["Unclassified", null],
    ]
  );

  const haplorthods = spodosols.children[2].children[0];
  assert.deepEqual(
    haplorthods.children.map((c) => [c.name, c.code]),
    [
      ["Aquic Haplorthods", "JEJA"],
      ["Humic Haplorthods", "JEJZZ"],
      ["Oxyaquic Haplorthods", "JEJZa"],
      ["Typic Haplorthods", "JEJZd"],
      ["Albic Haplorthods", null],
      ["Zebraic Haplorthods", null],
      ["Unclassified", null],
    ]
  );
});

test("buildTaxonBreadcrumb: builds hashPath through subgroup, stops at missing rank, and handles missing SC", () => {
  const kstCodes = {
    alfisols: "E",
    xeralfs: "EE",
    haploxeralfs: "EED",
  };

  assert.deepEqual(
    buildTaxonBreadcrumb(
      {
        sc: {
          taxorder: "Alfisols",
          taxsuborder: "Xeralfs",
          taxgrtgroup: "Haploxeralfs",
          taxsubgrp: "Typic Haploxeralfs",
          taxclname: "Fine, mixed, thermic Typic Haploxeralfs",
        },
      },
      kstCodes
    ),
    [
      {
        rank: "order",
        name: "Alfisols",
        slug: "alfisols",
        hashPath: "alfisols",
        code: "E",
      },
      {
        rank: "suborder",
        name: "Xeralfs",
        slug: "xeralfs",
        hashPath: "alfisols/xeralfs",
        code: "EE",
      },
      {
        rank: "greatgroup",
        name: "Haploxeralfs",
        slug: "haploxeralfs",
        hashPath: "alfisols/xeralfs/haploxeralfs",
        code: "EED",
      },
      {
        rank: "subgroup",
        name: "Typic Haploxeralfs",
        slug: "typic-haploxeralfs",
        hashPath: "alfisols/xeralfs/haploxeralfs/typic-haploxeralfs",
        code: null,
      },
    ]
  );

  // Stops at first missing rank (taxgrtgroup missing)
  assert.deepEqual(
    buildTaxonBreadcrumb(
      {
        sc: {
          taxorder: "Alfisols",
          taxsuborder: "Xeralfs",
          taxgrtgroup: null,
          taxsubgrp: "Typic Haploxeralfs",
        },
      },
      new Map(Object.entries(kstCodes))
    ),
    [
      {
        rank: "order",
        name: "Alfisols",
        slug: "alfisols",
        hashPath: "alfisols",
        code: "E",
      },
      {
        rank: "suborder",
        name: "Xeralfs",
        slug: "xeralfs",
        hashPath: "alfisols/xeralfs",
        code: "EE",
      },
    ]
  );

  // Missing SC or missing taxorder
  assert.deepEqual(buildTaxonBreadcrumb(null), []);
  assert.deepEqual(buildTaxonBreadcrumb({}), []);
  assert.deepEqual(buildTaxonBreadcrumb({ sc: null }), []);
  assert.deepEqual(buildTaxonBreadcrumb({ sc: { taxorder: "" } }), []);
  assert.deepEqual(buildTaxonBreadcrumb({ sc: { taxsuborder: "Xerepts" } }), []);
});

test("buildTaxonomyTree and buildTaxonBreadcrumb: real corpus subset AMADOR and MT._AIRY", async () => {
  const { records } = await loadCorpus({
    seriesFilter: ["AMADOR", "MT._AIRY"],
  });
  assert.equal(records.length, 2);

  const kstCodes = new Map([
    ["inceptisols", "F"],
    ["udepts", "FD"],
    ["xerepts", "FE"],
  ]);

  const tree = buildTaxonomyTree(records, { kstCodesByName: kstCodes });
  assert.equal(tree.totalSeries, 2);
  assert.equal(tree.classifiedSeries, 2);
  assert.equal(tree.orders.length, 1);

  const inceptisols = tree.orders[0];
  assert.equal(inceptisols.name, "Inceptisols");
  assert.equal(inceptisols.slug, "inceptisols");
  assert.equal(inceptisols.rank, "order");
  assert.equal(inceptisols.code, "F");
  assert.equal(inceptisols.count, 2);
  assert.deepEqual(
    inceptisols.children.map((c) => c.name),
    ["Udepts", "Xerepts"]
  );

  const udepts = inceptisols.children[0];
  assert.equal(udepts.code, "FD");
  assert.equal(udepts.count, 1);
  const mtAiryFamily = udepts.children[0].children[0].children[0];
  assert.equal(mtAiryFamily.rank, "family");
  assert.equal(mtAiryFamily.name, "LOAMY-SKELETAL, MICACEOUS, MESIC TYPIC DYSTRUDEPTS");
  assert.deepEqual(mtAiryFamily.series, [
    { k: "MT._AIRY", n: "MT. AIRY", l: "M", s: "Established" },
  ]);

  const xerepts = inceptisols.children[1];
  assert.equal(xerepts.code, "FE");
  assert.equal(xerepts.count, 1);
  const amadorFamily = xerepts.children[0].children[0].children[0];
  assert.equal(amadorFamily.rank, "family");
  assert.equal(
    amadorFamily.name,
    "LOAMY, MIXED, SUPERACTIVE, THERMIC, SHALLOW TYPIC HAPLOXEREPTS"
  );
  assert.deepEqual(amadorFamily.series, [
    { k: "AMADOR", n: "AMADOR", l: "A", s: "Established" },
  ]);

  const amadorRecord = records.find((r) => r.key === "AMADOR");
  assert.deepEqual(buildTaxonBreadcrumb(amadorRecord, kstCodes), [
    {
      rank: "order",
      name: "Inceptisols",
      slug: "inceptisols",
      hashPath: "inceptisols",
      code: "F",
    },
    {
      rank: "suborder",
      name: "Xerepts",
      slug: "xerepts",
      hashPath: "inceptisols/xerepts",
      code: "FE",
    },
    {
      rank: "greatgroup",
      name: "Haploxerepts",
      slug: "haploxerepts",
      hashPath: "inceptisols/xerepts/haploxerepts",
      code: null,
    },
    {
      rank: "subgroup",
      name: "Typic Haploxerepts",
      slug: "typic-haploxerepts",
      hashPath: "inceptisols/xerepts/haploxerepts/typic-haploxerepts",
      code: null,
    },
  ]);

  const mtAiryRecord = records.find((r) => r.key === "MT._AIRY");
  assert.deepEqual(buildTaxonBreadcrumb(mtAiryRecord, kstCodes), [
    {
      rank: "order",
      name: "Inceptisols",
      slug: "inceptisols",
      hashPath: "inceptisols",
      code: "F",
    },
    {
      rank: "suborder",
      name: "Udepts",
      slug: "udepts",
      hashPath: "inceptisols/udepts",
      code: "FD",
    },
    {
      rank: "greatgroup",
      name: "Dystrudepts",
      slug: "dystrudepts",
      hashPath: "inceptisols/udepts/dystrudepts",
      code: null,
    },
    {
      rank: "subgroup",
      name: "Typic Dystrudepts",
      slug: "typic-dystrudepts",
      hashPath: "inceptisols/udepts/dystrudepts/typic-dystrudepts",
      code: null,
    },
  ]);
});

test("buildTaxonomyTree: attaches compact fc metadata on family nodes and omits fc on non-family or empty nodes", () => {
  const tree = buildTaxonomyTree([
    {
      key: "FULL_FC",
      name: "Full FC",
      letter: "F",
      status: "Established",
      sc: {
        taxorder: "Inceptisols",
        taxsuborder: "Xerepts",
        taxgrtgroup: "Haploxerepts",
        taxsubgrp: "Typic Haploxerepts",
        taxclname: "Loamy, mixed, superactive, nonacid, thermic Typic Haploxerepts",
        taxpartsize: "  loamy  ",
        taxtempcl: " thermic ",
        taxminalogy: "mixed",
        taxreaction: " nonacid ",
        taxceactcl: "superactive ",
      },
    },
    {
      key: "PARTIAL_FC",
      name: "Partial FC",
      letter: "P",
      status: "Established",
      sc: {
        taxorder: "Inceptisols",
        taxsuborder: "Xerepts",
        taxgrtgroup: "Haploxerepts",
        taxsubgrp: "Typic Haploxerepts",
        taxclname: "Fine-loamy, mixed, mesic Typic Haploxerepts",
        taxpartsize: "fine-loamy",
        taxtempcl: "   ",
        taxminalogy: "NA",
        taxreaction: "na",
        taxceactcl: null,
      },
    },
    {
      key: "PARTIAL_FC_2",
      name: "Partial FC 2",
      letter: "P",
      status: "Established",
      sc: {
        taxorder: "Inceptisols",
        taxsuborder: "Xerepts",
        taxgrtgroup: "Haploxerepts",
        taxsubgrp: "Typic Haploxerepts",
        taxclname: "Fine-loamy, mixed, mesic Typic Haploxerepts",
        taxpartsize: "ignored-override",
        taxtempcl: " mesic ",
        taxminalogy: "mixed",
        taxreaction: " Na ",
      },
    },
    {
      key: "NO_FC",
      name: "No FC",
      letter: "N",
      status: "Tentative",
      sc: {
        taxorder: "Inceptisols",
        taxsuborder: "Xerepts",
        taxgrtgroup: "Haploxerepts",
        taxsubgrp: "Typic Haploxerepts",
        taxclname: "Sandy, siliceous, frigid Typic Haploxerepts",
        taxpartsize: "",
        taxtempcl: "NA",
        taxminalogy: "na",
        taxreaction: null,
      },
    },
    {
      key: "SUBGROUP_ONLY",
      name: "Subgroup Only",
      letter: "S",
      status: "Tentative",
      sc: {
        taxorder: "Inceptisols",
        taxsuborder: "Xerepts",
        taxgrtgroup: "Haploxerepts",
        taxsubgrp: "Lithic Haploxerepts",
        taxclname: null,
        taxpartsize: "loamy",
        taxtempcl: "thermic",
      },
    },
  ]);

  const order = tree.orders[0];
  const suborder = order.children[0];
  const greatgroup = suborder.children[0];
  const lithicSubgroup = greatgroup.children.find((n) => n.name === "Lithic Haploxerepts");
  const typicSubgroup = greatgroup.children.find((n) => n.name === "Typic Haploxerepts");

  // Non-family nodes never carry fc, even if SC has family-class fields
  for (const nonFamily of [order, suborder, greatgroup, lithicSubgroup, typicSubgroup]) {
    assert.equal(Object.hasOwn(nonFamily, "fc"), false);
    assert.equal(nonFamily.fc, undefined);
  }

  const fullFamily = typicSubgroup.children.find(
    (n) => n.name === "Loamy, mixed, superactive, nonacid, thermic Typic Haploxerepts"
  );
  assert.deepEqual(fullFamily.fc, {
    ps: "loamy",
    temp: "thermic",
    min: "mixed",
    rx: "nonacid",
    cec: "superactive",
  });

  // Updated from second record in same family without overwriting existing keys or adding NA/null
  const partialFamily = typicSubgroup.children.find(
    (n) => n.name === "Fine-loamy, mixed, mesic Typic Haploxerepts"
  );
  assert.deepEqual(partialFamily.fc, {
    ps: "fine-loamy",
    temp: "mesic",
    min: "mixed",
  });
  assert.deepEqual(Object.keys(partialFamily.fc).sort(), ["min", "ps", "temp"]);

  // Family node with all 5 absent/empty/null/NA omits fc completely
  const noFcFamily = typicSubgroup.children.find(
    (n) => n.name === "Sandy, siliceous, frigid Typic Haploxerepts"
  );
  assert.equal(Object.hasOwn(noFcFamily, "fc"), false);
  assert.equal(noFcFamily.fc, undefined);
});
