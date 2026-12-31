import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolzaKey } from "../src/polza/key.mjs";
import { generateImage } from "../src/studio/polza-media.mjs";

const apiKey = await loadPolzaKey();
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime/polza-probe");
await fs.mkdir(outDir, { recursive: true });
const result = await generateImage(
  "Photorealistic product photo of an amber glass perfume bottle on dark silk, studio light, no text",
  { apiKey },
);
if (result.b64) {
  await fs.writeFile(path.join(outDir, "amber-bottle.png"), Buffer.from(result.b64, "base64"));
}
const safe = { ...result, b64: result.b64 ? `[${result.b64.length} chars]` : null };
await fs.writeFile(path.join(outDir, "image-probe.json"), `${JSON.stringify(safe, null, 2)}\n`, "utf8");
console.log(JSON.stringify(safe, null, 2));
if (!result.ok) process.exit(1);
