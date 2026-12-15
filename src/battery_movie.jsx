import { useState, useEffect, useRef, useCallback } from "react";

import { sv, minus } from "./chapter_kit.jsx";
import { KB, rate, ELECTRODES, capacity, rsVoltage, binodal, makeChannels } from "./battery_sim.js";

// ═══════════════════════════════════════════════════════════════════════════
// BATTERY MOVIE — from the shuttle of ions to the slow loss of capacity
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
  { id: "title",    label: "Batteries",          duration: 4500 },
  { id: "cell",     label: "The Cell",           duration: 9000 },
  { id: "voltage",  label: "Voltage",            duration: 8500 },
  { id: "capacity", label: "Capacity",           duration: 8000 },
  { id: "profile",  label: "Voltage Curves",     duration: 9000 },
  { id: "hop",      label: "One Hop",            duration: 9000 },
  { id: "channels", label: "Blocked Channels",   duration: 9000 },
  { id: "solid",    label: "Solid Electrolytes", duration: 8500 },
  { id: "ageing",   label: "Ageing",             duration: 8000 },
  { id: "summary",  label: "Summary",            duration: 6000 },
];

const ease    = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
const clamp01 = t => Math.max(0, Math.min(1, t));
const appear  = (t, start, speed = 5) => ease(clamp01((t - start) * speed));
const SANS = "'Inter',sans-serif";
const MONO = "'Fira Code','Consolas',monospace";
const pathOf = pts => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const lg = Math.log10;
const sciT = v => {
  const e = Math.floor(lg(Math.abs(v)) + 1e-9);
  if (e >= -2 && e <= 3) return String(Number(v.toPrecision(2)));
  return `${(v / 10 ** e).toFixed(1)} × 10^{${minus(String(e))}}`;
};

// numbers used in the hop scene: 0.5 eV at 300 K, jump 3 Å, 3D network, particle radius 0.5 μm
const HOP_G = rate(0.5, 300), HOP_D = 9e-16 * HOP_G, HOP_T = (5e-5) ** 2 / HOP_D;
let CH = null;
const channels = () => (CH || (CH = makeChannels({ nCh: 10, N: 40, p: 0.03, seed: 7 })));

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

