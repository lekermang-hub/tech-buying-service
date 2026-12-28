import http from "node:http";
import { catalogInfo, listModels } from "./catalog.mjs";
import { runKernel } from "./kernel.mjs";

export function createAtlasServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://atlas.local");
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { ok: true, published: false, catalog: catalogInfo() });
    }
    if (req.method === "GET" && url.pathname === "/models") {
      const type = url.searchParams.get("type") || undefined;
      return send(res, 200, { ok: true, models: listModels({ type }).map(publicModel) });
    }
    if (req.method === "POST" && url.pathname === "/kernel") {
      const body = await readBody(req);
      const result = runKernel({ text: body.text, purpose: body.purpose, employeeId: body.employeeId });
      return send(res, result.ok ? 200 : 400, result);
    }
    return send(res, 404, { ok: false, code: "not_found", published: false });
  });
}

function publicModel(model) {
  return { id: model.id, name: model.name, type: model.type, tools: model.tools, fz152: model.fz152 };
}

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}
