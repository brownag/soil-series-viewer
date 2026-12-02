/**
 * Pure ESM browser module: builds and downloads a self-contained, print-ready
 * standalone HTML document for an Official Soil Series Description (OSD) page.
 * Zero Node-only imports: runs natively in browsers and `node:test`.
 */

const STRIP_SELECTOR = [
  "script",
  ".no-print",
  ".osd-compare-bar",
  ".osd-compare-tray",
  ".osd-export",
  ".osd-export-toolbar",
  ".osd-horizon-tooltip",
  ".osd-downloads",
  ".osd-qa-notes",
  ".osd-qa-ignore",
  ".osd-competing-ignore",
].join(", ");

const STRIP_CLASS_RE =
  /\b(?:no-print|osd-compare-bar|osd-compare-tray|osd-export|osd-export-toolbar|osd-horizon-tooltip|osd-downloads|osd-qa-notes|osd-qa-ignore|osd-competing-ignore)\b/;

const INTERACTIVE_ATTR_NAMES = [
  "data-pagefind-body",
  "data-pagefind-ignore",
  "data-pagefind-meta",
  "data-pagefind-filter",
  "tabindex",
];

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Compact, self-contained print-ready USDA stylesheet embedded into exported
 * standalone profile HTML files.
 */
export const STANDALONE_PROFILE_CSS = `
:root {
  --usda-surface-bg: #ffffff;
  --usda-text: #000000;
  --usda-table-border: #228623;
  --usda-link: #176315;
  --usda-narrative-link: #000099;
  --usda-footer-border: #b8b8b8;
  --usda-nav-right-bg: #f2f2f2;
  --usda-font-chrome: Verdana, Geneva, sans-serif;
  --usda-font-narrative: Georgia, "Times New Roman", Times, serif;
}

body {
  background-color: var(--usda-surface-bg);
  color: var(--usda-text);
  margin: 0;
  padding: 0;
  font-family: var(--usda-font-chrome);
  font-size: 11px;
}

.osd-page {
  background-color: var(--usda-surface-bg);
  color: var(--usda-text);
  max-width: 767px;
  margin: 0 auto;
  padding: 16px 20px;
  box-sizing: border-box;
}

.osd-header {
  margin-bottom: 12px;
}

.osd-meta {
  font-family: var(--usda-font-narrative);
  font-size: 14px;
  line-height: 1.45;
  margin-bottom: 10px;
}

.osd-location {
  white-space: pre-wrap;
}

.osd-taxon-breadcrumb {
  font-family: var(--usda-font-chrome);
  font-size: 12px;
  line-height: 1.45;
  margin-top: 6px;
  padding: 4px 8px;
  background-color: var(--usda-nav-right-bg);
  border-left: 3px solid var(--usda-table-border);
}

.osd-taxon-breadcrumb a {
  color: var(--usda-link);
  text-decoration: none;
  font-weight: bold;
  white-space: nowrap;
}

.osd-narrative {
  font-family: var(--usda-font-narrative);
  font-size: 15px;
  line-height: 1.5;
  color: var(--usda-text);
}

.osd-narrative p {
  font-family: var(--usda-font-narrative);
  font-size: 15px;
  line-height: 1.5;
  margin: 0 0 12px;
}

.osd-narrative a {
  color: var(--usda-narrative-link);
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 2px;
}

.osd-title,
.osd-narrative h1 {
  font-family: var(--usda-font-narrative);
  font-size: 20px;
  font-weight: bold;
  color: var(--usda-text);
  margin: 12px 0;
}

.osd-section {
  margin-bottom: 14px;
}

.osd-section-label {
  font-weight: bold;
}

.osd-horizon {
  margin: 10px 0;
}

.osd-horizon-name {
  font-weight: bold;
  white-space: pre;
}

.osd-pedon-layout {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.osd-pedon-text {
  flex: 1 1 auto;
  min-width: 0;
}

.osd-pedon-sketch,
.osd-profile-float {
  flex: 0 0 auto;
  width: 200px;
  text-align: center;
}

.osd-pedon-sketch svg,
.osd-profile-float svg {
  max-width: 100%;
  height: auto;
  display: block;
  margin: 0 auto;
}

.munsell-chip,
.osd-munsell-chip {
  display: inline-block;
  box-sizing: border-box;
  width: 0.7em;
  height: 0.7em;
  margin-right: 0.15em;
  vertical-align: baseline;
  border: 1px solid #555555;
  border-radius: 2px;
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
  transition: transform 0.1s;
}

.munsell-chip:hover,
.osd-munsell-chip:hover {
  position: relative;
  z-index: 1;
  transform: scale(3);
}

.munsell-notation {
  white-space: nowrap;
}

.osd-footer {
  border-top: 1px solid var(--usda-footer-border);
  margin-top: 16px;
  padding-top: 8px;
  font-family: var(--usda-font-chrome);
  font-size: 11px;
  color: var(--usda-text);
}

@media (max-width: 767px) {
  .osd-page {
    max-width: 100%;
    padding: 10px 12px;
  }

  .osd-pedon-layout {
    flex-direction: column;
  }

  .osd-pedon-sketch,
  .osd-profile-float {
    width: 100%;
  }
}

@media print {
  body,
  .osd-page {
    background-color: #ffffff;
    color: #000000;
    max-width: none;
    margin: 0;
    padding: 0;
  }

  .osd-taxon-breadcrumb,
  .no-print {
    display: none;
  }

  .osd-pedon-layout,
  .osd-pedon-sketch,
  .osd-profile-float {
    break-inside: avoid;
  }
}
`.trim();

