import * as THREE from "three";
import { ATOM_FRAG, ATOM_VERT } from "./AtomShaders.ts";
import { buildCloud } from "./AtomParticleSystem.ts";
import { AtomQualityController, budgetFor, detectQuality, type AtomQuality } from "./AtomQualityController.ts";
import { AtomVisualState, COLOR_PROFILES, type AtomVisualSnapshot } from "./AtomVisualState.ts";
import type { Spectrum } from "./AtomAudioAnalyser.ts";

export type EngineStats = {
  fps: number;
  particles: number;
  quality: string;
  webgl: boolean;
};

export class AtomSphereEngine {
  readonly canvas: HTMLCanvasElement;
  readonly visual = new AtomVisualState();
  stats: EngineStats = { fps: 0, particles: 0, quality: "ECO", webgl: false };
  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private points?: THREE.Points;
  private material?: THREE.ShaderMaterial;
  private quality: AtomQualityController;
  private raf = 0;
  private running = false;
  private visible = true;
  private spectrum: Spectrum = { rms: 0, low: 0, mid: 0, high: 0, vad: false };
  private reduced = false;
  private compact = false;
  private webgl = false;

  constructor(canvas: HTMLCanvasElement, options: { compact?: boolean } = {}) {
    this.canvas = canvas;
    this.compact = !!options.compact;
    const webgl = !!canvas.getContext("webgl2") || !!canvas.getContext("webgl");
    this.webgl = webgl;
    const webgpu = typeof navigator !== "undefined" && "gpu" in navigator;
    const quality = detectQuality({
      width: typeof innerWidth === "number" ? innerWidth : 1280,
      dpr: typeof devicePixelRatio === "number" ? devicePixelRatio : 1,
      cores: typeof navigator !== "undefined" ? navigator.hardwareConcurrency : 4,
      memory: typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory : 4,
      reducedMotion: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
      webgl,
      webgpu,
    });
    this.quality = new AtomQualityController(quality);
    this.reduced = quality.fps <= 12;
    this.visual.setReducedMotion(this.reduced);
    if (webgl) this.mount(quality);
    else this.stats = { fps: 0, particles: budgetFor(quality, this.compact), quality: quality.mode, webgl: false };
  }

