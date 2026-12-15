import { useState, useEffect, useRef, useCallback } from "react";

import { sv, minus } from "./chapter_kit.jsx";
import { KB, NU, rate, rng, makeDiffusion, stepDiffusion, msd, makeZGB, stepZGB, makeGrowth, stepGrowth, islands } from "./kmc_sim.js";

// ═══════════════════════════════════════════════════════════════════════════
// KINETIC MONTE CARLO MOVIE — from one hop to islands on a growing film
// ═══════════════════════════════════════════════════════════════════════════

const P = {
  bg:      "#161411",
  panel:   "#161411",
  surface: "#161411",
  border:  "#3a342b",
  ink:     "#f1ece0",
  muted:   "#c2b8a6",
  dim:     "#7a7062",
  blue:    "#9aa6d6",
  purple:  "#c599e8",
  green:   "#78c989",
  amber:   "#e5b554",
  pink:    "#f2a474",
  red:     "#f08273",
  ok:      "#8cd49b"
};

const SCENES = [
  { id: "title",     label: "Kinetic Monte Carlo", duration: 4500 },
  { id: "gap",       label: "Two Time Scales",     duration: 8500 },
  { id: "hop",       label: "One Hop",             duration: 9000 },
  { id: "waits",     label: "Waiting Times",       duration: 8500 },
  { id: "bkl",       label: "The BKL Step",        duration: 9500 },
  { id: "diffusion", label: "Diffusion",           duration: 9000 },
  { id: "zgb",       label: "CO Oxidation",        duration: 9000 },
  { id: "growth",    label: "Island Growth",       duration: 9000 },
  { id: "summary",   label: "Summary",             duration: 6000 },
];

const ease    = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
const clamp01 = t => Math.max(0, Math.min(1, t));
const appear  = (t, start, speed = 5) => ease(clamp01((t - start) * speed));
const SANS = "'Inter',sans-serif";
const MONO = "'Fira Code','Consolas',monospace";
const pathOf = pts => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const lg = Math.log10;
// "2.8 × 10^{15}" for sv()
const sciT = v => {
  const e = Math.floor(lg(Math.abs(v)) + 1e-9);
  if (e >= -2 && e <= 3) return String(Number(v.toPrecision(2)));
  return `${(v / 10 ** e).toFixed(1)} × 10^{${minus(String(e))}}`;
};
const landscape = (f, ea, de) => (f <= 0.5
  ? ea * Math.sin((Math.PI * (f - 0.2)) / 0.6) ** 2
  : de + (ea - de) * Math.sin((Math.PI * (0.8 - f)) / 0.6) ** 2);
const GAP_K = rate(0.8, 300);
const MOVIE_EVENTS = [
  { label: "terrace hop", n: 3, ea: 0.40, color: "#9aa6d6" },
  { label: "step-down hop", n: 1, ea: 0.48, color: "#78c989" },
  { label: "bond to a neighbour", n: 1, ea: 0.52, color: "#c599e8" },
  { label: "desorb", n: 1, ea: 0.60, color: "#e5b554" },
];

// The three lattice scenes are computed once, the first time they are shown, with the chapter's own engines.
let DATA = null;
function movieData() {
  if (DATA) return DATA;
  const d = makeDiffusion({ L: 20, n: 24, seed: 5 });
  const diff = [];
  for (let f = 0; f <= 60; f++) {
    if (f) { const target = d.t + 0.5; while (d.t < target) stepDiffusion(d, 1, 5); }
    diff.push({ t: d.t, msd: msd(d), xy: Array.from(d.x, (x, i) => [x, d.y[i]]) });
  }
  const z = makeZGB({ L: 36, seed: 21 });
  const zgb = [];
  for (let f = 0; f <= 60; f++) {
    const c0 = z.co2;
    if (f) stepZGB(z, 0.45, 2 * z.N);
    zgb.push({ st: z.st.slice(), co: z.nCO / z.N, o: z.nO / z.N, r: f ? (z.co2 - c0) / (2 * z.N) : 0 });
  }
  const g = makeGrowth({ L: 50, seed: 8 });
  const grow = [];
  for (let f = 0; f <= 60; f++) {
    const target = Math.round(f * 0.002 * g.N);
    while (g.dep < target) stepGrowth(g, 1e5, 50, 1);
    grow.push({ occ: g.occ.slice(), mono: Uint8Array.from(g.mpos, v => (v >= 0 ? 1 : 0)), theta: g.dep / g.N, isl: islands(g), n1: g.n1 });
  }
  const R = rng(3);
  const waits = Array.from({ length: 400 }, () => -Math.log(1 - R()));
  DATA = { diff, zgb, grow, waits };
  return DATA;
}

const W = 760, H = 520;
function Frame({ title, t, children }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
      <rect width={W} height={H} fill={P.bg} />
      {title && <text x={W / 2} y={60} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0, 4)}>{title}</text>}
      {children}
    </svg>
  );
}

function Arrow({ x1, y1, x2, y2, color, width = 2.4, dash, opacity = 1 }) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const bx = x2 - ux * 10, by = y2 - uy * 10;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dash} />
      <path d={`M ${x2} ${y2} L ${bx - uy * 5} ${by + ux * 5} L ${bx + uy * 5} ${by - ux * 5} Z`} fill={color} />
    </g>
  );
}

