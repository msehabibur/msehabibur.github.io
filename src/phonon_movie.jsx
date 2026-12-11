import { useState, useEffect, useRef, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// PHONON MOVIE — lattice vibrations from the chain of atoms to heat transport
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
  { id: "title",      label: "Phonons",              duration: 4500 },
  { id: "springs",    label: "Atoms on Springs",     duration: 8500 },
  { id: "dispersion", label: "Dispersion",           duration: 8500 },
  { id: "modes",      label: "Acoustic & Optical",   duration: 8000 },
  { id: "dos",        label: "Density of States",    duration: 8000 },
  { id: "heat",       label: "Heat Capacity",        duration: 9000 },
  { id: "scatter",    label: "Scattering",           duration: 8500 },
  { id: "kappa",      label: "Thermal Conductivity", duration: 9000 },
  { id: "summary",    label: "Summary",              duration: 6000 },
];

const ease    = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
const clamp01 = t => Math.max(0, Math.min(1, t));
const appear  = (t, start, speed = 5) => ease(clamp01((t - start) * speed));
const SANS = "'Inter',sans-serif";
const MONO = "'Fira Code','Consolas',monospace";
const pathOf = pts => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

// two-atom chain: frequencies (arbitrary units) of the acoustic and optical branch, q in units of π/a
const M1 = 1, M2 = 2.2;
function branches(q) {
  const s = 1 / M1 + 1 / M2;
  const root = Math.sqrt(Math.max(0, s * s - (4 * Math.sin((q * Math.PI) / 2) ** 2) / (M1 * M2)));
  return { ac: Math.sqrt(s - root), op: Math.sqrt(s + root) };
}
const OP0 = branches(0).op;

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