  setSpectrum(spectrum: Spectrum) {
    this.spectrum = spectrum;
  }
  setVisible(value: boolean) {
    this.visible = value;
    if (value) this.start();
    else this.stop();
  }
  resize(css: number) {
    const dpr = this.quality.quality.dpr;
    const side = Math.max(32, Math.round(css * dpr));
    if (this.canvas.width !== side) {
      this.canvas.width = side;
      this.canvas.height = side;
    }
    this.renderer?.setSize(side, side, false);
    this.camera?.updateProjectionMatrix();
  }
  snapshot(): AtomVisualSnapshot {
    return this.visual.snapshot();
  }
  start() {
    if (this.running || !this.renderer) return;
    this.running = true;
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      if (!this.visible || document.hidden) return;
      const minDelta = 1000 / this.quality.quality.fps;
      if ((loop as unknown as { last?: number }).last && now - ((loop as unknown as { last?: number }).last ?? 0) < minDelta * 0.85)
        return;
      (loop as unknown as { last?: number }).last = now;
      const fps = this.quality.sample(now);
      const nextBudget = budgetFor(this.quality.quality, this.compact);
      if (this.webgl && nextBudget !== this.stats.particles) this.remount(this.quality.quality);
      this.draw(now, fps);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  dispose() {
    this.stop();
    this.points?.geometry.dispose();
    this.material?.dispose();
    this.renderer?.dispose();
  }

  private mount(quality: AtomQuality) {
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: quality.mode !== "ECO",
      premultipliedAlpha: true,
      powerPreference: quality.mode === "ECO" ? "low-power" : "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 20);
    camera.position.z = 4.35;
    const cloud = buildCloud(budgetFor(quality, this.compact));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(cloud.seeds, 1));
    geometry.setAttribute("aLayer", new THREE.BufferAttribute(cloud.layers, 1));
    const material = new THREE.ShaderMaterial({
      vertexShader: ATOM_VERT,
      fragmentShader: ATOM_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uBreath: { value: 0.4 },
        uSpin: { value: 0.2 },
        uTurbulence: { value: 0.08 },
        uCorePull: { value: 0 },
        uWave: { value: 0.05 },
        uOrbit: { value: 0 },
        uTightness: { value: 0.5 },
        uImpulse: { value: 0 },
        uLevel: { value: 0 },
        uLow: { value: 0 },
        uMid: { value: 0 },
        uHigh: { value: 0 },
        uPoint: { value: quality.mode === "ECO" ? 7 : 5.2 },
        uSilver: { value: new THREE.Color(COLOR_PROFILES.idle) },
        uBlue: { value: new THREE.Color(COLOR_PROFILES.listening) },
        uCopper: { value: new THREE.Color(COLOR_PROFILES.speaking) },
        uViolet: { value: new THREE.Color(COLOR_PROFILES.analysis) },
        uTeal: { value: new THREE.Color(COLOR_PROFILES.support) },
        uGold: { value: new THREE.Color(COLOR_PROFILES.success) },
        uRed: { value: new THREE.Color("#d46a6a") },
        uSilverW: { value: 1 },
        uBlueW: { value: 0 },
        uCopperW: { value: 0 },
        uVioletW: { value: 0 },
        uTealW: { value: 0 },
        uGoldW: { value: 0 },
        uRedW: { value: 0 },
        uGlow: { value: 0.3 },
      },
    });
    const points = new THREE.Points(geometry, material);
    scene.add(points);
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.points = points;
    this.material = material;
    this.stats = { fps: 0, particles: cloud.count, quality: quality.mode, webgl: true };
    this.canvas.dataset.particles = String(cloud.count);
    this.canvas.dataset.quality = quality.mode;
    this.canvas.dataset.webgl = "1";
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.stop();
    });
    this.canvas.addEventListener("webglcontextrestored", () => this.start());
  }

  private remount(quality: AtomQuality) {
    if (!this.points) return;
    const cloud = buildCloud(budgetFor(quality, this.compact));
    this.points.geometry.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(cloud.seeds, 1));
    geometry.setAttribute("aLayer", new THREE.BufferAttribute(cloud.layers, 1));
    this.points.geometry = geometry;
    this.stats = { ...this.stats, particles: cloud.count, quality: quality.mode };
    this.canvas.dataset.particles = String(cloud.count);
    this.canvas.dataset.quality = quality.mode;
  }

  private draw(now: number, fps: number) {
    if (!this.renderer || !this.scene || !this.camera || !this.material) return;
    const snap = this.visual.tick(now);
    const u = this.material.uniforms;
    const p = snap.params;
    u.uTime.value = this.reduced ? 0.6 : now / 1000;
    u.uBreath.value = p.breath;
    u.uSpin.value = this.reduced ? 0 : p.spin;
    u.uTurbulence.value = p.turbulence;
    u.uCorePull.value = p.corePull;
    u.uWave.value = p.wave;
    u.uOrbit.value = p.orbit;
    u.uTightness.value = p.tightness;
    u.uImpulse.value = p.impulse;
    u.uLevel.value = this.spectrum.rms;
    u.uLow.value = this.spectrum.low;
    u.uMid.value = this.spectrum.mid;
    u.uHigh.value = this.spectrum.high;
    u.uBlue.value.set(snap.state === "USER_SPEAKING" ? COLOR_PROFILES.userSpeaking : COLOR_PROFILES.listening);
    u.uSilverW.value = p.silver;
    u.uBlueW.value = p.blue;
    u.uCopperW.value = p.copper;
    u.uVioletW.value = p.violet;
    u.uTealW.value = p.teal;
    u.uGoldW.value = p.gold;
    u.uRedW.value = p.red;
    u.uGlow.value = p.glow;
    this.renderer.render(this.scene, this.camera);
    this.stats = { ...this.stats, fps: Math.round(fps) };
  }
}