export default function KmcMovieModule() {
  const [sceneIdx, setSceneIdx]     = useState(0);
  const [progress, setProgress]     = useState(0);
  const [playing, setPlaying]       = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const rafRef   = useRef(null);
  const startRef = useRef(null);
  const scene    = SCENES[sceneIdx];

  const tick = useCallback((ts) => {
    if (!startRef.current) startRef.current = ts;
    const elapsed = ts - startRef.current;
    const dur = SCENES[sceneIdx].duration;
    const p = Math.min(elapsed / dur, 1);
    setProgress(p);
    if (p >= 1) {
      if (sceneIdx < SCENES.length - 1) { setSceneIdx(i => i + 1); startRef.current = null; }
      else { setPlaying(false); return; }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [sceneIdx]);

  useEffect(() => {
    if (playing) { startRef.current = null; rafRef.current = requestAnimationFrame(tick); }
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [playing, sceneIdx, tick]);

  useEffect(() => {
    if (manualMode && !playing) {
      startRef.current = null; setProgress(0);
      const dur = SCENES[sceneIdx].duration; let id;
      const run = (ts) => {
        if (!startRef.current) startRef.current = ts;
        const p = Math.min((ts - startRef.current) / dur, 1);
        setProgress(p); if (p < 1) id = requestAnimationFrame(run);
      };
      id = requestAnimationFrame(run);
      return () => cancelAnimationFrame(id);
    }
  }, [sceneIdx, manualMode, playing]);

  const goScene     = (i) => { setPlaying(false); setManualMode(true); setSceneIdx(i); setProgress(0); startRef.current = null; };
  const playAll     = () => { setManualMode(false); setSceneIdx(0); setProgress(0); startRef.current = null; setPlaying(true); };
  const togglePause = () => {
    if (playing) { setPlaying(false); setManualMode(true); }
    else { setManualMode(false); startRef.current = null; setPlaying(true); }
  };
  const nextScene = () => { if (sceneIdx < SCENES.length - 1) goScene(sceneIdx + 1); };
  const prevScene = () => { if (sceneIdx > 0) goScene(sceneIdx - 1); };

  // the idle first load shows the finished title frame
  const t = (!playing && !manualMode && progress === 0) ? 1 : progress;

  const [visibleScene, setVisibleScene] = useState(sceneIdx);
  const [fadeOpacity, setFadeOpacity]   = useState(1);
  useEffect(() => {
    if (sceneIdx !== visibleScene) {
      setFadeOpacity(0);
      const timer = setTimeout(() => { setVisibleScene(sceneIdx); setFadeOpacity(1); }, 250);
      return () => clearTimeout(timer);
    }
  }, [sceneIdx, visibleScene]);

  // ═══════════════════════════════════════════════════════════════════════
  // SCENE RENDERERS
  // ═══════════════════════════════════════════════════════════════════════
  const renderScene = () => {
    const LX = 12, LW = 362, RX = 386, RW = 362, PY = 76, PH = 432;
    const sec = t * scene.duration / 1000;      // seconds into the scene, drives the vibrations
    const panel = (x, w, title, color, op = 1, y = PY, h = PH) => (
      <g opacity={op}>
        <rect x={x} y={y} width={w} height={h} rx="7" fill={P.surface} stroke={P.border} strokeWidth="1" />
        {title && <text x={x + w / 2} y={y + 26} textAnchor="middle" fill={color} fontSize="14.5" fontWeight="500" fontFamily={SANS}>{title}</text>}
      </g>
    );
    const lines = (list, x, y0, dy = 23) => list.map((ln, i) => ln.text ? (
      <text key={i} x={x} y={y0 + i * dy} fill={ln.color} fontSize="13.5" fontFamily={MONO} opacity={appear(t, ln.delay)}>{sv(ln.text)}</text>
    ) : null);

    switch (scene.id) {
    // ── 1. TITLE ─────────────────────────────────────────────────────────
    case "title": {
      const gx0 = 250, gy0 = 214, sp = 44, cols = 7, rows = 2;
      const atoms = [[0, 0], [1, 1], [4, 0], [6, 1], [5, 1]];
      const hopT = clamp01((t - 0.35) * 3);
      const ax = gx0 + (2 + hopT) * sp, ay = gy0 + 0 * sp - 22 * Math.sin(Math.PI * hopT);
      return (
        <Frame t={t}>
          <text x={W / 2} y={104} textAnchor="middle" fill={P.ink} fontSize="28" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0, 3)}>Kinetic Monte Carlo</text>
          <rect x={W / 2 - appear(t, 0.1, 3) * 150} y={118} width={appear(t, 0.1, 3) * 300} height={3} rx="1.5" fill={P.green} opacity={0.85} />
          <text x={W / 2} y={150} textAnchor="middle" fill={P.muted} fontSize="15" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>From one hop over a barrier to islands on a growing film</text>
          <text x={W / 2} y={176} textAnchor="middle" fill={P.green} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>Rates · Waiting times · The BKL step · Diffusion · CO oxidation · Growth</text>
          <g opacity={appear(t, 0.15, 3)}>
            {Array.from({ length: cols * rows }, (_, q) => (
              <circle key={q} cx={gx0 + (q % cols) * sp} cy={gy0 + Math.floor(q / cols) * sp} r="4" fill={P.dim} />
            ))}
            {atoms.map(([i, j], q) => <circle key={q} cx={gx0 + i * sp} cy={gy0 + j * sp} r="15" fill={P.dim + "aa"} stroke={P.muted} strokeWidth="1" />)}
            <circle cx={ax} cy={ay} r="15" fill={P.blue} />
          </g>
          <g opacity={appear(t, 0.6, 4)}>
            <rect x={W / 2 - 220} y={330} width={440} height={100} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1.5" />
            <rect x={W / 2 - 220} y={330} width={440} height={3} rx="1.5" fill={P.green} />
            <text x={W / 2} y={356} textAnchor="middle" fill={P.muted} fontSize="13.5" fontWeight="500" fontFamily={SANS}>One step of the simulation</text>
            <text x={W / 2} y={384} textAnchor="middle" fill={P.green} fontSize="18" fontWeight="500" fontFamily={MONO}>{sv("pick i with probability k_i / K")}</text>
            <text x={W / 2} y={410} textAnchor="middle" fill={P.muted} fontSize="14" fontFamily={MONO}>then the clock moves by Δt = −ln(u) / K</text>
          </g>
          <text x={W / 2} y={470} textAnchor="middle" fill={P.muted} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>Habibur Rahman · Lawrence Berkeley National Laboratory</text>
          <text x={W / 2} y={492} textAnchor="middle" fill={P.dim} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>mhrahman@lbl.gov</text>
        </Frame>
      );
    }

    // ── 2. TIME-SCALE GAP ────────────────────────────────────────────────
    case "gap": {
      const eq = [
        { text: "An atom vibrates", color: P.blue, delay: 0.04 },
        { text: "about 10^{13} times per second", color: P.ink, delay: 0.08 },
        { text: "" },
        { text: "Barrier 0.8 eV at 300 K:", color: P.amber, delay: 0.18 },
        { text: `k = 10^{13} × e^{−${(0.8 / (KB * 300)).toFixed(1)}}`, color: P.ink, delay: 0.23 },
        { text: `  = ${GAP_K.toFixed(2)} per second`, color: P.ink, delay: 0.28 },
        { text: `one event every ${(1 / GAP_K).toFixed(1)} s`, color: P.amber, delay: 0.33 },
        { text: "" },
        { text: "MD, 1 fs per step:", color: P.red, delay: 0.46 },
        { text: `${sciT(1 / GAP_K / 1e-15)} steps per event`, color: P.ink, delay: 0.51 },
        { text: "" },
        { text: "KMC: one step per event", color: P.green, delay: 0.64 },
      ];
      const rx = RX + 96, top = PY + 56, bot = PY + 376;
      const Ty = e => bot - ((e + 15) / 19) * (bot - top);       // e = log10 of seconds, −15 … 4
      const marks = [
        { e: -15, label: "MD time step, 1 fs", color: P.red, delay: 0.12 },
        { e: -13, label: "one vibration, 0.1 ps", color: P.blue, delay: 0.2 },
        { e: -6, label: "10^{9} MD steps, 1 μs", color: P.pink, delay: 0.42 },
        { e: lg(1 / GAP_K), label: `one hop, ${(1 / GAP_K).toFixed(1)} s`, color: P.amber, delay: 0.55 },
      ];
      const climb = clamp01((t - 0.62) * 2.5);
      return (
        <Frame t={t} title="Vibrations and events: two time scales">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 30)}
          {panel(RX, RW, "Time, on a logarithmic scale", P.amber, appear(t, 0, 4) * 0.9)}
          <line x1={rx} y1={top} x2={rx} y2={bot} stroke={P.muted} strokeWidth="1.5" />
          {[-15, -12, -9, -6, -3, 0, 3].map(e => (
            <g key={e}>
              <line x1={rx - 5} y1={Ty(e)} x2={rx} y2={Ty(e)} stroke={P.muted} />
              <text x={rx - 9} y={Ty(e) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{sv(e === 0 ? "1 s" : `10^{${minus(String(e))}} s`)}</text>
            </g>
          ))}
          {marks.map(m => (
            <g key={m.label} opacity={appear(t, m.delay)}>
              <circle cx={rx} cy={Ty(m.e)} r="6" fill={m.color} />
              <text x={rx + 16} y={Ty(m.e) + 5} fill={m.color} fontSize="13.5" fontFamily={SANS}>{sv(m.label)}</text>
            </g>
          ))}
          {climb > 0 && <Arrow x1={rx - 64} y1={Ty(-15)} x2={rx - 64} y2={Ty(-15) + climb * (Ty(lg(1 / GAP_K)) - Ty(-15))} color={P.red} width={2.2} />}
          <text x={RX + RW / 2} y={PY + PH - 14} textAnchor="middle" fill={P.red} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.7)}>15 decades between one MD step and one hop</text>
        </Frame>
      );
    }

    // ── 3. ONE HOP ───────────────────────────────────────────────────────
    case "hop": {
      const ea = 0.5, de = -0.1;
      const k = rate(ea, 500);
      const eq = [
        { text: "k = ν exp(−E_a / k_{B}T)", color: P.blue, delay: 0.04 },
        { text: "" },
        { text: "ν ≈ 10^{13} per second:", color: P.green, delay: 0.14 },
        { text: "how often the atom tries", color: P.ink, delay: 0.18 },
        { text: "" },
        { text: "exp(−E_a / k_{B}T):", color: P.amber, delay: 0.28 },
        { text: "share of tries that succeed", color: P.ink, delay: 0.32 },
        { text: "" },
        { text: "E_a = 0.5 eV, T = 500 K:", color: P.pink, delay: 0.44 },
        { text: `k = ${sciT(k)} per second`, color: P.ink, delay: 0.48 },
        { text: `1 try in ${sciT(NU / k)} succeeds`, color: P.ink, delay: 0.52 },
        { text: "" },
        { text: "KMC skips the failed tries", color: P.green, delay: 0.66 },
      ];
      const X = f => RX + 30 + f * (RW - 60), eTop = ea + 0.2, eBot = de - 0.2;
      const Y = e => PY + 72 + ((eTop - e) / (eTop - eBot)) * 270;
      const curve = Array.from({ length: 95 }, (_, i) => { const f = 0.03 + i * 0.01; return [X(f), Y(landscape(f, ea, de))]; });
      const hopT = clamp01((t - 0.6) * 7);
      const vib = 0.035 * Math.sin(sec * 18);
      const bf = hopT <= 0 ? 0.2 + vib : hopT >= 1 ? 0.8 + vib : 0.2 + 0.6 * ease(hopT);
      return (
        <Frame t={t} title="One hop over a barrier">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 27)}
          {panel(RX, RW, "Energy along the path", P.green, appear(t, 0, 4) * 0.9)}
          <path d={pathOf(curve)} fill="none" stroke={P.ink} strokeWidth="2.4" opacity={appear(t, 0.05)} />
          <g opacity={appear(t, 0.2)}>
            <Arrow x1={X(0.5)} y1={Y(0)} x2={X(0.5)} y2={Y(ea) + 4} color={P.amber} width={2} />
            <line x1={X(0.2)} y1={Y(0)} x2={X(0.5)} y2={Y(0)} stroke={P.amber} strokeDasharray="4 4" />
            <text x={X(0.5)} y={Y(0) + 24} textAnchor="middle" fill={P.amber} fontSize="13.5" fontFamily={SANS}>{sv("E_a = 0.5 eV")}</text>
          </g>
          <text x={X(0.5)} y={Y(ea) - 14} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.1)}>transition state</text>
          <text x={X(0.2)} y={Y(0) + 30} textAnchor="middle" fill={P.blue} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.1)}>initial site</text>
          <text x={X(0.8)} y={Y(de) + 30} textAnchor="middle" fill={P.blue} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.1)}>next site</text>
          <circle cx={X(bf)} cy={Y(landscape(bf, ea, de)) - 10} r="9" fill={P.green} />
          <text x={RX + RW / 2} y={PY + PH - 16} textAnchor="middle" fill={hopT >= 1 ? P.green : P.muted} fontSize="13.5" fontFamily={SANS}>{hopT >= 1 ? "a success: KMC records this hop" : "vibrating: tries that fail"}</text>
        </Frame>
      );
    }

    // ── 4. WAITING TIMES ─────────────────────────────────────────────────
    case "waits": {
      const D = movieData();
      const eq = [
        { text: "Draw u between 0 and 1:", color: P.blue, delay: 0.04 },
        { text: "Δt = −ln(u) / K", color: P.green, delay: 0.08 },
        { text: "" },
        { text: "u = 0.50 → Δt = 0.69 / K", color: P.ink, delay: 0.18 },
        { text: "u = 0.10 → Δt = 2.30 / K", color: P.ink, delay: 0.23 },
        { text: "u = 0.90 → Δt = 0.11 / K", color: P.ink, delay: 0.28 },
        { text: "" },
        { text: "mean wait: 1 / K", color: P.amber, delay: 0.4 },
        { text: "spread: as large as the mean", color: P.amber, delay: 0.45 },
        { text: "" },
        { text: "many events at once:", color: P.pink, delay: 0.58 },
        { text: "K = sum of all their rates", color: P.ink, delay: 0.62 },
      ];
      const nShow = Math.floor(D.waits.length * clamp01((t - 0.08) * 1.4));
      const ws = D.waits.slice(0, nShow);
      const px0 = RX + 50, px1 = RX + RW - 20, py0 = PY + 130, py1 = PY + 370;
      const nb = 20, bw = 4 / nb;
      const hist = new Array(nb).fill(0);
      ws.forEach(w => { const b = Math.floor(w / bw); if (b < nb) hist[b]++; });
      const X = v => px0 + (v / 4) * (px1 - px0), Y = v => py1 - (v / 1.1) * (py1 - py0);
      const n = Math.max(1, nShow);
      let acc = 0; const ticks = [];
      for (const w of ws) { acc += w; if (acc > 12) break; ticks.push(acc); }
      const TX = v => px0 + (v / 12) * (px1 - px0);
      return (
        <Frame t={t} title="Random waiting times">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 28)}
          {panel(RX, RW, "Events in time, and the waits between them", P.amber, appear(t, 0, 4) * 0.9)}
          <line x1={px0} y1={PY + 82} x2={px1} y2={PY + 82} stroke={P.muted} />
          {ticks.map((v, i) => <line key={i} x1={TX(v)} y1={PY + 64} x2={TX(v)} y2={PY + 82} stroke={P.amber} strokeWidth="2" />)}
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} />
          {hist.map((c, b) => {
            const d = Math.min(1.1, c / (n * bw));
            return <rect key={b} x={X(b * bw) + 1} y={Y(d)} width={X(bw) - X(0) - 2} height={py1 - Y(d)} fill={P.amber + "55"} stroke={P.amber} strokeWidth="0.8" />;
          })}
          <path d={pathOf(Array.from({ length: 81 }, (_, i) => { const v = i * 0.05; return [X(v), Y(Math.exp(-v))]; }))} fill="none" stroke={P.green} strokeWidth="2.6" opacity={appear(t, 0.35)} />
          {[0, 1, 2, 3, 4].map(v => <text key={v} x={X(v)} y={py1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 42} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>waiting time, in units of 1/K</text>
          <text x={X(1.2)} y={Y(0.75)} fill={P.green} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.35)}>{sv("K e^{−Kt}")}</text>
          <text x={px1} y={py0 - 12} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{`${nShow} waits drawn`}</text>
        </Frame>
      );
    }

    // ── 5. ONE BKL STEP ──────────────────────────────────────────────────
    case "bkl": {
      const ks = MOVIE_EVENTS.map(e => e.n * rate(e.ea, 600));
      const K = ks.reduce((a, b) => a + b, 0);
      const u1 = 0.93, u2 = 0.40;
      let pick = 0, run = 0;
      for (let i = 0; i < ks.length; i++) { if (u1 * K < run + ks[i]) { pick = i; break; } run += ks[i]; }
      const dt = -Math.log(u2) / K;
      const eq = [
        { text: "1. list the events and rates", color: P.blue, delay: 0.04 },
        { text: `2. K = Σ k_i = ${sciT(K)} per s`, color: P.ink, delay: 0.12 },
        { text: "3. draw u_1 = 0.93", color: P.amber, delay: 0.22 },
        { text: `   event: ${MOVIE_EVENTS[pick].label}`, color: P.amber, delay: 0.42 },
        { text: "4. draw u_2 = 0.40", color: P.pink, delay: 0.55 },
        { text: `   Δt = −ln(0.40) / K = ${(dt * 1e12).toFixed(0)} ps`, color: P.pink, delay: 0.62 },
        { text: "5. update the rates nearby", color: P.green, delay: 0.75 },
        { text: "6. repeat", color: P.green, delay: 0.8 },
      ];
      const bx0 = RX + 24, bx1 = RX + RW - 24, BX = v => bx0 + (v / K) * (bx1 - bx0);
      const slide = clamp01((t - 0.24) * 6);
      const ux = BX(u1 * K * ease(slide));
      const chosen = t > 0.42;
      let cum = 0;
      return (
        <Frame t={t} title="One step of the BKL algorithm">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 34)}
          {panel(RX, RW, "Each event's share of the total rate", P.amber, appear(t, 0, 4) * 0.9)}
          <g opacity={appear(t, 0.08)}>
            {MOVIE_EVENTS.map((e, i) => {
              const a = BX(cum); cum += ks[i];
              const b = BX(cum), on = chosen && i === pick;
              return <rect key={i} x={a} y={PY + 110} width={Math.max(1, b - a)} height={46} fill={e.color + (on ? "dd" : "55")} stroke={on ? P.ink : e.color} strokeWidth={on ? 2.2 : 1} />;
            })}
            <text x={bx0} y={PY + 178} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>0</text>
            <text x={bx1} y={PY + 178} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>K</text>
          </g>
          {slide > 0 && (
            <g>
              <Arrow x1={ux} y1={PY + 64} x2={ux} y2={PY + 106} color={P.ink} width={2} />
              <text x={Math.min(RX + RW - 40, ux)} y={PY + 58} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={MONO}>{sv("u_1 K")}</text>
            </g>
          )}
          {MOVIE_EVENTS.map((e, i) => (
            <g key={i} opacity={appear(t, 0.1 + i * 0.03)}>
              <rect x={RX + 30} y={PY + 208 + i * 30} width="14" height="14" fill={e.color + "88"} stroke={e.color} />
              <text x={RX + 54} y={PY + 220 + i * 30} fill={chosen && i === pick ? P.ink : P.muted} fontSize="13.5" fontFamily={SANS}>{`${e.label}${e.n > 1 ? ` ×${e.n}` : ""}: ${(100 * ks[i] / K).toFixed(1)}%`}</text>
            </g>
          ))}
          <g opacity={appear(t, 0.62)}>
            <rect x={RX + 30} y={PY + 342} width={RW - 60} height={50} rx="8" fill={P.pink + "14"} stroke={P.pink + "70"} />
            <text x={RX + RW / 2} y={PY + 372} textAnchor="middle" fill={P.pink} fontSize="14" fontFamily={MONO}>{`clock: t → t + ${(dt * 1e12).toFixed(0)} ps`}</text>
          </g>
        </Frame>
      );
    }

    // ── 6. DIFFUSION ─────────────────────────────────────────────────────
    case "diffusion": {
      const D = movieData();
      const f = Math.min(D.diff.length - 1, Math.floor(clamp01((t - 0.05) * 1.15) * (D.diff.length - 1)));
      const fr = D.diff[f];
      const L = 20, cell = 15, ox = LX + 31, oy = PY + 56;
      const px0 = RX + 54, px1 = RX + RW - 22, py0 = PY + 60, py1 = PY + 340;
      const X = v => px0 + (v / 30) * (px1 - px0), Y = v => py1 - (v / 150) * (py1 - py0);
      const shown = D.diff.slice(0, f + 1);
      return (
        <Frame t={t} title="Diffusion: atoms hopping on a lattice">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          <rect x={ox} y={oy} width={L * cell} height={L * cell} fill={P.bg} stroke={P.border} />
          {fr.xy.map(([x, y], i) => <circle key={i} cx={ox + (x + 0.5) * cell} cy={oy + (y + 0.5) * cell} r="5.5" fill={i === 0 ? P.amber : P.blue} />)}
          <text x={LX + LW / 2} y={PY + 36} textAnchor="middle" fill={P.blue} fontSize="14.5" fontWeight="500" fontFamily={SANS}>24 atoms on 20 × 20 sites</text>
          <text x={LX + LW / 2} y={PY + 390} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{`time k t = ${fr.t.toFixed(1)}`}</text>
          {panel(RX, RW, null, P.green, appear(t, 0, 4) * 0.9)}
          <text x={RX + RW / 2} y={PY + 36} textAnchor="middle" fill={P.green} fontSize="14.5" fontWeight="500" fontFamily={SANS}>Mean squared displacement</text>
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} />
          <path d={pathOf([[X(0), Y(0)], [X(30), Y(120)]])} stroke={P.dim} strokeWidth="2" strokeDasharray="6 4" fill="none" />
          <path d={pathOf(shown.map(s => [X(s.t), Y(s.msd)]))} stroke={P.green} strokeWidth="2.6" fill="none" />
          {[0, 10, 20, 30].map(v => <text key={v} x={X(v)} y={py1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v}</text>)}
          {[0, 50, 100, 150].map(v => <text key={v} x={px0 - 8} y={Y(v) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 42} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>time k t</text>
          <text x={X(2)} y={Y(132)} fill={P.dim} fontSize="13.5" fontFamily={SANS}>4kt: one free atom</text>
          <text x={RX + RW / 2} y={PY + PH - 16} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={MONO} opacity={appear(t, 0.5)}>{sv("⟨r^2⟩ = 4Dt,  D = k a^2")}</text>
        </Frame>
      );
    }

    // ── 7. ZGB ───────────────────────────────────────────────────────────
    case "zgb": {
      const D = movieData();
      const f = Math.min(D.zgb.length - 1, Math.floor(clamp01((t - 0.05) * 1.15) * (D.zgb.length - 1)));
      const fr = D.zgb[f], L = 36, cell = 9, ox = LX + 19, oy = PY + 50;
      const px0 = RX + 50, px1 = RX + RW - 22, py0 = PY + 90, py1 = PY + 330;
      const X = v => px0 + (v / 120) * (px1 - px0), Y = v => py1 - v * (py1 - py0);
      const shown = D.zgb.slice(0, f + 1);
      const tr = key => pathOf(shown.map((s, i) => [X(2 * i), Y(s[key])]));
      return (
        <Frame t={t} title="CO oxidation: the ZGB model">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          <text x={LX + LW / 2} y={PY + 34} textAnchor="middle" fill={P.ink} fontSize="14.5" fontWeight="500" fontFamily={SANS}><tspan fill={P.blue}>CO</tspan> and <tspan fill={P.red}>O</tspan> on 36 × 36 sites</text>
          <rect x={ox} y={oy} width={L * cell} height={L * cell} fill={P.bg} stroke={P.border} />
          {Array.from(fr.st, (v, i) => (v ? <rect key={i} x={ox + (i % L) * cell} y={oy + Math.floor(i / L) * cell} width={cell} height={cell} fill={v === 1 ? P.blue : P.red} /> : null))}
          <text x={LX + LW / 2} y={PY + 404} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{`${2 * f} Monte Carlo steps per site`}</text>
          {panel(RX, RW, null, P.green, appear(t, 0, 4) * 0.9)}
          <text x={RX + RW / 2} y={PY + 34} textAnchor="middle" fill={P.green} fontSize="14.5" fontWeight="500" fontFamily={SANS}>y = 0.45, inside the reactive window</text>
          <text x={RX + 30} y={PY + 64} fill={P.blue} fontSize="13.5" fontFamily={SANS}>CO</text>
          <text x={RX + 80} y={PY + 64} fill={P.red} fontSize="13.5" fontFamily={SANS}>O</text>
          <text x={RX + 116} y={PY + 64} fill={P.green} fontSize="13.5" fontFamily={SANS}>{sv("CO_2 per site per step")}</text>
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} />
          <path d={tr("co")} stroke={P.blue} strokeWidth="2.4" fill="none" />
          <path d={tr("o")} stroke={P.red} strokeWidth="2.4" fill="none" />
          <path d={tr("r")} stroke={P.green} strokeWidth="2.4" fill="none" />
          {[0, 40, 80, 120].map(v => <text key={v} x={X(v)} y={py1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v}</text>)}
          {[0, 0.5, 1].map(v => <text key={v} x={px0 - 8} y={Y(v) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 42} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>Monte Carlo steps per site</text>
          <text x={RX + RW / 2} y={PY + PH - 16} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={MONO} opacity={appear(t, 0.5)}>reactive for 0.387 &lt; y &lt; 0.526</text>
        </Frame>
      );
    }

    // ── 8. GROWTH ────────────────────────────────────────────────────────
    case "growth": {
      const D = movieData();
      const f = Math.min(D.grow.length - 1, Math.floor(clamp01((t - 0.05) * 1.15) * (D.grow.length - 1)));
      const fr = D.grow[f], L = 50, cell = 6.4, ox = LX + 21, oy = PY + 50;
      const eq = [
        { text: "atoms land: rate F per site", color: P.blue, delay: 0.04 },
        { text: "single atoms hop: rate D", color: P.amber, delay: 0.1 },
        { text: "two that meet: a new island", color: P.green, delay: 0.16 },
        { text: "an atom that touches one: joins", color: P.green, delay: 0.22 },
        { text: "" },
        { text: "D/F = 10^{5}", color: P.ink, delay: 0.3 },
        { text: `coverage: ${fr.theta.toFixed(3)} monolayer`, color: P.ink, delay: 0.34 },
        { text: `islands: ${fr.isl}`, color: P.green, delay: 0.38 },
        { text: `single atoms: ${fr.n1}`, color: P.amber, delay: 0.42 },
        { text: "" },
        { text: "islands ∝ (D/F)^{−1/3}", color: P.pink, delay: 0.6 },
        { text: "fewer, larger islands", color: P.ink, delay: 0.65 },
        { text: "when atoms move faster", color: P.ink, delay: 0.68 },
      ];
      return (
        <Frame t={t} title="Thin-film growth: islands form">
          {panel(LX, LW, null, P.green, appear(t, 0, 4) * 0.9)}
          <text x={LX + LW / 2} y={PY + 34} textAnchor="middle" fill={P.ink} fontSize="14.5" fontWeight="500" fontFamily={SANS}><tspan fill={P.green}>islands</tspan> and <tspan fill={P.amber}>single atoms</tspan>, 50 × 50 sites</text>
          <rect x={ox} y={oy} width={L * cell} height={L * cell} fill={P.bg} stroke={P.border} />
          {Array.from(fr.occ, (v, i) => (v ? <rect key={i} x={ox + (i % L) * cell} y={oy + Math.floor(i / L) * cell} width={cell} height={cell} fill={fr.mono[i] ? P.amber : P.green} /> : null))}
          {panel(RX, RW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, RX + 18, PY + 44, 29)}
        </Frame>
      );
    }

    // ── 9. SUMMARY ───────────────────────────────────────────────────────
    case "summary": {
      const cards = [
        { title: "Rare events", body: ["skip the vibrations,", "keep only the hops"], color: P.blue },
        { title: "Rates", body: ["k = ν exp(−E_a/k_{B}T)", "from DFT and NEB"], color: P.amber },
        { title: "Random clock", body: ["Δt = −ln(u) / K", "mean 1/K"], color: P.green },
        { title: "BKL step", body: ["pick an event in", "proportion to its rate"], color: P.pink },
        { title: "Examples", body: ["diffusion, adsorption, TPD,", "CO oxidation, growth"], color: P.purple },
        { title: "Watch for", body: ["fast events and", "events left off the list"], color: P.red },
      ];
      const cw = 224, ch = 112, gx = 22, x0 = W / 2 - (3 * cw + 2 * gx) / 2;
      return (
        <Frame t={t} title="Kinetic Monte Carlo in six lines">
          {cards.map((c, i) => {
            const x = x0 + (i % 3) * (cw + gx), y = PY + 14 + Math.floor(i / 3) * (ch + 18);
            return (
              <g key={i} opacity={appear(t, 0.06 + i * 0.09)}>
                <rect x={x} y={y} width={cw} height={ch} rx="8" fill={c.color + "12"} stroke={c.color + "70"} strokeWidth="1.5" />
                <text x={x + cw / 2} y={y + 32} textAnchor="middle" fill={c.color} fontSize="15" fontWeight="500" fontFamily={SANS}>{c.title}</text>
                <text x={x + cw / 2} y={y + 62} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{sv(c.body[0])}</text>
                <text x={x + cw / 2} y={y + 84} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{c.body[1]}</text>
              </g>
            );
          })}
          <g opacity={appear(t, 0.7, 4)}>
            <rect x={W / 2 - 250} y={PY + 290} width={500} height={110} rx="8" fill={P.ok + "10"} stroke={P.ok + "50"} strokeWidth="1.5" />
            <text x={W / 2} y={PY + 322} textAnchor="middle" fill={P.ok} fontSize="15" fontWeight="500" fontFamily={SANS}>One step per event, however long the wait</text>
            <text x={W / 2} y={PY + 348} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>the model is only as good as its list of events and their rates</text>
            <text x={W / 2} y={PY + 376} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>Habibur Rahman · LBNL · mhrahman@lbl.gov</text>
          </g>
        </Frame>
      );
    }

    default: return null;
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // LAYOUT
  // ═══════════════════════════════════════════════════════════════════════
  const totalDuration  = SCENES.reduce((s, sc) => s + sc.duration, 0);
  const elapsed        = SCENES.slice(0, sceneIdx).reduce((s, sc) => s + sc.duration, 0) + progress * scene.duration;
  const globalProgress = elapsed / totalDuration;

  return (
    <div style={{ width: "100%", padding: "16px 18px", background: P.bg, color: P.ink, borderRadius: 14, border: `1px solid ${P.border}`, fontFamily: 'var(--sans)' }}>
      <div style={{
        background: P.bg, borderRadius: 16, overflow: "hidden",
        border: `2px solid ${P.border}`, position: "relative",
        willChange: "transform",
        transform: "translateZ(0)",
        contain: "layout paint"
      }}>
        <div style={{ position: "absolute", top: 10, left: 14, zIndex: 2, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ padding: "3px 10px", fontSize: 14.5, fontWeight: 500, color: P.blue, letterSpacing: 1 }}>
            Scene {sceneIdx + 1}/{SCENES.length}
          </span>
          <span style={{ fontSize: 14.5, fontWeight: 500, color: P.ink }}>{scene.label}</span>
        </div>
        <div className="mv-credit" style={{ position: "absolute", top: 10, right: 14, zIndex: 2, padding: "3px 0", fontSize: 14.5, color: P.muted, fontWeight: 500 }}>
          Habibur Rahman · mhrahman@lbl.gov
        </div>
        <div style={{ opacity: fadeOpacity, transition: "opacity 0.25s ease-in-out", willChange: "opacity" }}>
          {renderScene()}
        </div>
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, background: P.dim+"30" }}>
          <div style={{ height: "100%", background: P.blue, width: `${progress * 100}%`, borderRadius: 2 }} />
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14, background: P.panel, padding: "10px 14px", borderRadius: 12, border: `1px solid ${P.border}` }}>
        <button onClick={sceneIdx === SCENES.length - 1 && !playing ? playAll : togglePause} style={{
          width: 40, height: 40, borderRadius: 10, border: `2px solid ${P.blue}`,
          background: P.blue+"15", cursor: "pointer", display: "flex", alignItems: "center",
          justifyContent: "center", textAlign: "center", fontSize: 18, color: P.blue, fontWeight: 500, fontFamily: "inherit"
        }}>
          {playing ? "⏸" : (sceneIdx === SCENES.length - 1 && progress >= 1) ? "↻" : "▶"}
        </button>
        <button onClick={prevScene} disabled={sceneIdx === 0} style={{
          padding: "7px 15px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx > 0 ? "pointer" : "default",
          color: sceneIdx > 0 ? P.ink : P.dim, fontSize: 15, fontWeight: 500,
          fontFamily: "inherit", textAlign: "center", opacity: sceneIdx > 0 ? 1 : 0.4
        }}>{"←"}</button>
        <button onClick={nextScene} disabled={sceneIdx === SCENES.length - 1} style={{
          padding: "7px 15px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx < SCENES.length - 1 ? "pointer" : "default",
          color: sceneIdx < SCENES.length - 1 ? P.ink : P.dim, fontSize: 15, fontWeight: 500,
          fontFamily: "inherit", textAlign: "center", opacity: sceneIdx < SCENES.length - 1 ? 1 : 0.4
        }}>{"→"}</button>

        <div style={{ flex: 1, marginLeft: 8 }}>
          <div style={{ height: 6, background: P.dim+"30", borderRadius: 3, position: "relative", cursor: "pointer" }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              let accum = 0;
              for (let i = 0; i < SCENES.length; i++) {
                const frac = SCENES[i].duration / totalDuration;
                if (accum + frac >= ratio) { goScene(i); break; }
                accum += frac;
              }
            }}>
            <div style={{ height: "100%", background: `linear-gradient(90deg, ${P.blue}, ${P.purple}, ${P.green})`, width: `${globalProgress * 100}%`, borderRadius: 3 }} />
            {SCENES.map((_, i) => {
              const pos = SCENES.slice(0, i).reduce((s, sc) => s + sc.duration, 0) / totalDuration;
              return i > 0 ? (
                <div key={i} style={{ position: "absolute", left: `${pos * 100}%`, top: -2, width: 1, height: 10, background: P.dim }} />
              ) : null;
            })}
          </div>
        </div>
        <span style={{ fontSize: 14, color: P.muted, fontFamily: "monospace", minWidth: 84, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
          {Math.floor(elapsed / 1000)}s / {Math.floor(totalDuration / 1000)}s
        </span>
      </div>

      {/* Scene chips */}
      <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
        {SCENES.map((s, i) => (
          <button key={s.id} onClick={() => goScene(i)} style={{
            padding: "7px 13px", borderRadius: 6, fontSize: 14, cursor: "pointer",
            background: i === sceneIdx ? P.blue+"20" : "transparent",
            border: `1px solid ${i === sceneIdx ? P.blue : P.border}`,
            color: i === sceneIdx ? P.blue : i < sceneIdx ? P.green : P.muted,
            fontWeight: 500, fontFamily: "inherit", textAlign: "center", transition: "all 0.15s"
          }}>
            {i + 1}. {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
