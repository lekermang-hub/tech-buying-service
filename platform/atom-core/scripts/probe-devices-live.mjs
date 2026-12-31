import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inventory, runDeviceAction } from "../src/devices/bridge.mjs";
import { runtimeFiles } from "../src/runtime.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = runtimeFiles(path.join(root, "data/runtime"));
const devices = await inventory();
const denied = await runDeviceAction(files, { action: "launch_app", consent: "нет", app: "notepad", open: true });
const blocked = await runDeviceAction(files, { action: "shell", consent: "СОГЛАСЕН", open: true });
const launched = await runDeviceAction(files, { action: "launch_app", consent: "СОГЛАСЕН", app: "notepad", open: true });
if (launched.executed) {
  await new Promise((resolve) => {
    const child = spawn("taskkill", ["/IM", "notepad.exe", "/F"], { windowsHide: true });
    child.on("close", resolve);
    child.on("error", resolve);
  });
}
const report = {
  measuredAt: new Date().toISOString(),
  devices,
  deniedWithoutConsent: denied,
  blockedRemoteShell: blocked,
  windowsLaunch: launched,
  phoneOpened: false,
  note: "Windows-запуск проверяется по реальному процессу. Телефон не открывался: adb нет, iPhone не подключён.",
};
console.log(JSON.stringify(report, null, 2));
