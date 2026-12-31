export class CoreMemory {
  constructor() {
    this.turns = [];
    this.firstUser = null;
  }

  add(role, text) {
    const value = String(text ?? "").trim();
    if (!value) return null;
    const turn = { seq: this.turns.length + 1, role, text: value, at: Date.now() };
    this.turns.push(turn);
    if (role === "user" && !this.firstUser) this.firstUser = value;
    return turn;
  }

  chronologyAnswer(text) {
    const value = String(text ?? "").toLowerCase();
    if (!/что я спрашивал в начале|первый вопрос|в начале/.test(value)) return null;
    if (!this.firstUser) return "Пока нет сохранённого первого вопроса.";
    return `В начале вы спросили: «${this.firstUser}».`;
  }

  pack(limit = 40) {
    const recent = this.turns.slice(-limit);
    return {
      firstUser: this.firstUser,
      turns: recent.map((turn) => ({ role: turn.role, text: turn.text })),
      pinned: Boolean(this.firstUser),
    };
  }
}
