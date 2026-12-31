import path from "node:path";
import { fileURLToPath } from "node:url";
import { TELEGRAM_PORT } from "./config.mjs";
import { createTelegramServer } from "./server.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(root, "../data/runtime");
const atlasDataDir = path.join(root, "../../atlas/data/runtime");
const server = createTelegramServer({ dataDir, atlasDataDir });
server.listen(TELEGRAM_PORT, "127.0.0.1", () => {
  console.log(JSON.stringify({ ok: true, host: "127.0.0.1", port: TELEGRAM_PORT, published: false, testMode: true }));
});
