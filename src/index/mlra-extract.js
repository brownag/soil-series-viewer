/**
 * Build-time Major Land Resource Area (MLRA) extractor from SKB OSD text.
 */

const MLRA_CODE_RE = /^(\d{1,3})([A-Z]?)$/;

const MLRA_LIST_SPAN_RE =
  /\bMLRA(?:'?s|\(s\))?(?:\s+(?:is|are))?(?:\s*[:=\-–—]+\s*|\s+)(\d{1,3}[A-Za-z]?\b(?!\.\d|,\d{3}(?![A-Za-z]))(?:(?:\s*[,;]\s*(?:and\s+)?|\s+and\s+|\s*&\s*|\s*\/\s*)\d{1,3}[A-Za-z]?\b(?!\.\d|,\d{3}(?![A-Za-z])))*)/gi;

/**
 * Compare two normalized MLRA codes naturally (numeric prefix, then letter suffix).
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compareMlraCodes(a, b) {
  const matchA = MLRA_CODE_RE.exec(a);
  const matchB = MLRA_CODE_RE.exec(b);
  if (!matchA || !matchB) {
    return String(a).localeCompare(String(b));
  }

  const numDiff = Number(matchA[1]) - Number(matchB[1]);
  if (numDiff !== 0) {
    return numDiff;
  }

  if (matchA[2] === matchB[2]) {
    return 0;
  }
  return matchA[2] < matchB[2] ? -1 : 1;
}

/**
 * Extract normalized, deduplicated, naturally sorted MLRA codes from text.
 *
 * @param {unknown} text
 * @returns {string[]}
 */
export function extractMlrasFromText(text) {
  if (typeof text !== "string" || text.trim().length === 0) {
    return [];
  }

  const codes = new Set();
  for (const spanMatch of text.matchAll(MLRA_LIST_SPAN_RE)) {
    const tokens = spanMatch[1].match(/\d{1,3}[A-Za-z]?\b/g);
    if (!tokens) {
      continue;
    }
    for (const token of tokens) {
      const normalized = token.trim().toUpperCase();
      if (MLRA_CODE_RE.test(normalized)) {
        codes.add(normalized);
      }
    }
  }

  return Array.from(codes).sort(compareMlraCodes);
}

/**
 * Extract MLRA codes from a joined corpus record's SKB DISTRIBUTION AND EXTENT section.
 *
 * @param {Record<string, any> | null | undefined} record
 * @returns {string[]}
 */
export function extractMlras(record) {
  return extractMlrasFromText(record?.skb?.["DISTRIBUTION AND EXTENT"]?.content);
}
