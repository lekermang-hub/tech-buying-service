import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolzaKey } from "../src/polza/key.mjs";
import { redactSecret } from "../src/polza/key.mjs";

const apiKey = await loadPolzaKey();
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data/runtime/polza-probe");

const chat = await fetch("https://polza.ai/api/v1/chat/completions", {
  method: "POST",
  headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    model: "deepseek/deepseek-v4.1-flash-1214",
    stream: true,
    max_tokens: 40,
    messages: [{ role: "user", content: "Ответь одним словом: готов" }],
  }),
});
const chatRaw = await chat.text();
await fs.writeFile(path.join(outDir, "chat-debug.txt"), redactSecret(chatRaw, apiKey).slice(0, 2500), "utf8");

const image = JSON.parse(await fs.readFile(path.join(outDir, "image-probe.json"), "utf8"));
const requestId = image.requestId || null;
let media = null;
if (requestId) {
  for (const url of [
    `https://polza.ai/api/v1/media/${requestId}`,
    `https://polza.ai/api/v1/images/generations/${requestId}`,
  ]) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } });
    const text = await res.text();
    media = { url, status: res.status, preview: redactSecret(text, apiKey).slice(0, 500) };
    if (res.ok) break;
  }
}

console.log(JSON.stringify({
  chatStatus: chat.status,
  chatType: chat.headers.get("content-type"),
  chatPreview: redactSecret(chatRaw, apiKey).slice(0, 400),
  requestId,
  media,
}, null, 2));
