#!/usr/bin/env node
/**
 * Zero-dependency local static file server that mirrors GitHub Pages
 * by serving `404.html` on missing routes (and supporting `HEAD` requests).
 *
 * Usage:
 *   node src/cli/serve.js [--dir dist] [--port 8080]
 */

import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
};

function parseArgs(argv) {
  let dir = "dist";
  let port = 8080;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dir" && argv[i + 1]) {
      dir = argv[++i];
    } else if (arg === "--port" && argv[i + 1]) {
      port = Number.parseInt(argv[++i], 10) || 8080;
    }
  }
  return { dir: path.resolve(dir), port };
}

function getMimeType(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
}

async function resolveFile(rootDir, urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }

  const candidate = path.resolve(rootDir, "." + (decoded.startsWith("/") ? decoded : "/" + decoded));
  if (candidate !== rootDir && !candidate.startsWith(rootDir + path.sep)) {
    return null;
  }

  try {
    const stat = await fs.stat(candidate);
    if (stat.isDirectory()) {
      const indexFile = path.join(candidate, "index.html");
      const indexStat = await fs.stat(indexFile);
      if (!indexStat.isFile()) return null;
      return decoded.endsWith("/") ? indexFile : { redirect: true };
    }
    return stat.isFile() ? candidate : null;
  } catch {
    return null;
  }
}

export function createStaticServer(rootDir) {
  const resolvedRoot = path.resolve(rootDir);
  const notFoundFile = path.join(resolvedRoot, "404.html");

  return http.createServer(async (req, res) => {
    const method = (req.method || "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method Not Allowed");
      return;
    }

    const url = req.url || "/";
    const pathname = url.split(/[?#]/, 1)[0];
    const filePath = await resolveFile(resolvedRoot, pathname);

    if (filePath?.redirect) {
      res.writeHead(301, { Location: pathname.replace(/^\/+/, "/") + "/" + url.slice(pathname.length) });
      res.end();
      return;
    }

    if (filePath) {
      let body;
      try {
        body = await fs.readFile(filePath);
      } catch {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(method === "HEAD" ? undefined : "500 Internal Server Error");
        return;
      }
      res.writeHead(200, {
        "Content-Type": getMimeType(filePath),
        "Content-Length": body.length,
      });
      res.end(method === "HEAD" ? undefined : body);
      return;
    }

    try {
      const body = await fs.readFile(notFoundFile);
      res.writeHead(404, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Length": body.length,
      });
      res.end(method === "HEAD" ? undefined : body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(method === "HEAD" ? undefined : "404 Not Found");
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { dir, port } = parseArgs(process.argv.slice(2));
  const server = createStaticServer(dir);
  server.listen(port, () => {
    console.log(`Serving ${dir} at http://localhost:${port} (with 404.html fallback)`);
  });
}
