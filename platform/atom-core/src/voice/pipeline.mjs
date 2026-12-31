import { CoreMemory } from "../brain/memory.mjs";
import { understand } from "../brain/router.mjs";
import { observeVisual } from "../brain/emotion.mjs";
import { resolveSearch } from "../knowledge/bangs.mjs";
import { CORE } from "../config.mjs";
import { LatencyMonitor } from "./latency.mjs";

export class VoicePipeline {
  constructor() {
    this.memory = new CoreMemory();
    this.latency = new LatencyMonitor();
    this.active = null;
  }

  bargeIn() {
    if (this.active) this.active.aborted = true;
    this.active = null;
    return { ok: true, state: "interrupted" };
  }

  stop() {
    this.bargeIn();
    return { ok: true, state: "stopped" };
  }

  async turn({ text, speechEnd = Date.now(), speak = false, synthesize, chat, onFirstPhrase }) {
    const turnId = `turn-${Date.now()}`;
    this.latency.start(turnId, speechEnd);
    const session = { aborted: false };
    this.active = session;
    this.memory.add("user", text);
    this.latency.mark("vadDone");

    const chrono = this.memory.chronologyAnswer(text);
    const understood = understand(text);
    this.latency.mark("sttDone");
    this.latency.mark("understood");
    if (session.aborted) return { ok: false, code: "interrupted" };

    let reply = chrono;
    let extra = {};
    let firstSpeech = null;
    if (!reply) {
      if (!understood.ok) reply = "Скажите задачу ещё раз.";
      else if (understood.intent === "stop") {
        this.stop();
        reply = "Остановил текущую работу.";
      } else if (understood.intent === "memory") {
        reply = this.memory.chronologyAnswer(text);
      } else if (understood.intent === "search") {
        extra.search = resolveSearch(text);
        reply = extra.search.ok
          ? `Ищу «${extra.search.query}» на ${extra.search.sites.map((site) => site.name).join(", ")}.`
          : "Уточните, что найти.";
      } else if (understood.intent === "status") {
        reply = "Стенд АТОМ работает локально. Боевые сайты не меняются. Голос Deep_Voice_Man сохраняется как основной.";
      } else if (understood.intent === "studio" || understood.intent === "device") {
        reply = "Понял задачу студии. Сначала план и смета, затем подтверждение.";
        extra.studio = true;
      } else if (typeof chat === "function") {
        let early = "";
        let earlyJob = null;
        const streamed = await chat(this.memory.pack().turns, {
          model: understood.model,
          fallbackModel: understood.fallbackModel,
          onDelta: (_delta, full) => {
            if (earlyJob || session.aborted) return;
            const phrase = firstPhrase(full);
            if (!phrase) return;
            early = phrase;
            this.latency.mark("understood");
            onFirstPhrase?.(phrase);
            if (speak && typeof synthesize === "function") {
              this.latency.mark("ttsStart");
              earlyJob = synthesize(phrase);
            }
          },
        });
        if (session.aborted) return { ok: false, code: "interrupted" };
        if (streamed?.ok && streamed.text) {
          reply = streamed.text;
          extra.chat = {
            model: streamed.model,
            firstTokenMs: streamed.firstTokenMs,
            totalMs: streamed.totalMs,
            spentRub: streamed.spentRub ?? 0,
          };
          if (earlyJob) firstSpeech = await earlyJob;
        } else {
          reply = "Сейчас не удалось получить ответ модели. Повторите вопрос или проверьте связь.";
          extra.chatError = streamed?.code || "chat_failed";
        }
      } else {
        reply = "Сейчас нет подключения к интеллекту. Могу выполнить локальную команду: стоп, память, поиск или студия.";
        extra.offline = true;
      }
    }

    this.memory.add("assistant", reply);
    let speech = firstSpeech;
    if (speak && typeof synthesize === "function") {
      const spokenText = firstSpeech?.ok ? firstPhrase(reply) || reply : reply;
      if (!speech?.ok || spokenText !== (firstSpeech?.phrase || spokenText)) {
        if (!speech?.ok) {
          this.latency.mark("ttsStart");
          speech = await synthesize(spokenText);
        }
      }
      if (speech?.ok) this.latency.mark("firstContentSound", Date.now() - (speech.totalMs - (speech.firstChunkMs || speech.totalMs)));
    }
    const metrics = this.latency.finish();
    this.active = null;
    return {
      ok: true,
      turnId,
      reply,
      understood,
      extra,
      speech,
      metrics,
      memory: this.memory.pack(),
      voiceId: CORE.voiceId,
      visual: observeVisual(`${text} ${reply}`),
    };
  }
}

function firstPhrase(text) {
  const value = String(text ?? "").trim();
  const match = value.match(/^(.{8,}?[.!?…])(?:\s|$)/);
  return match ? match[1].trim() : "";
}
