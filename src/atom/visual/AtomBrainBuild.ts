import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

export type BrainBudget = {
  surface: number;
  inner: number;
  fibers: number;
  orbit: number;
};

export type BrainCloud = {
  surface: Float32Array;
  surfaceRegion: Float32Array;
  surfaceSeed: Float32Array;
  surfaceDepth: Float32Array;
  inner: Float32Array;
  innerRegion: Float32Array;
  innerSeed: Float32Array;
  innerDepth: Float32Array;
  fiberPos: Float32Array;
  fiberProgress: Float32Array;
  fiberBand: Float32Array;
  fiberNormal: Float32Array;
  orbit: Float32Array;
  surfaceCount: number;
  innerCount: number;
  fiberVerts: number;
  orbitCount: number;
};

const OUTER = new Set([
  "left-frontal",
  "right-frontal",
  "left-parietal",
  "right-parietal",
  "left-temporal",
  "right-temporal",
  "left-occipital",
  "right-occipital",
  "cerebellum",
  "midbrain",
  "pons",
  "medulla",
]);

const INNER = new Set([
  "left-hippocampus",
  "right-hippocampus",
  "left-lateral-ventricle",
  "right-lateral-ventricle",
  "third-ventricle",
  "fourth-ventricle",
  "cerebral-aqueduct",
]);

export function regionOf(name: string) {
  if (name.includes("frontal")) return 0;
  if (name.includes("parietal")) return 1;
  if (name.includes("temporal")) return 2;
  if (name.includes("occipital")) return 3;
  if (name.includes("cerebellum") || name.includes("pons") || name.includes("medulla") || name.includes("midbrain")) return 4;
  return 5;
}

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function liveMeshes(root: THREE.Object3D) {
  const meshes: { name: string; mesh: THREE.Mesh }[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    meshes.push({ name: mesh.name || obj.parent?.name || "brain", mesh });
  });
  return meshes;
}

function sampleMesh(mesh: THREE.Mesh, count: number) {
  const sampler = new MeshSurfaceSampler(mesh).build();
  const position = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const points: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  for (let i = 0; i < count; i++) {
    sampler.sample(position, normal);
    position.applyMatrix4(mesh.matrixWorld);
    normal.applyMatrix3(normalMatrix).normalize();
    points.push({ p: position.clone(), n: normal.clone() });
  }
  return points;
}

export function brainFrame(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const scale = 1.78 / Math.max(size.x, size.y, size.z, 0.001);
  return { center, scale };
}

