import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../public/atom-ai/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("assets-manifest.json", root), "utf8"));

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, acc);
    else if (/\.(webp|avif)$/i.test(name)) acc.push(path);
  }
  return acc;
}

test("манифест ассетов совпадает с файлами на диске", () => {
  assert.equal(manifest.created, manifest.files.length);
  assert.equal(manifest.created, 112);
  assert.equal(manifest.missing.length, 0);
  const disk = walk(root.pathname);
  assert.equal(disk.length, manifest.files.length);
  const listed = new Set(manifest.files.map((f) => f.path));
  for (const file of manifest.files) {
    assert.match(file.path, /^\/atom-ai\//);
    assert.ok(file.role);
    assert.ok(file.width > 0 && file.height > 0);
    assert.ok(["webp", "avif"].includes(file.format));
    assert.ok(file.origin);
    const diskPath = new URL("../public" + file.path, import.meta.url);
    assert.equal(existsSync(diskPath), true, file.path);
    assert.equal(statSync(diskPath).size, file.bytes);
    assert.ok(file.bytes > 400, file.path);
  }
  for (const path of disk) {
    const rel = "/atom-ai/" + path.split("/atom-ai/")[1];
    assert.equal(listed.has(rel), true, rel);
  }
  const folders = ["brand", "hero", "life", "business", "image", "video", "music", "dev", "agents", "research", "office", "academy", "vision", "memory", "showcase", "mobile", "marketing"];
  for (const folder of folders) {
    assert.equal(existsSync(new URL(folder + "/", root)), true, folder);
  }
});
