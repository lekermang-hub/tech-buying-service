const SUPPORT = /мне плохо|тяжело|тревож|одинок|устал|боюсь|паник|стресс/i;
const JOY = /получилось|ура|класс|отлично|праздн|спасибо/i;
const FOCUS = /посчитай|сравни|план|сколько стоит|характеристик|карточк/i;
const CURIOUS = /почему|как устроен|интересно|расскажи/i;
const WEATHER = /погод|дожд|снег|солнц|ветер/i;
const ANIMAL = /кот|кошк|собак|животн|птиц/i;
const OBJECT = /флакон|товар|предмет|бутыл/i;

export function observeVisual(text) {
  const value = String(text ?? "");
  if (WEATHER.test(value)) return { emotion: "CALM", look: "weather", cue: /дожд/i.test(value) ? "rain" : /снег/i.test(value) ? "snow" : "sun" };
  if (ANIMAL.test(value)) return { emotion: "CURIOUS", look: "animal", cue: "animal" };
  if (OBJECT.test(value)) return { emotion: "FOCUSED", look: "object", cue: "object" };
  if (SUPPORT.test(value)) return { emotion: "SUPPORTIVE", look: "soft", cue: "support" };
  if (JOY.test(value)) return { emotion: "JOYFUL", look: "gold", cue: "joy" };
  if (FOCUS.test(value)) return { emotion: "FOCUSED", look: "violet", cue: "focus" };
  if (CURIOUS.test(value)) return { emotion: "CURIOUS", look: "blue", cue: "curious" };
  return { emotion: "NEUTRAL", look: "silver", cue: "idle" };
}
