import { catalogInfo, findModel, listModels } from "../../../atlas/src/catalog.mjs";
import { containsPersonalData } from "../../../atlas/src/policy.mjs";
import { CORE } from "../config.mjs";

const LIVE_REGISTRY = Object.freeze({
  source: "https://atoq.ru",
  registry: "atom-8b4",
  total: 378,
  working: 0,
  withResults: 6,
  checkedAt: "2026-12-31T18:00:00.000Z",
});

const STATUS = Object.freeze({
  WORKING: "WORKING",
  AVAILABLE: "AVAILABLE",
  DEGRADED: "DEGRADED",
  UNAVAILABLE: "UNAVAILABLE",
  DISABLED: "DISABLED",
});

export function liveRegistry() {
  return { ...LIVE_REGISTRY };
}

export function modelStatus(modelId, live = LIVE_REGISTRY) {
  const model = findModel(modelId);
  if (!model) return STATUS.UNAVAILABLE;
  if (live.working > 0 && modelId && live.workingIds?.includes(modelId)) return STATUS.WORKING;
  return STATUS.AVAILABLE;
}

export function routeSuperBrain({ text, intent = "chat", live = LIVE_REGISTRY } = {}) {
  const value = String(text ?? "").trim();
  const personalData = containsPersonalData(value);
  const purpose = purposeFor(intent);
  const selected = pickModel({ purpose, personalData, intent });
  const fallback = pickFallback(selected?.id, purpose);
  const status = selected ? modelStatus(selected.id, live) : STATUS.UNAVAILABLE;
  return {
    ok: Boolean(selected),
    intent,
    purpose,
    personalData,
    model: selected?.id ?? null,
    fallbackModel: fallback?.id ?? null,
    status,
    claimedWorking: status === STATUS.WORKING,
    liveWorkingCount: live.working,
    catalogCount: catalogInfo().count,
    voice: {
      voiceId: CORE.voiceId,
      ttsModel: CORE.ttsModel,
      sttModel: CORE.sttModel,
    },
    tools: toolsFor(intent),
    reason: reasonFor({ intent, personalData, selected, status, live }),
  };
}

export function listSuperBrainTools() {
  const types = ["chat", "image", "video", "tts", "stt", "music", "embedding", "3d"];
  return types.map((type) => ({
    type,
    count: listModels({ type }).length,
    status: LIVE_REGISTRY.working > 0 ? STATUS.WORKING : STATUS.AVAILABLE,
  }));
}

function pickModel({ purpose, personalData, intent }) {
  if (personalData) return listModels({ type: "chat", fz152: true })[0] ?? findModel("yandex/yandexgpt-5-lite");
  if (intent === "studio" && purpose === "image") {
    return findModel(CORE.imageModel) ?? listModels({ type: "image" })[0] ?? null;
  }
  if (purpose === "voice") return findModel(CORE.ttsModel) ?? listModels({ type: "tts" })[0] ?? null;
  if (purpose === "listen") return findModel(CORE.sttModel) ?? listModels({ type: "stt" })[0] ?? null;
  if (purpose === "video") return listModels({ type: "video" })[0] ?? null;
  if (purpose === "music") return listModels({ type: "music" })[0] ?? null;
  if (purpose === "develop") {
    return findModel("anthropic/claude-opus-5.6") ?? listModels({ type: "chat", tools: true })[0] ?? null;
  }
  return findModel(CORE.chatModel) ?? listModels({ type: "chat" })[0] ?? null;
}

function pickFallback(primaryId, purpose) {
  const pool =
    purpose === "image"
      ? listModels({ type: "image" })
      : purpose === "video"
        ? listModels({ type: "video" })
        : purpose === "voice"
          ? listModels({ type: "tts" })
          : purpose === "listen"
            ? listModels({ type: "stt" })
            : listModels({ type: "chat" });
  return pool.find((model) => model.id !== primaryId) ?? null;
}

function purposeFor(intent) {
  if (intent === "studio") return "image";
  if (intent === "device") return "develop";
  if (intent === "voice") return "voice";
  return "fast";
}

function toolsFor(intent) {
  if (intent === "studio") return ["chat", "image", "video", "music", "tts"];
  if (intent === "search") return ["chat", "search"];
  if (intent === "device") return ["device"];
  return ["chat", "memory"];
}

function reasonFor({ intent, personalData, selected, status, live }) {
  if (!selected) return "Подходящая модель каталога не найдена.";
  if (personalData) return "В задаче есть признаки персональных данных. Выбрана локальная модель каталога.";
  if (live.working === 0) {
    return `Модель ${selected.id} доступна в каталоге, но живой реестр показывает working: ${live.working}. Статус ${status}, не WORKING.`;
  }
  return `Для намерения ${intent} выбрана модель ${selected.id}.`;
}
