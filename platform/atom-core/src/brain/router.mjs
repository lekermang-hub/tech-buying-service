import { pickCatalogModel } from "../../../atlas/src/catalog.mjs";
import { containsPersonalData } from "../../../atlas/src/policy.mjs";
import { routeSuperBrain } from "./superbrain.mjs";

const INTENTS = [
  { intent: "stop", pattern: /^(атом[,!]?\s*)?(стоп|остановись|хватит)\b/i },
  { intent: "status", pattern: /статус|что происходит|как дела/i },
  { intent: "memory", pattern: /что я спрашивал в начале|первый вопрос/i },
  { intent: "search", pattern: /найди|поиск|!gh|!g |github/i },
  { intent: "studio", pattern: /карточк|сайт|видео|ролик|реклам|создай|сделай/i },
  { intent: "device", pattern: /сохран|открой|телефон|компьютер|пк/i },
  { intent: "balance", pattern: /баланс|кабинет|квитанц|стоимость|смета/i },
];

export function understand(text) {
  const value = String(text ?? "").trim();
  if (!value) return { ok: false, code: "empty" };
  const personalData = containsPersonalData(value);
  const found = INTENTS.find((item) => item.pattern.test(value));
  const intent = found?.intent ?? "chat";
  const purpose = purposeFor(intent);
  const catalog = pickCatalogModel({ purpose, personalData });
  const brain = routeSuperBrain({ text: value, intent });
  return {
    ok: true,
    text: value.slice(0, 2000),
    intent,
    personalData,
    agents: agentsFor(intent),
    model: brain.model,
    modelReason: brain.reason,
    catalogModel: catalog?.id ?? brain.model,
    fallbackModel: brain.fallbackModel,
    modelStatus: brain.status,
    claimedWorking: brain.claimedWorking,
    streamPreferred: true,
    networkCalled: false,
    superbrain: brain,
  };
}

function purposeFor(intent) {
  if (intent === "studio") return "image";
  if (intent === "search" || intent === "chat" || intent === "status") return "fast";
  if (intent === "device") return "develop";
  return "fast";
}

function agentsFor(intent) {
  if (intent === "studio") return ["planner", "studio", "cost", "device"];
  if (intent === "device") return ["device"];
  if (intent === "search") return ["search"];
  if (intent === "balance") return ["cost"];
  return ["dialog"];
}
