export type MinuteEstimate = {
  minutes: number;
  turns: number;
  ttsChars: number;
  stt: "BLOCKED";
  ask: "BLOCKED";
  tts: "BLOCKED";
  assumptions: string[];
};

const TURNS_PER_MINUTE = 3;
const TTS_CHARS_PER_TURN = 140;

export function estimateVoiceMinutes(minutes: number): MinuteEstimate {
  const turns = TURNS_PER_MINUTE * minutes;
  return {
    minutes,
    turns,
    ttsChars: turns * TTS_CHARS_PER_TURN,
    stt: "BLOCKED",
    ask: "BLOCKED",
    tts: "BLOCKED",
    assumptions: [
      "Estimate only, not a measured bill.",
      "Assumes 3 voice turns per minute of continuous dialogue.",
      "Assumes 140 spoken TTS characters per assistant reply.",
      "Assumes one STT, one ask, and one TTS synthesis per turn. Phrase prefetch pipelines the same reply and is not counted twice.",
      "Published MiniMax prices recorded earlier: speech-2.8-hd $100/M characters, speech-2.8-turbo $60/M characters, ASR asr-1.0 $0.38/hour.",
      "Published Polza GPT-4o catalog price recorded earlier: 308.46 RUB / 1M input tokens, 1233.82 RUB / 1M output tokens.",
      "Live ATOM STT provider, ask model id, and MiniMax TTS model id are unknown, so each cost line is BLOCKED.",
    ],
  };
}
