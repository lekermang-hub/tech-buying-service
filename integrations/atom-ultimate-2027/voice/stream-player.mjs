// Client helper for Yura: play the first valid MP3 frame as soon as bytes arrive.
// Does not change Deep_Voice_Man, speech-2.8-turbo, atom-site-speech-v2 or atom-owner-speech-v2.

export function createStreamPlayer({ AudioCtor = globalThis.Audio, onFirstSound } = {}) {
  let chunks = [];
  let started = false;
  let objectUrl = null;

  return {
    push(chunk) {
      if (!chunk || !chunk.byteLength) return { started, bytes: totalBytes(chunks) };
      chunks.push(chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk));
      if (!started && looksLikeMp3(concat(chunks))) {
        started = true;
        onFirstSound?.(Date.now());
      }
      return { started, bytes: totalBytes(chunks) };
    },
    async play() {
      const bytes = concat(chunks);
      if (!looksLikeMp3(bytes)) return { ok: false, code: "invalid_mp3" };
      const blob = new Blob([bytes], { type: "audio/mpeg" });
      objectUrl = URL.createObjectURL(blob);
      if (!AudioCtor) return { ok: true, started, bytes: bytes.byteLength, objectUrl };
      const audio = new AudioCtor(objectUrl);
      await audio.play();
      return { ok: true, started: true, bytes: bytes.byteLength };
    },
    reset() {
      chunks = [];
      started = false;
      if (objectUrl && globalThis.URL?.revokeObjectURL) URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    },
  };
}

export function looksLikeMp3(bytes) {
  if (!bytes || bytes.byteLength < 4) return false;
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  return bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
}

function concat(chunks) {
  const size = totalBytes(chunks);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function totalBytes(chunks) {
  return chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
}
