import { CORE } from "../config.mjs";
import { redactSecret } from "../polza/key.mjs";

const BASE = "https://polza.ai/api/v1";

export async function streamChat(messages, { apiKey, signal, onFirstToken, onDelta, maxTokens = 180 } = {}) {
  if (!apiKey) return { ok: false, code: "missing_key" };
  const started = Date.now();
  const response = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CORE.chatModel,
      stream: true,
      max_tokens: maxTokens,
      reasoning_effort: "none",
      reasoning: { effort: "none", enabled: false },
      messages,
    }),
  });
  if (!response.ok) {
    const detail = redactSecret(await response.text(), apiKey).slice(0, 300);
    return { ok: false, code: "chat_failed", status: response.status, detail };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let text = "";
  let firstTokenMs = null;
  let spentRub = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    raw += decoder.decode(value, { stream: true });
    const lines = raw.split(/\r?\n/);
    raw = lines.pop() ?? "";
    consume(lines);
  }
  if (raw.trim()) consume([raw]);

  function consume(lines) {
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload);
        const delta = parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content;
        if (typeof delta === "string" && delta) {
          if (firstTokenMs == null) {
            firstTokenMs = Date.now() - started;
            onFirstToken?.(delta, firstTokenMs);
          }
          text += delta;
          onDelta?.(delta, text);
        }
        if (parsed.usage) spentRub = Number(parsed.usage.cost_rub ?? parsed.usage.cost ?? spentRub);
      } catch {
        /* incomplete SSE payload */
      }
    }
  }
  return {
    ok: text.trim().length > 0,
    model: CORE.chatModel,
    text: text.trim(),
    firstTokenMs,
    totalMs: Date.now() - started,
    spentRub,
  };
}
