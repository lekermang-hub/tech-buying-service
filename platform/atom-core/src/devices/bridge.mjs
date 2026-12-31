import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { commandDevice, pairDevice } from "../../../atlas/src/devices.mjs";
import { CORE } from "../config.mjs";

const ALLOWED = new Set(["status", "save_results", "open_results", "open_folder", "launch_app"]);
const APPS = Object.freeze({
  notepad: "notepad.exe",
  calc: "calc.exe",
  explorer: "explorer.exe",
});

export async function inventory() {
  const android = await probe("adb", ["devices"]);
  const apple = await probe("idevice_id", ["-l"]);
  return {
    windows: {
      present: process.platform === "win32",
      name: os.hostname(),
      actions: ["status", "save_results", "open_results", "open_folder", "launch_app"],
    },
    android: {
      tool: android.found ? "adb" : null,
      connected: android.ok && /device\s*$/m.test(android.stdout),
      detail: android.found ? android.stdout.trim() || "adb есть, устройств нет" : "adb не установлен",
    },
    iphone: {
      tool: apple.found ? "idevice_id" : null,
      connected: apple.ok && apple.stdout.trim().length > 0,
      detail: apple.found ? apple.stdout.trim() || "iPhone не подключён" : "контур iPhone не подключён к этому ПК",
    },
    hiddenAccess: false,
    remoteShell: false,
  };
}

export async function pairStandDevice(files, { kind, name, consent }) {
  return pairDevice({
    devicesFile: files.devicesFile,
    accountId: CORE.standAccountId,
    kind,
    name,
    consent,
  });
}

export async function runDeviceAction(files, { action, consent, resultsDir, open = false, app: appName }) {
  if (consent !== CORE.consentWord) return { ok: false, code: "consent_required" };
  if (!ALLOWED.has(action)) {
    const blocked = await commandDevice({
      devicesFile: files.devicesFile,
      accountId: CORE.standAccountId,
      deviceId: "none",
      command: action,
    });
    return { ok: false, code: "command_blocked", atlas: blocked, remoteShell: false };
  }
  const devices = await inventory();
  if (action === "status") return { ok: true, action, devices, executed: true };

  if (action === "save_results") {
    const dest = path.join(os.homedir(), "ATOM-Core", path.basename(resultsDir));
    await fs.mkdir(dest, { recursive: true });
    await copyDir(resultsDir, dest);
    return {
      ok: true,
      action,
      executed: true,
      device: "windows",
      path: dest,
      note: "Файлы скопированы в папку пользователя на этом ПК.",
    };
  }

  if (action === "launch_app") {
    const app = APPS[String(appName || "")];
    if (!app) return { ok: false, code: "app_not_allowed", allowed: Object.keys(APPS) };
    if (!open) {
      return { ok: true, action, executed: false, reason: "Запуск приложения выполняется только после явного запроса владельца." };
    }
    await openLocal(app);
    const running = await waitForProcess(app.replace(/\.exe$/i, ""));
    return {
      ok: running,
      action,
      executed: running,
      device: "windows",
      app,
      verified: running,
      reason: running ? null : "Процесс приложения после запуска не найден.",
    };
  }

  if (action === "open_folder" || action === "open_results") {
    if (!open) {
      return {
        ok: true,
        action,
        executed: false,
        reason: "Открытие окон выполняется только после явного запроса владельца.",
      };
    }
    const target = action === "open_folder" ? resultsDir : path.join(resultsDir, "site", "index.html");
    await openLocal(target);
    return { ok: true, action, executed: true, device: "windows", path: target };
  }

  return { ok: false, code: "command_blocked" };
}

export async function openOnPhone(resultsDir) {
  const devices = await inventory();
  if (devices.android.connected || devices.iphone.connected) {
    return {
      ok: false,
      code: "phone_control_not_enabled",
      devices,
      reason: "Телефон обнаружен, но управление экраном на этом стенде не включалось без отдельного разрешения владельца.",
    };
  }
  return {
    ok: false,
    code: "phone_not_connected",
    devices,
    path: resultsDir,
    reason: "Телефон к этому ПК не подключён. Результаты лежат на компьютере. Скрытый доступ не использовался.",
  };
}

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  const entries = await fs.readdir(from, { withFileTypes: true });
  for (const entry of entries) {
    const source = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(source, dest);
    else await fs.copyFile(source, dest);
  }
}

function openLocal(target) {
  return new Promise((resolve, reject) => {
    const child = spawn("cmd.exe", ["/c", "start", "", target], { windowsHide: true, detached: true });
    child.on("error", reject);
    child.unref();
    resolve();
  });
}

function waitForProcess(name) {
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      const child = spawn("tasklist", ["/FI", `IMAGENAME eq ${name}.exe`], { windowsHide: true });
      let stdout = "";
      child.stdout.on("data", (chunk) => {
        stdout += chunk;
      });
      child.on("error", () => resolve(false));
      child.on("close", () => {
        if (stdout.toLowerCase().includes(`${name.toLowerCase()}.exe`)) return resolve(true);
        if (Date.now() - started > 4000) return resolve(false);
        setTimeout(tick, 250);
      });
    };
    tick();
  });
}

function probe(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { windowsHide: true });
    let stdout = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.on("error", () => resolve({ found: false, ok: false, stdout: "" }));
    child.on("close", (code) => resolve({ found: true, ok: code === 0, stdout }));
  });
}
