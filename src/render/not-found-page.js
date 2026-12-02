/**
 * Static `404.html`: redirects `/amador`, `/san-joaquin`, or any old URL whose
 * last segment is a series name (e.g. `/osd/a/amador.html`) to the canonical
 * `OSD_Docs/<L>/<KEY>.html` page if it exists; otherwise shows "not found".
 */

import { seriesNameToKey } from "../loader/keys.js";
import { escapeHtml } from "./home-page.js";

/**
 * Normalize a site base path to `/…/` form (`""` → `"/"`).
 *
 * @param {string} [basePath="/"]
 * @returns {string}
 */
export function normalizeBasePath(basePath = "/") {
  const trimmed = String(basePath ?? "").trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}/` : "/";
}

/**
 * @param {object} [options]
 * @param {string} [options.basePath="/"] URL path the site is served under.
 * @returns {string} Complete HTML5 document
 */
export function renderNotFoundPage({ basePath = "/" } = {}) {
  const base = normalizeBasePath(basePath);
  // seriesNameToKey is self-contained; test/not-found-page.test.js runs this script.
  const script = `(function () {
  var base = ${JSON.stringify(base)};
  ${seriesNameToKey.toString()}
  var status = document.getElementById("nf-status");
  var notFound = document.getElementById("nf-not-found");
  function showNotFound() { status.hidden = true; notFound.hidden = false; }
  var path = location.pathname;
  var seg = path.split("/").filter(Boolean).pop() || "";
  try { seg = decodeURIComponent(seg); } catch (e) {}
  var key = seriesNameToKey(seg.replace(/\\.html$/i, "").replace(/-/g, " "));
  if (!key) return;
  var target = base + "OSD_Docs/" + encodeURIComponent(key[0]) + "/" + encodeURIComponent(key) + ".html";
  if (target === path) return;
  notFound.hidden = true;
  status.hidden = false;
  fetch(target, { method: "HEAD" }).then(function (res) {
    if (res.ok) location.replace(target); else showNotFound();
  }, showNotFound);
})();`.replace(/<\//g, "<\\/");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Soil Series Not Found — USDA-NRCS Soil Series Viewer</title>
  <style>
    body { background: #3e3e3e; margin: 0; padding: 24px 16px; font: 13px/1.5 Verdana, Geneva, sans-serif; }
    main { max-width: 680px; margin: 0 auto; background: #fff; border: 1px solid #228623; }
    .nf-banner { background: #1a472a; color: #fff; padding: 10px 16px; font-weight: bold; }
    .nf-body { padding: 20px 16px; }
    h1 { margin: 0 0 10px; font-size: 18px; color: #1a472a; }
    a { display: inline-block; padding: 7px 14px; background: #1a472a; color: #fff; text-decoration: none; font-weight: bold; }
    a:hover { background: #228623; }
  </style>
</head>
<body>
  <main aria-labelledby="nf-title">
    <div class="nf-banner">Official Soil Series Descriptions</div>
    <div class="nf-body">
      <p id="nf-status" role="status" aria-live="polite" hidden>Looking up soil series…</p>
      <div id="nf-not-found">
        <h1 id="nf-title">Soil series not found</h1>
        <p>The requested page could not be found.</p>
        <p><a id="nf-home-link" href="${escapeHtml(base)}index.html">Search soil series on Home page</a></p>
      </div>
    </div>
  </main>
  <script>
${script}
  </script>
</body>
</html>
`;
}
