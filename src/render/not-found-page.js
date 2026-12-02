/**
 * Static `404.html` canonical URL redirector and fallback page renderer.
 * Maps shorthand slugs (`/amador`, `/san-joaquin`) and legacy paths
 * (`/OSD_Docs/a/amador.html`, `/osd/S/San%20Joaquin.html`) to canonical
 * `OSD_Docs/<L>/<KEY>.html` paths without external dependencies.
 */

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Escape special HTML characters in text and attribute values.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Map a shorthand or legacy pathname to a canonical `OSD_Docs/<L>/<KEY>.html`
 * relative path, or return `null` for non-series / invalid paths.
 *
 * Kept self-contained so it can also be embedded verbatim in `404.html`.
 *
 * @param {string} pathname
 * @param {string} [basePath="/"]
 * @returns {string|null}
 */
export function resolveCanonicalSeriesPath(pathname, basePath = "/") {
  if (typeof pathname !== "string") {
    return null;
  }

  const cleanPath = pathname.split(/[?#]/, 1)[0];

  let bp = typeof basePath === "string" ? basePath.trim() : "/";
  if (!bp) {
    bp = "/";
  }
  if (!bp.startsWith("/")) {
    bp = "/" + bp;
  }
  if (!bp.endsWith("/")) {
    bp += "/";
  }

  const pathWithSlash = cleanPath.startsWith("/") ? cleanPath : "/" + cleanPath;
  let rel;
  if (bp !== "/") {
    if (pathWithSlash === bp.slice(0, -1)) {
      return null;
    }
    if (!pathWithSlash.startsWith(bp)) {
      return null;
    }
    rel = pathWithSlash.slice(bp.length);
  } else {
    rel = pathWithSlash.slice(1);
  }

  rel = rel.replace(/^\/+|\/+$/g, "");
  if (!rel) {
    return null;
  }

  const segments = rel.split("/").filter(Boolean);
  if (segments.length === 0) {
    return null;
  }

  const firstLower = segments[0].toLowerCase();
  const nonSeriesPrefixes = new Set([
    "data",
    "assets",
    "styles",
    "client",
    "pagefind",
    "taxonomy",
    "glossary",
  ]);
  if (nonSeriesPrefixes.has(firstLower)) {
    return null;
  }

  let rawSlug = null;
  if (segments.length === 1) {
    const lower = segments[0].toLowerCase();
    if (
      lower === "index" ||
      lower === "index.html" ||
      lower === "404" ||
      lower === "404.html" ||
      lower === "manifest.json" ||
      lower === "sw.js" ||
      lower === "robots.txt" ||
      lower === "favicon.ico"
    ) {
      return null;
    }
    rawSlug = segments[0];
  } else if (
    segments.length === 3 &&
    (firstLower === "osd_docs" || firstLower === "osd")
  ) {
    if (!/^[a-z]$/i.test(segments[1])) {
      return null;
    }
    rawSlug = segments[2];
  } else if (
    segments.length === 2 &&
    (firstLower === "osd_docs" || firstLower === "osd")
  ) {
    if (/^[a-z]$/i.test(segments[1])) {
      return null;
    }
    rawSlug = segments[1];
  } else {
    return null;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    decoded = rawSlug;
  }

  const decodedLower = decoded.trim().toLowerCase();
  if (decodedLower === "index" || decodedLower === "index.html") {
    return null;
  }
  if (
    /\.(css|js|mjs|json|svg|png|jpe?g|gif|webp|ico|txt|xml|wasm|map|pdf|woff2?|csv)$/i.test(
      decodedLower
    )
  ) {
    return null;
  }

  const withoutExt = decoded.replace(/\.html$/i, "");
  const key = withoutExt
    .trim()
    .toUpperCase()
    .replace(/[\s\-_]+/g, "_")
    .replaceAll("`", "@")
    .replace(/[^A-Z0-9_.@']/g, "")
    .replace(/_+$/g, "");

  if (!key || !/^[A-Z]/.test(key)) {
    return null;
  }

  const letter = key[0];
  return (
    "OSD_Docs/" +
    encodeURIComponent(letter) +
    "/" +
    encodeURIComponent(key) +
    ".html"
  );
}

/**
 * Derive the site base path from a browser `location.pathname` and `hostname`.
 *
 * @param {string} pathname
 * @param {string} [hostname=""]
 * @returns {string}
 */
export function deriveBasePath(pathname, hostname = "") {
  if (typeof pathname !== "string") {
    return "/";
  }
  pathname = pathname.replace(/\/{2,}/g, "/");
  const osdMatch = pathname.match(/^(.*?)\/(?:osd_docs|osd)(?:\/|$)/i);
  if (osdMatch) {
    return osdMatch[1] ? osdMatch[1] + "/" : "/";
  }
  const segs = pathname.split("/").filter(Boolean);
  if (
    typeof hostname === "string" &&
    hostname.toLowerCase().endsWith(".github.io") &&
    segs.length >= 2 &&
    !/^(?:osd_docs|osd|data|assets|styles|client|pagefind|taxonomy|glossary)$/i.test(
      segs[0]
    )
  ) {
    return "/" + segs[0] + "/";
  }
  return "/";
}

function normalizeConfiguredBasePath(basePath) {
  if (typeof basePath !== "string") {
    return null;
  }
  const trimmed = basePath.trim();
  if (!trimmed) {
    return null;
  }
  let bp = trimmed.startsWith("/") ? trimmed : "/" + trimmed;
  if (!bp.endsWith("/")) {
    bp += "/";
  }
  return bp;
}

/**
 * Render a complete, self-contained HTML5 `404.html` document with an inline
 * zero-dependency canonical series URL redirector and home-search fallback.
 *
 * @param {object} [options={}]
 * @param {string} [options.title="Soil Series Not Found — USDA-NRCS Soil Series Viewer"]
 * @param {string|null} [options.basePath=null]
 * @returns {string} Complete HTML5 document
 */
export function renderNotFoundPage(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const title =
    opts.title ?? "Soil Series Not Found — USDA-NRCS Soil Series Viewer";
  const configuredBasePath = normalizeConfiguredBasePath(opts.basePath);
  const initialHomeHref = configuredBasePath
    ? `${configuredBasePath}index.html`
    : "index.html";

  const safeConfiguredBasePath = JSON.stringify(configuredBasePath).replace(
    /</g,
    "\\u003c"
  );
  const resolverFnSource = resolveCanonicalSeriesPath
    .toString()
    .replace(/<\//g, "<\\/");
  const deriveBasePathFnSource = deriveBasePath
    .toString()
    .replace(/<\//g, "<\\/");

  const inlineScript = [
    `(function () {`,
    `  var configuredBasePath = ${safeConfiguredBasePath};`,
    `  ${resolverFnSource}`,
    `  ${deriveBasePathFnSource}`,
    `  var loc = window.location || {};`,
    `  var currentPath = typeof loc.pathname === "string" ? loc.pathname : "/";`,
    `  var basePath = configuredBasePath || deriveBasePath(currentPath, loc.hostname || "");`,
    `  var homeLink = document.getElementById("nf-home-link");`,
    `  if (homeLink) {`,
    `    homeLink.setAttribute("href", basePath + "index.html");`,
    `  }`,
    `  var statusEl = document.getElementById("nf-status");`,
    `  var notFoundEl = document.getElementById("nf-not-found");`,
    `  var pathEl = document.getElementById("nf-requested-path");`,
    `  function showNotFound() {`,
    `    if (statusEl) {`,
    `      statusEl.textContent = "";`,
    `      statusEl.hidden = true;`,
    `    }`,
    `    if (pathEl && currentPath) {`,
    `      pathEl.textContent = currentPath;`,
    `      pathEl.hidden = false;`,
    `    }`,
    `    if (notFoundEl) {`,
    `      notFoundEl.hidden = false;`,
    `    }`,
    `  }`,
    `  var candidate = resolveCanonicalSeriesPath(currentPath, basePath);`,
    `  var target = candidate ? basePath + candidate : null;`,
    `  if (target && target !== currentPath && typeof fetch === "function") {`,
    `    if (notFoundEl) {`,
    `      notFoundEl.hidden = true;`,
    `    }`,
    `    if (statusEl) {`,
    `      statusEl.textContent = "Checking canonical series URL...";`,
    `      statusEl.hidden = false;`,
    `    }`,
    `    fetch(target, { method: "HEAD" })`,
    `      .then(function (res) {`,
    `        if (res && res.ok) {`,
    `          loc.replace(target);`,
    `        } else {`,
    `          showNotFound();`,
    `        }`,
    `      })`,
    `      .catch(function () {`,
    `        showNotFound();`,
    `      });`,
    `  } else {`,
    `    showNotFound();`,
    `  }`,
    `})();`,
  ].join("\n");

  return [
    `<!doctype html>`,
    `<html lang="en">`,
    `<head>`,
    `  <meta charset="utf-8">`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1">`,
    `  <title>${escapeHtml(title)}</title>`,
    `  <style>`,
    `    body {`,
    `      background-color: #3e3e3e;`,
    `      color: #000000;`,
    `      margin: 0;`,
    `      padding: 24px 16px;`,
    `      font-family: Verdana, Geneva, sans-serif;`,
    `      font-size: 13px;`,
    `      line-height: 1.5;`,
    `    }`,
    `    .nf-card {`,
    `      max-width: 680px;`,
    `      margin: 0 auto;`,
    `      background-color: #ffffff;`,
    `      border: 1px solid #228623;`,
    `    }`,
    `    .nf-banner {`,
    `      background-color: #1a472a;`,
    `      color: #ffffff;`,
    `      padding: 10px 16px;`,
    `      font-weight: bold;`,
    `      font-size: 14px;`,
    `    }`,
    `    .nf-body {`,
    `      padding: 20px 16px;`,
    `    }`,
    `    .nf-body h1 {`,
    `      margin: 0 0 10px;`,
    `      font-size: 18px;`,
    `      color: #1a472a;`,
    `    }`,
    `    .nf-status {`,
    `      margin: 0;`,
    `      color: #333333;`,
    `    }`,
    `    .nf-message {`,
    `      margin: 0 0 16px;`,
    `    }`,
    `    .nf-actions {`,
    `      margin: 0;`,
    `    }`,
    `    .nf-home-link {`,
    `      display: inline-block;`,
    `      padding: 7px 14px;`,
    `      background-color: #1a472a;`,
    `      color: #ffffff;`,
    `      text-decoration: none;`,
    `      font-weight: bold;`,
    `      border-radius: 2px;`,
    `    }`,
    `    .nf-home-link:hover {`,
    `      background-color: #228623;`,
    `    }`,
    `  </style>`,
    `</head>`,
    `<body>`,
    `  <main class="nf-card" aria-labelledby="nf-title">`,
    `    <div class="nf-banner">Official Soil Series Descriptions</div>`,
    `    <div class="nf-body">`,
    `      <p id="nf-status" class="nf-status" role="status" aria-live="polite" hidden></p>`,
    `      <div id="nf-not-found">`,
    `        <h1 id="nf-title">Soil series not found</h1>`,
    `        <p class="nf-message">The requested page <code id="nf-requested-path" hidden></code> could not be found in the Official Soil Series Descriptions archive.</p>`,
    `        <p class="nf-actions"><a id="nf-home-link" class="nf-home-link" href="${escapeHtml(initialHomeHref)}">Search soil series on Home page</a></p>`,
    `      </div>`,
    `    </div>`,
    `  </main>`,
    `  <script>`,
    inlineScript,
    `  </script>`,
    `</body>`,
    `</html>`,
    ``,
  ].join("\n");
}
