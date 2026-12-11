import { useState, useEffect, useRef, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// MD BASICS MOVIE — Molecular Dynamics simulation walkthrough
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
  teal:    "#78c989",
  red:     "#f08273",
  ok:      "#8cd49b",
  warn:    "#f0b45a"
};

const SCENES = [
  { id: "title",          label: "MD Simulation",        duration: 4500 },
  { id: "newtons_laws",   label: "Newton's Laws",        duration: 8000 },
  { id: "verlet",         label: "Verlet Integration",   duration: 8500 },
  { id: "lennard_jones",  label: "Lennard-Jones",        duration: 8000 },
  { id: "thermostats",    label: "Thermostats",          duration: 8000 },
  { id: "ensembles",     label: "Ensembles",          duration: 12000 },
  { id: "time_loop",      label: "Time Integration",     duration: 7000 },
  { id: "properties",     label: "Properties",           duration: 8500 },
  { id: "summary",        label: "Summary",              duration: 6000 },
];

const ease    = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
const lerp    = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const clamp01 = t => Math.max(0, Math.min(1, t));

const SVG_TOKEN = /([A-Za-z0-9\u03c1\u03bc\u03b5\u03c3\u03bb\u03bd\u03c9\u03b7\u03b1\u03b2\u03b3\u03b4\u03b8\u03ba\u03c4\u03c6\u03c7\u03c8\u0394\u03a3\u03a8\u03a6\u03a9\u0393\u039b\u03a0\u0398)\]|])(?:_(\{[^}]{1,14}\}|[A-Za-z0-9]{1,8})|\^(\{[^}]{1,14}\}|[+\-][A-Za-z0-9]{0,7}|[A-Za-z0-9]{1,8}))/g;
function svgFx(s) {
  if (typeof s !== "string" || !/[_^]/.test(s)) return s;
  const out = [];
  let last = 0, m, k = 0;
  SVG_TOKEN.lastIndex = 0;
  while ((m = SVG_TOKEN.exec(s)) !== null) {
    out.push(s.slice(last, m.index) + m[1]);
    const isSub = m[2] !== undefined;
    const body = (isSub ? m[2] : m[3]).replace(/^\{|\}$/g, "");
    out.push(<tspan key={k++} baselineShift={isSub ? "sub" : "super"} fontSize="0.72em">{body}</tspan>);
    last = m.index + m[0].length;
  }
  out.push(s.slice(last));
  return out;
}