/**
 * Escape untrusted text for safe HTML interpolation.
 *
 * @param {unknown} value
 * @returns {string}
 */
function escapeHtml(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Check whether an element or class string represents the taxonomic breadcrumb.
 *
 * @param {string} classValue
 * @returns {boolean}
 */
function isBreadcrumbClass(classValue) {
  return /\bosd-taxon-breadcrumb\b/.test(classValue);
}

/**
 * Remove elements matching `STRIP_CLASS_RE` from an HTML string while preserving
 * `.osd-taxon-breadcrumb` (stripping any `no-print` token from its class list).
 *
 * @param {string} html
 * @returns {string}
 */
function stripTaggedBlocks(html) {
  const openTagRe = /<([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g;
  let out = "";
  let cursor = 0;
  let match;

  while ((match = openTagRe.exec(html)) !== null) {
    const tagStart = match.index;
    if (tagStart < cursor) {
      continue;
    }
    const tagName = match[1].toLowerCase();
    const attrs = match[2] || "";
    const classMatch = attrs.match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const classValue = classMatch ? classMatch[1] ?? classMatch[2] ?? "" : "";

    if (!classValue || !STRIP_CLASS_RE.test(classValue) || isBreadcrumbClass(classValue)) {
      continue;
    }

    out += html.slice(cursor, tagStart);
    const tagEnd = tagStart + match[0].length;
    if (attrs.trimEnd().endsWith("/") || VOID_TAGS.has(tagName)) {
      cursor = tagEnd;
      continue;
    }

    const nestedRe = new RegExp(`<(\\/)?${tagName}\\b[^>]*>`, "gi");
    nestedRe.lastIndex = tagEnd;
    let depth = 1;
    let innerMatch;
    while ((innerMatch = nestedRe.exec(html)) !== null) {
      if (innerMatch[1]) {
        depth -= 1;
        if (depth === 0) {
          cursor = innerMatch.index + innerMatch[0].length;
          break;
        }
      } else if (!innerMatch[0].endsWith("/>")) {
        depth += 1;
      }
    }
    if (depth > 0) {
      cursor = tagEnd;
    }
    openTagRe.lastIndex = cursor;
  }

  out += html.slice(cursor);
  return out;
}

/**
 * Strip `<script>` tags, non-print / interactive chrome blocks, and interactive
 * attributes from an HTML fragment string.
 *
 * @param {string} html
 * @returns {string}
 */
function stripInteractiveMarkup(html) {
  if (typeof html !== "string" || html.length === 0) {
    return "";
  }
  let cleaned = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  cleaned = cleaned.replace(/<script\b[^>]*\/\s*>/gi, "");
  cleaned = stripTaggedBlocks(cleaned);
  cleaned = cleaned.replace(
    /\bclass\s*=\s*(["'])([^"']*\bosd-taxon-breadcrumb\b[^"']*)\1/gi,
    (_m, quote, classes) => {
      const filtered = classes
        .split(/\s+/)
        .filter((token) => token && token !== "no-print")
        .join(" ");
      return `class=${quote}${filtered}${quote}`;
    }
  );
  cleaned = cleaned.replace(
    /<a\b([^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*)>([\s\S]*?)<\/a>/gi,
    (match, _attrs, dqHref, sqHref, inner) => {
      const href = (dqHref ?? sqHref ?? "").trim();
      if (/^(?:https?:\/\/|mailto:|#)/i.test(href)) {
        return match;
      }
      return `<span>${inner}</span>`;
    }
  );
  cleaned = cleaned.replace(/<[a-z][^>]*>/gi, (tag) =>
    tag.replace(
      /\s+(?:data-pagefind-[a-z-]+|tabindex|on[a-z]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi,
      ""
    )
  );
  return cleaned.trim();
}

/**
 * Remove interactive-only attributes from a cloned DOM element subtree.
 *
 * @param {Element} root
 */
function stripDomAttributes(root) {
  const nodes =
    typeof root.querySelectorAll === "function"
      ? [root, ...Array.from(root.querySelectorAll("*"))]
      : [root];
  for (const node of nodes) {
    if (typeof node.removeAttribute === "function") {
      for (const attr of INTERACTIVE_ATTR_NAMES) {
        node.removeAttribute(attr);
      }
      if (typeof node.getAttributeNames === "function") {
        for (const attr of node.getAttributeNames()) {
          if (attr.startsWith("data-pagefind-") || /^on[a-z]+$/i.test(attr)) {
            node.removeAttribute(attr);
          }
        }
      }
    }
  }
}

/**
 * Extract clean HTML from a DOM element (using `cloneNode` when available, and
 * always running `stripInteractiveMarkup` as a safety pass).
 *
 * @param {Element|null|undefined} el
 * @param {string} [fallbackTag]
 * @param {string} [fallbackClass]
 * @returns {string}
 */
function extractElementHtml(el, fallbackTag = "", fallbackClass = "") {
  if (!el) {
    return "";
  }

  let raw = "";
  if (typeof el.cloneNode === "function") {
    const clone = el.cloneNode(true);
    if (typeof clone.querySelectorAll === "function") {
      for (const node of Array.from(clone.querySelectorAll(STRIP_SELECTOR))) {
        const cls = typeof node.className === "string" ? node.className : node.getAttribute?.("class") || "";
        if (isBreadcrumbClass(cls)) {
          node.classList?.remove?.("no-print");
          continue;
        }
        node.remove?.();
      }
    }
    stripDomAttributes(clone);
    raw =
      typeof clone.outerHTML === "string"
        ? clone.outerHTML
        : typeof clone.innerHTML === "string"
          ? clone.innerHTML
          : "";
  } else {
    raw =
      typeof el.outerHTML === "string"
        ? el.outerHTML
        : typeof el.innerHTML === "string"
          ? el.innerHTML
          : "";
  }

  const cleaned = stripInteractiveMarkup(raw);
  if (!cleaned) {
    return "";
  }
  if (fallbackTag && typeof el.outerHTML !== "string") {
    const classAttr = fallbackClass ? ` class="${fallbackClass}"` : "";
    return `<${fallbackTag}${classAttr}>${cleaned}</${fallbackTag}>`;
  }
  return cleaned;
}

/**
 * Resolve document title from explicit options, `doc.title`, or heading text.
 *
 * @param {Document} doc
 * @param {{ title?: string }} [options]
 * @returns {string}
 */
function resolveDocumentTitle(doc, options) {
  if (typeof options?.title === "string" && options.title.trim()) {
    return options.title.trim();
  }
  if (typeof doc?.title === "string" && doc.title.trim()) {
    return doc.title.trim();
  }
  const heading = doc?.querySelector?.("h1.osd-title, .osd-title, h1");
  if (typeof heading?.textContent === "string" && heading.textContent.trim()) {
    return heading.textContent.trim();
  }
  return "Official Series Description";
}

/**
 * Build a complete, self-contained standalone HTML5 document from an OSD
 * series page DOM.
 *
 * @param {Document} doc
 * @param {{ title?: string, lang?: string }} [options]
 * @returns {string}
 */
export function buildStandaloneProfileHtml(doc, options = {}) {
  if (!doc || typeof doc.querySelector !== "function") {
    throw new TypeError("Document with querySelector is required");
  }

  const title = resolveDocumentTitle(doc, options);
  const lang =
    (typeof options?.lang === "string" && options.lang.trim()) ||
    (typeof doc.documentElement?.lang === "string" && doc.documentElement.lang.trim()) ||
    "en";

  const headerEl = doc.querySelector(".osd-header");
  const metaEl = doc.querySelector(".osd-meta");
  const breadcrumbEl = doc.querySelector(".osd-taxon-breadcrumb");
  const narrativeEl = doc.querySelector(".osd-narrative");
  const footerEl = doc.querySelector(".osd-footer");

  const bodyParts = [];

  if (headerEl) {
    const headerHtml = extractElementHtml(headerEl, "header", "osd-header");
    if (headerHtml) {
      bodyParts.push(headerHtml);
    }
    const breadcrumbInHeader =
      breadcrumbEl &&
      (typeof headerEl.contains === "function"
        ? headerEl.contains(breadcrumbEl)
        : headerHtml.includes("osd-taxon-breadcrumb"));
    if (breadcrumbEl && !breadcrumbInHeader) {
      const breadcrumbHtml = extractElementHtml(breadcrumbEl, "nav", "osd-taxon-breadcrumb");
      if (breadcrumbHtml) {
        bodyParts.push(breadcrumbHtml);
      }
    }
  } else {
    const metaHtml = extractElementHtml(metaEl, "div", "osd-meta");
    const breadcrumbHtml = extractElementHtml(breadcrumbEl, "nav", "osd-taxon-breadcrumb");
    const headerInner = [metaHtml, breadcrumbHtml].filter(Boolean).join("\n      ");
    if (headerInner) {
      bodyParts.push(`<header class="osd-header">\n      ${headerInner}\n    </header>`);
    }
  }

  const narrativeHtml = extractElementHtml(narrativeEl, "article", "osd-narrative");
  if (narrativeHtml) {
    bodyParts.push(narrativeHtml);
  }

  const footerHtml = extractElementHtml(footerEl, "footer", "osd-footer");
  if (footerHtml) {
    bodyParts.push(footerHtml);
  }

  const content = bodyParts.length > 0 ? `\n    ${bodyParts.join("\n    ")}\n  ` : "";

  return [
    `<!doctype html>`,
    `<html lang="${escapeHtml(lang)}">`,
    `<head>`,
    `  <meta charset="utf-8">`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1">`,
    `  <title>${escapeHtml(title)}</title>`,
    `  <style>`,
    STANDALONE_PROFILE_CSS,
    `  </style>`,
    `</head>`,
    `<body>`,
    `  <main class="osd-page">${content}</main>`,
    `</body>`,
    `</html>`,
    ``,
  ].join("\n");
}

/**
 * Trigger a browser download of a standalone HTML string using a `Blob` and
 * object URL.
 *
 * @param {string} html
 * @param {string} [filename="profile.html"]
 * @param {Document} [doc=globalThis.document]
 * @param {typeof URL} [urlApi=globalThis.URL]
 * @param {typeof Blob} [BlobCtor=globalThis.Blob]
 * @returns {boolean}
 */
export function triggerHtmlDownload(
  html,
  filename = "profile.html",
  doc = globalThis.document,
  urlApi = globalThis.URL,
  BlobCtor = globalThis.Blob
) {
  if (
    typeof BlobCtor !== "function" ||
    !urlApi ||
    typeof urlApi.createObjectURL !== "function" ||
    !doc ||
    typeof doc.createElement !== "function"
  ) {
    return false;
  }

  const safeFilename =
    typeof filename === "string" && filename.trim().length > 0 ? filename.trim() : "profile.html";
  const blob = new BlobCtor([String(html ?? "")], { type: "text/html;charset=utf-8" });
  const objectUrl = urlApi.createObjectURL(blob);

  try {
    const link = doc.createElement("a");
    link.href = objectUrl;
    link.download = safeFilename;
    if (typeof doc.body?.appendChild === "function") {
      doc.body.appendChild(link);
    }
    if (typeof link.click === "function") {
      link.click();
    }
    if (typeof link.remove === "function") {
      link.remove();
    }
  } finally {
    if (typeof urlApi.revokeObjectURL === "function") {
      urlApi.revokeObjectURL(objectUrl);
    }
  }

  return true;
}
