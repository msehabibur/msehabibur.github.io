import { useState, useEffect, useRef, useCallback } from "react";

import { SI_WL, AM15_J, cellCurve } from "./si_model.js";
import { sv } from "./chapter_kit.jsx";

// ═══════════════════════════════════════════════════════════════════════════
// SILICON SOLAR CELL MOVIE — one photon from the sun to the J–V curve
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
  { id: "title",    label: "Silicon Solar Cells", duration: 4500 },
  { id: "sun",      label: "Sunlight",            duration: 8500 },
  { id: "absorb",   label: "Absorption",          duration: 9000 },
  { id: "junction", label: "The Junction",        duration: 8500 },
  { id: "collect",  label: "Collection",          duration: 9000 },
  { id: "recomb",   label: "Recombination",       duration: 9000 },
  { id: "passiv",   label: "Passivation",         duration: 8500 },
  { id: "jv",       label: "The J–V Curve",       duration: 8500 },
  { id: "summary",  label: "Summary",             duration: 6000 },
];

const ease    = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
const clamp01 = t => Math.max(0, Math.min(1, t));
const appear  = (t, start, speed = 5) => ease(clamp01((t - start) * speed));
const SANS = "'Inter',sans-serif";
const MONO = "'Fira Code','Consolas',monospace";
const pathOf = pts => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

// the worked example of the chapter: J_sc 40 mA/cm², J_0 1e-13 A/cm², n = 1, R_s 0.5 Ω cm², R_sh 10⁴ Ω cm²
const JV = cellCurve(0.040, 1e-13, 1, 0.5, 1e4);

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

