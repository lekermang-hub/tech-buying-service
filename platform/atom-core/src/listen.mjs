import path from "node:path";
import { fileURLToPath } from "node:url";
import { CORE } from "./config.mjs";
import { createCoreServer } from "./server.mjs";

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../data/runtime");
const server = createCoreServer({ dataDir });
server.listen(CORE.port, CORE.host, () => {
  console.log(JSON.stringify({ ok: true, host: CORE.host, port: CORE.port, published: false, voiceId: CORE.voiceId }));
});