export default function PhononMovieModule() {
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
      <text key={i} x={x} y={y0 + i * dy} fill={ln.color} fontSize="13.5" fontFamily={MONO} opacity={appear(t, ln.delay)}>{ln.text}</text>
    ) : null);

    switch (scene.id) {

    // ── 1. TITLE ─────────────────────────────────────────────────────────
    case "title": {
      const N = 19, sp = 36, x0 = W / 2 - ((N - 1) * sp) / 2;
      const chain = Array.from({ length: N }, (_, n) => ({ x: x0 + n * sp, y: 262 - 26 * Math.sin((2 * Math.PI * n) / 9 - sec * 2.6) }));
      return (
        <Frame t={t}>
          <text x={W / 2} y={112} textAnchor="middle" fill={P.ink} fontSize="28" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0, 3)}>Phonons</text>
          <rect x={W / 2 - appear(t, 0.1, 3) * 150} y={126} width={appear(t, 0.1, 3) * 300} height={3} rx="1.5" fill={P.blue} opacity={0.85} />
          <text x={W / 2} y={158} textAnchor="middle" fill={P.muted} fontSize="15" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>Vibrations of the crystal lattice, one quantum at a time</text>
          <text x={W / 2} y={184} textAnchor="middle" fill={P.purple} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.25, 3)}>Dispersion · Density of states · Heat capacity · Thermal conductivity</text>
          <g opacity={appear(t, 0.15, 3)}>
            {chain.slice(0, -1).map((a, n) => <line key={`s${n}`} x1={a.x} y1={a.y} x2={chain[n + 1].x} y2={chain[n + 1].y} stroke={P.dim} strokeWidth="1.5" />)}
            {chain.map((a, n) => <circle key={n} cx={a.x} cy={a.y} r={9} fill={P.blue + "40"} stroke={P.blue} strokeWidth="2" />)}
          </g>
          <g opacity={appear(t, 0.6, 4)}>
            <rect x={W / 2 - 220} y={346} width={440} height={86} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1.5" />
            <rect x={W / 2 - 220} y={346} width={440} height={3} rx="1.5" fill={P.green} />
            <text x={W / 2} y={372} textAnchor="middle" fill={P.muted} fontSize="13.5" fontWeight="500" fontFamily={SANS}>Energy of one vibration mode</text>
            <text x={W / 2} y={399} textAnchor="middle" fill={P.green} fontSize="18" fontWeight="500" fontFamily={MONO}>E = (n + ½) ħω</text>
            <text x={W / 2} y={421} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>each step of ħω is one phonon</text>
          </g>
          <text x={W / 2} y={470} textAnchor="middle" fill={P.muted} fontSize="14" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>Habibur Rahman · Lawrence Berkeley National Laboratory</text>
          <text x={W / 2} y={492} textAnchor="middle" fill={P.dim} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.5, 3)}>mhrahman@lbl.gov</text>
        </Frame>
      );
    }

    // ── 2. ATOMS ON SPRINGS ──────────────────────────────────────────────
    case "springs": {
      const eq = [
        { text: "Every atom: mass m", color: P.blue, delay: 0.04 },
        { text: "Every bond: spring constant K", color: P.blue, delay: 0.09 },
        { text: "" },
        { text: "Newton's law for atom n:", color: P.amber, delay: 0.17 },
        { text: "m ü(n) = K [u(n+1) + u(n−1) − 2u(n)]", color: P.ink, delay: 0.22 },
        { text: "" },
        { text: "Try a wave:", color: P.purple, delay: 0.32 },
        { text: "u(n) = A cos(k n a − ωt)", color: P.ink, delay: 0.37 },
        { text: "" },
        { text: "Dispersion relation:", color: P.green, delay: 0.47 },
        { text: "ω(k) = 2 √(K/m) |sin(ka/2)|", color: P.green, delay: 0.52 },
        { text: "" },
        { text: "Long waves:  ω = v k  (sound)", color: P.pink, delay: 0.64 },
        { text: "Shortest wave:  λ = 2a", color: P.pink, delay: 0.70 },
      ];
      const N = 11, sp = 30, x0 = RX + RW / 2 - ((N - 1) * sp) / 2;
      const k = (2 * Math.PI) / 8, ph = sec * 3;
      const lon = Array.from({ length: N }, (_, n) => x0 + n * sp + 8 * Math.cos(k * n - ph));
      const tra = Array.from({ length: N }, (_, n) => 330 - 22 * Math.cos(k * n - ph));
      return (
        <Frame t={t} title="A crystal is a set of masses joined by springs">
          {panel(LX, LW, null, P.blue, appear(t, 0, 4) * 0.9)}
          {lines(eq, LX + 18, PY + 40)}
          {panel(RX, RW, null, P.blue, appear(t, 0, 4) * 0.9)}
          <g opacity={appear(t, 0.1)}>
            <text x={RX + RW / 2} y={PY + 40} textAnchor="middle" fill={P.blue} fontSize="14.5" fontWeight="500" fontFamily={SANS}>Longitudinal wave</text>
            {lon.slice(0, -1).map((x, n) => <line key={`a${n}`} x1={x} y1={176} x2={lon[n + 1]} y2={176} stroke={P.dim} strokeWidth="1.5" />)}
            {lon.map((x, n) => <circle key={n} cx={x} cy={176} r={8} fill={P.blue + "40"} stroke={P.blue} strokeWidth="2" />)}
            <text x={RX + RW / 2} y={214} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>atoms move along the wave</text>
          </g>
          <g opacity={appear(t, 0.3)}>
            <text x={RX + RW / 2} y={266} textAnchor="middle" fill={P.purple} fontSize="14.5" fontWeight="500" fontFamily={SANS}>Transverse wave</text>
            {tra.slice(0, -1).map((y, n) => <line key={`b${n}`} x1={x0 + n * sp} y1={y} x2={x0 + (n + 1) * sp} y2={tra[n + 1]} stroke={P.dim} strokeWidth="1.5" />)}
            {tra.map((y, n) => <circle key={n} cx={x0 + n * sp} cy={y} r={8} fill={P.purple + "40"} stroke={P.purple} strokeWidth="2" />)}
            <text x={RX + RW / 2} y={388} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>atoms move across the wave</text>
          </g>
          <g opacity={appear(t, 0.75)}>
            <rect x={RX + 24} y={420} width={RW - 48} height={64} rx="8" fill={P.green + "12"} stroke={P.green + "60"} strokeWidth="1.5" />
            <text x={RX + RW / 2} y={446} textAnchor="middle" fill={P.green} fontSize="14" fontWeight="500" fontFamily={SANS}>Stiff bonds and light atoms</text>
            <text x={RX + RW / 2} y={468} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>give high vibration frequencies</text>
          </g>
        </Frame>
      );
    }

    // ── 3. DISPERSION ────────────────────────────────────────────────────
    case "dispersion": {
      const plot = (x, w, title, color, start, curves, note) => {
        const px0 = x + 44, px1 = x + w - 24, py0 = PY + 56, py1 = PY + 330;
        const X = q => px0 + ((q + 1) / 2) * (px1 - px0), Y = v => py1 - (v / (OP0 * 1.1)) * (py1 - py0);
        const upto = clamp01((t - start) * 3.2);
        const qs = Array.from({ length: 121 }, (_, i) => -1 + i / 60).filter(q => (q + 1) / 2 <= upto);
        return (
          <g opacity={appear(t, start - 0.05)}>
            {panel(x, w, title, color)}
            <line x1={px0} y1={py0} x2={px0} y2={py1} stroke={P.muted} strokeWidth="1" />
            <line x1={px0} y1={py1} x2={px1} y2={py1} stroke={P.muted} strokeWidth="1" />
            <text x={px0 - 22} y={(py0 + py1) / 2} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} transform={`rotate(-90, ${px0 - 22}, ${(py0 + py1) / 2})`}>frequency</text>
            {[[-1, "−π/a"], [0, "0"], [1, "π/a"]].map(([q, lab]) => <text key={lab} x={X(q)} y={py1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{lab}</text>)}
            <text x={(px0 + px1) / 2} y={py1 + 42} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>wavevector k</text>
            {curves.map((c, i) => qs.length > 1 && <path key={i} d={pathOf(qs.map(q => [X(q), Y(c.f(q))]))} fill="none" stroke={c.color} strokeWidth="2.6" />)}
            {curves.map((c, i) => <text key={`l${i}`} x={(px0 + px1) / 2} y={Y(c.at) + c.dy} textAnchor="middle" fill={c.color} fontSize="13.5" fontWeight="500" fontFamily={SANS} opacity={appear(t, start + 0.28)}>{c.label}</text>)}
            <text x={x + w / 2} y={PY + PH - 22} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, start + 0.3)}>{note}</text>
          </g>
        );
      };
      const mono = q => OP0 * 0.8 * Math.abs(Math.sin((q * Math.PI) / 2));
      return (
        <Frame t={t} title="Frequency against wavevector: the dispersion relation">
          {plot(LX, LW, "One atom in the cell", P.blue, 0.06, [{ f: mono, color: P.blue, label: "acoustic branch", at: OP0 * 0.8, dy: -12 }], "one branch, starting from zero")}
          {plot(RX, RW, "Two atoms in the cell", P.pink, 0.46, [
            { f: q => branches(q).ac, color: P.blue, label: "acoustic branch", at: branches(1).ac * 0.74, dy: 4 },
            { f: q => branches(q).op, color: P.pink, label: "optical branch", at: OP0, dy: -12 }
          ], "a second branch, and a gap between them")}
        </Frame>
      );
    }

    // ── 4. ACOUSTIC AND OPTICAL MODES ────────────────────────────────────
    case "modes": {
      const row = (y, title, color, start, opt, note) => {
        const cells = 9, cell = 68, x0 = W / 2 - (cells * cell) / 2 + 17;
        const q = 0.22, ph = sec * (opt ? 5 : 2.4);
        const pts = [];
        for (let n = 0; n < cells; n++) {
          pts.push({ x: x0 + n * cell + (opt ? 6 : 9) * Math.cos(q * Math.PI * n - ph), r: 9, c: P.blue });
          pts.push({ x: x0 + n * cell + cell / 2 + (opt ? -4.5 : 9) * Math.cos(q * Math.PI * (n + 0.5) - ph), r: 12, c: P.pink });
        }
        return (
          <g opacity={appear(t, start)}>
            <rect x={LX} y={y} width={W - 2 * LX} height={196} rx="7" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={W / 2} y={y + 30} textAnchor="middle" fill={color} fontSize="15" fontWeight="500" fontFamily={SANS}>{title}</text>
            {pts.slice(0, -1).map((p, n) => <line key={`s${n}`} x1={p.x} y1={y + 92} x2={pts[n + 1].x} y2={y + 92} stroke={P.dim} strokeWidth="1.5" />)}
            {pts.map((p, n) => <circle key={n} cx={p.x} cy={y + 92} r={p.r} fill={p.c + "40"} stroke={p.c} strokeWidth="2" />)}
            <text x={W / 2} y={y + 150} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS}>{note[0]}</text>
            <text x={W / 2} y={y + 172} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{note[1]}</text>
          </g>
        );
      };
      return (
        <Frame t={t} title="Two ways for two atoms to move">
          {row(PY, "Acoustic mode", P.blue, 0.05, false, ["neighbouring atoms move together", "at long wavelength this is ordinary sound, and the frequency goes to zero"])}
          {row(PY + 212, "Optical mode", P.pink, 0.4, true, ["neighbouring atoms move against each other", "the frequency stays high even at long wavelength"])}
        </Frame>
      );
    }

    // ── 5. DENSITY OF STATES ─────────────────────────────────────────────
    case "dos": {
      const py0 = PY + 56, py1 = PY + 340, top = OP0 * 1.08;
      const Y = v => py1 - (v / top) * (py1 - py0);
      const dx0 = LX + 46, dx1 = LX + LW - 26, gx0 = RX + 30, gx1 = RX + RW - 30;
      const X = q => dx0 + q * (dx1 - dx0);
      const qs = Array.from({ length: 81 }, (_, i) => i / 80);
      const NB = 30, hist = new Array(NB).fill(0);
      for (let i = 0; i < 3000; i++) { const b = branches((i + 0.5) / 3000); hist[Math.min(NB - 1, Math.floor((b.ac / top) * NB))]++; hist[Math.min(NB - 1, Math.floor((b.op / top) * NB))]++; }
      const cap = Math.max(...hist), scan = clamp01((t - 0.12) / 0.62), bh = (py1 - py0) / NB;
      const scanY = py1 - scan * (py1 - py0);
      return (
        <Frame t={t} title="Counting the modes at each frequency">
          {panel(LX, LW, "Dispersion", P.blue, appear(t, 0.02))}
          {panel(RX, RW, "Density of states", P.amber, appear(t, 0.02))}
          <g opacity={appear(t, 0.05)}>
            <line x1={dx0} y1={py0} x2={dx0} y2={py1} stroke={P.muted} strokeWidth="1" />
            <line x1={dx0} y1={py1} x2={dx1} y2={py1} stroke={P.muted} strokeWidth="1" />
            <line x1={gx0} y1={py0} x2={gx0} y2={py1} stroke={P.muted} strokeWidth="1" />
            <line x1={gx0} y1={py1} x2={gx1} y2={py1} stroke={P.muted} strokeWidth="1" />
            <text x={dx0 - 22} y={(py0 + py1) / 2} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} transform={`rotate(-90, ${dx0 - 22}, ${(py0 + py1) / 2})`}>frequency</text>
            <text x={(dx0 + dx1) / 2} y={py1 + 24} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>wavevector, 0 to π/a</text>
            <text x={(gx0 + gx1) / 2} y={py1 + 24} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>number of modes</text>
            <path d={pathOf(qs.map(q => [X(q), Y(branches(q).ac)]))} fill="none" stroke={P.blue} strokeWidth="2.6" />
            <path d={pathOf(qs.map(q => [X(q), Y(branches(q).op)]))} fill="none" stroke={P.pink} strokeWidth="2.6" />
          </g>
          {hist.map((v, i) => {
            const yTop = py1 - (i + 1) * bh;
            if (v === 0 || yTop + bh < scanY) return null;
            return <rect key={i} x={gx0 + 1} y={yTop + 1} width={Math.min(1, v / cap) * (gx1 - gx0 - 6)} height={bh - 2} fill={(i + 0.5) / NB * top > branches(1).ac + 0.02 ? P.pink : P.blue} opacity={0.85} />;
          })}
          {scan > 0 && scan < 1 && <line x1={dx0} y1={scanY} x2={gx1} y2={scanY} stroke={P.amber} strokeWidth="1.5" strokeDasharray="5 4" />}
          <text x={LX + LW / 2} y={PY + PH - 22} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.3)}>every point on a curve is one mode</text>
          <text x={RX + RW / 2} y={PY + PH - 22} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.78)}>a flat branch gives a peak in the count</text>
        </Frame>
      );
    }

    // ── 6. HEAT CAPACITY ─────────────────────────────────────────────────
    case "heat": {
      const temp = 20 + 880 * clamp01((t - 0.1) / 0.75);
      const modes = [2, 5, 8, 12, 15.5];
      const nOf = nu => 1 / Math.expm1((4.13567 * nu) / (0.0861733 * temp));
      const bx0 = LX + 46, by1 = PY + 330, bw = 44, gap = 16, bhMax = 220;
      const debye = tt => {
        if (tt <= 0) return 0;
        const xm = 1 / tt, n = 120, h = xm / n, f = x => (x < 1e-6 ? x * x : (x ** 4 * Math.exp(x)) / Math.expm1(x) ** 2);
        let s = f(0) + f(xm); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h);
        return 3 * tt ** 3 * s * h / 3;
      };
      const cx0 = RX + 50, cx1 = RX + RW - 26, cy0 = PY + 70, cy1 = PY + 330;
      const CX = v => cx0 + (v / 900) * (cx1 - cx0), CY = v => cy1 - (v / 1.15) * (cy1 - cy0);
      const temps = Array.from({ length: 91 }, (_, i) => i * 10).filter(v => v <= temp);
      return (
        <Frame t={t} title="Warming a crystal fills its modes with phonons">
          {panel(LX, LW, "Phonons in five modes", P.amber, appear(t, 0.02))}
          {panel(RX, RW, "Heat capacity", P.green, appear(t, 0.02))}
          <g opacity={appear(t, 0.06)}>
            <text x={LX + LW / 2} y={PY + 54} textAnchor="middle" fill={P.ink} fontSize="15" fontWeight="500" fontFamily={MONO}>T = {temp.toFixed(0)} K</text>
            <line x1={bx0 - 10} y1={by1} x2={bx0 + 5 * (bw + gap)} y2={by1} stroke={P.muted} strokeWidth="1" />
            {modes.map((nu, i) => {
              const n = nOf(nu), h = Math.min(1, n / 4) * bhMax, x = bx0 + i * (bw + gap);
              return (
                <g key={i}>
                  <rect x={x} y={by1 - h} width={bw} height={h} rx="3" fill={(i < 2 ? P.blue : P.pink) + "50"} stroke={i < 2 ? P.blue : P.pink} strokeWidth="1.5" />
                  <text x={x + bw / 2} y={by1 - h - 8} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={MONO}>{n < 0.005 ? "0.00" : n.toFixed(2)}</text>
                  <text x={x + bw / 2} y={by1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{nu}</text>
                </g>
              );
            })}
            <text x={bx0 + 2.5 * (bw + gap) - gap / 2} y={by1 + 44} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>mode frequency (THz)</text>
          </g>
          <g opacity={appear(t, 0.06)}>
            <line x1={cx0} y1={cy0} x2={cx0} y2={cy1} stroke={P.muted} strokeWidth="1" />
            <line x1={cx0} y1={cy1} x2={cx1} y2={cy1} stroke={P.muted} strokeWidth="1" />
            <line x1={cx0} y1={CY(1)} x2={cx1} y2={CY(1)} stroke={P.dim} strokeWidth="1.2" strokeDasharray="4 4" />
            <text x={(cx0 + cx1) / 2} y={CY(1) - 9} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>classical limit, 3R</text>
            {[0, 300, 600, 900].map(v => <text key={v} x={CX(v)} y={cy1 + 20} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{v}</text>)}
            <text x={(cx0 + cx1) / 2} y={cy1 + 44} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>temperature (K)</text>
            <text x={cx0 - 26} y={(cy0 + cy1) / 2} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} transform={`rotate(-90, ${cx0 - 26}, ${(cy0 + cy1) / 2})`}>heat capacity</text>
            {temps.length > 1 && <path d={pathOf(temps.map(v => [CX(v), CY(debye(v / 640))]))} fill="none" stroke={P.green} strokeWidth="2.6" />}
            <circle cx={CX(temp)} cy={CY(debye(temp / 640))} r={6} fill={P.amber} />
          </g>
          <text x={LX + LW / 2} y={PY + PH - 22} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.5)}>high-frequency modes stay empty until it is hot</text>
          <text x={RX + RW / 2} y={PY + PH - 22} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.7)}>Debye model with the Debye temperature of silicon</text>
        </Frame>
      );
    }

    // ── 7. SCATTERING ────────────────────────────────────────────────────
    case "scatter": {
      const zone = (x, w, title, color, start, k1, k2, verdict) => {
        const cx = x + w / 2 - 34, cy = PY + 196, half = 96;
        const px = v => [cx + v[0] * half, cy - v[1] * half];
        const sum = [k1[0] + k2[0], k1[1] + k2[1]], umk = sum[0] > 1, k3 = umk ? [sum[0] - 2, sum[1]] : sum;
        const O = px([0, 0]), A = px(k1), S = px(sum), K3 = px(k3);
        return (
          <g opacity={appear(t, start)}>
            {panel(x, w, title, color)}
            <rect x={cx - half} y={cy - half} width={2 * half} height={2 * half} fill={P.blue + "10"} stroke={P.blue} strokeWidth="1.4" />
            <text x={cx} y={cy + half + 22} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>first Brillouin zone</text>
            <Arrow x1={O[0]} y1={O[1]} x2={A[0]} y2={A[1]} color={P.blue} opacity={appear(t, start + 0.08)} />
            <Arrow x1={A[0]} y1={A[1]} x2={S[0]} y2={S[1]} color={P.green} opacity={appear(t, start + 0.16)} />
            {umk && <Arrow x1={S[0]} y1={S[1]} x2={K3[0]} y2={K3[1]} color={P.red} width={1.8} dash="6 4" opacity={appear(t, start + 0.24)} />}
            <Arrow x1={O[0]} y1={O[1]} x2={K3[0]} y2={K3[1]} color={P.amber} width={3} opacity={appear(t, start + 0.3)} />
            <circle cx={O[0]} cy={O[1]} r={4} fill={P.ink} />
            <g opacity={appear(t, start + 0.36)}>
              <rect x={x + 30} y={PY + PH - 92} width={w - 60} height={68} rx="8" fill={color + "14"} stroke={color + "70"} strokeWidth="1.5" />
              <text x={x + w / 2} y={PY + PH - 64} textAnchor="middle" fill={color} fontSize="14" fontWeight="500" fontFamily={SANS}>{verdict[0]}</text>
              <text x={x + w / 2} y={PY + PH - 42} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{verdict[1]}</text>
            </g>
          </g>
        );
      };
      return (
        <Frame t={t} title="Two phonons merge into one: k₁ + k₂ = k₃ + G">
          {zone(LX, LW, "Normal process, G = 0", P.green, 0.05, [0.5, 0.2], [0.3, 0.3], ["the sum stays inside the zone", "heat keeps flowing forward"])}
          {zone(RX, RW, "Umklapp process, G ≠ 0", P.red, 0.45, [0.8, 0.2], [0.6, 0.3], ["the sum leaves the zone and is folded back", "the new phonon travels backward"])}
        </Frame>
      );
    }

    // ── 8. THERMAL CONDUCTIVITY ──────────────────────────────────────────
    case "kappa": {
      const rx0 = 150, rx1 = 610, ry = PY + 18, rh = 54;
      const dots = Array.from({ length: 14 }, (_, i) => {
        const speed = 0.10 + (i % 5) * 0.03, raw = (sec * speed + i * 0.137) % 1;
        const back = i % 4 === 3, u = back ? (raw < 0.55 ? raw : 1.1 - raw) : raw;
        return { x: rx0 + 12 + clamp01(u) * (rx1 - rx0 - 24), y: ry + 10 + ((i * 37) % (rh - 20)), back };
      });
      const kx0 = 150, kx1 = 610, ky0 = PY + 184, ky1 = PY + 350;
      const kap = x => 1 / (1 / (4000 * x ** 3) + x / 0.09);          // schematic: T³ rise, 1/T fall
      const xs = Array.from({ length: 101 }, (_, i) => 10 ** (-2 + i * 0.022));
      const KX = x => kx0 + ((Math.log10(x) + 2) / 2.2) * (kx1 - kx0);
      const KY = v => ky1 - ((Math.log10(v) + 2.6) / 2.4) * (ky1 - ky0);
      const upto = clamp01((t - 0.38) / 0.4);
      const shown = xs.filter((_, i) => i / 100 <= upto);
      const peakX = xs.reduce((m, x) => (kap(x) > kap(m) ? x : m), xs[0]);
      return (
        <Frame t={t} title="Phonons carry heat from hot to cold">
          <g opacity={appear(t, 0.04)}>
            <defs>
              <linearGradient id="pm-rod" x1="0" x2="1"><stop offset="0" stopColor={P.red} stopOpacity="0.45" /><stop offset="1" stopColor={P.blue} stopOpacity="0.45" /></linearGradient>
            </defs>
            <rect x={rx0} y={ry} width={rx1 - rx0} height={rh} rx="8" fill="url(#pm-rod)" stroke={P.border} strokeWidth="1.5" />
            <text x={rx0 - 14} y={ry + rh / 2 + 5} textAnchor="end" fill={P.red} fontSize="14" fontWeight="500" fontFamily={SANS}>hot</text>
            <text x={rx1 + 14} y={ry + rh / 2 + 5} fill={P.blue} fontSize="14" fontWeight="500" fontFamily={SANS}>cold</text>
            {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={4.5} fill={d.back ? P.amber : P.ink} opacity={0.9} />)}
          </g>
          <g opacity={appear(t, 0.2)}>
            <text x={W / 2} y={PY + 108} textAnchor="middle" fill={P.green} fontSize="18" fontWeight="500" fontFamily={MONO}>κ = ⅓ C v Λ</text>
            <text x={W / 2} y={PY + 132} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>heat capacity × sound speed × mean free path</text>
          </g>
          <g opacity={appear(t, 0.34)}>
            <line x1={kx0} y1={ky0} x2={kx0} y2={ky1} stroke={P.muted} strokeWidth="1" />
            <line x1={kx0} y1={ky1} x2={kx1} y2={ky1} stroke={P.muted} strokeWidth="1" />
            <text x={kx0 - 24} y={(ky0 + ky1) / 2} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS} transform={`rotate(-90, ${kx0 - 24}, ${(ky0 + ky1) / 2})`}>conductivity κ</text>
            <text x={(kx0 + kx1) / 2} y={ky1 + 24} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>temperature, logarithmic scale</text>
            {shown.length > 1 && <path d={pathOf(shown.map(x => [KX(x), KY(kap(x))]))} fill="none" stroke={P.pink} strokeWidth="2.8" />}
          </g>
          <text x={kx0 + 150} y={ky1 - 30} textAnchor="middle" fill={P.blue} fontSize="13.5" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0.5)}>boundaries: κ rises as T³</text>
          <text x={KX(peakX)} y={KY(kap(peakX)) - 12} textAnchor="middle" fill={P.amber} fontSize="13.5" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0.64)}>peak</text>
          <text x={kx1 - 96} y={ky0 + 112} textAnchor="middle" fill={P.red} fontSize="13.5" fontWeight="500" fontFamily={SANS} opacity={appear(t, 0.78)}>Umklapp: κ falls as 1/T</text>
          <text x={W / 2} y={PY + PH - 18} textAnchor="middle" fill={P.ink} fontSize="13.5" fontFamily={SANS} opacity={appear(t, 0.86)}>light atoms and stiff bonds raise the whole curve: diamond, BAs, SiC</text>
        </Frame>
      );
    }

    // ── 9. SUMMARY ───────────────────────────────────────────────────────
    case "summary": {
      const cards = [
        { title: "Phonon", body: ["one quantum ħω of a", "lattice vibration wave"], color: P.blue },
        { title: "Dispersion ω(k)", body: ["3 acoustic branches and", "3N − 3 optical branches"], color: P.pink },
        { title: "Density of states", body: ["number of modes at", "each frequency"], color: P.amber },
        { title: "Heat capacity", body: ["T³ at low temperature,", "3R at high temperature"], color: P.green },
        { title: "Anharmonicity", body: ["thermal expansion and", "phonon–phonon scattering"], color: P.purple },
        { title: "Thermal conductivity", body: ["κ = ⅓ C v Λ, limited by", "Umklapp, defects, boundaries"], color: P.red },
      ];
      const cw = 224, ch = 112, gx = 22, x0 = W / 2 - (3 * cw + 2 * gx) / 2;
      return (
        <Frame t={t} title="Phonons in six lines">
          {cards.map((c, i) => {
            const x = x0 + (i % 3) * (cw + gx), y = PY + 14 + Math.floor(i / 3) * (ch + 18);
            return (
              <g key={i} opacity={appear(t, 0.06 + i * 0.09)}>
                <rect x={x} y={y} width={cw} height={ch} rx="8" fill={c.color + "12"} stroke={c.color + "70"} strokeWidth="1.5" />
                <text x={x + cw / 2} y={y + 32} textAnchor="middle" fill={c.color} fontSize="15" fontWeight="500" fontFamily={SANS}>{c.title}</text>
                <text x={x + cw / 2} y={y + 62} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{c.body[0]}</text>
                <text x={x + cw / 2} y={y + 84} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>{c.body[1]}</text>
              </g>
            );
          })}
          <g opacity={appear(t, 0.7, 4)}>
            <rect x={W / 2 - 250} y={PY + 290} width={500} height={110} rx="8" fill={P.ok + "10"} stroke={P.ok + "50"} strokeWidth="1.5" />
            <text x={W / 2} y={PY + 322} textAnchor="middle" fill={P.ok} fontSize="15" fontWeight="500" fontFamily={SANS}>From force constants to heat transport</text>
            <text x={W / 2} y={PY + 348} textAnchor="middle" fill={P.muted} fontSize="13.5" fontFamily={SANS}>DFT forces → force constants → dispersion → lifetimes → κ</text>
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
