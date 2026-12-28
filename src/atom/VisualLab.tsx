import { useEffect, useRef, useState } from "react";
import { ATOM_CORE_STATES, ATOM_EMOTIONS, type AtomCoreState, type AtomEmotion } from "./visual/AtomVisualState";
import { AtomSphereEngine } from "./visual/AtomSphereEngine";
import { AtomAudioAnalyser } from "./visual/AtomAudioAnalyser";
import "./orb.css";

function allowed() {
  if (typeof location === "undefined") return false;
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return true;
  return new URLSearchParams(location.search).get("lab") === "atom-v10" && import.meta.env.DEV;
}

export default function VisualLab() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<AtomCoreState>("IDLE");
  const emotionRef = useRef<AtomEmotion>("NEUTRAL");
  const [state, setState] = useState<AtomCoreState>("IDLE");
  const [emotion, setEmotion] = useState<AtomEmotion>("NEUTRAL");
  const [stats, setStats] = useState({ fps: 0, particles: 0, quality: "ECO", amp: 0, transition: 0 });
  const [mic, setMic] = useState("Микрофон выключен");
  useEffect(() => {
    if (!allowed() || !canvas.current) return;
    const engine = new AtomSphereEngine(canvas.current);
    const analyser = new AtomAudioAnalyser();
    let raf = 0;
    let changed = performance.now();
    let shown = 0;
    const loop = (now: number) => {
      engine.visual.setState(stateRef.current);
      engine.visual.setEmotion(emotionRef.current);
      engine.setSpectrum(analyser.input.vad ? analyser.input : analyser.output);
      if (now - shown > 500) {
        shown = now;
        setStats({
          fps: engine.stats.fps,
          particles: engine.stats.particles,
          quality: engine.stats.quality,
          amp: analyser.input.rms || analyser.output.rms,
          transition: Math.round(now - changed),
        });
      }
      raf = requestAnimationFrame(loop);
    };
    engine.start();
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      engine.dispose();
    };
  }, []);

  async function enableMic() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const node = ctx.createAnalyser();
    node.fftSize = 1024;
    src.connect(node);
    const analyser = new AtomAudioAnalyser();
    const read = analyser.attach("input", node);
    setMic("Микрофон лаборатории включён по разрешению");
    const tick = () => {
      read();
      requestAnimationFrame(tick);
    };
    tick();
  }

  if (!allowed()) {
    return (
      <main style={{ padding: 24, color: "#ddd", background: "#0b0d12", minHeight: "100vh" }}>
        Страница лаборатории закрыта для обычных пользователей.
      </main>
    );
  }

  return (
    <main style={{ padding: 24, color: "#e8edf7", background: "#07090e", minHeight: "100vh", fontFamily: "Manrope, sans-serif" }}>
      <h1>ATOM Visual Lab</h1>
      <p>Изолированная проверка живой сферы. Голос Deep_Voice_Man здесь не меняется.</p>
      <div style={{ width: 320, height: 320 }}>
        <canvas ref={canvas} width={640} height={640} style={{ width: "100%", height: "100%" }} />
      </div>
      <p>
        FPS {stats.fps} · частицы {stats.particles} · качество {stats.quality} · амплитуда {stats.amp.toFixed(3)} · переход{" "}
        {stats.transition} мс
      </p>
      <p>
        Состояние {state} · эмоция {emotion}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {ATOM_CORE_STATES.map((id) => (
          <button key={id} type="button" onClick={() => { stateRef.current = id; setState(id); }}>
            {id}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
        {ATOM_EMOTIONS.map((id) => (
          <button key={id} type="button" onClick={() => { emotionRef.current = id; setEmotion(id); }}>
            {id}
          </button>
        ))}
      </div>
      <p>
        <button type="button" onClick={() => void enableMic()}>
          Проверить микрофон
        </button>{" "}
        {mic}
      </p>
    </main>
  );
}
