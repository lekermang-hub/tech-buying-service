import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime/polza-probe");
const { loadPolzaKey } = await import("../src/polza/key.mjs");
const key = await loadPolzaKey();

const started = Date.now();
const response = await fetch("https://polza.ai/api/v1/audio/speech", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "minimax/speech-2.8-turbo",
    input: "Готов.",
    voice: "Deep_Voice_Man",
    response_format: "pcm",
    stream_format: "audio",
  }),
});
const reader = response.body.getReader();
let firstChunkMs = null;
let bytes = 0;
const chunks = [];
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  if (firstChunkMs == null) firstChunkMs = Date.now() - started;
  bytes += value.byteLength;
  chunks.push(Buffer.from(value));
}
const buf = Buffer.concat(chunks);
await fs.writeFile(path.join(outDir, "deep-voice-stream.pcm"), buf);
const report = {
  ok: response.ok && bytes > 100,
  status: response.status,
  contentType: response.headers.get("content-type"),
  firstChunkMs,
  totalMs: Date.now() - started,
  bytes,
  head: buf.subarray(0, 16).toString("hex"),
};
await fs.writeFile(path.join(outDir, "probe-pcm.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify(report, null, 2));
