export function encodeWav(samples, sampleRate = 16000) {
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const clipped = Math.max(-1, Math.min(1, samples[i]));
    pcm.writeInt16LE(Math.round(clipped * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export function decodeWav(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 44) {
    throw Object.assign(new Error("bad_wav"), { code: "bad_wav" });
  }
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") {
    throw Object.assign(new Error("bad_wav"), { code: "bad_wav" });
  }
  const channels = buffer.readUInt16LE(22);
  const sampleRate = buffer.readUInt32LE(24);
  const bits = buffer.readUInt16LE(34);
  if (channels !== 1 || bits !== 16) {
    throw Object.assign(new Error("wav_format"), { code: "wav_format" });
  }
  const dataStart = findDataChunk(buffer);
  const pcm = buffer.subarray(dataStart.offset, dataStart.offset + dataStart.size);
  const samples = new Float32Array(Math.floor(pcm.length / 2));
  for (let i = 0; i < samples.length; i++) samples[i] = pcm.readInt16LE(i * 2) / 32768;
  return { sampleRate, samples };
}

export function rms(samples) {
  if (!samples.length) return 0;
  let sum = 0;
  for (const value of samples) sum += value * value;
  return Math.sqrt(sum / samples.length);
}

export function firstAudibleOffsetMs(buffer, threshold = 0.02) {
  const { sampleRate, samples } = decodeWav(buffer);
  const window = Math.max(1, Math.round(sampleRate * 0.01));
  for (let i = 0; i + window <= samples.length; i += window) {
    if (rms(samples.subarray(i, i + window)) >= threshold) {
      return Math.round((i / sampleRate) * 1000);
    }
  }
  return null;
}

function findDataChunk(buffer) {
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString("ascii", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    if (id === "data") return { offset: offset + 8, size };
    offset += 8 + size + (size % 2);
  }
  throw Object.assign(new Error("no_data"), { code: "bad_wav" });
}
