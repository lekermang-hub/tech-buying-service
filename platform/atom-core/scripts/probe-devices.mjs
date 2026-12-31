import { inventory, runDeviceAction } from "../src/devices/bridge.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeFiles } from "../src/runtime.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = runtimeFiles(path.join(root, "data/runtime"));
const devices = await inventory();
const denied = await runDeviceAction(files, { action: "launch_app", consent: "нет", app: "notepad", open: true });
const blocked = await runDeviceAction(files, { action: "shell", consent: "СОГЛАСЕН", open: true });
const report = {
  measuredAt: new Date().toISOString(),
  devices,
  deniedWithoutConsent: denied,
  blockedRemoteShell: blocked,
  phoneOpened: false,
  note: "Телефон проверяется только если adb или iPhone реально подключены. Успех не имитируется.",
};
console.log(JSON.stringify(report, null, 2));
