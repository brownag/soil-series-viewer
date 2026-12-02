import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createStaticServer } from "../src/cli/serve.js";

test("serve: directory redirect, index, file, and 404 fallback", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "serve-"));
  await fs.mkdir(path.join(dir, "taxonomy"));
  await fs.writeFile(path.join(dir, "taxonomy", "index.html"), "tax");
  await fs.writeFile(path.join(dir, "404.html"), "nf");
  const server = createStaticServer(dir).listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const redir = await fetch(`${base}/taxonomy?q=1`, { redirect: "manual" });
    assert.equal(redir.status, 301);
    assert.equal(redir.headers.get("location"), "/taxonomy/?q=1");
    const dblLocation = await new Promise((resolve, reject) => {
      http
        .get({ port: server.address().port, path: "//taxonomy" }, (res) => {
          res.resume();
          resolve(res.headers.location);
        })
        .on("error", reject);
    });
    assert.equal(dblLocation, "/taxonomy/");
    assert.equal(await (await fetch(`${base}/taxonomy/`)).text(), "tax");
    const nf = await fetch(`${base}/nope`);
    assert.equal(nf.status, 404);
    assert.equal(await nf.text(), "nf");
  } finally {
    server.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});
