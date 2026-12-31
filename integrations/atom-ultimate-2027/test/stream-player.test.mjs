import assert from "node:assert/strict";
import test from "node:test";
import { createStreamPlayer, looksLikeMp3 } from "../voice/stream-player.mjs";

test("потоковый плеер считает первый звук только после валидного MP3", async () => {
  let first = 0;
  const player = createStreamPlayer({
    AudioCtor: null,
    onFirstSound: () => {
      first += 1;
    },
  });
  player.push(Uint8Array.from([0x00, 0x01]));
  assert.equal(first, 0);
  player.reset();
  const id3 = Uint8Array.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
  const state = player.push(id3);
  assert.equal(state.started, true);
  assert.equal(first, 1);
  assert.equal(looksLikeMp3(id3), true);
  const played = await player.play();
  assert.equal(played.ok, true);
});