export default function SiMovieModule() {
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
      const teeth = 9, x0 = 200, x1 = 560, tw = (x1 - x0) / teeth, top = 268;
      const zig = Array.from({ length: teeth * 2 + 1 }, (_, i) => [x0 + (i * tw) / 2, top + (i % 2 ? -14 : 0)]);
      return (
        <Frame t={t}>
          <text x={W / 2} y={104} textAnchor="middle" fill={P.ink} fontSize="28" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0, 3)}>Silicon Solar Cells</text>
          <rect x={W / 2 - appear(t, 0.1, 3) * 150} y={118} width={appear(t, 0.1, 3) * 300} height={3} rx="1.5" fill={P.amber} opacity={0.85} />
          <text x={W / 2} y={150} textAnchor="middle" fill={P.muted} fontSize="15" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>From a photon of sunlight to an electric current</text>
          <text x={W / 2} y={176} textAnchor="middle" fill={P.amber} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>Absorption · Junction · Recombination · Passivation · J–V curve</text>
          <g opacity={appear(t, 0.15, 3)}>
            {[250, 320, 390, 460, 530].map((x, i) => (
              <line key={i} x1={x - 30} y1={196} x2={x} y2={top - 18} stroke={P.amber} strokeWidth="2" strokeDasharray="8 6" strokeDashoffset={-sec * 40} />
            ))}
            <path d={`${pathOf(zig)} L ${x1} 318 L ${x0} 318 Z`} fill={P.red + "30"} stroke={P.red} strokeWidth="1.5" />
            <path d={pathOf(zig)} fill="none" stroke={P.blue} strokeWidth="3" />
          </g>
          <g opacity={appear(t, 0.6, 4)}>
            <rect x={W / 2 - 220} y={340} width={440} height={92} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1.5" />
            <rect x={W / 2 - 220} y={340} width={440} height={3} rx="1.5" fill={P.green} />
            <text x={W / 2} y={366} textAnchor="middle" fill={P.muted} fontSize="13.5" fontWeight="500" fontFamily={SANS}>Power from one cell</text>
            <text x={W / 2} y={393} textAnchor="middle" fill={P.green} fontSize="18" fontWeight="500" fontFamily={MONO}>{sv("P = V_oc × J_sc × FF")}</text>
            <text x={W / 2} y={417} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>0.686 V × 40 mA/cm² × 0.82 ≈ 22 mW/cm²</text>
          </g>
          <text x={W / 2} y={470} textAnchor="middle" fill={P.muted} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>Habibur Rahman · Lawrence Berkeley National Laboratory</text>
          <text x={W / 2} y={492} textAnchor="middle" fill={P.dim} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>mhrahman@lbl.gov</text>
        </Frame>
      );
    }

    // ── 2. SUNLIGHT ──────────────────────────────────────────────────────
    case "sun": {
      const eq = [
        { text: "Standard sunlight, AM1.5G", color: P.blue, delay: 0.04 },
        { text: "power: 1000 W/m²", color: P.ink, delay: 0.09 },
        { text: "" },
        { text: "Silicon band gap: 1.12 eV", color: P.amber, delay: 0.18 },
        { text: "λ = 1239.8 / 1.12 = 1107 nm", color: P.ink, delay: 0.23 },
        { text: "" },
        { text: "Each photon with λ < 1107 nm", color: P.green, delay: 0.34 },
        { text: "can free one electron", color: P.ink, delay: 0.39 },
        { text: "" },
        { text: "300 to 1100 nm, as a current:", color: P.pink, delay: 0.5 },
        { text: "43.7 mA/cm²", color: P.pink, delay: 0.55 },
        { text: "" },
        { text: "Longer waves pass through", color: P.muted, delay: 0.66 },
      ];
      const px0 = RX + 50, px1 = RX + RW - 20, py0 = PY + 60, py1 = PY + 340;
      const X = l => px0 + ((l - 300) / 900) * (px1 - px0), Y = v => py1 - (v / 0.08) * (py1 - py0);
      const upto = 300 + 900 * clamp01((t - 0.08) * 1.6);
      const pts = SI_WL.map((l, i) => [l, AM15_J[i]]).filter(([l]) => l <= upto);
      const area = (sel, col) => {
        const p = pts.filter(([l]) => sel(l));
        if (p.length < 2) return null;
        return <path d={`${pathOf(p.map(([l, v]) => [X(l), Y(v)]))} L ${X(p[p.length - 1][0])} ${py1} L ${X(p[0][0])} ${py1} Z`} fill={col + "55"} stroke={col} strokeWidth="1.5" />;
      };
      return (
        <Frame t={t} title="Sunlight: which photons silicon can use">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 40)}
          {panel(RX, RW, "The solar spectrum as photon current", P.amber, appear(t, 0, 4) * 0.9)}
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} strokeWidth="1" />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} strokeWidth="1" />
          {area(l => l <= 1110, P.amber)}
          {area(l => l >= 1100, P.dim)}
          {[300, 600, 900, 1200].map(l => <text key={l} x={X(l)} y={py1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{l}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 42} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>wavelength (nm)</text>
          <g opacity={appear(t, 0.55)}>
            <line x1={X(1107)} y1={py0 - 10} x2={X(1107)} y2={py1} stroke={P.red} strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={X(1107) - 6} y={py0} textAnchor="end" fill={P.red} fontSize="13.5" fontFamily={SANS}>gap, 1107 nm</text>
            <text x={X(700)} y={Y(0.035)} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS}>absorbed</text>
          </g>
        </Frame>
      );
    }

    // ── 3. ABSORPTION ────────────────────────────────────────────────────
    case "absorb": {
      // left: band picture of the indirect gap
      const ex0 = LX + 60, ex1 = LX + LW - 30, eTop = PY + 70, eBot = PY + 330;
      const K = f => ex0 + f * (ex1 - ex0), E = v => eBot - ((v + 1) / 3.2) * (eBot - eTop);
      const vb = Array.from({ length: 31 }, (_, i) => { const f = i / 30; return [K(f), E(-0.9 * f * f)]; });
      const cb = Array.from({ length: 31 }, (_, i) => { const f = 0.45 + 0.55 * i / 30; return [K(f), E(1.12 + 3 * (f - 0.82) ** 2)]; });
      const s1 = clamp01((t - 0.15) * 3), s2 = clamp01((t - 0.45) * 3);
      const ey = s1 < 1 ? E(1.12 * s1) : E(1.12), ex = s1 < 1 ? K(0) : K(0.82 * s2);
      // right: depth of three colours on a log scale, 0.1 μm to 1 mm
      const dTop = PY + 100, dBot = PY + 390, D = d => dTop + ((Math.log10(d) + 1) / 4) * (dBot - dTop);
      const cols = [
        { l: "450 nm", d: 0.39, c: P.blue, x: RX + 150, lab: "0.4 μm" },
        { l: "700 nm", d: 5.3, c: P.red, x: RX + 230, lab: "5 μm" },
        { l: "1000 nm", d: 156, c: P.pink, x: RX + 310, lab: "160 μm" },
      ];
      return (
        <Frame t={t} title="Absorption: a photon breaks a bond">
          {panel(LX, LW, "An indirect gap needs a phonon", P.green, appear(t, 0, 4) * 0.9)}
          <path d={pathOf(vb)} fill="none" stroke={P.red} strokeWidth="2.6" opacity={appear(t, 0.05)} />
          <path d={pathOf(cb)} fill="none" stroke={P.blue} strokeWidth="2.6" opacity={appear(t, 0.05)} />
          <text x={K(0.55)} y={E(-0.28) + 26} textAnchor="middle" fill={P.red} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.08)}>valence band</text>
          <text x={K(0.82)} y={E(1.12) + 26} textAnchor="middle" fill={P.blue} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.08)}>conduction band</text>
          <g opacity={appear(t, 0.15)}>
            <Arrow x1={K(0)} y1={E(0)} x2={K(0)} y2={E(1.12) + 4} color={P.amber} width={2.2} dash="6 4" />
            <text x={K(0) + 10} y={E(0.55)} fill={P.amber} fontSize="13.5" fontFamily={SANS}>photon, 1.12 eV</text>
          </g>
          <g opacity={appear(t, 0.45)}>
            <Arrow x1={K(0) + 4} y1={E(1.12)} x2={K(0.82) - 8} y2={E(1.12)} color={P.green} width={2.2} />
            <text x={K(0.27)} y={E(1.12) - 12} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS}>phonon: momentum</text>
          </g>
          <circle cx={ex} cy={ey} r="7" fill={P.blue} opacity={appear(t, 0.15)} />
          <circle cx={K(0)} cy={E(0)} r="7" fill="none" stroke={P.red} strokeWidth="2" opacity={appear(t, 0.2)} />
          <text x={LX + LW / 2} y={PY + PH - 22} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.7)}>weak absorption near the gap, slow light emission</text>

          {panel(RX, RW, "How deep each colour goes", P.amber, appear(t, 0, 4) * 0.9)}
          <g opacity={appear(t, 0.1)}>
            <rect x={RX + 110} y={dTop} width={240} height={D(180) - dTop} fill={P.red + "14"} />
            <line x1={RX + 110} y1={dTop} x2={RX + 350} y2={dTop} stroke={P.blue} strokeWidth="3" />
            {[0.1, 1, 10, 100, 1000].map(d => (
              <g key={d}>
                <line x1={RX + 100} y1={D(d)} x2={RX + 108} y2={D(d)} stroke={P.muted} />
                <text x={RX + 94} y={D(d) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{d < 1 ? "0.1 μm" : d < 1000 ? `${d} μm` : "1 mm"}</text>
              </g>
            ))}
            <line x1={RX + 110} y1={D(180)} x2={RX + 350} y2={D(180)} stroke={P.muted} strokeDasharray="4 4" />
            <text x={RX + 114} y={D(180) + 22} fill={P.muted} fontSize="13.5" fontFamily={SANS}>back of a 180 μm wafer</text>
          </g>
          {cols.map((c, i) => {
            const p = clamp01((t - 0.2 - i * 0.15) * 2.5), y = dTop - 30 + p * (D(c.d) - dTop + 30);
            return (
              <g key={i} opacity={appear(t, 0.18 + i * 0.15)}>
                <text x={c.x} y={dTop - 38} textAnchor="middle" fill={c.c} fontSize="13.5" fontFamily={SANS}>{c.l}</text>
                <line x1={c.x} y1={dTop - 30} x2={c.x} y2={y} stroke={c.c} strokeWidth="2.4" strokeDasharray="7 5" strokeDashoffset={-sec * 30} />
                <circle cx={c.x} cy={y} r="6" fill={c.c} />
                {p >= 1 && <text x={c.x} y={y + 24} textAnchor="middle" fill={c.c} fontSize="13.5" fontWeight="500" fontFamily={SANS}>{c.lab}</text>}
              </g>
            );
          })}
        </Frame>
      );
    }

    // ── 4. JUNCTION ──────────────────────────────────────────────────────
    case "junction": {
      const eq = [
        { text: "Base: p-type, N_A = 10¹⁶ cm⁻³", color: P.red, delay: 0.04 },
        { text: "Emitter: n⁺, N_D = 10¹⁹ cm⁻³", color: P.blue, delay: 0.09 },
        { text: "" },
        { text: "V_bi = (kT/q) ln(N_A N_D / n_i²)", color: P.amber, delay: 0.18 },
        { text: "     = 0.89 V", color: P.amber, delay: 0.23 },
        { text: "" },
        { text: "depletion width: 0.34 μm", color: P.green, delay: 0.32 },
        { text: "peak field: 53 kV/cm", color: P.green, delay: 0.37 },
        { text: "" },
        { text: "electrons roll down to n", color: P.blue, delay: 0.48 },
        { text: "holes float up to p", color: P.pink, delay: 0.53 },
      ];
      const bx0 = RX + 30, bx1 = RX + RW - 30, mid = (bx0 + bx1) / 2;
      const ec = x => PY + 150 + 130 * (1 + Math.tanh((x - mid) / 28)) / 2;
      const gapPx = 150;
      const xs = Array.from({ length: 81 }, (_, i) => bx0 + ((bx1 - bx0) * i) / 80);
      const pe = clamp01((t - 0.3) * 1.8), ph_ = clamp01((t - 0.45) * 1.8);
      const exx = mid - 70 + pe * 150, hxx = mid + 70 - ph_ * 150;
      return (
        <Frame t={t} title="The p–n junction sorts electrons from holes">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 40)}
          {panel(RX, RW, "Bands across the junction", P.green, appear(t, 0, 4) * 0.9)}
          <g opacity={appear(t, 0.08)}>
            <rect x={mid - 55} y={PY + 60} width={110} height={330} fill={P.green + "14"} />
            <text x={mid} y={PY + 76} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS}>depletion region</text>
            <path d={pathOf(xs.map(x => [x, ec(x)]))} fill="none" stroke={P.blue} strokeWidth="2.6" />
            <path d={pathOf(xs.map(x => [x, ec(x) + gapPx]))} fill="none" stroke={P.red} strokeWidth="2.6" />
            <line x1={bx0} y1={PY + 290} x2={bx1} y2={PY + 290} stroke={P.amber} strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={bx1} y={PY + 310} textAnchor="end" fill={P.amber} fontSize="13.5" fontFamily={SANS}>Fermi level</text>
            <text x={bx0 + 4} y={ec(bx0) - 10} fill={P.blue} fontSize="13.5" fontFamily={SANS}>conduction band</text>
            <text x={bx0 + 4} y={ec(bx0) + gapPx + 32} fill={P.red} fontSize="13.5" fontFamily={SANS}>valence band</text>
            <text x={bx0 + 50} y={PY + PH - 16} textAnchor="middle" fill={P.red} fontSize="13.5" fontFamily={SANS}>p side</text>
            <text x={bx1 - 50} y={PY + PH - 16} textAnchor="middle" fill={P.blue} fontSize="13.5" fontFamily={SANS}>n side</text>
          </g>
          <g opacity={appear(t, 0.3)}>
            <circle cx={exx} cy={ec(exx) - 10} r="8" fill={P.blue} />
          </g>
          <g opacity={appear(t, 0.45)}>
            <circle cx={hxx} cy={ec(hxx) + gapPx + 8} r="8" fill="none" stroke={P.pink} strokeWidth="2.4" />
          </g>
        </Frame>
      );
    }

    // ── 5. COLLECTION ────────────────────────────────────────────────────
    case "collect": {
      const cx0 = 110, cx1 = 470, yN = 168, yB = 186, yR = 360;
      const fingers = [170, 290, 410];
      const pairs = [{ x: 210, y: 250, f: 170, d: 0.1 }, { x: 330, y: 300, f: 290, d: 0.3 }, { x: 380, y: 220, f: 410, d: 0.5 }];
      return (
        <Frame t={t} title="Electrons leave through the front, holes through the back">
          {panel(LX, W - 24, null, P.blue, appear(t, 0, 4) * 0.9)}
          <g opacity={appear(t, 0.05)}>
            <rect x={cx0} y={yN - 10} width={cx1 - cx0} height={8} fill={P.blue + "80"} />
            <rect x={cx0} y={yN - 2} width={cx1 - cx0} height={yB - yN + 2} fill={P.green + "55"} />
            <rect x={cx0} y={yB} width={cx1 - cx0} height={yR - yB} fill={P.red + "24"} />
            <rect x={cx0} y={yR} width={cx1 - cx0} height={16} fill={P.amber + "70"} />
            {fingers.map(f => <rect key={f} x={f - 9} y={yN - 30} width={18} height={22} rx="4" fill={P.muted} />)}
            <text x={cx1 + 14} y={yN - 2} fill={P.blue} fontSize="13.5" fontFamily={SANS}>SiNₓ</text>
            <text x={cx1 + 14} y={yB - 2} fill={P.green} fontSize="13.5" fontFamily={SANS}>n⁺ emitter</text>
            <text x={cx1 + 14} y={(yB + yR) / 2 + 5} fill={P.red} fontSize="13.5" fontFamily={SANS}>p-type wafer</text>
            <text x={cx1 + 14} y={yR + 13} fill={P.amber} fontSize="13.5" fontFamily={SANS}>aluminium</text>
          </g>
          {pairs.map((p, i) => {
            const s = clamp01((t - p.d) * 2.2);
            const up = Math.min(1, s * 1.6), side = clamp01(s * 1.6 - 1) / 0.6;
            const ex = up < 1 ? p.x : p.x + (p.f - p.x) * Math.min(1, side), ey = up < 1 ? p.y + (yN + 6 - p.y) * up : yN + 6;
            const hy = p.y + (yR - 8 - p.y) * s;
            return (
              <g key={i} opacity={appear(t, p.d)}>
                <path d={`M ${p.x - 16} ${yN - 64} q 5 7 0 14 q -5 7 0 14 q 5 7 0 14`} fill="none" stroke={P.amber} strokeWidth="2" opacity={1 - s} />
                <circle cx={ex} cy={ey} r="7" fill={P.blue} />
                <circle cx={p.x} cy={hy} r="7" fill="none" stroke={P.pink} strokeWidth="2.2" />
              </g>
            );
          })}
          <g opacity={appear(t, 0.55)}>
            <path d={`M 290 ${yN - 30} L 290 110 L 640 110 L 640 200`} fill="none" stroke={P.muted} strokeWidth="2" />
            <path d={`M 640 280 L 640 ${yR + 40} L 290 ${yR + 40} L 290 ${yR + 16}`} fill="none" stroke={P.muted} strokeWidth="2" />
            <rect x={612} y={200} width={56} height={80} rx="6" fill={P.surface} stroke={P.amber} strokeWidth="2" />
            <text x={640} y={245} textAnchor="middle" fill={P.amber} fontSize="14" fontFamily={SANS}>load</text>
            <path d={`M 300 110 L 630 110`} fill="none" stroke={P.green} strokeWidth="3" strokeDasharray="10 12" strokeDashoffset={sec * 40} />
            <text x={465} y={98} textAnchor="middle" fill={P.green} fontSize="13.5" fontFamily={SANS}>electrons flow out through the load</text>
          </g>
          <g opacity={appear(t, 0.2)}>
            <circle cx={110} cy={448} r="7" fill={P.blue} /><text x={124} y={453} fill={P.ink} fontSize="13.5" fontFamily={SANS}>electron: up to the emitter, along it to a finger</text>
            <circle cx={110} cy={476} r="7" fill="none" stroke={P.pink} strokeWidth="2.2" /><text x={124} y={481} fill={P.ink} fontSize="13.5" fontFamily={SANS}>hole: down to the aluminium rear contact</text>
          </g>
        </Frame>
      );
    }

    // ── 6. RECOMBINATION ─────────────────────────────────────────────────
    case "recomb": {
      const boxes = [
        { title: "Radiative", tau: "5.6 ms", c: P.amber, note: "emits a photon" },
        { title: "Auger", tau: "5.2 ms", c: P.purple, note: "a third carrier takes the energy" },
        { title: "Defect (SRH)", tau: "1.4 ms", c: P.red, note: "two hops through a level in the gap" },
        { title: "Surface", tau: "0.90 ms", c: P.green, note: "broken bonds at the wafer surface" },
      ];
      const bw = 356, bh = 148;
      return (
        <Frame t={t} title="Four ways to lose a carrier">
          {boxes.map((b, i) => {
            const x = 16 + (i % 2) * (bw + 16), y = PY + (i < 2 ? 0 : bh + 14);
            const yc = y + 56, yv = y + 116, mx = x + bw / 2 - 40;
            const s = clamp01((t - 0.1 - i * 0.12) * 2.4);
            return (
              <g key={i} opacity={appear(t, 0.05 + i * 0.12)}>
                <rect x={x} y={y} width={bw} height={bh} rx="7" fill={P.surface} stroke={P.border} />
                <text x={x + 18} y={y + 26} fill={b.c} fontSize="14.5" fontWeight="500" fontFamily={SANS}>{b.title}</text>
                <text x={x + bw - 18} y={y + 26} textAnchor="end" fill={P.ink} fontSize="14" fontFamily={MONO}>τ ≈ {b.tau}</text>
                <line x1={x + 18} y1={yc} x2={i === 3 ? x + bw - 70 : x + bw - 120} y2={yc} stroke={P.blue} strokeWidth="2" />
                <line x1={x + 18} y1={yv} x2={i === 3 ? x + bw - 70 : x + bw - 120} y2={yv} stroke={P.red} strokeWidth="2" />
                {i === 0 && <>
                  <circle cx={mx} cy={yc - 8} r="6" fill={P.blue} opacity={1 - s} />
                  <Arrow x1={mx} y1={yc + 4} x2={mx} y2={yv - 6} color={P.blue} width={1.8} />
                  <path d={`M ${mx + 14} ${(yc + yv) / 2} q 7 -5 14 0 q 7 5 14 0 q 7 -5 14 0`} fill="none" stroke={P.amber} strokeWidth="2" opacity={s} />
                </>}
                {i === 1 && <>
                  <Arrow x1={mx} y1={yc + 4} x2={mx} y2={yv - 6} color={P.blue} width={1.8} />
                  <circle cx={mx + 34} cy={yc - 8 - s * 18} r="6" fill={P.blue} />
                  <Arrow x1={mx + 34} y1={yc - 4} x2={mx + 34} y2={yc - 22} color={P.purple} width={1.6} />
                </>}
                {i === 2 && <>
                  <line x1={mx - 14} y1={(yc + yv) / 2} x2={mx + 14} y2={(yc + yv) / 2} stroke={P.red} strokeWidth="3" />
                  <Arrow x1={mx - 6} y1={yc + 4} x2={mx - 6} y2={(yc + yv) / 2 - 4} color={P.blue} width={1.8} />
                  <Arrow x1={mx + 6} y1={(yc + yv) / 2 + 4} x2={mx + 6} y2={yv - 6} color={P.blue} width={1.8} />
                </>}
                {i === 3 && <>
                  <line x1={x + bw - 70} y1={yc - 14} x2={x + bw - 70} y2={yv + 10} stroke={P.green} strokeWidth="3" />
                  {[0.2, 0.4, 0.6, 0.8].map(f => <line key={f} x1={x + bw - 82} y1={yc + f * (yv - yc)} x2={x + bw - 70} y2={yc + f * (yv - yc)} stroke={P.green} strokeWidth="2" />)}
                  <circle cx={x + 80 + s * (bw - 180)} cy={yc - 8} r="6" fill={P.blue} />
                </>}
                <text x={x + 18} y={y + bh - 10} fill={P.muted} fontSize="13.5" fontFamily={SANS}>{b.note}</text>
              </g>
            );
          })}
          <g opacity={appear(t, 0.65, 4)}>
            <rect x={W / 2 - 300} y={PY + 2 * bh + 26} width={600} height={88} rx="8" fill={P.ok + "10"} stroke={P.ok + "50"} strokeWidth="1.5" />
            <text x={W / 2} y={PY + 2 * bh + 54} textAnchor="middle" fill={P.ok} fontSize="15" fontWeight="500" fontFamily={SANS}>{sv("Together: τ_eff = 0.45 ms, diffusion length 1.3 mm")}</text>
            <text x={W / 2} y={PY + 2 * bh + 80} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{sv("p-type wafer 10¹⁶ cm⁻³, 180 μm, one sun · implied V_oc = 0.717 V")}</text>
            <text x={W / 2} y={PY + 2 * bh + 102} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>the rates add, so the fastest path decides</text>
          </g>
        </Frame>
      );
    }

    // ── 7. PASSIVATION ───────────────────────────────────────────────────
    case "passiv": {
      const n = 6, sx = 52, x0 = LX + (LW - (n - 1) * sx) / 2, ys = PY + 230;
      const cap = clamp01((t - 0.25) * 2.2), film = appear(t, 0.55);
      const rows = [
        { k: "S, cm/s", a: "10⁴", b: "13", c: P.green },
        { k: "τ_eff", a: "1.8 μs", b: "0.40 ms", c: P.blue },
        { k: "implied V_oc", a: "0.56 V", b: "0.71 V", c: P.amber },
      ];
      return (
        <Frame t={t} title="Passivation: healing the surface">
          {panel(LX, LW, "The wafer surface", P.green, appear(t, 0, 4) * 0.9)}
          <g opacity={film}>
            <rect x={LX + 20} y={PY + 70} width={LW - 40} height={70} fill={P.purple + "26"} stroke={P.purple} />
            <text x={LX + LW / 2} y={PY + 94} textAnchor="middle" fill={P.purple} fontSize="13.5" fontFamily={SANS}>Al₂O₃: fixed negative charge</text>
            {Array.from({ length: 7 }, (_, i) => LX + 50 + i * 44).map((x, i) => <text key={i} x={x} y={PY + 126} textAnchor="middle" fill={P.purple} fontSize="16" fontFamily={SANS}>−</text>)}
          </g>
          {Array.from({ length: n }, (_, i) => x0 + i * sx).map((x, i) => (
            <g key={i}>
              <line x1={x} y1={ys} x2={x} y2={ys + 70} stroke={P.dim} strokeWidth="1.5" />
              {i < n - 1 && <line x1={x} y1={ys} x2={x + sx} y2={ys} stroke={P.dim} strokeWidth="1.5" />}
              {i < n - 1 && <line x1={x} y1={ys + 70} x2={x + sx} y2={ys + 70} stroke={P.dim} strokeWidth="1.5" />}
              <line x1={x} y1={ys} x2={x} y2={ys - 30} stroke={cap > i / n ? P.green : P.red} strokeWidth="1.8" />
              {cap > i / n
                ? <><circle cx={x} cy={ys - 38} r="8" fill={P.green + "40"} stroke={P.green} strokeWidth="1.5" /><text x={x} y={ys - 34} textAnchor="middle" fill={P.green} fontSize="11" fontFamily={SANS}>H</text></>
                : <circle cx={x} cy={ys - 32} r="4.5" fill={P.red} />}
              <circle cx={x} cy={ys} r="13" fill={P.surface} stroke={P.muted} strokeWidth="1.6" />
              <text x={x} y={ys + 4} textAnchor="middle" fill={P.ink} fontSize="11" fontFamily={SANS}>Si</text>
              <circle cx={x} cy={ys + 70} r="13" fill={P.surface} stroke={P.muted} strokeWidth="1.6" />
              <text x={x} y={ys + 74} textAnchor="middle" fill={P.ink} fontSize="11" fontFamily={SANS}>Si</text>
            </g>
          ))}
          <text x={LX + LW / 2} y={PY + PH - 22} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS}>{cap < 1 ? "hydrogen ties off the broken bonds" : "bonds completed, electrons pushed away"}</text>

          {panel(RX, RW, "What it buys", P.amber, appear(t, 0, 4) * 0.9)}
          <text x={RX + 150} y={PY + 70} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.1)}>bare</text>
          <text x={RX + 285} y={PY + 70} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.1)}>with Al₂O₃</text>
          {rows.map((r, i) => (
            <g key={i} opacity={appear(t, 0.15 + i * 0.12)}>
              <text x={RX + 24} y={PY + 116 + i * 70} fill={r.c} fontSize="14" fontFamily={MONO}>{sv(r.k)}</text>
              <text x={RX + 150} y={PY + 140 + i * 70} textAnchor="middle" fill={P.red} fontSize="16" fontFamily={MONO}>{r.a}</text>
              <text x={RX + 210} y={PY + 140 + i * 70} textAnchor="middle" fill={P.muted} fontSize="16" fontFamily={SANS} opacity={appear(t, 0.5)}>→</text>
              <text x={RX + 285} y={PY + 140 + i * 70} textAnchor="middle" fill={P.green} fontSize="16" fontWeight="500" fontFamily={MONO} opacity={appear(t, 0.55)}>{r.b}</text>
            </g>
          ))}
          <text x={RX + RW / 2} y={PY + 360} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.7)}>180 μm wafer, bulk lifetime 1 ms</text>
          <text x={RX + RW / 2} y={PY + 384} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.7)}>13 cm/s: Al₂O₃ on p-type (Hoex 2006)</text>
        </Frame>
      );
    }

    // ── 8. J–V CURVE ─────────────────────────────────────────────────────
    case "jv": {
      const eq = [
        { text: "J = J_sc − J_0 [e^{qV/kT} − 1]", color: P.blue, delay: 0.04 },
        { text: "" },
        { text: "J_sc = 40.0 mA/cm²", color: P.ink, delay: 0.12 },
        { text: "J_0  = 10⁻¹³ A/cm²", color: P.ink, delay: 0.16 },
        { text: "R_s  = 0.5 Ω cm²", color: P.ink, delay: 0.2 },
        { text: "" },
        { text: `V_oc = ${(JV.voc * 1000).toFixed(0)} mV`, color: P.amber, delay: 0.4 },
        { text: `FF   = ${(100 * JV.ff).toFixed(1)}%`, color: P.purple, delay: 0.46 },
        { text: "" },
        { text: "η = V_oc J_sc FF / P_sun", color: P.green, delay: 0.6 },
        { text: `  = ${(JV.pmax * 1000).toFixed(1)}%`, color: P.green, delay: 0.66 },
      ];
      const px0 = RX + 54, px1 = RX + RW - 20, py0 = PY + 56, py1 = PY + 340;
      const X = v => px0 + (v / 0.75) * (px1 - px0), Y = j => py1 - (j / 0.045) * (py1 - py0);
      const upto = JV.voc * clamp01((t - 0.1) * 1.8);
      const pts = JV.pts.filter(([v]) => v <= upto + 1e-9);
      return (
        <Frame t={t} title="The J–V curve and the maximum power point">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 40)}
          {panel(RX, RW, "Current and power", P.blue, appear(t, 0, 4) * 0.9)}
          <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} strokeWidth="1" />
          <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} strokeWidth="1" />
          {[0, 0.2, 0.4, 0.6].map(v => <text key={v} x={X(v)} y={py1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v.toFixed(1)}</text>)}
          {[0, 20, 40].map(j => <text key={j} x={px0 - 8} y={Y(j / 1000) + 5} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{j}</text>)}
          <text x={(px0 + px1) / 2} y={py1 + 42} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>voltage (V)</text>
          <g opacity={appear(t, 0.55)}>
            <rect x={px0} y={Y(JV.jmp)} width={X(JV.vmp) - px0} height={py1 - Y(JV.jmp)} fill={P.amber + "22"} stroke={P.amber} strokeDasharray="4 4" />
            <text x={(px0 + X(JV.vmp)) / 2} y={(Y(JV.jmp) + py1) / 2 + 5} textAnchor="middle" fill={P.amber} fontSize="13.5" fontFamily={SANS}>{sv(`P_max = ${(JV.pmax * 1000).toFixed(1)} mW/cm²`)}</text>
          </g>
          {pts.length > 1 && <path d={pathOf(pts.map(([v, j]) => [X(v), Y(Math.max(0, j))]))} fill="none" stroke={P.blue} strokeWidth="2.8" />}
          <text x={px0 + 8} y={Y(JV.pts[0][1]) - 10} fill={P.blue} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.15)}>mA/cm²</text>
          <circle cx={X(JV.vmp)} cy={Y(JV.jmp)} r="6" fill={P.amber} opacity={appear(t, 0.55)} />
        </Frame>
      );
    }

    // ── 9. SUMMARY ───────────────────────────────────────────────────────
    case "summary": {
      const cards = [
        { title: "Indirect gap, 1.12 eV", body: ["weak absorption near the", "gap, long carrier lifetime"], color: P.blue },
        { title: "Light trapping", body: ["texture and a rear mirror", "lengthen the light path"], color: P.amber },
        { title: "p–n junction", body: ["a built-in field sends", "electrons and holes apart"], color: P.green },
        { title: "Lifetime", body: ["radiative, Auger, defects", "and surfaces all add up"], color: P.red },
        { title: "Passivation", body: ["heals the surface and", "raises the voltage"], color: P.purple },
        { title: "J–V curve", body: ["η = V_oc · J_sc · FF", "divided by the sunlight"], color: P.pink },
      ];
      const cw = 224, ch = 112, gx = 22, x0 = W / 2 - (3 * cw + 2 * gx) / 2;
      return (
        <Frame t={t} title="A silicon solar cell in six lines">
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
            <text x={W / 2} y={PY + 322} textAnchor="middle" fill={P.ok} fontSize="15" fontWeight="500" fontFamily={SANS}>Limit for silicon 29.4%, best cells near 27%</text>
            <text x={W / 2} y={PY + 348} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>the remaining gap is reflection, shading, contacts and resistance</text>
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