export default function BatteryMovieModule() {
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
    const sec = t * scene.duration / 1000;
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
      const hopT = clamp01((t - 0.3) * 1.6);
      const ix = 250 + 260 * ease(hopT), iy = 262 - 40 * Math.sin(Math.PI * hopT);
      return (
        <Frame t={t}>
          <text x={W / 2} y={104} textAnchor="middle" fill={P.ink} fontSize="28" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0, 3)}>Batteries and Ion Diffusion</text>
          <rect x={W / 2 - appear(t, 0.1, 3) * 170} y={118} width={appear(t, 0.1, 3) * 340} height={3} rx="1.5" fill={P.green} opacity={0.85} />
          <text x={W / 2} y={150} textAnchor="middle" fill={P.muted} fontSize="15" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>Following the lithium from one electrode to the other</text>
          <text x={W / 2} y={176} textAnchor="middle" fill={P.green} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>Voltage · Capacity · Hops · Channels · Solid electrolytes · Ageing</text>
          <g opacity={appear(t, 0.15, 3)}>
            <rect x={196} y={212} width={110} height={100} rx="6" fill={P.dim + "30"} stroke={P.dim} />
            {[0, 1, 2, 3].map(l => <line key={l} x1={204} y1={226 + l * 24} x2={298} y2={226 + l * 24} stroke={P.muted} strokeWidth="3" />)}
            <rect x={454} y={212} width={110} height={100} rx="6" fill={P.dim + "30"} stroke={P.dim} />
            {[0, 1, 2, 3].map(l => <rect key={l} x={462} y={222 + l * 24} width={94} height={8} fill={P.purple + "66"} />)}
            <line x1={380} y1={212} x2={380} y2={312} stroke={P.dim} strokeDasharray="5 5" />
            <circle cx={ix} cy={iy} r="12" fill={P.pink} />
            <text x={251} y={334} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>graphite</text>
            <text x={509} y={334} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>oxide</text>
          </g>
          <g opacity={appear(t, 0.6, 4)}>
            <rect x={W / 2 - 220} y={358} width={440} height={80} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1.5" />
            <rect x={W / 2 - 220} y={358} width={440} height={3} rx="1.5" fill={P.green} />
            <text x={W / 2} y={392} textAnchor="middle" fill={P.green} fontSize="18" fontWeight="500" fontFamily={MONO}>{sv("LiC_6 + CoO_2 → C_6 + LiCoO_2")}</text>
            <text x={W / 2} y={420} textAnchor="middle" fill={P.muted} fontSize="14" fontFamily={SANS}>one lithium ion and one electron per step</text>
          </g>
          <text x={W / 2} y={470} textAnchor="middle" fill={P.muted} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>Habibur Rahman · Lawrence Berkeley National Laboratory</text>
          <text x={W / 2} y={492} textAnchor="middle" fill={P.dim} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>mhrahman@lbl.gov</text>
        </Frame>
      );
    }

    // ── 2. THE CELL ──────────────────────────────────────────────────────
    case "cell": {
      const eq = [
        { text: "Discharge:", color: P.blue, delay: 0.04 },
        { text: "Li^+ leaves the graphite,", color: P.ink, delay: 0.08 },
        { text: "crosses the electrolyte,", color: P.ink, delay: 0.12 },
        { text: "and enters the oxide", color: P.ink, delay: 0.16 },
        { text: "" },
        { text: "the electron goes round", color: P.amber, delay: 0.3 },
        { text: "the outside circuit", color: P.amber, delay: 0.34 },
        { text: "and lights the lamp", color: P.amber, delay: 0.38 },
        { text: "" },
        { text: "Charge: the same,", color: P.green, delay: 0.55 },
        { text: "backwards, pushed by", color: P.ink, delay: 0.59 },
        { text: "the charger", color: P.ink, delay: 0.63 },
      ];
      const ax = RX + 30, cx = RX + RW - 130, ey = PY + 150;
      const slotsA = [0, 1, 2, 3, 4, 5].map(k => [ax + 25 + (k % 2) * 50, ey + 26 + Math.floor(k / 2) * 46]);
      const slotsC = [0, 1, 2, 3, 4, 5].map(k => [cx + 25 + (k % 2) * 50, ey + 26 + Math.floor(k / 2) * 46]);
      const ions = slotsA.map((a, k) => {
        const c = slotsC[k], f = clamp01((t - 0.12 - k * 0.12) * 9), e = ease(f);
        return [a[0] + (c[0] - a[0]) * e, a[1] + (c[1] - a[1]) * e - 30 * Math.sin(Math.PI * e)];
      });
      const wy = PY + 96, mid = RX + RW / 2;
      const ePos = i => { const u = ((sec * 0.35 + i / 7) % 1); return ax + 50 + u * (cx + 50 - ax - 50); };
      return (
        <Frame t={t} title="Lithium shuttles, electrons go round">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 30)}
          {panel(RX, RW, "Inside the cell", P.green, appear(t, 0, 4) * 0.9)}
          <g opacity={appear(t, 0.05)}>
            <rect x={ax} y={ey} width={100} height={150} fill={P.dim + "22"} stroke={P.dim} />
            {[0, 1, 2, 3].map(l => <line key={l} x1={ax + 6} y1={ey + 6 + l * 46} x2={ax + 94} y2={ey + 6 + l * 46} stroke={P.muted} strokeWidth="3" />)}
            <rect x={cx} y={ey} width={100} height={150} fill={P.dim + "22"} stroke={P.dim} />
            {[0, 1, 2, 3].map(l => <rect key={l} x={cx + 6} y={ey + 2 + l * 46} width={88} height={8} fill={P.purple + "66"} />)}
            <line x1={mid} y1={ey} x2={mid} y2={ey + 150} stroke={P.dim} strokeDasharray="5 5" />
            <path d={`M${ax + 50},${ey} V${wy} H${cx + 50} V${ey}`} fill="none" stroke={P.muted} strokeWidth="2" />
            <circle cx={mid} cy={wy} r="13" fill={P.amber + (Math.floor(sec * 3) % 2 ? "66" : "33")} stroke={P.amber} strokeWidth="2" />
            {[0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={ePos(i)} cy={wy} r="3.5" fill={P.amber} />)}
            {ions.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="9" fill={P.pink} />)}
            <text x={ax + 50} y={ey + 176} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>graphite</text>
            <text x={mid} y={ey + 176} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>electrolyte</text>
            <text x={cx + 50} y={ey + 176} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>oxide</text>
            <text x={mid} y={wy - 24} textAnchor="middle" fill={P.amber} fontSize="13.5" fontFamily={SANS}>lamp</text>
          </g>
          <text x={RX + RW / 2} y={PY + PH - 18} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.8)}>one ion inside for each electron outside</text>
        </Frame>
      );
    }

    // ── 3. VOLTAGE ───────────────────────────────────────────────────────
    case "voltage": {
      const eq = [
        { text: "V = (μ_A − μ_C) / e", color: P.blue, delay: 0.04 },
        { text: "" },
        { text: "the electrolyte has a", color: P.ink, delay: 0.14 },
        { text: "window: LUMO to HOMO", color: P.green, delay: 0.18 },
        { text: "" },
        { text: "μ_A above the LUMO:", color: P.pink, delay: 0.32 },
        { text: "the liquid is reduced,", color: P.ink, delay: 0.36 },
        { text: "an SEI must form", color: P.ink, delay: 0.40 },
        { text: "" },
        { text: "water allows 1.5 V,", color: P.amber, delay: 0.56 },
        { text: "organic liquids more", color: P.amber, delay: 0.60 },
      ];
      const Y = e => PY + 80 + (4.6 - e) * 64;            // energies with the HOMO at 0
      const lumo = 3.0, muA = 3.4, muC = 0.3;
      const x0 = RX + 30, x1 = RX + RW - 30, colW = (x1 - x0) / 3;
      return (
        <Frame t={t} title="Voltage is a difference of energies">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 30)}
          {panel(RX, RW, null, P.green, appear(t, 0, 4) * 0.9)}
          <g opacity={appear(t, 0.12)}>
            <rect x={x0 + colW} y={Y(lumo)} width={colW} height={Y(0) - Y(lumo)} fill={P.green + "22"} />
            <line x1={x0 + colW} y1={Y(lumo)} x2={x0 + 2 * colW} y2={Y(lumo)} stroke={P.green} strokeWidth="2.4" />
            <line x1={x0 + colW} y1={Y(0)} x2={x0 + 2 * colW} y2={Y(0)} stroke={P.green} strokeWidth="2.4" />
            <text x={x0 + 1.5 * colW} y={Y(lumo) - 10} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS}>LUMO</text>
            <text x={x0 + 1.5 * colW} y={Y(0) + 22} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS}>HOMO</text>
          </g>
          <g opacity={appear(t, 0.3)}>
            <line x1={x0} y1={Y(muA)} x2={x0 + colW - 8} y2={Y(muA)} stroke={P.pink} strokeWidth="3" />
            <text x={x0 + colW / 2} y={Y(muA) - 10} textAnchor="middle" fill={P.pink} fontSize="13.5" fontFamily={SANS}>{sv("μ_A")}</text>
            <text x={x0 + colW / 2} y={Y(muA) + 24} textAnchor="middle" fill={P.red} fontSize="13.5" fontFamily={SANS}>SEI</text>
          </g>
          <g opacity={appear(t, 0.2)}>
            <line x1={x0 + 2 * colW + 8} y1={Y(muC)} x2={x1} y2={Y(muC)} stroke={P.purple} strokeWidth="3" />
            <text x={x0 + 2.5 * colW} y={Y(muC) - 10} textAnchor="middle" fill={P.purple} fontSize="13.5" fontFamily={SANS}>{sv("μ_C")}</text>
          </g>
          <g opacity={appear(t, 0.45)}>
            <Arrow x1={x1 + 14} y1={Y(muA)} x2={x1 + 14} y2={Y(muC) - 2} color={P.amber} width={2} />
            <line x1={x0 + colW - 8} y1={Y(muA)} x2={x1 + 14} y2={Y(muA)} stroke={P.pink} strokeDasharray="3 4" />
          </g>
          <text x={x0 + colW / 2} y={PY + 40} textAnchor="middle" fill={P.pink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.05)}>anode</text>
          <text x={x0 + 1.5 * colW} y={PY + 40} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.05)}>electrolyte</text>
          <text x={x0 + 2.5 * colW} y={PY + 40} textAnchor="middle" fill={P.purple} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.05)}>cathode</text>
          <text x={RX + RW / 2} y={PY + PH - 18} textAnchor="middle" fill={P.amber} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.6)}>{`example levels: V = ${(muA - muC).toFixed(1)} V`}</text>
        </Frame>
      );
    }

    // ── 4. CAPACITY ──────────────────────────────────────────────────────
    case "capacity": {
      const x0 = 236, x1 = W - 90, yb = PY + 40;
      const X = q => x0 + ((lg(q) - 2) / 2) * (x1 - x0);
      return (
        <Frame t={t} title="Capacity: charge per gram, Q = nF / 3.6M">
          {panel(LX, W - 24, null, P.blue, appear(t, 0, 4) * 0.9)}
          {ELECTRODES.map((el, i) => {
            const q = capacity(el), y = yb + i * 52, g = appear(t, 0.08 + i * 0.09, 3);
            const col = el.side === "cathode" ? P.purple : P.pink;
            return (
              <g key={el.id} opacity={appear(t, 0.04 + i * 0.09)}>
                <text x={x0 - 14} y={y + 21} textAnchor="end" fill={col} fontSize="14" fontFamily={SANS}>{sv(el.label)}</text>
                <rect x={x0} y={y} width={Math.max(0, (X(q) - x0) * g)} height={30} rx="3" fill={col + "55"} stroke={col} strokeWidth="1.2" />
                <text x={x0 + (X(q) - x0) * g + 10} y={y + 21} fill={P.ink} fontSize="14" fontFamily={MONO}>{`${q.toFixed(0)} mAh/g`}</text>
              </g>
            );
          })}
          <g opacity={appear(t, 0.1)}>
            <line x1={x0} y1={yb + 6 * 52} x2={x1} y2={yb + 6 * 52} stroke={P.muted} />
            {[100, 1000, 10000].map(v => (
              <g key={v}>
                <line x1={X(v)} y1={yb + 6 * 52} x2={X(v)} y2={yb + 6 * 52 + 5} stroke={P.muted} />
                <text x={X(v)} y={yb + 6 * 52 + 24} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v}</text>
              </g>
            ))}
          </g>
          <text x={W / 2} y={PY + PH - 30} textAnchor="middle" fill={P.green} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.75)}>{sv("silicon holds almost ten times more than graphite: 3.75 Li per Si in Li_{15}Si_4")}</text>
        </Frame>
      );
    }

    // ── 5. VOLTAGE CURVES ────────────────────────────────────────────────
    case "profile": {
      const m = clamp01((t - 0.15) * 1.6), om = -0.03 + 0.15 * ease(m), T0 = 300;
      const x1b = binodal(om, T0);
      const px0 = RX + 60, px1 = RX + RW - 24, py0 = PY + 56, py1 = PY + 340;
      const X = x => px0 + x * (px1 - px0), V0 = 3.5;
      const Y = v => py1 - ((v - (V0 - 0.35)) / 0.7) * (py1 - py0);
      const xs = Array.from({ length: 97 }, (_, i) => 0.02 + i * 0.01);
      const pts = xs.map(x => [X(x), Y(Math.max(V0 - 0.35, Math.min(V0 + 0.35, rsVoltage(x, om, T0, V0))))]);
      const eq = [
        { text: "Li on sites of a host,", color: P.ink, delay: 0.04 },
        { text: "neighbours attract with Ω", color: P.ink, delay: 0.08 },
        { text: "" },
        { text: "Ω < 2k_{B}T: one phase,", color: P.blue, delay: 0.16 },
        { text: "the voltage slopes", color: P.ink, delay: 0.2 },
        { text: "" },
        { text: "Ω > 2k_{B}T: two phases,", color: P.amber, delay: 0.5 },
        { text: "the voltage is flat", color: P.ink, delay: 0.54 },
        { text: "" },
        { text: "LiFePO_4: flat at 3.5 V", color: P.green, delay: 0.7 },
      ];
      return (
        <Frame t={t} title="Why some voltage curves are flat">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 30)}
          {panel(RX, RW, null, P.green, appear(t, 0, 4) * 0.9)}
          {x1b != null && <rect x={X(x1b)} y={py0} width={X(1 - x1b) - X(x1b)} height={py1 - py0} fill={P.amber + "18"} />}
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} />
          {[3.2, 3.5, 3.8].map(v => <text key={v} x={px0 - 8} y={Y(v) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v.toFixed(1)}</text>)}
          {[0, 0.5, 1].map(x => <text key={x} x={X(x)} y={py1 + 22} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{x}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 46} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>Li fraction x</text>
          <text x={(px0 + px1) / 2} y={py0 - 22} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>voltage vs Li (V)</text>
          <path d={pathOf(pts)} fill="none" stroke={x1b != null ? P.amber : P.blue} strokeWidth="2.8" opacity={appear(t, 0.05)} />
          <text x={RX + RW / 2} y={PY + PH - 18} textAnchor="middle" fill={x1b != null ? P.amber : P.blue} fontSize="13.5" fontFamily={MONO}>{`Ω = ${minus(om.toFixed(3))} eV, 2kT = ${(2 * KB * T0).toFixed(3)} eV`}</text>
        </Frame>
      );
    }

    // ── 6. ONE HOP ───────────────────────────────────────────────────────
    case "hop": {
      const eq = [
        { text: "Γ = ν exp(−E_a / k_{B}T)", color: P.blue, delay: 0.04 },
        { text: "D = (z/2d) a^2 Γ", color: P.blue, delay: 0.08 },
        { text: "" },
        { text: "E_a = 0.5 eV, 300 K, a = 3 Å:", color: P.amber, delay: 0.2 },
        { text: `Γ = ${sciT(HOP_G)} per second`, color: P.ink, delay: 0.25 },
        { text: `D = ${sciT(HOP_D)} cm^2/s`, color: P.ink, delay: 0.3 },
        { text: "" },
        { text: "time to fill a particle,", color: P.green, delay: 0.46 },
        { text: "r = 0.5 μm: t ≈ r^2 / D", color: P.green, delay: 0.5 },
        { text: `  = ${HOP_T.toFixed(0)} s`, color: P.ink, delay: 0.55 },
        { text: "" },
        { text: "0.1 eV more: 48 × slower", color: P.red, delay: 0.7 },
      ];
      const sx0 = RX + 36, sp = 52, sy = PY + 140, wy = sy + 170, amp = 70, ax = sx0 + 5 * sp + 18;
      const step = Math.floor(sec / 1.5), ph = (sec % 1.5) / 1.5;
      const f = ph < 0.65 ? 0 : (ph - 0.65) / 0.35;
      const site = Math.min(5, step);
      const jig = ph < 0.65 ? 4 * Math.sin(sec * 22) : 0;
      const ix = sx0 + (site + (site < 5 ? ease(f) : 0)) * sp + jig;
      const iy = sy - (site < 5 ? Math.sin(Math.PI * f) * 34 : 0);
      return (
        <Frame t={t} title="From a hop to a diffusion coefficient">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 44, 28)}
          {panel(RX, RW, "Vibrate, vibrate, hop", P.green, appear(t, 0, 4) * 0.9)}
          {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={sx0 + i * sp} cy={sy} r="12" fill="none" stroke={P.dim} strokeWidth="1.5" />)}
          <path d={pathOf(Array.from({ length: 131 }, (_, i) => { const x = sx0 + (i / 130) * 5 * sp; return [x, wy - amp * (1 - Math.cos((2 * Math.PI * (x - sx0)) / sp)) / 2]; }))} fill="none" stroke={P.muted} strokeWidth="2" opacity={appear(t, 0.1)} />
          <g opacity={appear(t, 0.2)}>
            <line x1={sx0 + 4.5 * sp} y1={wy - amp} x2={ax + 8} y2={wy - amp} stroke={P.amber} strokeWidth="1.2" strokeDasharray="3 4" />
            <line x1={sx0 + 5 * sp} y1={wy} x2={ax + 8} y2={wy} stroke={P.amber} strokeWidth="1.2" strokeDasharray="3 4" />
            <Arrow x1={ax} y1={wy} x2={ax} y2={wy - amp} color={P.amber} width={1.8} />
            <text x={ax + 10} y={wy - amp / 2 + 5} fill={P.amber} fontSize="14" fontFamily={SANS}>{sv("E_a")}</text>
          </g>
          <circle cx={ix} cy={iy} r="12" fill={P.pink} />
          <text x={RX + RW / 2} y={wy + 40} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.1)}>energy along the row of sites</text>
          <text x={RX + RW / 2} y={PY + PH - 18} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.6)}>{sv(`about ${sciT(1e13 / HOP_G)} vibrations per hop`)}</text>
        </Frame>
      );
    }

    // ── 7. BLOCKED CHANNELS ──────────────────────────────────────────────
    case "channels": {
      const C = channels(), N = 40, cw = 15, cx0 = W / 2 - (N * cw) / 2, cy0 = PY + 70, rh = 26;
      const fill = clamp01((t - 0.1) * 1.4) * (N / 2);
      const reach = C.reduce((a, c) => a + c.reduce((b, v) => b + (v === 0 ? 1 : 0), 0), 0) / (C.length * N);
      return (
        <Frame t={t} title="LiFePO₄: one-dimensional channels, blocked by defects">
          {panel(LX, W - 24, null, P.blue, appear(t, 0, 4) * 0.9)}
          <text x={cx0 - 12} y={cy0 - 16} fill={P.muted} fontSize="13.5" fontFamily={SANS}>Li enters here</text>
          <text x={cx0 + N * cw + 12} y={cy0 - 16} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>and here</text>
          {C.map((c, r) => Array.from(c, (v, i) => {
            const d = Math.min(i, N - 1 - i), y = cy0 + r * rh;
            const col = v === 2 ? P.red : v === 0 && d < fill ? P.green : P.dim + "55";
            return <rect key={`${r}-${i}`} x={cx0 + i * cw + 1} y={y} width={cw - 2} height={rh - 6} rx="2" fill={col} />;
          }))}
          <g opacity={appear(t, 0.72)}>
            <text x={W / 2} y={cy0 + C.length * rh + 34} textAnchor="middle" fill={P.ink} fontSize="14" fontFamily={SANS}>{`3% antisite defects, 40 sites per channel: ${(100 * reach).toFixed(0)}% of the sites can be reached`}</text>
            <text x={W / 2} y={cy0 + C.length * rh + 60} textAnchor="middle" fill={P.green} fontSize="14" fontFamily={SANS}>longer channels lose more, which is why small particles work better</text>
          </g>
        </Frame>
      );
    }

    // ── 8. SOLID ELECTROLYTES ────────────────────────────────────────────
    case "solid": {
      const px0 = 120, px1 = W - 120, py0 = PY + 50, py1 = PY + 330;
      const X = x => px0 + ((x - 2.5) / 1.6) * (px1 - px0);         // 1000/T from 2.5 to 4.1
      const Y = l => py1 - ((l + 8) / 8) * (py1 - py0);              // log10 σ from −8 to 0
      const T25 = 298.15, sig = (T, s25, e) => (s25 * T25 / T) * Math.exp(-(e / KB) * (1 / T - 1 / T25));
      const draw = clamp01((t - 0.12) * 2);
      const xs = Array.from({ length: 41 }, (_, i) => 2.5 + i * 0.04).filter((_, i) => i <= draw * 40);
      return (
        <Frame t={t} title="Solid electrolytes: σT on an Arrhenius plot">
          {panel(LX, W - 24, null, P.blue, appear(t, 0, 4) * 0.9)}
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} />
          {[-8, -6, -4, -2, 0].map(e => <text key={e} x={px0 - 10} y={Y(e) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{sv(e === 0 ? "1" : `10^{${minus(String(e))}}`)}</text>)}
          {[2.5, 3.0, 3.5, 4.0].map(x => <text key={x} x={X(x)} y={py1 + 22} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{x.toFixed(1)}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 46} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{sv("1000 / T (K^{−1})")}</text>
          <text x={px0 - 64} y={(py0 + py1) / 2} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} transform={`rotate(-90, ${px0 - 64}, ${(py0 + py1) / 2})`}>σ (S/cm)</text>
          <line x1={px0} y1={Y(-3)} x2={px1} y2={Y(-3)} stroke={P.dim} strokeDasharray="5 4" opacity={appear(t, 0.05)} />
          <text x={px1 - 4} y={Y(-3) - 8} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.05)}>1 mS/cm</text>
          {xs.length > 1 && <path d={pathOf(xs.map(x => [X(x), Y(lg(sig(1000 / x, 1e-3, 0.35)))]))} fill="none" stroke={P.purple} strokeWidth="2.8" />}
          <g opacity={appear(t, 0.5)}>
            <circle cx={X(1000 / T25)} cy={Y(lg(1.2e-2))} r="7" fill={P.amber} />
            <text x={X(1000 / T25) + 14} y={Y(lg(1.2e-2)) + 5} fill={P.amber} fontSize="13.5" fontFamily={SANS}>{sv("Li_{10}GeP_{2}S_{12}, 12 mS/cm")}</text>
          </g>
          <g opacity={appear(t, 0.62)}>
            <circle cx={X(1000 / T25)} cy={Y(-6)} r="7" fill={P.red} />
            <text x={X(1000 / T25) + 14} y={Y(-6) + 5} fill={P.red} fontSize="13.5" fontFamily={SANS}>{sv("first garnets, Li_{5}La_{3}M_{2}O_{12}")}</text>
          </g>
          <text x={X(2.62)} y={Y(lg(sig(1000 / 2.62, 1e-3, 0.35))) - 14} fill={P.purple} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.35)}>Ta-doped garnet, 0.35 eV</text>
          <text x={W / 2} y={PY + PH - 20} textAnchor="middle" fill={P.green} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.78)}>fast solids now match or beat liquid electrolytes</text>
        </Frame>
      );
    }

    // ── 9. AGEING ────────────────────────────────────────────────────────
    case "ageing": {
      const px0 = 120, px1 = W - 90, py0 = PY + 50, py1 = PY + 320;
      const X = y => px0 + (y / 10) * (px1 - px0), Y = c => py1 - ((c - 80) / 20) * (py1 - py0);
      const A = 5, draw = clamp01((t - 0.1) * 1.6) * 10;
      const ys = Array.from({ length: 101 }, (_, i) => i * 0.1).filter(y => y <= draw);
      return (
        <Frame t={t} title="Ageing: the SEI grows as √t">
          {panel(LX, W - 24, null, P.blue, appear(t, 0, 4) * 0.9)}
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} />
          {[80, 90, 100].map(c => <text key={c} x={px0 - 10} y={Y(c) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{`${c}%`}</text>)}
          {[0, 2, 4, 6, 8, 10].map(y => <text key={y} x={X(y)} y={py1 + 22} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{y}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 46} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>years</text>
          <text x={px0 - 70} y={(py0 + py1) / 2} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} transform={`rotate(-90, ${px0 - 70}, ${(py0 + py1) / 2})`}>capacity left</text>
          {ys.length > 1 && <path d={pathOf(ys.map(y => [X(y), Y(100 - A * Math.sqrt(y))]))} fill="none" stroke={P.amber} strokeWidth="2.8" />}
          <g opacity={appear(t, 0.55)}>
            <text x={X(3.2)} y={Y(96)} fill={P.ink} fontSize="14" fontFamily={MONO}>{sv("loss = A √t")}</text>
            <text x={X(4.2)} y={Y(88) - 34} fill={P.muted} fontSize="13.5" fontFamily={SANS}>fast at first, then slower and slower</text>
          </g>
          <text x={W / 2} y={PY + PH - 20} textAnchor="middle" fill={P.green} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.75)}>example: 5% lost in the first year, 10% after four years</text>
        </Frame>
      );
    }

    // ── 10. SUMMARY ──────────────────────────────────────────────────────
    case "summary": {
      const cards = [
        { title: "Voltage", body: ["V = (μ_A − μ_C) / e", "from DFT: DFT+U"], color: P.blue },
        { title: "Capacity", body: ["Q = nF / 3.6M", "light hosts, many Li"], color: P.amber },
        { title: "Curve shape", body: ["one phase slopes,", "two phases are flat"], color: P.green },
        { title: "Diffusion", body: ["D = D_0 exp(−E_a/k_{B}T)", "time to fill ≈ r²/D"], color: P.pink },
        { title: "Materials", body: ["channels, divacancies,", "fast solid electrolytes"], color: P.purple },
        { title: "Ageing", body: ["SEI loss grows as √t,", "plating in the cold"], color: P.red },
      ];
      const cw = 224, ch = 112, gx = 22, x0 = W / 2 - (3 * cw + 2 * gx) / 2;
      return (
        <Frame t={t} title="Batteries in six lines">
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
            <text x={W / 2} y={PY + 322} textAnchor="middle" fill={P.ok} fontSize="15" fontWeight="500" fontFamily={SANS}>Follow the lithium</text>
            <text x={W / 2} y={PY + 348} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>where it sits sets the voltage, how it hops sets the speed</text>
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
