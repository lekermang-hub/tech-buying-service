import { loadPolzaKey } from "../src/polza/key.mjs";
import { streamChat } from "../src/brain/polza-chat.mjs";

const apiKey = await loadPolzaKey();
const result = await streamChat(
  [{ role: "user", content: "Ответь одним словом: готов" }],
  { apiKey, maxTokens: 20 },
);
console.log(JSON.stringify(result, null, 2));
