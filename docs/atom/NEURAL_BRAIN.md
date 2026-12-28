# ATOM neural brain

The living ATOM is a digital brain inside a transparent energy sphere. It is not a particle sphere and not biological tissue. The canvas is transparent, so the sphere sits on the page background. Cortex and fibers use profile colors; the speaking profile keeps a warm palette and does not wash the core to white.

## Model

- File: `public/atom-ai/models/atom-brain.glb`
- Anatomy: BodyParts3D 4.0, CC BY 4.0
- License and attribution: `public/atom-ai/models/LICENSE.md`
- Named surfaces: left and right frontal, parietal, temporal, occipital lobes, cerebellum, midbrain, pons, medulla

The mesh stays in its original quantized layout. The engine does not bake transforms onto the normalized integer attributes. Surface particles are sampled with `MeshSurfaceSampler` and then moved by each mesh world matrix.

## Layers

1. Transparent Fresnel sphere
2. Sphere contour and grid
3. Anatomical cortex mesh, shaded as digital light rather than tissue
4. Surface neurons
5. Inner neurons
6. Catmull-Rom neural fibers
7. Synaptic pulses along those fibers
8. Interhemispheric fibers
9. Energy core, driven by low frequencies
10. Light flow along fibers, driven by mid frequencies
11. Orbital particles
12. Audio response from the existing ATOM meter
13. Profile glow
14. Depth from the real mesh
15. Profile motion fields

## Profiles

`src/atom/visual/AtomBrainProfiles.ts` defines 36 profiles. Each profile has its own motion, not only a color. Runtime state and emotion select a profile. Visual Lab Pro can select any profile directly.

Audio uses the existing `atom.meter()` RMS path. Low band drives the core, mid band drives fibers, high band drives small particles, loudness drives intensity. No second microphone and no second voice engine. `Deep_Voice_Man` is unchanged.

## Quality

ECO, BALANCED, HIGH, ULTRA, CINEMATIC. The compact shop widget uses a smaller budget. Reduced motion freezes rotation. If WebGL is unavailable, the canvas fallback remains.

## Placement

- Shop `/`: compact 62 px idle, 96 px while talking
- `/reliseii`: large cinematic brain
- `/atom`: studio brain in the commercial workspace layout
- `/atom/lab`: closed Visual Lab Pro on localhost
- `/reliseii/app` opens the same workspace as `/atom`

## Evidence

- Page screenshots: `docs/atom/page-screenshots/`
- Brain angles and profiles: `docs/atom/brain-screenshots/`
- Animation: `docs/atom/brain-screenshots/brain-animation.mp4`

## Poehali

Do not overwrite the live Poehali site with this branch. Integration notes are in `docs/atom/POEHALI_NEURAL_BRAIN.md` and `docs/atom/FINAL_POEHALI_HANDOFF.md`.
