/**
 * Inline Munsell color swatches for OSD narrative HTML.
 * Runs on already-escaped HTML: notation contains no HTML-special characters.
 */

import { munsellToHex } from "../lib/soil-profiles.js";

const NUM = String.raw`\d+(?:\.\d+)?`;
const VC = String.raw`(${NUM})\/(${NUM})?`;
// A shared-hue continuation ("10YR 4/2 and 5/3") must not be a fraction of a length ("1/2 inch").
const CONT = String.raw`(?:,\s*|\s+(?:and|or|to)\s+)${NUM}\/${NUM}(?![\d/])(?!\s*(?:inch|in\b|mm|cm))`;
const HUED = String.raw`\b(${NUM}(?:YR|GY|BG|PB|RP|Y|R|G|B|P))\s*(${NUM}\/${NUM}(?![\d/])(?:${CONT})*)`;
// Neutral hue only with empty or zero chroma, so PLSS "N1/2 of sec. 12" never matches.
const NEUTRAL = String.raw`\b(N)\s?(${NUM}\/(?:0(?:\.0)?)?)(?![\d/])`;
// Optional opening bracket joins the no-wrap group: an inline-block chip otherwise adds break points.
const NOTATION_RE = new RegExp(`([(\\[]?)(?:${HUED}|${NEUTRAL})`, "g");
const VC_RE = new RegExp(VC, "g");
const FIRST_VC_RE = new RegExp(`^${VC}`);

function chip(hue, value, chroma) {
  const hex = munsellToHex(hue, Number(value), Number(chroma ?? 0));
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) {
    return "";
  }
  return `<span class="munsell-chip" style="background-color:${hex}" title="${hue} ${value}/${chroma ?? ""}" aria-hidden="true"></span>`;
}

function nowrap(html) {
  return `<span class="munsell-notation">${html}</span>`;
}

/**
 * Prefix every recognized Munsell notation in escaped narrative HTML with a color chip,
 * keeping bracket, chip, and notation on one line. Unconvertible notations (source typos)
 * are left untouched.
 *
 * @param {string} html
 * @returns {string}
 */
export function addMunsellSwatches(html) {
  return String(html).replace(NOTATION_RE, (whole, open, hHue, hVals, nHue, nVals) => {
    const hue = hHue ?? nHue;
    const vals = hVals ?? nVals;
    const [firstVc, v0, c0] = vals.match(FIRST_VC_RE);
    const firstChip = chip(hue, v0, c0);
    if (!firstChip) {
      return whole;
    }
    const hueText = whole.slice(open.length, whole.length - vals.length);
    const rest = vals.slice(firstVc.length).replace(VC_RE, (m, v, c) => {
      const next = chip(hue, v, c);
      return next ? nowrap(next + m) : m;
    });
    return nowrap(open + firstChip + hueText + firstVc) + rest;
  });
}
