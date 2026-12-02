/**
 * Pure ESM browser module: SVG/PNG export of the series profile sketch and the
 * pinned comparison set, in light or dark theme.
 * Zero Node-only imports: string builders run in `node:test`; downloads need a DOM.
 */

// Mirrors SoilProfiles.js `THEMES` (core/colors.ts) so build-time sketches can be re-themed.
export const EXPORT_THEMES = Object.freeze({
  light: Object.freeze({ bg: "#f5f5f5", text: "#333333", border: "#cccccc", grid: "#dddddd", dim: "#aaaaaa" }),
  dark: Object.freeze({ bg: "#1a1c20", text: "#e8eaf0", border: "#333333", grid: "#333333", dim: "#666666" }),
});

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/**
 * @param {unknown} value
 * @returns {string}
 */
function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * @param {number} value
 * @returns {string}
 */
function fmt(value) {
  return String(Number(value.toFixed(2)));
}

/**
 * @param {unknown} theme
 * @returns {"light"|"dark"}
 */
function resolveThemeName(theme) {
  return theme === "dark" ? "dark" : "light";
}

/**
 * Re-theme a SoilProfiles.js light-theme SVG string by swapping its chrome
 * palette (background, text, grid, leaders). Horizon `<rect data-horizon-id>`
 * fills and in-horizon label colors are left untouched.
 *
 * @param {string} svg
 * @param {"light"|"dark"} theme
 * @returns {string}
 */
export function applyExportTheme(svg, theme) {
  if (typeof svg !== "string" || resolveThemeName(theme) === "light") {
    return typeof svg === "string" ? svg : "";
  }
  const from = EXPORT_THEMES.light;
  const to = EXPORT_THEMES.dark;
  const map = new Map(Object.keys(from).map((k) => [from[k].toLowerCase(), to[k]]));
  return svg.replace(/<[^>]+>/g, (tag) =>
    tag.includes("data-horizon-id")
      ? tag
      : tag.replace(/#[0-9a-fA-F]{6}\b/g, (hex) => map.get(hex.toLowerCase()) ?? hex)
  );
}

/**
 * Pick a depth-axis tick step giving roughly 4–8 ticks.
 *
 * @param {number} maxDepth
 * @returns {number}
 */
function tickStep(maxDepth) {
  for (const step of [10, 25, 50, 100]) {
    if (maxDepth / step <= 8) return step;
  }
  return 200;
}

/**
 * Render a side-by-side comparison SVG of pinned profiles on a shared depth scale.
 *
 * @param {Array<{ key?: string, name?: string, horizons?: Array<{ name?: string, top: number, bottom: number, color?: string }> }>} profiles
 * @param {{ theme?: "light"|"dark" }} [options]
 * @returns {string} SVG markup, or "" when nothing is plottable.
 */
export function renderComparisonExportSvg(profiles, options = {}) {
  const t = EXPORT_THEMES[resolveThemeName(options?.theme)];
  const cols = (Array.isArray(profiles) ? profiles : [])
    .map((p) => ({
      name: String(p?.name ?? p?.key ?? ""),
      horizons: (Array.isArray(p?.horizons) ? p.horizons : []).filter(
        (h) => Number.isFinite(h?.top) && Number.isFinite(h?.bottom) && h.bottom > h.top
      ),
    }))
    .filter((c) => c.horizons.length > 0);
  if (cols.length === 0) return "";

  const maxDepth = Math.max(...cols.flatMap((c) => c.horizons.map((h) => h.bottom)));
  const pxPerCm = Math.min(4, 600 / maxDepth);
  const top = 40;
  const axisW = 60;
  const colW = 150;
  const stripW = 60;
  const width = axisW + cols.length * colW;
  const height = top + maxDepth * pxPerCm + 20;
  const y = (cm) => top + cm * pxPerCm;
  const font = `font-family="Arial" fill="${t.text}"`;

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(width)}" height="${fmt(height)}" viewBox="0 0 ${fmt(width)} ${fmt(height)}">`,
    `<rect width="${fmt(width)}" height="${fmt(height)}" fill="${t.bg}"/>`,
    `<text x="15" y="${fmt(height / 2)}" transform="rotate(-90 15 ${fmt(height / 2)})" text-anchor="middle" ${font} font-size="12" font-weight="bold">Depth (cm)</text>`,
  ];

  const step = tickStep(maxDepth);
  for (let d = 0; d <= maxDepth; d += step) {
    parts.push(
      `<line x1="${axisW - 5}" y1="${fmt(y(d))}" x2="${fmt(width - 10)}" y2="${fmt(y(d))}" stroke="${t.grid}" stroke-width="0.5"/>`,
      `<text x="${axisW - 8}" y="${fmt(y(d) + 4)}" text-anchor="end" ${font} font-size="10">${d}</text>`
    );
  }

  cols.forEach((col, i) => {
    const x = axisW + i * colW + 10;
    parts.push(
      `<text x="${fmt(x + stripW / 2)}" y="${top - 12}" text-anchor="middle" ${font} font-size="12" font-weight="bold">${escapeXml(col.name)}</text>`
    );
    for (const h of col.horizons) {
      const fill = HEX_COLOR_RE.test(String(h.color ?? "").trim()) ? h.color.trim() : "#cccccc";
      const hy = y(h.top);
      const hh = (h.bottom - h.top) * pxPerCm;
      parts.push(
        `<rect x="${fmt(x)}" y="${fmt(hy)}" width="${stripW}" height="${fmt(hh)}" fill="${escapeXml(fill)}" stroke="${t.text}" stroke-width="0.75"/>`
      );
      // ponytail: labels dropped for horizons <10px tall; stack leader labels if users ask.
      if (h.name && hh >= 10) {
        parts.push(
          `<text x="${fmt(x + stripW + 4)}" y="${fmt(hy + hh / 2 + 3.5)}" ${font} font-size="10">${escapeXml(h.name)}</text>`
        );
      }
    }
  });

  parts.push(`</svg>`);
  return parts.join("");
}

/**
 * Build a safe download filename stem.
 *
 * @param {Array<unknown>} parts
 * @returns {string}
 */
export function exportFilename(parts) {
  return parts
    .map((p) => String(p ?? "").trim().replace(/[^A-Za-z0-9_-]+/g, "_"))
    .filter(Boolean)
    .join("_");
}

/**
 * @param {Document} doc
 * @param {Blob} blob
 * @param {string} filename
 */
function triggerDownload(doc, blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = doc.createElement("a");
  a.href = url;
  a.download = filename;
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Download an SVG string as `.svg`, or rasterize it at 2x to `.png`.
 *
 * @param {Document} doc
 * @param {string} svg
 * @param {"svg"|"png"} format
 * @param {string} stem
 * @returns {Promise<void>}
 */
export function downloadExport(doc, svg, format, stem) {
  const svgBlob = new Blob([svg], { type: "image/svg+xml" });
  if (format !== "png") {
    triggerDownload(doc, svgBlob, `${stem}.svg`);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = doc.createElement("canvas");
      canvas.width = Math.ceil(img.width * scale);
      canvas.height = Math.ceil(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error("PNG export failed"));
        triggerDownload(doc, blob, `${stem}.png`);
        resolve();
      }, "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("PNG export: SVG failed to load"));
    };
    img.src = url;
  });
}
