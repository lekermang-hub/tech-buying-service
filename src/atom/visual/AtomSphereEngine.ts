import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { brainFrame, buildBrainCloud, brainBudget, regionOf, type BrainCloud } from "./AtomBrainBuild.ts";
import {
  brainProfile,
  mixMotion,
  profileFromRuntime,
  type AtomBrainMotion,
  type AtomBrainProfileId,
} from "./AtomBrainProfiles.ts";
import {
  BRAIN_CORTEX_FRAG,
  BRAIN_CORTEX_VERT,
  BRAIN_CORE_FRAG,
  BRAIN_CORE_VERT,
  BRAIN_FIBER_FRAG,
  BRAIN_FIBER_VERT,
  BRAIN_POINT_FRAG,
  BRAIN_POINT_VERT,
  BRAIN_SHELL_FRAG,
  BRAIN_SHELL_VERT,
} from "./AtomBrainShaders.ts";
import { AtomQualityController, detectQuality, type AtomQuality } from "./AtomQualityController.ts";
import { AtomVisualState, type AtomVisualSnapshot } from "./AtomVisualState.ts";
import type { Spectrum } from "./AtomAudioAnalyser.ts";

export type EngineStats = {
  fps: number;
  particles: number;
  fibers: number;
  quality: string;
  webgl: boolean;
  profile: string;
  brain: boolean;
};

export type BrainView = "front" | "side" | "top" | "angle";

type LabState = {
  profile?: AtomBrainProfileId;
  view?: BrainView;
  silver?: number;
  glow?: number;
  shell?: number;
  spin?: number;
  pulse?: number;
  core?: number;
  neuronDensity?: number;
  fiberDensity?: number;
  audio?: number;
  reducedMotion?: boolean;
};

const MODEL_URL = "/atom-ai/models/atom-brain.glb";

function color(hex: string) {
  return new THREE.Color(hex);
}

export class AtomSphereEngine {
  readonly canvas: HTMLCanvasElement;
  readonly visual = new AtomVisualState();
  stats: EngineStats = { fps: 0, particles: 0, fibers: 0, quality: "ECO", webgl: false, profile: "IDLE", brain: false };
  private renderer?: THREE.WebGLRenderer;
  private composer?: EffectComposer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private root?: THREE.Group;
  private brain?: THREE.Group;
  private cortex?: THREE.Group;
  private cortexMat?: THREE.ShaderMaterial;
  private cortexMats: THREE.ShaderMaterial[] = [];
  private surface?: THREE.Points;
  private inner?: THREE.Points;
  private fibers?: THREE.LineSegments;
  private orbit?: THREE.Points;
  private shell?: THREE.Mesh;
  private core?: THREE.Mesh;
  private pointMat?: THREE.ShaderMaterial;
  private innerMat?: THREE.ShaderMaterial;
  private fiberMat?: THREE.ShaderMaterial;
  private shellMat?: THREE.ShaderMaterial;
  private coreMat?: THREE.ShaderMaterial;
  private orbitMat?: THREE.PointsMaterial;
  private quality: AtomQualityController;
  private raf = 0;
  private running = false;
  private visible = true;
  private spectrum: Spectrum = { rms: 0, low: 0, mid: 0, high: 0, vad: false };
  private reduced = false;
  private compact = false;
  private cinematic = false;
  private webgl = false;
  private lab: LabState = {};
  private motion: AtomBrainMotion = brainProfile("IDLE").motion;
  private loaded = false;
  private view: BrainView = "angle";

  constructor(canvas: HTMLCanvasElement, options: { compact?: boolean; cinematic?: boolean } = {}) {
    this.canvas = canvas;
    this.compact = !!options.compact;
    this.cinematic = !!options.cinematic;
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
    if (this.cinematic && quality.mode !== "ECO") {
      quality.mode = "CINEMATIC";
      quality.particles = 18000;
    } else if (!this.compact && quality.mode === "ECO" && !this.reduced) {
      quality.mode = "BALANCED";
      quality.particles = 3200;
      quality.fps = 60;
    }
    this.quality = new AtomQualityController(quality, this.cinematic);
    this.reduced = quality.fps <= 12;
    this.visual.setReducedMotion(this.reduced);
    if (webgl) this.mount(quality);
    else this.stats = { ...this.stats, quality: quality.mode, webgl: false };
  }

