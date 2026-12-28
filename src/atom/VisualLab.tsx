import { useEffect, useRef, useState } from "react";
import { ATOM_BRAIN_PROFILES, type AtomBrainProfileId } from "./visual/AtomBrainProfiles";
import { AtomSphereEngine, type BrainView } from "./visual/AtomSphereEngine";
import "./orb.css";

function allowed() {
  if (typeof location === "undefined") return false;
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return true;
  return new URLSearchParams(location.search).get("lab") === "atom-v10" && import.meta.env.DEV;
}

const VIEWS: BrainView[] = ["front", "side", "top", "angle"];
const SIZES = [62, 96, 256, 512, 1024];

export default function VisualLab() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AtomSphereEngine>();
  const [profile, setProfile] = useState<AtomBrainProfileId>("IDLE");
  const [view, setView] = useState<BrainView>("angle");
  const [size, setSize] = useState(512);
  const [silver, setSilver] = useState(0);
  const [glow, setGlow] = useState(1);
  const [shell, setShell] = useState(0.9);
  const [spin, setSpin] = useState(1);
  const [pulse, setPulse] = useState(1);
  const [core, setCore] = useState(1);
  const [neurons, setNeurons] = useState(1);
  const [fibers, setFibers] = useState(1);
  const [audio, setAudio] = useState(1);
  const [stats, setStats] = useState({ fps: 0, particles: 0, fibers: 0, quality: "ECO", profile: "IDLE" });

  useEffect(() => {
    if (!allowed() || !canvas.current) return;
    const params = new URLSearchParams(location.search);
    const requested = params.get("profile") as AtomBrainProfileId | null;
    const requestedView = params.get("view") as BrainView | null;
    if (requested && ATOM_BRAIN_PROFILES.includes(requested)) setProfile(requested);
    if (requestedView && VIEWS.includes(requestedView)) setView(requestedView);
    if (params.get("silver") === "1") setSilver(1);
    const engine = new AtomSphereEngine(canvas.current, {
      cinematic: true || params.get("profile") === "CINEMATIC_POWER",
    });
    engineRef.current = engine;
    engine.start();
    let raf = 0;
    let shown = 0;
    const loop = (now: number) => {
      if (now - shown > 400) {
        shown = now;
        setStats({
          fps: engine.stats.fps,
          particles: engine.stats.particles,
          fibers: engine.stats.fibers,
          quality: engine.stats.quality,
          profile: engine.stats.profile,
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      engine.dispose();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setProfile(profile);
    engineRef.current?.setView(view);
    engineRef.current?.setLab({
      silver,
      glow,
      shell,
      spin,
      pulse,
      core,
      neuronDensity: neurons,
      fiberDensity: fibers,
      audio,
    });
  }, [profile, view, silver, glow, shell, spin, pulse, core, neurons, fibers, audio]);

  useEffect(() => {
    const engine = engineRef.current;
    const el = canvas.current;
    if (!engine || !el) return;
    const side = size >= 1024 ? Math.min(1024, window.innerWidth - 48) : size;
    el.style.width = `${side}px`;
    el.style.height = `${side}px`;
    engine.resize(side);
  }, [size]);

  if (!allowed()) {
    return (
      <main style={{ padding: 24, color: "#ddd", background: "#0b0d12", minHeight: "100vh" }}>
        Страница лаборатории закрыта для обычных пользователей.
      </main>
    );
  }

  const slider = (label: string, value: number, set: (n: number) => void, max = 1.6) => (
    <label style={{ display: "grid", gap: 4, minWidth: 180 }}>
      {label}
      <input type="range" min={0} max={max} step={0.05} value={value} onChange={(e) => set(Number(e.target.value))} />
    </label>
  );

  return (
    <main style={{ padding: 24, color: "#e8edf7", background: "#07090e", minHeight: "100vh", fontFamily: "Manrope, sans-serif" }}>
      <h1>ATOM Visual Lab Pro</h1>
      <p>Закрытая проверка цифрового мозга. Голос Deep_Voice_Man здесь не меняется. Второй микрофон не создаётся.</p>
      <div style={{ width: size >= 1024 ? "100%" : size, maxWidth: "100%" }}>
        <canvas ref={canvas} width={1024} height={1024} style={{ width: "100%", height: "auto", background: "transparent" }} />
      </div>
      <p>
        FPS {stats.fps} · частицы {stats.particles} · волокна {stats.fibers} · качество {stats.quality} · профиль {stats.profile}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {ATOM_BRAIN_PROFILES.map((id) => (
          <button key={id} type="button" onClick={() => setProfile(id)}>
            {id}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
        {VIEWS.map((id) => (
          <button key={id} type="button" onClick={() => setView(id)}>
            {id}
          </button>
        ))}
        {SIZES.map((id) => (
          <button key={id} type="button" onClick={() => setSize(id)}>
            {id}px
          </button>
        ))}
        <button type="button" onClick={() => setSize(1400)}>
          Полный экран
        </button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 16 }}>
        {slider("Серебро", silver, setSilver, 1)}
        {slider("Свечение", glow, setGlow)}
        {slider("Сфера", shell, setShell, 1.2)}
        {slider("Вращение", spin, setSpin)}
        {slider("Импульсы", pulse, setPulse)}
        {slider("Ядро", core, setCore)}
        {slider("Нейроны", neurons, setNeurons, 1)}
        {slider("Волокна", fibers, setFibers, 1)}
        {slider("Аудиореакция", audio, setAudio, 1)}
      </div>
      <p>
        <button
          type="button"
          onClick={() => {
            const preset = { profile, view, silver, glow, shell, spin, pulse, core, neurons, fibers, audio };
            localStorage.setItem("atom-visual-lab-preset", JSON.stringify(preset));
          }}
        >
          Сохранить пресет
        </button>{" "}
        <button
          type="button"
          onClick={() => {
            const raw = localStorage.getItem("atom-visual-lab-preset");
            if (!raw) return;
            const preset = JSON.parse(raw) as Record<string, number | string>;
            if (typeof preset.profile === "string") setProfile(preset.profile as AtomBrainProfileId);
            if (typeof preset.view === "string") setView(preset.view as BrainView);
          }}
        >
          Восстановить пресет
        </button>{" "}
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([JSON.stringify({ profile, view, silver, glow, shell, spin, pulse, core, neurons, fibers, audio }, null, 2)], {
              type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "atom-visual-lab.json";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Экспорт конфигурации
        </button>{" "}
        <button
          type="button"
          onClick={() => {
            setProfile("IDLE");
            setView("angle");
            setSilver(0);
            setGlow(1);
            setShell(0.9);
            setSpin(1);
            setPulse(1);
            setCore(1);
            setNeurons(1);
            setFibers(1);
            setAudio(1);
          }}
        >
          Заводские настройки
        </button>
      </p>
    </main>
  );
}
