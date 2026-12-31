import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CORE } from "./config.mjs";
import {
  handleBargeIn,
  handleConfirm,
  handleListen,
  handleStop,
  handleTurn,
  health,
  listReceipts,
  runtimeFiles,
  soundPayload,
} from "./runtime.mjs";
import { inventory, runDeviceAction } from "./devices/bridge.mjs";

const webDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../web");

export function createCoreServer({ dataDir }) {
  const files = runtimeFiles(dataDir);
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://atom-core.local");
      if (req.method === "GET" && (url.pathname === "/" || url.pathname.startsWith("/web/"))) {
        return serveWeb(res, url.pathname === "/" ? "/index.html" : url.pathname.replace("/web", ""));
      }
      if (req.method === "GET" && url.pathname.startsWith("/results/")) {
        return serveResult(res, files.resultsDir, url.pathname.replace("/results/", ""));
      }
      if (req.method === "GET" && url.pathname === "/health") return send(res, 200, await health(files));
      if (req.method === "GET" && url.pathname === "/devices") return send(res, 200, await inventory());
      if (req.method === "GET" && url.pathname === "/receipts") return send(res, 200, { ok: true, receipts: await listReceipts(files) });
      if (req.method === "GET" && url.pathname === "/sound") {
        const payload = soundPayload(
          url.searchParams.get("name") || "listen",
          Number(url.searchParams.get("volume") ?? 0.35),
          url.searchParams.get("mute") === "1",
        );
        if (payload.muted) return send(res, 200, payload);
        res.writeHead(200, { "Content-Type": "audio/wav", "Cache-Control": "no-store" });
        res.end(payload.wav);
        return;
      }
      if (req.method === "POST" && url.pathname === "/turn") {
        const body = await readBody(req);
        return send(res, 200, await handleTurn(files, body));
      }
      if (req.method === "POST" && url.pathname === "/listen") {
        const body = await readBody(req);
        const result = await handleListen(files, body);
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/confirm") {
        const body = await readBody(req);
        const result = await handleConfirm(files, body);
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/device") {
        const body = await readBody(req);
        const result = await runDeviceAction(files, body);
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method === "POST" && url.pathname === "/stop") return send(res, 200, handleStop(files));
      if (req.method === "POST" && url.pathname === "/barge-in") return send(res, 200, handleBargeIn(files));
      send(res, 404, { ok: false, code: "not_found" });
    } catch (error) {
      send(res, 500, { ok: false, code: "server", detail: String(error.message || error).slice(0, 300) });
    }
  });
}

async function serveWeb(res, pathname) {
  const safe = path.normalize(pathname).replace(/^[/\\]+/, "");
  const file = path.join(webDir, safe);
  if (!file.startsWith(webDir)) return send(res, 400, { ok: false, code: "bad_path" });
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { "Content-Type": mime(file), "Cache-Control": "no-store" });
    res.end(data);
  } catch {
    send(res, 404, { ok: false, code: "not_found" });
  }
}

async function serveResult(res, resultsDir, relative) {
  const file = path.resolve(resultsDir, relative);
  if (!file.startsWith(path.resolve(resultsDir))) return send(res, 400, { ok: false, code: "bad_path" });
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { "Content-Type": mime(file), "Cache-Control": "no-store" });
    res.end(data);
  } catch {
    send(res, 404, { ok: false, code: "not_found" });
  }
}

function mime(file) {
  if (file.endsWith(".html")) return "text/html; charset=utf-8";
  if (file.endsWith(".css")) return "text/css; charset=utf-8";
  if (file.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".mp4")) return "video/mp4";
  if (file.endsWith(".wav")) return "audio/wav";
  if (file.endsWith(".mp3")) return "audio/mpeg";
  if (file.endsWith(".webm")) return "audio/webm";
  if (file.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (file.endsWith(".json")) return "application/json; charset=utf-8";
  return "application/octet-stream";
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(`${JSON.stringify(body)}\n`);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

export { CORE };