  setSpectrum(spectrum: Spectrum) {
    this.spectrum = spectrum;
  }
  setVisible(value: boolean) {
    this.visible = value;
    if (value) this.start();
    else this.stop();
  }
  setProfile(profile: AtomBrainProfileId) {
    this.lab.profile = profile;
  }
  setView(view: BrainView) {
    this.view = view;
    this.lab.view = view;
    this.placeCamera();
  }
  setLab(next: LabState) {
    this.lab = { ...this.lab, ...next };
    if (next.view) this.setView(next.view);
  }
  resize(css: number) {
    const dpr = this.quality.quality.dpr;
    const side = Math.max(32, Math.round(css * dpr));
    if (this.canvas.width !== side) {
      this.canvas.width = side;
      this.canvas.height = side;
    }
    this.renderer?.setSize(side, side, false);
    this.composer?.setSize(side, side);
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
      const fps = this.quality.sample(now);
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
    this.scene?.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose?.();
    });
    this.pointMat?.dispose();
    this.innerMat?.dispose();
    this.fiberMat?.dispose();
    this.shellMat?.dispose();
    this.coreMat?.dispose();
    this.cortexMats.forEach((mat) => mat.dispose());
    this.cortexMat?.dispose();
    this.orbitMat?.dispose();
    this.composer?.dispose();
    this.renderer?.dispose();
  }

  private mount(quality: AtomQuality) {
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: quality.mode !== "ECO",
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: quality.mode === "ECO" ? "low-power" : "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
    const root = new THREE.Group();
    const brain = new THREE.Group();
    root.add(brain);
    scene.add(root);
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.root = root;
    this.brain = brain;
    this.placeCamera();
    this.stats = { fps: 0, particles: 0, fibers: 0, quality: quality.mode, webgl: true, profile: "IDLE", brain: false };
    this.canvas.dataset.webgl = "1";
    this.canvas.dataset.brain = "loading";
    this.canvas.dataset.quality = quality.mode;
    if (!this.compact && quality.mode !== "ECO") {
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.08, 0.22, 0.86));
      this.composer = composer;
    }
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.stop();
    });
    this.canvas.addEventListener("webglcontextrestored", () => this.start());
    void this.loadModel();
  }

  private placeCamera() {
    if (!this.camera) return;
    const view = this.lab.view ?? this.view;
    if (view === "front") this.camera.position.set(0, 0.05, 4.15);
    else if (view === "side") this.camera.position.set(4.15, 0.05, 0.05);
    else if (view === "top") this.camera.position.set(0.02, 4.2, 0.15);
    else this.camera.position.set(2.35, 1.15, 3.15);
    this.camera.lookAt(0, -0.05, 0);
  }

  private async loadModel() {
    if (!this.brain) return;
    try {
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(MODEL_URL);
      const mode = this.cinematic ? "CINEMATIC" : this.quality.quality.mode;
      const cloud = buildBrainCloud(gltf.scene, brainBudget(mode, this.compact));
      this.attachCloud(cloud, gltf.scene);
      this.loaded = true;
      this.canvas.dataset.brain = "1";
      this.canvas.dataset.particles = String(cloud.surfaceCount + cloud.innerCount);
      this.canvas.dataset.fibers = String(Math.round(cloud.fiberVerts / 2));
      this.stats = {
        ...this.stats,
        particles: cloud.surfaceCount + cloud.innerCount,
        fibers: Math.round(cloud.fiberVerts / 2),
        brain: true,
        quality: mode,
      };
    } catch (error) {
      this.canvas.dataset.brain = "error";
      console.warn("ATOM brain model failed to load", error);
    }
  }

  private pointsMaterial(kind: "surface" | "inner") {
    return new THREE.ShaderMaterial({
      vertexShader: BRAIN_POINT_VERT,
      fragmentShader: BRAIN_POINT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uBreath: { value: 0.4 },
        uPulse: { value: 0.3 },
        uDeform: { value: 0.01 },
        uHigh: { value: 0 },
        uLevel: { value: 0 },
        uPoint: { value: kind === "surface" ? (this.compact ? 1.5 : 1.8) : 1.15 },
        uInward: { value: 0 },
        uOutward: { value: 0 },
        uRestore: { value: 1 },
        uC0: { value: color("#DCEEFF") },
        uC1: { value: color("#00D9FF") },
        uC2: { value: color("#7547FF") },
        uC3: { value: color("#287CFF") },
        uGlow: { value: 0.38 },
        uSilver: { value: 0 },
        uError: { value: 0 },
      },
    });
  }

  private makePoints(positions: Float32Array, region: Float32Array, seed: Float32Array, depth: Float32Array, material: THREE.ShaderMaterial) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aRegion", new THREE.BufferAttribute(region, 1));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geometry.setAttribute("aDepth", new THREE.BufferAttribute(depth, 1));
    return new THREE.Points(geometry, material);
  }

  private attachCloud(cloud: BrainCloud, source: THREE.Object3D) {
    if (!this.brain || !this.root) return;
    this.attachCortex(source);
    this.pointMat = this.pointsMaterial("surface");
    this.innerMat = this.pointsMaterial("inner");
    this.surface = this.makePoints(cloud.surface, cloud.surfaceRegion, cloud.surfaceSeed, cloud.surfaceDepth, this.pointMat);
    this.inner = this.makePoints(cloud.inner, cloud.innerRegion, cloud.innerSeed, cloud.innerDepth, this.innerMat);
    const fiberGeo = new THREE.BufferGeometry();
    fiberGeo.setAttribute("position", new THREE.BufferAttribute(cloud.fiberPos, 3));
    fiberGeo.setAttribute("aProgress", new THREE.BufferAttribute(cloud.fiberProgress, 1));
    fiberGeo.setAttribute("aBand", new THREE.BufferAttribute(cloud.fiberBand, 1));
    fiberGeo.setAttribute("normal", new THREE.BufferAttribute(cloud.fiberNormal, 3));
    this.fiberMat = new THREE.ShaderMaterial({
      vertexShader: BRAIN_FIBER_VERT,
      fragmentShader: BRAIN_FIBER_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.4 },
        uMid: { value: 0 },
        uStructured: { value: 0 },
        uC0: { value: color("#DCEEFF") },
        uC1: { value: color("#00D9FF") },
        uC2: { value: color("#7547FF") },
        uC3: { value: color("#FFD66B") },
        uGlow: { value: 0.38 },
        uFiber: { value: 1 },
        uSilver: { value: 0 },
      },
    });
    this.fibers = new THREE.LineSegments(fiberGeo, this.fiberMat);
    const orbitGeo = new THREE.BufferGeometry();
    orbitGeo.setAttribute("position", new THREE.BufferAttribute(cloud.orbit, 3));
    this.orbitMat = new THREE.PointsMaterial({
      color: 0xb9d7ff,
      size: this.compact ? 0.018 : 0.028,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.orbit = new THREE.Points(orbitGeo, this.orbitMat);
    this.shellMat = new THREE.ShaderMaterial({
      vertexShader: BRAIN_SHELL_VERT,
      fragmentShader: BRAIN_SHELL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.85 },
        uInward: { value: 0 },
        uTint: { value: color("#287CFF") },
      },
    });
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(1.05, this.compact ? 24 : 48, this.compact ? 16 : 32), this.shellMat);
    this.coreMat = new THREE.ShaderMaterial({
      vertexShader: BRAIN_CORE_VERT,
      fragmentShader: BRAIN_CORE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: color("#F5FAFF") },
        uCore: { value: 0.4 },
        uLow: { value: 0 },
      },
    });
    this.core = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), this.coreMat);
    this.brain.add(this.inner, this.fibers, this.core);
    if (this.cortex) this.brain.add(this.cortex);
    this.brain.add(this.surface);
    this.root.add(this.shell, this.orbit);
  }

  private attachCortex(source: THREE.Object3D) {
    if (!this.brain) return;
    const group = new THREE.Group();
    const frame = brainFrame(source);
    source.position.sub(frame.center);
    group.scale.setScalar(frame.scale);
    source.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      if (mesh.name.includes("ventricle") || mesh.name.includes("aqueduct") || mesh.name.includes("hippocampus")) {
        mesh.visible = false;
        return;
      }
      const material = new THREE.ShaderMaterial({
        vertexShader: BRAIN_CORTEX_VERT,
        fragmentShader: BRAIN_CORTEX_FRAG,
        transparent: true,
        depthWrite: true,
        side: THREE.FrontSide,
        blending: THREE.NormalBlending,
        uniforms: {
          uC0: { value: color("#287CFF") },
          uC1: { value: color("#7547FF") },
          uC2: { value: color("#00F5D4") },
          uC3: { value: color("#E83DFF") },
          uGlow: { value: 0.58 },
          uSilver: { value: 0 },
          uTime: { value: 0 },
          uRegion: { value: regionOf(mesh.name) },
        },
      });
      mesh.material = material;
      this.cortexMat = material;
    });
    group.add(source);
    this.cortex = group;
    this.cortexMats = [];
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material instanceof THREE.ShaderMaterial) this.cortexMats.push(mesh.material);
    });
  }

  private draw(now: number, fps: number) {
    if (!this.renderer || !this.scene || !this.camera) return;
    const snap = this.visual.tick(now);
    const profileId = this.lab.profile ?? profileFromRuntime(snap.state, snap.emotion);
    const look = brainProfile(profileId);
    const target = look.motion;
    const dt = 0.016;
    const reduced = this.reduced || !!this.lab.reducedMotion;
    this.motion = mixMotion(this.motion, target, reduced ? 1 : 1 - Math.exp(-dt / 0.18));
    const time = reduced ? 0.4 : now / 1000;
    const audio = this.lab.audio ?? 1;
    const level = this.spectrum.rms * audio;
    const low = this.spectrum.low * audio;
    const mid = this.spectrum.mid * audio;
    const high = this.spectrum.high * audio;
    const glow = (this.lab.glow ?? 1) * this.motion.glow;
    const silver = this.lab.silver ?? 0;
    const colors = look.colors;

    if (this.brain && !reduced) {
      this.brain.rotation.y = time * this.motion.spin * (this.lab.spin ?? 1);
      this.brain.rotation.x = Math.sin(time * 0.17) * 0.05;
    }
    if (this.shell && !reduced) this.shell.rotation.y = -time * 0.05;
    if (this.orbit && !reduced) this.orbit.rotation.y = time * (0.08 + this.motion.orbit * 0.2);
    if (this.core && this.camera) this.core.quaternion.copy(this.camera.quaternion);

    const applyPoints = (mat?: THREE.ShaderMaterial) => {
      if (!mat) return;
      mat.uniforms.uTime.value = time;
      mat.uniforms.uBreath.value = this.motion.breath * (this.spectrum.vad ? 0.7 : 1);
      mat.uniforms.uPulse.value = this.motion.pulse * (this.lab.pulse ?? 1) + level * 0.4;
      mat.uniforms.uDeform.value = this.motion.deform;
      mat.uniforms.uHigh.value = high;
      mat.uniforms.uLevel.value = level;
      mat.uniforms.uInward.value = this.motion.inward;
      mat.uniforms.uOutward.value = this.motion.outward + this.motion.successWave * 0.4;
      mat.uniforms.uRestore.value = this.motion.restore;
      mat.uniforms.uC0.value.set(colors[0]);
      mat.uniforms.uC1.value.set(colors[1]);
      mat.uniforms.uC2.value.set(colors[2]);
      mat.uniforms.uC3.value.set(colors[3]);
      mat.uniforms.uGlow.value = glow;
      mat.uniforms.uSilver.value = silver;
      mat.uniforms.uError.value = this.motion.errorSoft;
    };
    applyPoints(this.pointMat);
    applyPoints(this.innerMat);
    if (this.fiberMat) {
      this.fiberMat.uniforms.uTime.value = time;
      this.fiberMat.uniforms.uPulse.value = this.motion.pulse * (this.lab.pulse ?? 1) + mid;
      this.fiberMat.uniforms.uMid.value = mid;
      this.fiberMat.uniforms.uStructured.value = this.motion.structured;
      this.fiberMat.uniforms.uC0.value.set(colors[0]);
      this.fiberMat.uniforms.uC1.value.set(colors[1]);
      this.fiberMat.uniforms.uC2.value.set(colors[2]);
      this.fiberMat.uniforms.uC3.value.set(colors[3]);
      this.fiberMat.uniforms.uGlow.value = glow;
      this.fiberMat.uniforms.uFiber.value = (this.lab.fiberDensity ?? 1) * (0.45 + this.motion.fiber * 0.7);
      this.fiberMat.uniforms.uSilver.value = silver;
    }
    if (this.shellMat) {
      this.shellMat.uniforms.uTime.value = time;
      this.shellMat.uniforms.uOpacity.value = this.lab.shell ?? 0.9;
      this.shellMat.uniforms.uInward.value = this.motion.inward + level;
      this.shellMat.uniforms.uTint.value.set(colors[1]);
    }
    if (this.coreMat) {
      this.coreMat.uniforms.uCore.value = (this.lab.core ?? 1) * this.motion.core;
      this.coreMat.uniforms.uLow.value = low;
    }
    for (const mat of this.cortexMats) {
      mat.uniforms.uC0.value.set(colors[0]);
      mat.uniforms.uC1.value.set(colors[1]);
      mat.uniforms.uC2.value.set(colors[2]);
      mat.uniforms.uC3.value.set(colors[3]);
      mat.uniforms.uGlow.value = 0.48 + glow * 0.16;
      mat.uniforms.uSilver.value = silver;
      mat.uniforms.uTime.value = time;
    }
    if (this.surface) this.surface.visible = (this.lab.neuronDensity ?? 1) > 0.05;
    if (this.inner) this.inner.visible = (this.lab.neuronDensity ?? 1) > 0.2;
    if (this.fibers) this.fibers.visible = (this.lab.fiberDensity ?? 1) > 0.05;

    if (this.lab.profile === "CINEMATIC_POWER" && !reduced) {
      this.camera.position.x = 2.2 + Math.sin(time * 0.15) * 0.7;
      this.camera.position.z = 3.1 + Math.cos(time * 0.15) * 0.45;
      this.camera.lookAt(0, -0.04, 0);
    } else {
      this.placeCamera();
    }

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.stats = { ...this.stats, fps: Math.round(fps), profile: profileId, brain: this.loaded };
    this.canvas.dataset.profile = profileId;
    this.canvas.dataset.fps = String(Math.round(fps));
  }
}