export function buildBrainCloud(root: THREE.Object3D, budget: BrainBudget): BrainCloud {
  const meshes = liveMeshes(root);
  const outer = meshes.filter((item) => OUTER.has(item.name));
  const innerMeshes = meshes.filter((item) => INNER.has(item.name));
  const source = outer.length ? outer : meshes;
  const frame = brainFrame(root);
  const center = frame.center;
  const scale = frame.scale;

  const normalize = (p: THREE.Vector3, n: THREE.Vector3) => {
    p.sub(center).multiplyScalar(scale);
    n.normalize();
    return { p, n };
  };

  const weights = source.map((item) => {
    const index = item.mesh.geometry.getIndex();
    return index ? index.count / 3 : item.mesh.geometry.getAttribute("position").count / 3;
  });
  const total = weights.reduce((a, b) => a + b, 0) || 1;

  const surfacePts: { p: THREE.Vector3; n: THREE.Vector3; region: number; seed: number }[] = [];
  source.forEach((item, index) => {
    const count = Math.max(8, Math.round((budget.surface * weights[index]) / total));
    const sampled = sampleMesh(item.mesh, count);
    sampled.forEach((sample, i) => {
      const next = normalize(sample.p, sample.n);
      surfacePts.push({ ...next, region: regionOf(item.name), seed: hash(index * 1000 + i) });
    });
  });

  const innerPts: { p: THREE.Vector3; region: number; seed: number }[] = [];
  const innerSource = innerMeshes.length ? innerMeshes : source;
  innerSource.forEach((item, index) => {
    const count = Math.max(4, Math.round(budget.inner / innerSource.length));
    const sampled = sampleMesh(item.mesh, count);
    sampled.forEach((sample, i) => {
      const next = normalize(sample.p, sample.n);
      if (!INNER.has(item.name)) next.p.addScaledVector(next.n, -0.08 - hash(i + index) * 0.16);
      innerPts.push({ p: next.p, region: regionOf(item.name), seed: hash(900 + i + index) });
    });
  });
  for (let i = 0; i < Math.round(budget.inner * 0.35); i++) {
    const src = surfacePts[Math.floor(hash(i + 3) * surfacePts.length)];
    if (!src) break;
    const p = src.p.clone().addScaledVector(src.n, -0.05 - hash(i + 8) * 0.22);
    innerPts.push({ p, region: src.region, seed: hash(i + 21) });
  }

  const fiberPos: number[] = [];
  const fiberProgress: number[] = [];
  const fiberBand: number[] = [];
  const fiberNormal: number[] = [];
  const fiberCount = Math.min(budget.fibers, Math.max(0, surfacePts.length - 1));
  for (let i = 0; i < fiberCount; i++) {
    const a = surfacePts[Math.floor(hash(i + 1.7) * surfacePts.length)];
    let b = surfacePts[Math.floor(hash(i + 9.2) * surfacePts.length)];
    if (!a || !b) continue;
    const cross = i % 7 === 0;
    if (cross) {
      const opposite = surfacePts.find((pt) => Math.sign(pt.p.x || 1) !== Math.sign(a.p.x || 1) && pt.p.distanceTo(a.p) < 1.3);
      if (opposite) b = opposite;
    } else {
      let best = b;
      let bestD = 99;
      for (let k = 0; k < 8; k++) {
        const cand = surfacePts[Math.floor(hash(i * 3 + k) * surfacePts.length)];
        const d = cand.p.distanceTo(a.p);
        if (d > 0.12 && d < bestD && d < 0.55) {
          best = cand;
          bestD = d;
        }
      }
      b = best;
    }
    const mid = a.p.clone().lerp(b.p, 0.5);
    const lift = a.n.clone().add(b.n).normalize().multiplyScalar(cross ? 0.02 : 0.045);
    const sway = new THREE.Vector3(hash(i) - 0.5, hash(i + 2) - 0.5, hash(i + 4) - 0.5).multiplyScalar(0.05);
    const curve = new THREE.CatmullRomCurve3([
      a.p.clone(),
      a.p.clone().lerp(mid, 0.33).add(lift),
      mid.clone().add(lift).add(sway),
      b.p.clone().lerp(mid, 0.33).add(lift),
      b.p.clone(),
    ]);
    const pts = curve.getPoints(10);
    for (let s = 0; s < pts.length - 1; s++) {
      const p0 = pts[s];
      const p1 = pts[s + 1];
      fiberPos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      const t0 = s / (pts.length - 1);
      const t1 = (s + 1) / (pts.length - 1);
      fiberProgress.push(t0, t1);
      fiberBand.push(hash(i), hash(i));
      const n = p0.clone().normalize();
      fiberNormal.push(n.x, n.y, n.z, n.x, n.y, n.z);
    }
  }

  const orbit = new Float32Array(budget.orbit * 3);
  for (let i = 0; i < budget.orbit; i++) {
    const y = 1 - (i / Math.max(1, budget.orbit - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = i * 2.399963;
    orbit[i * 3] = Math.cos(theta) * r * 1.02;
    orbit[i * 3 + 1] = y * 1.02;
    orbit[i * 3 + 2] = Math.sin(theta) * r * 1.02;
  }

  const pack = (pts: { p: THREE.Vector3; region: number; seed: number; n?: THREE.Vector3 }[]) => {
    const pos = new Float32Array(pts.length * 3);
    const region = new Float32Array(pts.length);
    const seed = new Float32Array(pts.length);
    const depth = new Float32Array(pts.length);
    pts.forEach((pt, i) => {
      pos[i * 3] = pt.p.x;
      pos[i * 3 + 1] = pt.p.y;
      pos[i * 3 + 2] = pt.p.z;
      region[i] = pt.region;
      seed[i] = pt.seed;
      depth[i] = THREE.MathUtils.clamp(0.35 + pt.p.length() * 0.4, 0.2, 1);
    });
    return { pos, region, seed, depth };
  };

  const surface = pack(surfacePts);
  const inner = pack(innerPts);
  return {
    surface: surface.pos,
    surfaceRegion: surface.region,
    surfaceSeed: surface.seed,
    surfaceDepth: surface.depth,
    inner: inner.pos,
    innerRegion: inner.region,
    innerSeed: inner.seed,
    innerDepth: inner.depth,
    fiberPos: new Float32Array(fiberPos),
    fiberProgress: new Float32Array(fiberProgress),
    fiberBand: new Float32Array(fiberBand),
    fiberNormal: new Float32Array(fiberNormal),
    orbit,
    surfaceCount: surfacePts.length,
    innerCount: innerPts.length,
    fiberVerts: fiberPos.length / 3,
    orbitCount: budget.orbit,
  };
}

export function brainBudget(mode: string, compact: boolean): BrainBudget {
  const table: Record<string, BrainBudget> = {
    ECO: { surface: 2200, inner: 520, fibers: 420, orbit: 90 },
    BALANCED: { surface: 6400, inner: 1600, fibers: 1400, orbit: 180 },
    HIGH: { surface: 9800, inner: 2400, fibers: 2200, orbit: 260 },
    ULTRA: { surface: 12000, inner: 3200, fibers: 2800, orbit: 320 },
    CINEMATIC: { surface: 12000, inner: 2800, fibers: 3200, orbit: 320 },
  };
  const base = table[mode] ?? table.BALANCED;
  if (!compact) return base;
  return {
    surface: Math.min(base.surface, 1600),
    inner: Math.min(base.inner, 360),
    fibers: Math.min(base.fibers, 280),
    orbit: Math.min(base.orbit, 56),
  };
}
