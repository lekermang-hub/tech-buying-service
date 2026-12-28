export type MemoryRole = "user" | "assistant";
export type MemoryTurn = {
  id: string;
  seq: number;
  role: MemoryRole;
  text: string;
  at: number;
};

export type PackedHistory = {
  history: { role: MemoryRole; content: string }[];
  recall?: string;
  summary?: string;
};

const CHRONOLOGY =
  /что я (спрашивал|говорил|сказал).*(начал|сначала|перв)|перв(ый|ом) вопрос|в начале разговора|с чего мы начали/i;

export class ConversationMemory {
  private turns: MemoryTurn[] = [];
  private seq = 0;
  private summary = "";
  readonly limit: number;

  constructor(limit = 400) {
    this.limit = limit;
  }

  clear() {
    this.turns = [];
    this.seq = 0;
    this.summary = "";
  }

  append(role: MemoryRole, text: string, at = Date.now()) {
    const clean = text.trim();
    if (!clean) return null;
    const turn: MemoryTurn = {
      id: "m" + ++this.seq,
      seq: this.seq,
      role,
      text: clean,
      at,
    };
    this.turns.push(turn);
    if (this.turns.length > this.limit) this.turns.splice(0, this.turns.length - this.limit);
    if (this.turns.length > 40) this.summary = this.buildSummary();
    return turn;
  }

  all() {
    return this.turns.slice();
  }

  firstUser() {
    return this.turns.find((t) => t.role === "user") ?? null;
  }

  bySeq(seq: number) {
    return this.turns.find((t) => t.seq === seq) ?? null;
  }

  search(query: string, max = 6) {
    const words = tokenize(query);
    if (!words.length) return [];
    return this.turns
      .map((turn) => ({ turn, score: overlap(words, tokenize(turn.text)) }))
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score || a.turn.seq - b.turn.seq)
      .slice(0, max)
      .map((row) => row.turn);
  }

  chronologyAnswer(question: string) {
    if (!CHRONOLOGY.test(question)) return null;
    const first = this.firstUser();
    if (!first) return "В этом разговоре ещё нет сохранённого первого вопроса.";
    return "В начале вы сказали: «" + first.text + "».";
  }

  pack(question: string, recent = 16): PackedHistory {
    const recall = this.chronologyAnswer(question);
    const relevant = this.search(question, 4).filter((t) => t.seq < this.seq - 1);
    const tail = this.turns.slice(-recent);
    const chosen = new Map<number, MemoryTurn>();
    const first = this.firstUser();
    if (first) chosen.set(first.seq, first);
    for (const turn of relevant) chosen.set(turn.seq, turn);
    for (const turn of tail) chosen.set(turn.seq, turn);
    const history = [...chosen.values()]
      .sort((a, b) => a.seq - b.seq)
      .map((t) => ({ role: t.role, content: t.text }));
    return {
      history,
      recall: recall ?? undefined,
      summary: this.summary || undefined,
    };
  }

  private buildSummary() {
    const users = this.turns.filter((t) => t.role === "user").slice(0, 3);
    const last = this.turns.filter((t) => t.role === "user").slice(-2);
    const bits = [...users, ...last].map((t) => t.text.slice(0, 80));
    return "Кратко: " + [...new Set(bits)].join(" | ");
  }
}

function tokenize(text: string) {
  return (text.toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? []).filter((w) => w.length > 2);
}

function overlap(a: string[], b: string[]) {
  const set = new Set(b);
  return a.reduce((n, w) => n + (set.has(w) ? 1 : 0), 0);
}
