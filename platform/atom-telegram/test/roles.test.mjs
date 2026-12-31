import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { staffOverview, saveDraft } from "../src/staff.mjs";
import { telegramFiles } from "../src/runtime.mjs";

test("клиент не открывает staff, сотрудник не пишет черновик владельца", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "atom-tg-roles-"));
  const files = telegramFiles(dir);
  const client = await staffOverview(files, { id: "client-1", role: "client" });
  assert.equal(client.code, "forbidden");
  const staffDraft = await saveDraft(files, { id: "staff-1", role: "staff" }, { title: "Пост", body: "Текст" });
  assert.equal(staffDraft.code, "forbidden");
  const ownerDraft = await saveDraft(files, { id: "owner-1", role: "owner" }, { title: "Пост", body: "Текст", scenario: "wb_card" });
  assert.equal(ownerDraft.ok, true);
});
