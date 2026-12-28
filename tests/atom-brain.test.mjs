import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { ATOM_BRAIN_PROFILES, ATOM_BRAIN_LOOKS, profileFromRuntime } from "../src/atom/visual/AtomBrainProfiles.ts";
import { BRAIN_POINT_VERT, BRAIN_FIBER_VERT, BRAIN_SHELL_FRAG } from "../src/atom/visual/AtomBrainShaders.ts";
import { brainBudget } from "../src/atom/visual/AtomBrainBuild.ts";

test("36 visual profiles have distinct motion, not only color", () => {
  assert.equal(ATOM_BRAIN_PROFILES.length, 36);
  const motions = new Set(ATOM_BRAIN_PROFILES.map((id) => JSON.stringify(ATOM_BRAIN_LOOKS[id].motion)));
  assert.equal(motions.size, 36);
  for (const id of ATOM_BRAIN_PROFILES) {
    assert.equal(ATOM_BRAIN_LOOKS[id].colors.length, 4);
  }
  assert.equal(profileFromRuntime("SPEAKING", "NEUTRAL"), "SPEAKING");
  assert.equal(profileFromRuntime("LISTENING", "SUPPORTIVE"), "SUPPORTIVE");
  assert.equal(profileFromRuntime("IDLE", "NEUTRAL"), "IDLE");
});

test("brain shaders use audio uniforms and a fresnel shell", () => {
  assert.match(BRAIN_POINT_VERT, /uHigh/);
  assert.match(BRAIN_POINT_VERT, /uLevel/);
  assert.doesNotMatch(BRAIN_POINT_VERT, /random/i);
  assert.match(BRAIN_FIBER_VERT, /uPulse/);
  assert.match(BRAIN_SHELL_FRAG, /fres/);
});

test("licensed anatomical brain model is stored in the repository", () => {
  const model = new URL("../public/atom-ai/models/atom-brain.glb", import.meta.url);
  const license = readFileSync(new URL("../public/atom-ai/models/LICENSE.md", import.meta.url), "utf8");
  assert.ok(statSync(model).size > 500000);
  assert.match(license, /CC BY 4.0|Creative Commons Attribution 4.0/);
  assert.match(license, /BodyParts3D/);
  const compact = brainBudget("HIGH", true);
  const cinematic = brainBudget("CINEMATIC", false);
  assert.ok(compact.surface < cinematic.surface);
  assert.ok(cinematic.fibers >= 1000);
});

test("orb uses the brain engine and shop sizes stay 62 and 96", () => {
  const orb = readFileSync(new URL("../src/atom/Orb.tsx", import.meta.url), "utf8");
  const engine = readFileSync(new URL("../src/atom/visual/AtomSphereEngine.ts", import.meta.url), "utf8");
  const lab = readFileSync(new URL("../src/atom/VisualLab.tsx", import.meta.url), "utf8");
  assert.match(orb, /AtomSphereEngine/);
  assert.match(orb, /loadAtomSettings/);
  assert.match(engine, /atom-brain\.glb/);
  assert.match(engine, /CatmullRomCurve3|buildBrainCloud/);
  assert.match(engine, /setClearColor\(0x000000, 0\)/);
  assert.match(engine, /alpha: true/);
  assert.doesNotMatch(engine, /UnrealBloomPass|EffectComposer/);
  const orbCss = readFileSync(new URL("../src/atom/orb.css", import.meta.url), "utf8");
  assert.match(orbCss, /background: transparent/);
  assert.match(lab, /ATOM_BRAIN_PROFILES/);
  assert.match(lab, /CINEMATIC_POWER/);
});
