import { useEffect, useRef, useSyncExternalStore } from "react";
import { atom } from "./runtime";
import { createAtomParticles } from "./particles";
import { AtomSphereEngine } from "./visual/AtomSphereEngine";
import { AtomAudioAnalyser } from "./visual/AtomAudioAnalyser";
import { loadAtomSettings } from "./commercial/localStore";
import "./orb.css";

let portraits = 0;
const observers = new Set<() => void>();
function watch(notify: () => void) {
  observers.add(notify);
  return () => {
    observers.delete(notify);
  };
}
function change(n: number) {
  portraits += n;
  for (const listener of observers) listener();
}

type Size = "floating" | "hero" | "inline" | "studio" | "brand";
export function AtomOrb({ size = "inline", className = "" }: { size?: Size; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number; moved: boolean }>();
  const ignoreClick = useRef(false);
  const { phase, voice, error, allowed, core } = useSyncExternalStore(atom.subscribe, atom.snapshot, atom.snapshot);
  const active = phase !== "off";
  const decorative = size === "hero" || size === "studio" || size === "inline" || size === "brand";
  const compact = size === "floating";
  const visible = decorative || (voice && allowed);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const analyser = new AtomAudioAnalyser();
    let engine: AtomSphereEngine | undefined;
    try {
      engine = new AtomSphereEngine(el, { compact, cinematic: size === "brand" });
      const settings = loadAtomSettings();
      engine.setLab({
        glow: settings.glow,
        fiberDensity: settings.fiberDensity,
        neuronDensity: settings.neuronDensity,
        reducedMotion: settings.reducedMotion || reduced.matches,
      });
    } catch {
      engine = undefined;
    }
    const fallback = !engine?.stats.webgl;
    const c = fallback ? el.getContext("2d", { alpha: true }) : null;
    const points = fallback ? createAtomParticles(compact ? 280 : size === "brand" ? 1500 : 900) : null;
    if (fallback) {
      el.dataset.webgl = "0";
      el.dataset.particles = String(compact ? 280 : size === "brand" ? 1500 : 900);
    }
    let frame = 0,
      last = -100,
      shown = false,
      prev = "";
    function drawCanvas(now: number) {
      if (!c || !points || !el) return;
      if (now - last < (size === "floating" ? 40 : 30)) return;
      last = now;
      const { role, raw } = atom.meter();
      const w = el.width;
      if (reduced.matches && prev === role + w) return;
      prev = role + w;
      points.tick(now / 1000, role, raw, reduced.matches);
      const { pos, rgba, diam } = points;
      const center = w / 2,
        radius = w / 2.42;
      c.clearRect(0, 0, w, w);
      c.strokeStyle = "rgba(185,215,255,0.35)";
      c.lineWidth = Math.max(1, w * 0.012);
      c.beginPath();
      c.arc(w / 2, w / 2, w * 0.42, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < diam.length; i++) {
        const k = i * 4,
          a = rgba[k + 3];
        if (a < 0.055) continue;
        const x = center + pos[3 * i] * radius,
          y = center - pos[3 * i + 1] * radius;
        const r = Math.max(0.65, diam[i] * radius * 0.53);
        c.fillStyle =
          "rgb(" +
          Math.round(255 * rgba[k]) +
          "," +
          Math.round(255 * rgba[k + 1]) +
          "," +
          Math.round(255 * rgba[k + 2]) +
          ")";
        c.globalAlpha = Math.min(1, a * 1.16);
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    function draw(now: number) {
      if (!shown || document.hidden) return;
      frame = requestAnimationFrame(draw);
      const snap = atom.snapshot();
      engine?.visual.setState(snap.core);
      engine?.visual.setEmotion(snap.emotion);
      const meter = atom.meter();
      analyser.fromRms(meter.role === "output" ? "output" : "input", meter.raw);
      engine?.setSpectrum(meter.role === "output" ? analyser.output : analyser.input);
      if (fallback) drawCanvas(now);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      if (shown && !document.hidden) {
        engine?.setVisible(true);
        frame = requestAnimationFrame(draw);
      } else engine?.setVisible(false);
    }
    function show(value: boolean) {
      if (shown === value) return;
      shown = value;
      if (size !== "floating") change(value ? 1 : -1);
      schedule();
    }
    const io = new IntersectionObserver(([entry]) => show(entry.intersectionRatio > 0.25), {
      threshold: [0, 0.25, 0.3, 1],
    });
    io.observe(el);
    const ro = new ResizeObserver(([entry]) => {
      const css = entry.contentRect.width;
      const side = Math.round(Math.min(devicePixelRatio || 1, 2) * css);
      if (side > 0 && el.width !== side) {
        el.width = el.height = side;
        prev = "";
      }
      engine?.resize(css);
    });
    ro.observe(el);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      show(false);
      cancelAnimationFrame(frame);
      engine?.dispose();
    };
  }, [size, visible]);
  useEffect(() => {
    if (size !== "floating") return;
    const node = buttonRef.current;
    if (!node) return;
    try {
      const raw = localStorage.getItem("atom_pos");
      if (!raw) return;
      const pos = JSON.parse(raw) as { left?: number; top?: number };
      if (typeof pos.left !== "number" || typeof pos.top !== "number") return;
      node.style.right = "auto";
      node.style.bottom = "auto";
      node.style.left = `${pos.left}px`;
      node.style.top = `${pos.top}px`;
    } catch {
      /* ignore broken saved position */
    }
  }, [size, visible]);
  if (!visible) return null;
  const label = error
    ? "Повторить подключение Атома"
    : !voice
      ? "Голос временно недоступен"
      : active
        ? "Завершить разговор с Атомом"
        : "Поговорить с Атомом";
  return (
    <button
      ref={buttonRef}
      type="button"
      className={"s24-orb s24-orb--" + size + " " + className}
      data-phase={phase}
      data-core={core}
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={!voice}
      onPointerDown={(e) => {
        ignoreClick.current = false;
        if (size !== "floating" || !e.isPrimary || e.button !== 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          left: rect.left,
          top: rect.top,
          moved: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const x = e.clientX - d.x,
          y = e.clientY - d.y;
        if (!d.moved && Math.hypot(x, y) < 8) return;
        d.moved = true;
        const node = e.currentTarget;
        const style = node.style;
        style.right = "auto";
        style.bottom = "auto";
        style.left = "clamp(6px, " + (d.left + x) + "px, calc(100vw - var(--atom-side) - 6px))";
        style.top =
          "clamp(calc(env(safe-area-inset-top,0px) + 6px), " +
          (d.top + y) +
          "px, calc(100dvh - var(--atom-side) - env(safe-area-inset-bottom,0px) - 6px))";
      }}
      onPointerUp={(e) => {
        if (e.pointerId === drag.current?.id) {
          ignoreClick.current = drag.current.moved;
          if (drag.current.moved && size === "floating") {
            const rect = e.currentTarget.getBoundingClientRect();
            try {
              localStorage.setItem("atom_pos", JSON.stringify({ left: rect.left, top: rect.top }));
            } catch {
              /* private mode */
            }
          }
          drag.current = undefined;
        }
      }}
      onPointerCancel={() => {
        drag.current = undefined;
      }}
      onClick={(e) => {
        if (!ignoreClick.current || e.detail === 0) atom.toggle();
        ignoreClick.current = false;
      }}
    >
      <canvas ref={ref} width={280} height={280} aria-hidden="true" style={{ background: "transparent" }} />
    </button>
  );
}
export function FloatingOrb() {
  const visible = useSyncExternalStore(
    watch,
    () => portraits > 0,
    () => false,
  );
  return visible ? null : <AtomOrb size="floating" />;
}

export function AtomPortrait({
  size = "inline",
  className,
  children,
}: {
  size?: "hero" | "inline";
  className?: string;
  children: React.ReactNode;
}) {
  const { voice, allowed } = useSyncExternalStore(atom.subscribe, atom.snapshot, atom.snapshot);
  return voice && allowed ? (
    <span className={"s24-portrait " + (className ?? "")}>
      <AtomOrb size={size} />
    </span>
  ) : (
    <>{children}</>
  );
}