export default function MDMovieModule() {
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

  const t = (!playing && !manualMode && progress === 0) ? 1 : progress;

  const [ensemblePhase, setEnsemblePhase] = useState(0);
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
    const W = 760, H = 520;
    const LX = 10, LW = 364, RX = 394, RW = 356;

    switch (scene.id) {

    // ── 1. TITLE ─────────────────────────────────────────────────────────
    case "title": {
      const tOp  = ease(clamp01(t * 3));
      const sOp  = ease(clamp01((t - 0.25) * 3));
      const aOp  = ease(clamp01((t - 0.50) * 3));
      const eqOp = ease(clamp01((t - 0.72) * 4));

      // Floating atoms in middle band (y=200..300)
      const atoms = [
        { x: 160, y: 215, r: 14, color: P.blue,   vx: 26,  vy: -16 },
        { x: 315, y: 230, r: 12, color: P.red,    vx: -22, vy: 14 },
        { x: 475, y: 210, r: 11, color: P.green,  vx: 16,  vy: 20 },
        { x: 240, y: 280, r: 12, color: P.purple, vx: -18, vy: -14 },
        { x: 555, y: 268, r: 13, color: P.amber,  vx: 18,  vy: -12 },
        { x: 398, y: 292, r: 10, color: P.teal,   vx: -16, vy: 14 },
        { x: 615, y: 215, r: 11, color: P.pink,   vx: -20, vy: 12 },
        { x: 130, y: 282, r: 10, color: P.blue,   vx: 24,  vy: 12 },
      ];

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          {/* Grid lines */}
          {Array.from({ length: 18 }).map((_, i) => (
            <line key={i} x1={0} y1={i*30} x2={W} y2={i*30} stroke={P.dim} strokeWidth="0.3" opacity={0.12} />
          ))}

          {/* Floating atoms with trails */}
          {atoms.map((atom, i) => {
            const ax = atom.x + atom.vx * t;
            const ay = atom.y + atom.vy * t;
            const op = tOp * 0.8;
            return (
              <g key={i} opacity={op}>
                {/* Trail */}
                <line x1={atom.x} y1={atom.y} x2={ax} y2={ay}
                  stroke={atom.color} strokeWidth="1.5" opacity={0.25} />
                {/* Atom */}
                <circle cx={ax} cy={ay} r={atom.r} fill={atom.color+"30"} stroke={atom.color} strokeWidth="2" />
                {/* Glow */}
                <circle cx={ax} cy={ay} r={atom.r + 4} fill="none" stroke={atom.color} strokeWidth="0.8" opacity={0.2} />
              </g>
            );
          })}

          {/* Title */}
          <text x={W/2} y={96} textAnchor="middle" fill={P.ink} fontSize="28" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Molecular Dynamics Simulation</text>

          {/* Animated underline */}
          <rect x={W/2 - ease(clamp01((t-0.1)*3))*200} y={108}
            width={ease(clamp01((t-0.1)*3))*400} height={3} rx="1.5" fill={P.blue} opacity={tOp * 0.85} />

          <text x={W/2} y={138} textAnchor="middle" fill={P.muted} fontSize="15"
            fontFamily="'Inter',sans-serif" opacity={sOp}>
            Simulating Atomic Motion Through Classical Mechanics
          </text>
          <text x={W/2} y={162} textAnchor="middle" fill={P.purple} fontSize="14"
            fontFamily="'Inter',sans-serif" opacity={sOp * 0.92}>
            Newton's Laws · Verlet · Lennard-Jones · Thermostats · Properties
          </text>

          {/* Newton equation box */}
          <rect x={W/2-220} y={346} width={440} height={88} rx="10"
            fill={P.surface} stroke={P.border} strokeWidth="1.5" opacity={eqOp} />
          <rect x={W/2-220} y={346} width={440} height={3} rx="1.5" fill={P.green} opacity={eqOp} />
          <text x={W/2} y={370} textAnchor="middle" fill={P.muted} fontSize="13.5" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={eqOp}>Newton's equation of motion — the heart of MD</text>
          <text x={W/2} y={398} textAnchor="middle" fill={P.green} fontSize="18" fontWeight="500"
            fontFamily="'Fira Code','Consolas',monospace" opacity={eqOp}>F = m·a = m·d²r/dt²</text>
          <text x={W/2} y={422} textAnchor="middle" fill={P.muted} fontSize="13.5"
            fontFamily="'Inter',sans-serif" opacity={eqOp * 0.92}>solve numerically for every atom at each timestep</text>

          <text x={W/2} y={466} textAnchor="middle" fill={P.muted} fontSize="14"
            fontFamily="'Inter',sans-serif" opacity={aOp}>
            Habibur Rahman · Lawrence Berkeley National Laboratory
          </text>
          <text x={W/2} y={488} textAnchor="middle" fill={P.dim} fontSize="13.5"
            fontFamily="'Inter',sans-serif" opacity={aOp}>
            mhrahman@lbl.gov
          </text>
        </svg>
      );
    }

    // ── 2. NEWTON'S LAWS ──────────────────────────────────────────────────
    case "newtons_laws": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "Newton's 2nd Law:",              color: P.blue,   delay: 0.04 },
        { text: "",                               color: P.muted,  delay: 0.07 },
        { text: "Fᵢ = mᵢ · aᵢ",                 color: P.ink,    delay: 0.10 },
        { text: "",                               color: P.muted,  delay: 0.14 },
        { text: "Force on atom i:",               color: P.blue,   delay: 0.17 },
        { text: "Fᵢ = -∇ᵢ V(r₁, r₂, ... r_N)",   color: P.green,  delay: 0.21 },
        { text: "  (gradient of potential)",       color: P.muted,  delay: 0.25 },
        { text: "",                               color: P.muted,  delay: 0.28 },
        { text: "Acceleration:",                  color: P.amber,  delay: 0.31 },
        { text: "aᵢ = Fᵢ / mᵢ",                 color: P.amber,  delay: 0.35 },
        { text: "",                               color: P.muted,  delay: 0.38 },
        { text: "Velocity update:",               color: P.purple, delay: 0.41 },
        { text: "vᵢ(t+Δt) = vᵢ(t) + aᵢ·Δt",     color: P.purple, delay: 0.45 },
        { text: "",                               color: P.muted,  delay: 0.48 },
        { text: "Position update:",               color: P.teal,   delay: 0.51 },
        { text: "rᵢ(t+Δt) = rᵢ(t) + vᵢ·Δt",     color: P.teal,   delay: 0.55 },
        { text: "",                               color: P.muted,  delay: 0.58 },
        { text: "Typical Δt = 1-2 femtoseconds",  color: P.red,    delay: 0.62 },
        { text: "  (10⁻¹⁵ seconds!)",             color: P.muted,  delay: 0.66 },
      ];

      // Animated atoms with well-separated force/accel vectors inside [412..732] x [94..374]
      const atomPositions = [
        { x: 495, y: 140, r: 19, color: P.blue,   label: "Ar", ux: -0.82, uy:  0.57, pSign:  1 },
        { x: 680, y: 138, r: 18, color: P.amber,  label: "Kr", ux: -0.92, uy: -0.39, pSign: -1 },
        { x: 585, y: 212, r: 19, color: P.red,    label: "Ne", ux:  0.80, uy: -0.60, pSign:  1 },
        { x: 465, y: 295, r: 18, color: P.purple, label: "He", ux:  0.90, uy: -0.44, pSign:  1 },
        { x: 625, y: 318, r: 20, color: P.green,  label: "Xe", ux:  0.85, uy:  0.52, pSign: -1 },
      ];

      const forceOp = ease(clamp01((t - 0.25) * 4));
      const accelOp = ease(clamp01((t - 0.40) * 4));
      const moveT = clamp01((t - 0.60) * 2.5);

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Newton's Laws of Motion</text>
          <line x1={384} y1={58} x2={384} y2={506} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT panel — equations */}
          <rect x={LX} y={58} width={LW} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+16} y={86 + i*21.5} fill={ln.color} fontSize="13.5"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{svgFx(ln.text)}</text>
            );
          })}

          {/* RIGHT panel — atoms with force vectors */}
          <rect x={RX} y={58} width={RW} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={RX + RW/2} y={82} textAnchor="middle" fill={P.blue} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            Forces and Accelerations
          </text>

          {/* Simulation box */}
          <rect x={412} y={94} width={320} height={280} rx="6"
            fill="none" stroke={P.dim} strokeWidth="1" opacity={ease(clamp01((t-0.08)*5))*0.6} />

          {/* Atoms */}
          {atomPositions.map((atom, i) => {
            const op = ease(clamp01((t - 0.10 - i*0.04) * 5));
            const mx = atom.x + atom.ux * 12 * moveT;
            const my = atom.y + atom.uy * 12 * moveT;
            const fLen = 56;
            const aLen = 35;
            const px = -atom.uy * atom.pSign;
            const py =  atom.ux * atom.pSign;
            return (
              <g key={i} opacity={op}>
                {/* Force arrow */}
                {forceOp > 0 && (
                  <g opacity={forceOp}>
                    <line x1={mx} y1={my} x2={mx + atom.ux * fLen} y2={my + atom.uy * fLen}
                      stroke={P.warn} strokeWidth="2" markerEnd="url(#arrowRed)" />
                    <text x={mx + atom.ux * (fLen + 13)} y={my + atom.uy * (fLen + 13) + 4} fill={P.warn}
                      fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif"
                      textAnchor="middle">F</text>
                  </g>
                )}
                {/* Acceleration arrow */}
                {accelOp > 0 && (
                  <g opacity={accelOp * 0.9}>
                    <line x1={mx} y1={my} x2={mx + atom.ux * aLen} y2={my + atom.uy * aLen}
                      stroke={P.amber} strokeWidth="1.5" strokeDasharray="4,2" />
                    <text x={mx + atom.ux * 33 + px * 15} y={my + atom.uy * 33 + py * 15 + 4} fill={P.amber}
                      fontSize="13.5" fontFamily="'Inter',sans-serif" textAnchor="middle">a</text>
                  </g>
                )}
                {/* Atom circle */}
                <circle cx={mx} cy={my} r={atom.r} fill={atom.color+"28"} stroke={atom.color} strokeWidth="2" />
                <text x={mx} y={my + 4} textAnchor="middle" fill={atom.color}
                  fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">{atom.label}</text>
              </g>
            );
          })}

          {/* Arrow marker definitions */}
          <defs>
            <marker id="arrowRed" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <path d="M0,0 L8,3 L0,6" fill={P.warn} />
            </marker>
          </defs>

          {/* Legend */}
          <g opacity={ease(clamp01((t-0.50)*4))}>
            <rect x={412} y={386} width={320} height={108} rx="6"
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <line x1={426} y1={408} x2={450} y2={408} stroke={P.warn} strokeWidth="2"/>
            <text x={458} y={412} fill={P.warn} fontSize="13.5" fontFamily="'Inter',sans-serif">Force vectors (F = -∇V)</text>
            <line x1={426} y1={436} x2={450} y2={436} stroke={P.amber} strokeWidth="1.5" strokeDasharray="4,2"/>
            <text x={458} y={440} fill={P.amber} fontSize="13.5" fontFamily="'Inter',sans-serif">Acceleration (a = F/m)</text>
            <text x={426} y={472} fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">
              Atoms move under pairwise interatomic forces
            </text>
          </g>
        </svg>
      );
    }

    // ── 3. VERLET INTEGRATION ──────────────────────────────────────────────
    case "verlet": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "Velocity Verlet Algorithm:",       color: P.blue,   delay: 0.04 },
        { text: "",                                 color: P.muted,  delay: 0.08 },
        { text: "Step 1: Half-kick velocities",     color: P.muted,  delay: 0.11 },
        { text: "v(t+½Δt) = v(t) + ½a(t)·Δt",     color: P.green,  delay: 0.15 },
        { text: "",                                 color: P.muted,  delay: 0.19 },
        { text: "Step 2: Update positions",         color: P.muted,  delay: 0.22 },
        { text: "r(t+Δt) = r(t) + v(t+½Δt)·Δt",   color: P.amber,  delay: 0.26 },
        { text: "",                                 color: P.muted,  delay: 0.30 },
        { text: "Step 3: Compute new forces",       color: P.muted,  delay: 0.33 },
        { text: "F(t+Δt) = -∇V(r(t+Δt))",         color: P.red,    delay: 0.37 },
        { text: "a(t+Δt) = F(t+Δt)/m",            color: P.red,    delay: 0.41 },
        { text: "",                                 color: P.muted,  delay: 0.44 },
        { text: "Step 4: Full-kick velocities",     color: P.muted,  delay: 0.47 },
        { text: "v(t+Δt) = v(t+½Δt) + ½a(t+Δt)·Δt", color: P.purple, delay: 0.51 },
        { text: "",                                 color: P.muted,  delay: 0.55 },
        { text: "Störmer-Verlet (original):",       color: P.teal,   delay: 0.58 },
        { text: "r(t+Δt) = 2r(t) - r(t-Δt)",      color: P.teal,   delay: 0.62 },
        { text: "         + a(t)·Δt²",             color: P.teal,   delay: 0.65 },
        { text: "",                                 color: P.muted,  delay: 0.68 },
        { text: "Time-reversible & symplectic!",    color: P.ok,     delay: 0.72 },
        { text: "Energy conserved over long runs",  color: P.ok,     delay: 0.76 },
      ];

      // Animated atom with position trail
      const trailSteps = 12;
      const baseX = 570, baseY = 212;
      const trailRadius = 78;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Verlet Integration</text>
          <line x1={390} y1={58} x2={390} y2={506} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT panel — algorithm */}
          <rect x={LX} y={58} width={370} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={82 + i*20.5} fill={ln.color} fontSize="13.5"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{svgFx(ln.text)}</text>
            );
          })}

          {/* RIGHT panel — trajectory animation */}
          <rect x={400} y={58} width={350} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={575} y={82} textAnchor="middle" fill={P.blue} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            Position Update with Trail
          </text>

          {/* Trail dots */}
          {Array.from({ length: trailSteps }).map((_, i) => {
            const frac = i / trailSteps;
            const showT = clamp01(t * 1.3 - frac * 0.3);
            if (showT <= 0) return null;
            const angle = frac * Math.PI * 2.5;
            const px = baseX + trailRadius * Math.cos(angle) * (0.6 + 0.4 * Math.sin(frac * 3));
            const py = baseY + trailRadius * Math.sin(angle) * 0.7;
            const op = ease(clamp01(showT * 3)) * (0.3 + 0.7 * frac);
            return (
              <g key={i}>
                <circle cx={px} cy={py} r={3} fill={P.blue} opacity={op * 0.5} />
                {i > 0 && (() => {
                  const prevAngle = ((i - 1) / trailSteps) * Math.PI * 2.5;
                  const prevFrac = (i - 1) / trailSteps;
                  const ppx = baseX + trailRadius * Math.cos(prevAngle) * (0.6 + 0.4 * Math.sin(prevFrac * 3));
                  const ppy = baseY + trailRadius * Math.sin(prevAngle) * 0.7;
                  return (
                    <line x1={ppx} y1={ppy} x2={px} y2={py}
                      stroke={P.blue} strokeWidth="1" opacity={op * 0.4} />
                  );
                })()}
              </g>
            );
          })}

          {/* Current atom position */}
          {(() => {
            const curAngle = t * Math.PI * 2.5;
            const curFrac = t;
            const cx = baseX + trailRadius * Math.cos(curAngle) * (0.6 + 0.4 * Math.sin(curFrac * 3));
            const cy = baseY + trailRadius * Math.sin(curAngle) * 0.7;
            return (
              <g opacity={ease(clamp01(t * 5))}>
                <circle cx={cx} cy={cy} r={16} fill={P.blue+"30"} stroke={P.blue} strokeWidth="2.5" />
                <circle cx={cx} cy={cy} r={22} fill="none" stroke={P.blue} strokeWidth="1" opacity={0.3} />
                <text x={cx} y={cy + 4} textAnchor="middle" fill={P.blue}
                  fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">r(t)</text>
                {/* Velocity arrow */}
                {ease(clamp01((t - 0.2) * 4)) > 0 && (() => {
                  const vAngle = curAngle + Math.PI / 2;
                  const vLen = 36;
                  const dvx = Math.cos(vAngle);
                  const dvy = Math.sin(vAngle) * 0.7;
                  const vx = cx + vLen * dvx;
                  const vy = cy + vLen * dvy;
                  return (
                    <g opacity={ease(clamp01((t - 0.2) * 4))}>
                      <line x1={cx} y1={cy} x2={vx} y2={vy}
                        stroke={P.green} strokeWidth="2" markerEnd="url(#arrowGreen)" />
                      <text x={vx + dvx * 13} y={vy + dvy * 13 + 4} textAnchor="middle" fill={P.green}
                        fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">v</text>
                    </g>
                  );
                })()}
              </g>
            );
          })()}

          <defs>
            <marker id="arrowGreen" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <path d="M0,0 L8,3 L0,6" fill={P.green} />
            </marker>
          </defs>

          {/* Time steps labels */}
          <g opacity={ease(clamp01((t-0.30)*4))}>
            <rect x={414} y={342} width={322} height={150} rx="6"
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <text x={575} y={366} textAnchor="middle" fill={P.ink} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Verlet Properties</text>
            {[
              { label: "Time-reversible", icon: "\u2713", color: P.ok, y: 394 },
              { label: "Symplectic (preserves phase space)", icon: "\u2713", color: P.ok, y: 420 },
              { label: "O(\u0394t\u00B2) local & global accuracy", icon: "\u2713", color: P.ok, y: 446 },
              { label: "Strong long-term energy conservation", icon: "\u2713", color: P.ok, y: 472 },
            ].map((prop, i) => (
              <g key={i} opacity={ease(clamp01((t - 0.40 - i * 0.06) * 5))}>
                <text x={426} y={prop.y} fill={prop.color} fontSize="13.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{prop.icon}</text>
                <text x={442} y={prop.y} fill={P.muted} fontSize="13.5"
                  fontFamily="'Inter',sans-serif">{prop.label}</text>
              </g>
            ))}
          </g>
        </svg>
      );
    }

    // ── 4. LENNARD-JONES ──────────────────────────────────────────────────
    case "lennard_jones": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "Lennard-Jones Potential:",         color: P.blue,   delay: 0.04 },
        { text: "",                                 color: P.muted,  delay: 0.08 },
        { text: "V(r) = 4ε [(σ/r)¹² - (σ/r)⁶]",  color: P.ink,    delay: 0.12 },
        { text: "",                                 color: P.muted,  delay: 0.16 },
        { text: "ε = depth of potential well",      color: P.green,  delay: 0.20 },
        { text: "σ = distance at V=0",              color: P.amber,  delay: 0.24 },
        { text: "",                                 color: P.muted,  delay: 0.28 },
        { text: "(σ/r)¹² → Pauli repulsion",       color: P.red,    delay: 0.32 },
        { text: "  (short range, very steep!)",     color: P.muted,  delay: 0.36 },
        { text: "",                                 color: P.muted,  delay: 0.39 },
        { text: "-(σ/r)⁶ → van der Waals",        color: P.purple, delay: 0.42 },
        { text: "  (London dispersion, longer range)", color: P.muted, delay: 0.46 },
        { text: "",                                 color: P.muted,  delay: 0.50 },
        { text: "Minimum at r = 2^{1/6} · σ",      color: P.teal,   delay: 0.53 },
        { text: "  ≈ 1.122 σ",                     color: P.teal,   delay: 0.57 },
        { text: "",                                 color: P.muted,  delay: 0.60 },
        { text: "Force: F = -dV/dr",               color: P.blue,   delay: 0.63 },
        { text: "F(r) = 24ε/r [2(σ/r)¹²-(σ/r)⁶]", color: P.blue,   delay: 0.67 },
      ];

      // LJ potential curve
      const curveOp = ease(clamp01((t - 0.10) * 4));
      const curveX0 = 462, curveY0 = 392, curveW = 268;
      const scaleY = 44;

      const ljPoints = [];
      const repPoints = [];
      const attPoints = [];
      for (let i = 0; i <= 100; i++) {
        const rSig = 0.78 + (i / 100) * 1.62;
        const sig_r = 1 / rSig;
        const rep = 4 * Math.pow(sig_r, 12);
        const att = -4 * Math.pow(sig_r, 6);
        const vLJ = rep + att;
        const px = curveX0 + (i / 100) * curveW;
        if (vLJ <= 3.1) {
          ljPoints.push(`${px},${curveY0 - Math.max(-1.1, vLJ) * scaleY}`);
        }
        if (rep <= 3.1) {
          repPoints.push(`${px},${curveY0 - rep * scaleY}`);
        }
        if (att >= -1.8) {
          attPoints.push(`${px},${curveY0 - Math.max(-1.8, att) * scaleY}`);
        }
      }

      // Two approaching atoms
      const atomApproachT = clamp01((t - 0.35) * 2);
      const atom1X = 480;
      const atom2X = lerp(690, 560, ease(atomApproachT));
      const atomY = 140;

      const sigX = curveX0 + ((1.0 - 0.78) / 1.62) * curveW;
      const minX = curveX0 + ((1.122 - 0.78) / 1.62) * curveW;
      const minY = curveY0 + scaleY;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Lennard-Jones Potential</text>
          <line x1={400} y1={58} x2={400} y2={506} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT panel */}
          <rect x={LX} y={58} width={380} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={84 + i*23} fill={ln.color} fontSize="13.5"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{svgFx(ln.text)}</text>
            );
          })}

          {/* RIGHT panel */}
          <rect x={410} y={58} width={340} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />

          {/* Two atoms approaching */}
          <g opacity={ease(clamp01((t-0.08)*5))}>
            <text x={580} y={82} textAnchor="middle" fill={P.blue} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Two Atoms Interacting</text>

            {/* Atom 1 */}
            <circle cx={atom1X} cy={atomY} r={20} fill={P.blue+"28"} stroke={P.blue} strokeWidth="2" />
            <text x={atom1X} y={atomY+4} textAnchor="middle" fill={P.blue}
              fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">A</text>

            {/* Atom 2 */}
            <circle cx={atom2X} cy={atomY} r={20} fill={P.red+"28"} stroke={P.red} strokeWidth="2" />
            <text x={atom2X} y={atomY+4} textAnchor="middle" fill={P.red}
              fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">B</text>

            {/* Distance label */}
            <line x1={atom1X+22} y1={atomY+30} x2={atom2X-22} y2={atomY+30}
              stroke={P.muted} strokeWidth="1" />
            <text x={(atom1X+atom2X)/2} y={atomY+48} textAnchor="middle" fill={P.amber}
              fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">
              r = {(2.5 - 1.5 * ease(atomApproachT)).toFixed(1)}σ
            </text>

            {/* Repulsion/attraction indication */}
            {atomApproachT > 0.7 && (
              <text x={(atom1X+atom2X)/2} y={atomY-28} textAnchor="middle" fill={P.red}
                fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif"
                opacity={ease(clamp01((atomApproachT-0.7)*5))}>
                ← Repulsion →
              </text>
            )}
            {atomApproachT > 0.2 && atomApproachT <= 0.7 && (
              <text x={(atom1X+atom2X)/2} y={atomY-28} textAnchor="middle" fill={P.green}
                fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif"
                opacity={0.9}>
                → Attraction ←
              </text>
            )}
          </g>

          {/* LJ Curve */}
          <g opacity={curveOp}>
            {/* Axes */}
            <line x1={curveX0} y1={248} x2={curveX0} y2={482}
              stroke={P.muted} strokeWidth="1" />
            <line x1={curveX0-10} y1={curveY0} x2={curveX0+curveW+6} y2={curveY0}
              stroke={P.muted} strokeWidth="1" />
            <text x={curveX0} y={236} fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif" textAnchor="middle">V(r)</text>
            <text x={curveX0+curveW+4} y={curveY0+18} fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif" textAnchor="end">r</text>

            {/* Repulsive curve */}
            <polyline points={repPoints.join(" ")} fill="none" stroke={P.red}
              strokeWidth="1.2" opacity={ease(clamp01((t-0.32)*4)) * 0.6} strokeDasharray="4,3" />
            {/* Attractive curve */}
            <polyline points={attPoints.join(" ")} fill="none" stroke={P.purple}
              strokeWidth="1.2" opacity={ease(clamp01((t-0.42)*4)) * 0.6} strokeDasharray="4,3" />
            {/* Total LJ curve */}
            <polyline points={ljPoints.join(" ")} fill="none" stroke={P.green}
              strokeWidth="2.5" opacity={0.95} />

            {/* Epsilon marker */}
            <g opacity={ease(clamp01((t-0.25)*4))}>
              <line x1={curveX0} y1={minY} x2={minX} y2={minY}
                stroke={P.green} strokeWidth="1" strokeDasharray="3,2" />
              <text x={minX + 10} y={minY + 12} fill={P.green} fontSize="13.5"
                fontWeight="500" fontFamily="'Inter',sans-serif">-ε</text>
            </g>

            {/* Sigma marker */}
            <g opacity={ease(clamp01((t-0.28)*4))}>
              <line x1={sigX} y1={curveY0} x2={sigX} y2={curveY0+12}
                stroke={P.amber} strokeWidth="1.2" strokeDasharray="3,2" />
              <text x={sigX - 2} y={curveY0+24} textAnchor="middle" fill={P.amber} fontSize="13.5"
                fontWeight="500" fontFamily="'Inter',sans-serif">σ</text>
            </g>

            {/* Labels */}
            <text x={612} y={286} fill={P.red} fontSize="13.5"
              fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.35)*4))}>r⁻¹² repulsive</text>
            <text x={612} y={468} fill={P.purple} fontSize="13.5"
              fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.45)*4))}>-r⁻⁶ attractive</text>
          </g>
        </svg>
      );
    }

    // ── 5. THERMOSTATS ──────────────────────────────────────────────────
    case "thermostats": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "Statistical Ensembles:",           color: P.blue,   delay: 0.04 },
        { text: "",                                 color: P.muted,  delay: 0.07 },
        { text: "NVE (Microcanonical):",            color: P.green,  delay: 0.10 },
        { text: "  E = const, no thermostat",       color: P.muted,  delay: 0.14 },
        { text: "  Natural MD — just F=ma",         color: P.muted,  delay: 0.17 },
        { text: "",                                 color: P.muted,  delay: 0.20 },
        { text: "NVT (Canonical):",                 color: P.amber,  delay: 0.23 },
        { text: "  T = const, fixed volume",        color: P.muted,  delay: 0.26 },
        { text: "  Nosé-Hoover thermostat:",        color: P.amber,  delay: 0.29 },
        { text: "  ṗᵢ = Fᵢ - ξ·pᵢ",               color: P.ink,    delay: 0.33 },
        { text: "  ξ̇ = (T - T₀) / Q",              color: P.ink,    delay: 0.37 },
        { text: "  Q = coupling constant",          color: P.muted,  delay: 0.40 },
        { text: "",                                 color: P.muted,  delay: 0.43 },
        { text: "NPT (Isothermal-Isobaric):",      color: P.purple, delay: 0.46 },
        { text: "  T,P = const, V varies",          color: P.muted,  delay: 0.49 },
        { text: "  Barostat rescales box size",     color: P.muted,  delay: 0.52 },
        { text: "",                                 color: P.muted,  delay: 0.55 },
        { text: "Berendsen (simple):",              color: P.teal,   delay: 0.58 },
        { text: "  λ = [1 + Δt/τ(T₀/T-1)]^{1/2}", color: P.teal,   delay: 0.62 },
        { text: "  v_new = λ · v_old",              color: P.teal,   delay: 0.65 },
        { text: "  (does not give canonical!)",     color: P.red,    delay: 0.69 },
      ];

      // Temperature visualization
      const tempBarOp = ease(clamp01((t - 0.15) * 4));
      const targetT = 300;

      // Jiggling atoms inside [426..682] x [158..334]
      const thermoAtoms = [
        { x: 468, y: 205 }, { x: 515, y: 188 }, { x: 562, y: 215 },
        { x: 492, y: 252 }, { x: 540, y: 242 }, { x: 590, y: 196 },
        { x: 458, y: 288 }, { x: 632, y: 226 }, { x: 518, y: 296 },
        { x: 568, y: 286 }, { x: 615, y: 274 }, { x: 652, y: 202 },
      ];

      // Current T oscillates then settles to target
      const currentT = lerp(420, targetT, ease(clamp01(t * 1.5)))
        + Math.sin(t * 20) * lerp(50, 2, clamp01(t * 1.5));
      const thermTop = 164, thermH = 136;
      const curThermY = lerp(thermTop + thermH - 8, thermTop + 6, clamp01((currentT - 100) / 500));
      const tgtThermY = lerp(thermTop + thermH - 8, thermTop + 6, clamp01((targetT - 100) / 500));

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Thermostats &amp; Ensembles</text>
          <line x1={400} y1={58} x2={400} y2={506} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT panel */}
          <rect x={LX} y={58} width={380} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={82 + i*20.5} fill={ln.color} fontSize="13.5"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{svgFx(ln.text)}</text>
            );
          })}

          {/* RIGHT panel */}
          <rect x={410} y={58} width={340} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={580} y={82} textAnchor="middle" fill={P.amber} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            Temperature Control (NVT)
          </text>

          {/* Current temperature readout */}
          <g opacity={tempBarOp}>
            <rect x={426} y={94} width={256} height={54} rx="6"
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <text x={440} y={115} fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">Current T:</text>
            <text x={552} y={115} fill={currentT > targetT + 20 ? P.red : P.amber} fontSize="14" fontWeight="500"
              fontFamily="'Fira Code','Consolas',monospace">{Math.round(currentT)} K</text>
            <text x={440} y={138} fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">Target T₀:</text>
            <text x={552} y={138} fill={P.ok} fontSize="14" fontWeight="500"
              fontFamily="'Fira Code','Consolas',monospace">{targetT} K</text>
          </g>

          {/* Simulation box with jiggling atoms */}
          <rect x={426} y={158} width={256} height={176} rx="6"
            fill="none" stroke={P.dim} strokeWidth="1" opacity={tOp * 0.6} />
          {thermoAtoms.map((atom, i) => {
            const jiggle = 6 * Math.sin(t * 30 + i * 2.1) * lerp(1, 0.3, ease(clamp01(t * 1.5)));
            const jiggleY = 5 * Math.cos(t * 25 + i * 1.7) * lerp(1, 0.3, ease(clamp01(t * 1.5)));
            const op = ease(clamp01((t - 0.08 - i*0.02) * 5));
            const hue = currentT > targetT + 20 ? P.red : currentT < targetT - 20 ? P.blue : P.amber;
            return (
              <circle key={i} cx={atom.x + jiggle} cy={atom.y + jiggleY} r={8}
                fill={hue+"30"} stroke={hue} strokeWidth="1.5" opacity={op} />
            );
          })}

          {/* Temperature display */}
          <g opacity={tempBarOp}>
            {/* Thermometer */}
            <rect x={694} y={thermTop} width={18} height={thermH} rx="9" fill={P.panel} stroke={P.border} strokeWidth="1" />
            <rect x={696} y={curThermY} width={14}
              height={thermTop + thermH - curThermY} rx="7"
              fill={currentT > targetT + 20 ? P.red : currentT < targetT - 20 ? P.blue : P.amber} opacity={0.85} />
            <circle cx={703} cy={312} r={14} fill={P.bg} stroke={currentT > targetT + 20 ? P.red : P.amber} strokeWidth="2" />
            <text x={703} y={316} textAnchor="middle" fill={currentT > targetT + 20 ? P.red : P.amber} fontSize="13.5" fontWeight="600"
              fontFamily="'Inter',sans-serif">T</text>

            {/* Target line */}
            <line x1={688} y1={tgtThermY} x2={718} y2={tgtThermY}
              stroke={P.ok} strokeWidth="1.5" strokeDasharray="3,2" />
            <text x={722} y={tgtThermY + 4} fill={P.ok} fontSize="13.5"
              fontFamily="'Inter',sans-serif">T₀</text>
          </g>

          {/* Ensemble comparison */}
          <g opacity={ease(clamp01((t-0.55)*4))}>
            <rect x={422} y={346} width={316} height={148} rx="6"
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <text x={580} y={370} textAnchor="middle" fill={P.ink} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Ensemble Comparison</text>
            {[
              { name: "NVE", fixed: "N, V, E", varies: "T, P", color: P.green },
              { name: "NVT", fixed: "N, V, T", varies: "E, P", color: P.amber },
              { name: "NPT", fixed: "N, P, T", varies: "E, V", color: P.purple },
            ].map((ens, i) => (
              <g key={i} opacity={ease(clamp01((t - 0.58 - i * 0.06) * 5))}>
                <rect x={432} y={384 + i * 35} width={52} height={24} rx="5"
                  fill={ens.color+"20"} stroke={ens.color+"60"} strokeWidth="1" />
                <text x={458} y={400 + i * 35} textAnchor="middle" fill={ens.color}
                  fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">{ens.name}</text>
                <text x={494} y={400 + i * 35} fill={P.muted} fontSize="13.5"
                  fontFamily="'Inter',sans-serif">Fixed: {ens.fixed}</text>
                <text x={614} y={400 + i * 35} fill={P.muted} fontSize="13.5"
                  fontFamily="'Inter',sans-serif">Varies: {ens.varies}</text>
              </g>
            ))}
          </g>
        </svg>
      );
    }

    // ── ENSEMBLES — NVE / NVT / NPT with analogies & animations ──────
    case "ensembles": {
      const tOp = ease(clamp01(t * 4));

      const phase = ensemblePhase;
      const phaseT = t; // full scene progress for animation

      const ensembles = [
        {
          name: "NVE", subtitle: "Microcanonical",
          color: P.green, fixed: "N, V, E", varies: "T, P",
          analogyLines: [
            "A perfectly insulated thermos — no heat enters",
            "or leaves, so total energy stays constant.",
          ],
          desc: [
            "No thermostat, no barostat",
            "Total energy E = KE + PE = const",
            "Natural Newtonian dynamics: F = ma",
            "T fluctuates around average",
          ]
        },
        {
          name: "NVT", subtitle: "Canonical",
          color: P.amber, fixed: "N, V, T", varies: "E, P",
          analogyLines: [
            "A lab experiment in a water bath — the bath",
            "keeps temperature constant no matter what.",
          ],
          desc: [
            "Thermostat controls temperature",
            "Nosé-Hoover: ṗᵢ = Fᵢ - ξ·pᵢ",
            "Energy exchanges with heat bath",
            "Most common for equilibrium sims",
          ]
        },
        {
          name: "NPT", subtitle: "Isothermal-Isobaric",
          color: P.purple, fixed: "N, P, T", varies: "E, V",
          analogyLines: [
            "A balloon in a room — pressure and temperature",
            "match the room while the volume adjusts.",
          ],
          desc: [
            "Thermostat + Barostat",
            "Box volume V changes to fix P",
            "Closest to real lab conditions",
            "Used for density & phase transitions",
          ]
        },
      ];

      const ens = ensembles[phase];
      const eOp = ease(clamp01(phaseT * 3));

      // Simulation box inside right panel
      const boxX = 414, boxY = 140;
      const boxBaseW = 220, boxBaseH = 220;

      // Atoms — 12 atoms in box
      const baseAtoms = [];
      for (let i = 0; i < 12; i++) {
        baseAtoms.push({
          x: boxX + 28 + (i % 4) * 54,
          y: boxY + 36 + Math.floor(i / 4) * 74,
          color: [P.blue, P.red, P.green, P.amber, P.purple, P.teal, P.pink][i % 7]
        });
      }

      const boxScale = phase === 2 ? 1 + 0.05 * Math.sin(phaseT * Math.PI * 4) : 1;
      const boxW = boxBaseW * boxScale;
      const boxH = boxBaseH * boxScale;
      const boxOffX = (boxBaseW - boxW) / 2;
      const boxOffY = (boxBaseH - boxH) / 2;

      const jiggleAmp = phase === 1
        ? lerp(8, 4, ease(clamp01(phaseT * 2)))
        : phase === 0 ? 6 : 5;

      const nvtTemp = phase === 1
        ? lerp(450, 300, ease(clamp01(phaseT * 2))) + Math.sin(phaseT * 20) * lerp(30, 2, clamp01(phaseT * 2))
        : phase === 0
          ? 300 + 40 * Math.sin(phaseT * 15)
          : 300 + 5 * Math.sin(phaseT * 10);

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Statistical Ensembles</text>

          {/* Clickable phase pills */}
          {ensembles.map((e, i) => {
            const active = i === phase;
            const px = W/2 + (i - 1) * 106 - 45;
            return (
              <g key={i} opacity={tOp} style={{ cursor: "pointer" }} onClick={() => setEnsemblePhase(i)}>
                <rect x={px} y={60} width={90} height={26} rx={13}
                  fill={active ? e.color + "30" : P.surface}
                  stroke={active ? e.color : P.border} strokeWidth={active ? 2 : 1} />
                <text x={px + 45} y={77} textAnchor="middle"
                  fill={active ? e.color : P.muted} fontSize="13.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif" style={{ pointerEvents: "none" }}>{e.name}</text>
              </g>
            );
          })}

          {/* Divider */}
          <line x1={384} y1={96} x2={384} y2={472} stroke={P.border} strokeWidth="1" opacity={tOp * 0.5} />

          {/* LEFT PANEL — Info */}
          <rect x={LX} y={96} width={366} height={376} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp * 0.4} />

          {/* Ensemble name + subtitle */}
          <text x={LX + 16} y={124} fill={ens.color} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={eOp}>{ens.name}</text>
          <text x={LX + 66} y={124} fill={P.muted} fontSize="14"
            fontFamily="'Inter',sans-serif" opacity={eOp}>— {ens.subtitle}</text>

          {/* Fixed / Varies */}
          <g opacity={ease(clamp01((phaseT - 0.05) * 4))}>
            <rect x={LX + 14} y={138} width={164} height={26} rx={5}
              fill={ens.color + "15"} stroke={ens.color + "40"} strokeWidth="1" />
            <text x={LX + 96} y={155} textAnchor="middle" fill={ens.color} fontSize="13.5" fontWeight="500"
              fontFamily="'Fira Code','Consolas',monospace">Fixed: {ens.fixed}</text>
            <rect x={LX + 188} y={138} width={164} height={26} rx={5}
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <text x={LX + 270} y={155} textAnchor="middle" fill={P.muted} fontSize="13.5" fontWeight="500"
              fontFamily="'Fira Code','Consolas',monospace">Varies: {ens.varies}</text>
          </g>

          {/* Description lines */}
          {ens.desc.map((line, i) => (
            <text key={i} x={LX + 16} y={190 + i * 23} fill={P.ink} fontSize="13.5"
              fontFamily="'Fira Code','Consolas',monospace"
              opacity={ease(clamp01((phaseT - 0.08 - i * 0.04) * 5))}>
              {"\u2022"} {line}
            </text>
          ))}

          {/* Analogy box */}
          <g opacity={ease(clamp01((phaseT - 0.20) * 4))}>
            <rect x={LX + 10} y={278} width={346} height={94} rx="8"
              fill={ens.color + "08"} stroke={ens.color + "35"} strokeWidth="1.5" />
            <text x={LX + 22} y={300} fill={ens.color} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">Real-world analogy:</text>
            {ens.analogyLines.map((al, ai) => (
              <text key={ai} x={LX + 22} y={324 + ai * 22} fill={P.ink} fontSize="13.5"
                fontFamily="'Inter',sans-serif" opacity={0.92}>{al}</text>
            ))}
          </g>

          {/* Analogy icon */}
          <g opacity={ease(clamp01((phaseT - 0.25) * 4))}>
            {phase === 0 && (
              <g>
                <rect x={LX + 265} y={394} width={48} height={58} rx="6"
                  fill={P.green + "20"} stroke={P.green} strokeWidth="1.5" />
                <rect x={LX + 273} y={388} width={32} height={8} rx="3"
                  fill={P.green} opacity={0.65} />
                <text x={LX + 289} y={428} textAnchor="middle" fill={P.green}
                  fontSize="14" fontWeight="500" fontFamily="'Inter',sans-serif">E</text>
                <line x1={LX + 254} y1={404} x2={LX + 254} y2={444}
                  stroke={P.red + "60"} strokeWidth="2" strokeDasharray="3,3" />
                <text x={LX + 244} y={428} textAnchor="end" fill={P.red}
                  fontSize="13.5" fontFamily="'Inter',sans-serif" opacity={0.92}>no heat</text>
              </g>
            )}
            {phase === 1 && (
              <g>
                <rect x={LX + 210} y={392} width={142} height={62} rx="6"
                  fill={P.amber + "15"} stroke={P.amber} strokeWidth="1.5" />
                <rect x={LX + 220} y={404} width={44} height={38} rx="4"
                  fill={P.panel} stroke={P.amber + "60"} strokeWidth="1" />
                <text x={LX + 242} y={427} textAnchor="middle" fill={P.amber}
                  fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">sys</text>
                {[0, 1, 2].map(j => (
                  <path key={j} d={`M${LX + 270} ${410 + j * 12} q6 ${3 * Math.sin(phaseT * 10 + j)} 12 0 q6 ${-3 * Math.sin(phaseT * 10 + j)} 12 0`}
                    fill="none" stroke={P.amber} strokeWidth="1.2" opacity={0.65} />
                ))}
                <text x={LX + 302} y={427} fill={P.amber}
                  fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">bath</text>
              </g>
            )}
            {phase === 2 && (
              <g>
                <ellipse cx={LX + 288} cy={418} rx={22 + 4 * Math.sin(phaseT * Math.PI * 4)}
                  ry={24 + 5 * Math.sin(phaseT * Math.PI * 4)}
                  fill={P.purple + "20"} stroke={P.purple} strokeWidth="1.5" />
                <line x1={LX + 288} y1={442 + 5 * Math.sin(phaseT * Math.PI * 4)}
                  x2={LX + 288} y2={462}
                  stroke={P.purple} strokeWidth="1.5" />
                <text x={LX + 288} y={423} textAnchor="middle" fill={P.purple}
                  fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">V</text>
              </g>
            )}
          </g>

          {/* RIGHT PANEL — Animated simulation box */}
          <rect x={RX} y={96} width={RW} height={376} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp * 0.4} />

          {/* Box label */}
          <text x={RX + RW / 2} y={120} textAnchor="middle"
            fill={ens.color} fontSize="14" fontWeight="500" fontFamily="'Inter',sans-serif"
            opacity={eOp}>
            {phase === 0 ? "Isolated Box (no heat exchange)" : phase === 1 ? "Box + Thermostat (T control)" : "Flexible Box (V adjusts for P)"}
          </text>

          {/* Simulation box */}
          <rect x={boxX + boxOffX} y={boxY + boxOffY} width={boxW} height={boxH} rx="4"
            fill="none" stroke={ens.color + "60"} strokeWidth={phase === 2 ? 2 : 1.5}
            strokeDasharray={phase === 2 ? "6,3" : "none"} opacity={eOp} />

          {/* Atoms in box */}
          {baseAtoms.map((atom, i) => {
            const jx = jiggleAmp * Math.sin(phaseT * 25 + i * 2.1);
            const jy = jiggleAmp * Math.cos(phaseT * 20 + i * 1.7);
            const sx = phase === 2 ? boxScale : 1;
            const ax = boxX + boxOffX + (atom.x - boxX) * sx + jx;
            const ay = boxY + boxOffY + (atom.y - boxY) * sx + jy;
            const atomOp = ease(clamp01((phaseT - 0.02 - i * 0.01) * 5));
            const atomColor = phase === 1
              ? (nvtTemp > 350 ? P.red : nvtTemp < 250 ? P.blue : P.amber)
              : atom.color;
            return (
              <g key={i} opacity={atomOp}>
                <line x1={ax} y1={ay}
                  x2={ax + jx * 1.5} y2={ay + jy * 1.5}
                  stroke={atomColor + "60"} strokeWidth="1" />
                <circle cx={ax} cy={ay} r={8}
                  fill={atomColor + "25"} stroke={atomColor} strokeWidth="1.5" />
              </g>
            );
          })}

          {/* NVE: energy bar */}
          {phase === 0 && (
            <g opacity={ease(clamp01((phaseT - 0.15) * 4))}>
              <rect x={662} y={152} width={16} height={196} rx="8"
                fill={P.panel} stroke={P.border} strokeWidth="1" />
              <rect x={664} y={152 + 196 * (1 - 0.5 - 0.15 * Math.sin(phaseT * 12))}
                width={12} height={196 * (0.5 + 0.15 * Math.sin(phaseT * 12))} rx="6"
                fill={P.red} opacity={0.75} />
              <rect x={664} y={154}
                width={12} height={196 * (0.5 - 0.15 * Math.sin(phaseT * 12))} rx="6"
                fill={P.blue} opacity={0.75} />
              <text x={686} y={204} fill={P.blue}
                fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">PE</text>
              <text x={686} y={304} fill={P.red}
                fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">KE</text>
              <text x={684} y={378} textAnchor="middle"
                fill={P.green} fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">E = const</text>
            </g>
          )}

          {/* NVT: temperature gauge */}
          {phase === 1 && (
            <g opacity={ease(clamp01((phaseT - 0.10) * 4))}>
              <rect x={662} y={152} width={16} height={176} rx="8"
                fill={P.panel} stroke={P.border} strokeWidth="1" />
              <rect x={664}
                y={152 + 176 * (1 - clamp01((nvtTemp - 100) / 500))}
                width={12}
                height={176 * clamp01((nvtTemp - 100) / 500)} rx="6"
                fill={nvtTemp > 350 ? P.red : nvtTemp < 250 ? P.blue : P.amber} opacity={0.8} />
              <circle cx={670} cy={340} r={13}
                fill={P.bg} stroke={P.amber} strokeWidth="2" />
              <text x={670} y={344} textAnchor="middle"
                fill={P.amber} fontSize="13.5" fontWeight="600" fontFamily="'Inter',sans-serif">T</text>
              <line x1={656} y1={152 + 176 * (1 - clamp01((300 - 100) / 500))}
                x2={684} y2={152 + 176 * (1 - clamp01((300 - 100) / 500))}
                stroke={P.ok} strokeWidth="1.5" strokeDasharray="3,2" />
              <text x={688} y={152 + 176 * (1 - clamp01((300 - 100) / 500)) + 4}
                fill={P.ok} fontSize="13.5" fontFamily="'Inter',sans-serif">T₀</text>
              <text x={670} y={378} textAnchor="middle"
                fill={P.amber} fontSize="13.5" fontWeight="500" fontFamily="'Fira Code','Consolas',monospace">{Math.round(nvtTemp)} K</text>
            </g>
          )}

          {/* NPT: pressure arrows */}
          {phase === 2 && (
            <g opacity={ease(clamp01((phaseT - 0.10) * 4))}>
              {[
                { x1: boxX + boxOffX - 8, y1: boxY + boxBaseH / 2, dx: -7, dy: 0 },
                { x1: boxX + boxOffX + boxW + 8, y1: boxY + boxBaseH / 2, dx: 7, dy: 0 },
                { x1: boxX + boxBaseW / 2, y1: boxY + boxOffY - 8, dx: 0, dy: -7 },
                { x1: boxX + boxBaseW / 2, y1: boxY + boxOffY + boxH + 8, dx: 0, dy: 7 },
              ].map((arr, i) => (
                <line key={i} x1={arr.x1} y1={arr.y1}
                  x2={arr.x1 + arr.dx * (1 + 0.5 * Math.sin(phaseT * Math.PI * 4))}
                  y2={arr.y1 + arr.dy * (1 + 0.5 * Math.sin(phaseT * Math.PI * 4))}
                  stroke={P.purple} strokeWidth="2" opacity={0.75} />
              ))}
              <text x={boxX + boxBaseW / 2} y={406} textAnchor="middle"
                fill={P.purple} fontSize="13.5" fontWeight="500" fontFamily="'Inter',sans-serif">
                V = {(boxScale * 100).toFixed(0)}% | P = const
              </text>
            </g>
          )}

          {/* Bottom comparison strip */}
          <g opacity={ease(clamp01((phaseT - 0.40) * 3))}>
            <rect x={LX} y={482} width={W - 2 * LX} height={26} rx="5"
              fill={P.panel} stroke={P.border} strokeWidth="0.8" />
            <text x={W/2} y={499} textAnchor="middle" fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">
              NVE = isolated thermos  |  NVT = water bath  |  NPT = balloon in a room (closest to lab)
            </text>
          </g>
        </svg>
      );
    }

    // ── 7. TIME INTEGRATION LOOP ────────────────────────────────────────
    case "time_loop": {
      const tOp = ease(clamp01(t * 4));

      // MD loop steps
      const steps = [
        { label: "Compute Forces",     short: "F · Forces",   desc: "F = -∇V(r)",           color: P.red    },
        { label: "Update Velocities",  short: "v · Velocity", desc: "v += F/m · Δt",        color: P.green  },
        { label: "Update Positions",   short: "r · Position", desc: "r += v · Δt",          color: P.blue   },
        { label: "Apply Constraints",  short: "C · Shake",    desc: "SHAKE/RATTLE",         color: P.amber  },
        { label: "Apply Thermostat",   short: "T · Thermo",   desc: "Rescale v for T",      color: P.purple },
        { label: "Output Properties",  short: "O · Output",   desc: "E, T, P, ...",         color: P.teal   },
      ];

      // Elliptical loop layout
      const cx = 575, cy = 224, loopRx = 116, loopRy = 94;
      const nSteps = steps.length;

      // Rotating highlight
      const highlightIdx = Math.floor(t * nSteps * 2) % nSteps;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>The MD Time Integration Loop</text>
          <line x1={390} y1={58} x2={390} y2={506} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT panel — pseudocode */}
          <rect x={LX} y={58} width={370} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />

          {[
            { text: "MD Algorithm Pseudocode:",     color: P.blue,   delay: 0.04 },
            { text: "",                             color: P.muted,  delay: 0.07 },
            { text: "initialize positions r(0)",    color: P.muted,  delay: 0.10 },
            { text: "initialize velocities v(0)",   color: P.muted,  delay: 0.13 },
            { text: "  from Maxwell-Boltzmann @ T", color: P.muted,  delay: 0.16 },
            { text: "",                             color: P.muted,  delay: 0.19 },
            { text: "for step = 1 to N_steps:",     color: P.ink,    delay: 0.22 },
            { text: "  F = computeForces(r)",       color: P.red,    delay: 0.26 },
            { text: "  v += 0.5*F/m*dt",            color: P.green,  delay: 0.30 },
            { text: "  r += v*dt",                  color: P.blue,   delay: 0.34 },
            { text: "  F = computeForces(r)",       color: P.red,    delay: 0.38 },
            { text: "  v += 0.5*F/m*dt",            color: P.green,  delay: 0.42 },
            { text: "  applyThermostat(v, T₀)",     color: P.purple, delay: 0.46 },
            { text: "  applyBarostat(r, P₀)",       color: P.amber,  delay: 0.50 },
            { text: "  if mod(step, N_out):",       color: P.teal,   delay: 0.54 },
            { text: "    output(r, v, E, T, P)",    color: P.teal,   delay: 0.58 },
            { text: "end for",                      color: P.ink,    delay: 0.62 },
            { text: "",                             color: P.muted,  delay: 0.65 },
            { text: "Typical: 10⁶-10⁹ steps",      color: P.amber,  delay: 0.68 },
            { text: "Δt = 1-2 fs, total ~ns-μs",   color: P.amber,  delay: 0.72 },
          ].map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={82 + i*21.5} fill={ln.color} fontSize="13.5"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{svgFx(ln.text)}</text>
            );
          })}

          {/* RIGHT panel — loop diagram */}
          <rect x={400} y={58} width={350} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={cx} y={82} textAnchor="middle" fill={P.blue} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            Integration Cycle
          </text>

          {/* Elliptical loop track */}
          <ellipse cx={cx} cy={cy} rx={loopRx} ry={loopRy} fill="none" stroke={P.dim} strokeWidth="1.5" opacity={tOp * 0.45}
            strokeDasharray="6,4" />

          {/* Loop steps */}
          {steps.map((step, i) => {
            const angle = (i / nSteps) * Math.PI * 2 - Math.PI / 2;
            const sx = cx + loopRx * Math.cos(angle);
            const sy = cy + loopRy * Math.sin(angle);
            const op = ease(clamp01((t - 0.10 - i * 0.06) * 5));
            const isHighlighted = i === highlightIdx && t > 0.3;
            const pillW = 102, pillH = 32;

            // Midpoint arrowhead to next step
            const midAngle = angle + Math.PI / nSteps;
            const ax = cx + loopRx * Math.cos(midAngle);
            const ay = cy + loopRy * Math.sin(midAngle);
            const tx = -loopRx * Math.sin(midAngle);
            const ty =  loopRy * Math.cos(midAngle);
            const rotDeg = (Math.atan2(ty, tx) * 180) / Math.PI;

            return (
              <g key={i} opacity={op}>
                {/* Directional arrowhead on ellipse */}
                <polygon points="-5,-4 5,0 -5,4" fill={P.muted} opacity={0.65}
                  transform={`translate(${ax},${ay}) rotate(${rotDeg})`} />

                {/* Node pill */}
                <rect x={sx - pillW / 2} y={sy - pillH / 2} width={pillW} height={pillH} rx={16}
                  fill={isHighlighted ? step.color+"35" : P.bg}
                  stroke={step.color} strokeWidth={isHighlighted ? 2.5 : 1.5} />
                <text x={sx} y={sy + 4} textAnchor="middle" fill={step.color}
                  fontSize="13.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{step.short}</text>
              </g>
            );
          })}

          {/* Center label */}
          <g opacity={ease(clamp01((t-0.20)*4))}>
            <text x={cx} y={cy - 4} textAnchor="middle" fill={P.ink} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">MD Loop</text>
            <text x={cx} y={cy + 16} textAnchor="middle" fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">repeat each Δt</text>
          </g>

          {/* Step details at bottom */}
          <g opacity={ease(clamp01((t-0.35)*4))}>
            <rect x={416} y={376} width={318} height={114} rx="6"
              fill={P.panel} stroke={steps[highlightIdx].color+"60"} strokeWidth="1.5" />
            <text x={432} y={404} fill={steps[highlightIdx].color} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">{steps[highlightIdx].label}</text>
            <text x={432} y={432} fill={P.ink} fontSize="13.5"
              fontFamily="'Fira Code','Consolas',monospace">{steps[highlightIdx].desc}</text>
            <text x={432} y={462} fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">
              Step {highlightIdx + 1} of {nSteps} in each iteration
            </text>
          </g>
        </svg>
      );
    }

    // ── 8. PROPERTIES ──────────────────────────────────────────────────
    case "properties": {
      const tOp = ease(clamp01(t * 4));

      const propLines = [
        { text: "Extractable Properties:",          color: P.blue,   delay: 0.04 },
        { text: "",                                 color: P.muted,  delay: 0.07 },
        { text: "Temperature:",                     color: P.amber,  delay: 0.10 },
        { text: "T = 2/(3Nk_B) · Σ ½mᵢvᵢ²",      color: P.amber,  delay: 0.14 },
        { text: "  (kinetic energy theorem)",       color: P.muted,  delay: 0.17 },
        { text: "",                                 color: P.muted,  delay: 0.20 },
        { text: "Pressure (virial):",               color: P.green,  delay: 0.23 },
        { text: "P = NkT/V + 1/(3V) Σ rᵢⱼ·Fᵢⱼ",  color: P.green,  delay: 0.27 },
        { text: "",                                 color: P.muted,  delay: 0.30 },
        { text: "Radial Distribution g(r):",        color: P.purple, delay: 0.33 },
        { text: "g(r) = V/(N²) <Σᵢ≠ⱼ δ(r-rᵢⱼ)>",  color: P.purple, delay: 0.37 },
        { text: "  (pair correlation function)",    color: P.muted,  delay: 0.40 },
        { text: "",                                 color: P.muted,  delay: 0.43 },
        { text: "Mean Square Displacement:",        color: P.teal,   delay: 0.46 },
        { text: "MSD(t) = <|r(t)-r(0)|²>",        color: P.teal,   delay: 0.50 },
        { text: "D = lim MSD/(6t)  (diffusion)",   color: P.teal,   delay: 0.54 },
        { text: "",                                 color: P.muted,  delay: 0.57 },
        { text: "Also: stress tensor, heat capacity,", color: P.muted, delay: 0.60 },
        { text: "viscosity, thermal conductivity...",   color: P.muted, delay: 0.63 },
      ];

      // Animated graphs (2x2 grid inside right panel)
      const graphW = 136, graphH = 54;

      // g(r) curve (Col 1, Row 1: x=428..564, y_bot=150)
      const grPoints = [];
      for (let i = 0; i <= 80; i++) {
        const r = i / 80 * 4;
        const gr = r < 0.8 ? 0 : 1 + 2.5 * Math.exp(-((r - 1.1) ** 2) / 0.08)
          + 1.2 * Math.exp(-((r - 2.0) ** 2) / 0.15)
          + 0.5 * Math.exp(-((r - 3.1) ** 2) / 0.3);
        const showFrac = clamp01((t - 0.33) * 3);
        if (i / 80 > showFrac) break;
        const px = 428 + (i / 80) * graphW;
        const py = 150 - (Math.min(gr, 3.5) / 3.5) * graphH;
        grPoints.push(`${px},${py}`);
      }

      // MSD curve (Col 2, Row 1: x=594..730, y_bot=150)
      const msdPoints = [];
      for (let i = 0; i <= 80; i++) {
        const tFrac = i / 80;
        const showFrac = clamp01((t - 0.46) * 3);
        if (tFrac > showFrac) break;
        const msd = 6 * 0.05 * tFrac + 0.3 * Math.sin(tFrac * 8) * 0.1;
        const px = 594 + tFrac * graphW;
        const py = 150 - (msd / 0.35) * graphH;
        msdPoints.push(`${px},${py}`);
      }

      // Temperature fluctuation (Col 1, Row 2: x=428..564, y_bot=264)
      const tempPoints = [];
      for (let i = 0; i <= 80; i++) {
        const tFrac = i / 80;
        const showFrac = clamp01((t - 0.10) * 3);
        if (tFrac > showFrac) break;
        const temp = 300 + 15 * Math.sin(tFrac * 12) + 8 * Math.cos(tFrac * 7);
        const px = 428 + tFrac * graphW;
        const py = 264 - ((temp - 260) / 80) * graphH;
        tempPoints.push(`${px},${py}`);
      }

      // Pressure fluctuation (Col 2, Row 2: x=594..730, y_bot=264)
      const pressPoints = [];
      for (let i = 0; i <= 80; i++) {
        const tFrac = i / 80;
        const showFrac = clamp01((t - 0.23) * 3);
        if (tFrac > showFrac) break;
        const press = 1 + 0.3 * Math.sin(tFrac * 15) + 0.15 * Math.cos(tFrac * 9);
        const px = 594 + tFrac * graphW;
        const py = 264 - ((press - 0.3) / 1.4) * graphH;
        pressPoints.push(`${px},${py}`);
      }

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Measurable Properties</text>
          <line x1={400} y1={58} x2={400} y2={506} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT panel */}
          <rect x={LX} y={58} width={380} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {propLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={84 + i*22} fill={ln.color} fontSize="13.5"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{svgFx(ln.text)}</text>
            );
          })}

          {/* RIGHT panel — graphs */}
          <rect x={410} y={58} width={340} height={448} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />

          {/* g(r) graph */}
          <g opacity={ease(clamp01((t-0.30)*4))}>
            <rect x={420} y={70} width={152} height={104} rx="5"
              fill={P.panel} stroke={P.border} strokeWidth="0.8" />
            <text x={496} y={88} textAnchor="middle" fill={P.purple} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">g(r)</text>
            <line x1={428} y1={150} x2={428+graphW} y2={150} stroke={P.dim} strokeWidth="0.6" />
            <line x1={428} y1={150} x2={428} y2={96} stroke={P.dim} strokeWidth="0.6" />
            {grPoints.length > 1 && (
              <polyline points={grPoints.join(" ")} fill="none" stroke={P.purple} strokeWidth="1.8" />
            )}
            <text x={432} y={166} fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">0</text>
            <text x={562} y={166} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">r</text>
          </g>

          {/* MSD graph */}
          <g opacity={ease(clamp01((t-0.43)*4))}>
            <rect x={586} y={70} width={152} height={104} rx="5"
              fill={P.panel} stroke={P.border} strokeWidth="0.8" />
            <text x={662} y={88} textAnchor="middle" fill={P.teal} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">MSD(t)</text>
            <line x1={594} y1={150} x2={594+graphW} y2={150} stroke={P.dim} strokeWidth="0.6" />
            <line x1={594} y1={150} x2={594} y2={96} stroke={P.dim} strokeWidth="0.6" />
            {msdPoints.length > 1 && (
              <polyline points={msdPoints.join(" ")} fill="none" stroke={P.teal} strokeWidth="1.8" />
            )}
            <text x={598} y={166} fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">0</text>
            <text x={728} y={166} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">t</text>
            {t > 0.55 && (
              <text x={600} y={114} fill={P.teal} fontSize="13.5" fontFamily="'Inter',sans-serif"
                opacity={ease(clamp01((t-0.55)*5))}>D = slope/6</text>
            )}
          </g>

          {/* Temperature graph */}
          <g opacity={ease(clamp01((t-0.08)*4))}>
            <rect x={420} y={184} width={152} height={104} rx="5"
              fill={P.panel} stroke={P.border} strokeWidth="0.8" />
            <text x={496} y={202} textAnchor="middle" fill={P.amber} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">T(t)</text>
            <line x1={428} y1={264} x2={428+graphW} y2={264} stroke={P.dim} strokeWidth="0.6" />
            <line x1={428} y1={264} x2={428} y2={210} stroke={P.dim} strokeWidth="0.6" />
            {/* Target T line */}
            <line x1={428} y1={237} x2={428+graphW} y2={237}
              stroke={P.ok} strokeWidth="0.9" strokeDasharray="3,2" opacity={0.65} />
            {tempPoints.length > 1 && (
              <polyline points={tempPoints.join(" ")} fill="none" stroke={P.amber} strokeWidth="1.8" />
            )}
            <text x={496} y={280} textAnchor="middle" fill={P.ok} fontSize="13.5" fontFamily="'Inter',sans-serif">T₀ = 300 K</text>
          </g>

          {/* Pressure graph */}
          <g opacity={ease(clamp01((t-0.20)*4))}>
            <rect x={586} y={184} width={152} height={104} rx="5"
              fill={P.panel} stroke={P.border} strokeWidth="0.8" />
            <text x={662} y={202} textAnchor="middle" fill={P.green} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">P(t)</text>
            <line x1={594} y1={264} x2={594+graphW} y2={264} stroke={P.dim} strokeWidth="0.6" />
            <line x1={594} y1={264} x2={594} y2={210} stroke={P.dim} strokeWidth="0.6" />
            {pressPoints.length > 1 && (
              <polyline points={pressPoints.join(" ")} fill="none" stroke={P.green} strokeWidth="1.8" />
            )}
            <text x={598} y={280} fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">0</text>
            <text x={728} y={280} textAnchor="end" fill={P.muted} fontSize="13.5" fontFamily="'Inter',sans-serif">t</text>
          </g>

          {/* Property summary table */}
          <g opacity={ease(clamp01((t-0.60)*4))}>
            <rect x={420} y={300} width={318} height={196} rx="6"
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <text x={579} y={322} textAnchor="middle" fill={P.ink} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Property Summary</text>
            {[
              { prop: "Temperature", eq: "T = 2E_kin/(3Nk_B)", color: P.amber },
              { prop: "Pressure", eq: "P = NkT/V + virial", color: P.green },
              { prop: "RDF g(r)", eq: "pair correlation", color: P.purple },
              { prop: "Diffusion", eq: "D = MSD/(6t)", color: P.teal },
              { prop: "Energy", eq: "E = KE + PE (const)", color: P.blue },
              { prop: "Heat Capacity", eq: "C_V = <δE²>/(kT²)", color: P.pink },
            ].map((row, i) => (
              <g key={i} opacity={ease(clamp01((t - 0.63 - i * 0.04) * 5))}>
                <circle cx={432} cy={344 + i * 26} r={4} fill={row.color} opacity={0.8} />
                <text x={442} y={348 + i * 26} fill={row.color} fontSize="13.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{row.prop}</text>
                <text x={542} y={348 + i * 26} fill={P.muted} fontSize="13.5"
                  fontFamily="'Fira Code','Consolas',monospace">{svgFx(row.eq)}</text>
              </g>
            ))}
          </g>
        </svg>
      );
    }

    // ── 9. SUMMARY ──────────────────────────────────────────────────────
    case "summary": {
      const tOp = ease(clamp01(t * 4));

      const summaryBlocks = [
        {
          title: "Key Equations",
          items: [
            { text: "F = -∇V(r)", color: P.red },
            { text: "V_LJ = 4ε[(σ/r)¹²-(σ/r)⁶]", color: P.green },
            { text: "r(t+Δt) = 2r(t)-r(t-Δt)+a·Δt²", color: P.blue },
            { text: "T = 2E_kin / (3Nk_B)", color: P.amber },
          ],
          delay: 0.05,
          x: 12,
          y: 64,
          w: 368,
          h: 140
        },
        {
          title: "MD Workflow",
          items: [
            { text: "1. Setup: positions, velocities, box", color: P.muted },
            { text: "2. Equilibration: reach steady state", color: P.muted },
            { text: "3. Production: collect trajectory", color: P.muted },
            { text: "4. Analysis: compute properties", color: P.muted },
          ],
          delay: 0.20,
          x: 12,
          y: 214,
          w: 368,
          h: 140
        },
        {
          title: "Common Force Fields",
          items: [
            { text: "Lennard-Jones (noble gases)", color: P.green },
            { text: "EAM (metals)", color: P.blue },
            { text: "Tersoff/REBO (covalent: C, Si)", color: P.amber },
            { text: "OPLS/AMBER/CHARMM (biomolecules)", color: P.purple },
          ],
          delay: 0.35,
          x: 12,
          y: 364,
          w: 368,
          h: 142
        },
      ];

      const recapAtoms = [
        { x: 460, y: 152, r: 12, color: P.blue },
        { x: 520, y: 172, r: 10, color: P.red },
        { x: 580, y: 142, r: 14, color: P.green },
        { x: 640, y: 182, r: 11, color: P.amber },
        { x: 500, y: 212, r: 13, color: P.purple },
        { x: 560, y: 222, r: 10, color: P.teal },
        { x: 620, y: 137, r: 12, color: P.pink },
        { x: 680, y: 202, r: 11, color: P.blue },
        { x: 450, y: 202, r: 10, color: P.red },
        { x: 700, y: 162, r: 9,  color: P.green },
      ];

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <text x={W/2} y={46} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>MD Simulation — Summary</text>
          <rect x={W/2 - ease(clamp01((t-0.02)*3))*160} y={53}
            width={ease(clamp01((t-0.02)*3))*320} height={3} rx="1.5" fill={P.blue} opacity={tOp * 0.85} />

          <line x1={389} y1={64} x2={389} y2={506} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* Summary blocks on left */}
          {summaryBlocks.map((block, bi) => {
            const blockOp = ease(clamp01((t - block.delay) * 4));
            return (
              <g key={bi} opacity={blockOp}>
                <rect x={block.x} y={block.y} width={block.w} height={block.h} rx="7"
                  fill={P.surface} stroke={P.border} strokeWidth="1" />
                <text x={block.x + 14} y={block.y + 24} fill={P.ink} fontSize="14" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{block.title}</text>
                {block.items.map((item, i) => (
                  <text key={i} x={block.x + 16} y={block.y + 50 + i * 24} fill={item.color}
                    fontSize="13.5" fontFamily="'Fira Code','Consolas',monospace"
                    opacity={ease(clamp01((t - block.delay - 0.03 - i * 0.03) * 5))}>
                    {svgFx(item.text)}
                  </text>
                ))}
              </g>
            );
          })}

          {/* RIGHT panel — visual recap */}
          <rect x={398} y={64} width={352} height={338} rx="7"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={ease(clamp01((t-0.10)*4))*0.4} />

          {/* Mini simulation box */}
          <g opacity={ease(clamp01((t-0.15)*4))}>
            <text x={574} y={88} textAnchor="middle" fill={P.blue} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Simulation at a Glance</text>
            <rect x={418} y={98} width={312} height={176} rx="6"
              fill="none" stroke={P.dim} strokeWidth="1" />

            {/* Animated atoms in the recap box */}
            {recapAtoms.map((atom, i) => {
              const jx = 5 * Math.sin(t * 15 + i * 1.8);
              const jy = 4 * Math.cos(t * 12 + i * 2.3);
              return (
                <g key={i} opacity={ease(clamp01((t - 0.18 - i * 0.02) * 5))}>
                  <circle cx={atom.x + jx} cy={atom.y + jy} r={atom.r}
                    fill={atom.color+"25"} stroke={atom.color} strokeWidth="1.5" />
                </g>
              );
            })}

            {/* Bonds between nearby atoms */}
            {[[0,1],[1,2],[2,3],[4,5],[6,7],[8,0],[3,7]].map(([a,b], i) => {
              const jx1 = 5 * Math.sin(t * 15 + a * 1.8);
              const jy1 = 4 * Math.cos(t * 12 + a * 2.3);
              const jx2 = 5 * Math.sin(t * 15 + b * 1.8);
              const jy2 = 4 * Math.cos(t * 12 + b * 2.3);
              return (
                <line key={i} x1={recapAtoms[a].x+jx1} y1={recapAtoms[a].y+jy1}
                  x2={recapAtoms[b].x+jx2} y2={recapAtoms[b].y+jy2}
                  stroke={P.dim} strokeWidth="1" opacity={ease(clamp01((t-0.25)*4))*0.4} />
              );
            })}
          </g>

          {/* Applications box */}
          <g opacity={ease(clamp01((t-0.50)*4))}>
            <rect x={414} y={284} width={320} height={108} rx="6"
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <text x={574} y={306} textAnchor="middle" fill={P.ink} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Applications</text>
            <text x={574} y={330} textAnchor="middle" fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">
              Materials science · Drug discovery · Polymers
            </text>
            <text x={574} y={352} textAnchor="middle" fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">
              Protein folding · Nanotech · Phase transitions
            </text>
            <text x={574} y={376} textAnchor="middle" fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">
              LAMMPS · GROMACS · NAMD · VASP (AIMD)
            </text>
          </g>

          {/* Final badge */}
          <g opacity={ease(clamp01((t-0.70)*4))}>
            <rect x={398} y={412} width={352} height={94} rx="8"
              fill={P.ok+"10"} stroke={P.ok+"50"} strokeWidth="1.5" />
            <text x={574} y={438} textAnchor="middle" fill={P.ok} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">MD: the computational microscope</text>
            <text x={574} y={462} textAnchor="middle" fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">
              Watching atoms move 1 fs at a time
            </text>
            <text x={574} y={486} textAnchor="middle" fill={P.muted} fontSize="13.5"
              fontFamily="'Inter',sans-serif">
              Habibur Rahman · LBNL · mhrahman@lbl.gov
            </text>
          </g>
        </svg>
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
      {/* Cinema screen — GPU layer to stop shaking */}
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
        {/* Scene progress bar — no transition to avoid fighting RAF */}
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
          {playing ? "\u23F8" : (sceneIdx === SCENES.length - 1 && progress >= 1) ? "\u21BB" : "\u25B6"}
        </button>
        <button onClick={prevScene} disabled={sceneIdx === 0} style={{
          padding: "7px 15px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx > 0 ? "pointer" : "default",
          color: sceneIdx > 0 ? P.ink : P.dim, fontSize: 15, fontWeight: 500,
          fontFamily: "inherit", textAlign: "center", opacity: sceneIdx > 0 ? 1 : 0.4
        }}>{"\u2190"}</button>
        <button onClick={nextScene} disabled={sceneIdx === SCENES.length - 1} style={{
          padding: "7px 15px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx < SCENES.length - 1 ? "pointer" : "default",
          color: sceneIdx < SCENES.length - 1 ? P.ink : P.dim, fontSize: 15, fontWeight: 500,
          fontFamily: "inherit", textAlign: "center", opacity: sceneIdx < SCENES.length - 1 ? 1 : 0.4
        }}>{"\u2192"}</button>

        {/* Global timeline scrubber */}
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
