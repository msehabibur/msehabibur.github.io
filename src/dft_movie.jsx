import { useState, useEffect, useRef, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// DFT BASICS MOVIE — Density Functional Theory walkthrough (detailed v2)
// ═══════════════════════════════════════════════════════════════════════════

const SVG_TOKEN = /([A-Za-z0-9\u03c1\u03bc\u03b5\u03c3\u03bb\u03bd\u03c9\u03b7\u03b1\u03b2\u03b3\u03b4\u03b8\u03ba\u03c4\u03c6\u03c7\u03c8\u0394\u03a3\u03a8\u03a6\u03a9\u0393\u039b\u03a0\u0398)\]])(?:_(\{[^}]{1,14}\}|[A-Za-z0-9]{1,8})|\^(\{[^}]{1,14}\}|[+\-][A-Za-z0-9]{0,7}|[A-Za-z0-9]{1,8}))/g;
function svgFx(s) {
  if (typeof s !== "string" || !/[_^]/.test(s)) return s;
  const out = [];
  let last = 0, m, k = 0;
  SVG_TOKEN.lastIndex = 0;
  while ((m = SVG_TOKEN.exec(s)) !== null) {
    out.push(s.slice(last, m.index) + m[1]);
    const isSub = m[2] !== undefined;
    const body = (isSub ? m[2] : m[3]).replace(/^\{|\}$/g, "");
    out.push(
      <tspan key={k++} baselineShift={isSub ? "sub" : "super"} fontSize="0.72em">
        {body}
      </tspan>
    );
    last = m.index + m[0].length;
  }
  out.push(s.slice(last));
  return out;
}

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
  { id: "title",          label: "DFT",                  duration: 4500 },
  { id: "many_body",      label: "Many-Body Problem",   duration: 8000 },
  { id: "born_opp",       label: "Born-Oppenheimer",    duration: 7000 },
  { id: "hohenberg_kohn", label: "Hohenberg-Kohn",      duration: 8500 },
  { id: "kohn_sham",      label: "Kohn-Sham Equations", duration: 9000 },
  { id: "xc_functional",  label: "XC Functional",       duration: 8000 },
  { id: "scf_cycle",      label: "SCF Cycle",           duration: 9000 },
  { id: "basis_sets",     label: "Basis Sets",          duration: 8000 },
  { id: "output",         label: "DFT Outputs",         duration: 8000 },
];

const ease    = t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
const lerp    = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const clamp01 = t => Math.max(0, Math.min(1, t));

export default function DFTMovieModule() {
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

  const t = progress;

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
    const W = 720, H = 556;
    const LX = 12, LW = 326, RX = 350, RW = 358;

    switch (scene.id) {

    // ── 1. TITLE ─────────────────────────────────────────────────────────
    case "title": {
      const tOp  = ease(clamp01(t * 3));
      const sOp  = ease(clamp01((t - 0.25) * 3));
      const aOp  = ease(clamp01((t - 0.50) * 3));
      const eqOp = ease(clamp01((t - 0.72) * 4));

      // Orbiting electron angle
      const eAngle = t * Math.PI * 4;
      const eOrbitRx = 72, eOrbitRy = 28;
      const atomCy = 212;
      const ex = W/2 + eOrbitRx * Math.cos(eAngle);
      const ey = atomCy + eOrbitRy * Math.sin(eAngle);

      // Density cloud circles (|psi|^2)
      const cloudRadii = [18, 30, 44, 58, 72];

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          {/* Grid lines */}
          {Array.from({ length: 19 }).map((_, i) => (
            <line key={i} x1={0} y1={i*30} x2={W} y2={i*30} stroke={P.dim} strokeWidth="0.3" opacity={0.12} />
          ))}
          <g transform="translate(0, 8)">

          {/* Density cloud */}
          {cloudRadii.map((r, i) => (
            <circle key={i} cx={W/2} cy={atomCy} r={r}
              fill="none" stroke={P.blue}
              strokeWidth={i === 0 ? 1.5 : 0.8}
              opacity={tOp * (0.30 - i * 0.04)} />
          ))}

          {/* Orbital ellipses (3 planes) */}
          {[0, 60, 120].map((rot, i) => (
            <ellipse key={i} cx={W/2} cy={atomCy}
              rx={eOrbitRx} ry={eOrbitRy}
              fill="none" stroke={P.blue} strokeWidth="0.8"
              opacity={tOp * 0.25}
              transform={`rotate(${rot} ${W/2} ${atomCy})`} />
          ))}

          {/* Nucleus */}
          <circle cx={W/2} cy={atomCy} r={12} fill={P.red} opacity={tOp * 0.9} />
          <text x={W/2} y={atomCy+4.5} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>+</text>

          {/* Orbiting electron */}
          <circle cx={ex} cy={ey} r={5} fill={P.blue} opacity={tOp * 0.95} />
          <circle cx={ex} cy={ey} r={9} fill="none" stroke={P.blue} strokeWidth="1" opacity={tOp * 0.35} />

          {/* Title */}
          <text x={W/2} y={64} textAnchor="middle" fill={P.ink} fontSize="30" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Density Functional Theory</text>

          {/* Animated underline */}
          <rect x={W/2 - ease(clamp01((t-0.1)*3))*180} y={76}
            width={ease(clamp01((t-0.1)*3))*360} height={3} rx="1.5" fill={P.blue} opacity={tOp * 0.85} />

          <text x={W/2} y={104} textAnchor="middle" fill={P.muted} fontSize="15"
            fontFamily="'Inter',sans-serif" opacity={sOp}>
            From Many-Body Problem to Practical Calculation
          </text>

          {/* KS equation box — large prominent block */}
          <rect x={W/2-330} y={310} width={660} height={186} rx="14"
            fill={P.surface} stroke={P.border} strokeWidth="1.5" opacity={eqOp} />
          <rect x={W/2-330} y={310} width={660} height={4} rx="2" fill={P.purple} opacity={eqOp} />
          <text x={W/2} y={342} textAnchor="middle" fill={P.purple} fontSize="15" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={eqOp}>Kohn-Sham Equation — The Heart of DFT</text>
          <text x={W/2} y={384} textAnchor="middle" fill={P.green} fontSize="17" fontWeight="500"
            fontFamily="'Fira Code','Consolas',monospace" opacity={eqOp}>{svgFx("[-½∇² + v_ext(r) + v_H(r) + v_xc(r)] φᵢ(r) = εᵢ φᵢ(r)")}</text>
          <line x1={W/2-290} y1={404} x2={W/2+290} y2={404} stroke={P.border} strokeWidth="0.8" opacity={eqOp * 0.5} />
          <text x={W/2-210} y={432} textAnchor="middle" fill={P.amber} fontSize="12.5" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={eqOp * 0.9}>{svgFx("v_ext = nuclear pull")}</text>
          <text x={W/2} y={432} textAnchor="middle" fill={P.blue} fontSize="12.5" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={eqOp * 0.9}>{svgFx("v_H = e⁻ repulsion")}</text>
          <text x={W/2+210} y={432} textAnchor="middle" fill={P.pink} fontSize="12.5" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={eqOp * 0.9}>{svgFx("v_xc = quantum fix")}</text>
          <text x={W/2} y={468} textAnchor="middle" fill={P.muted} fontSize="12.5"
            fontFamily="'Inter',sans-serif" opacity={eqOp * 0.85}>Solve for each orbital φᵢ → get density → repeat until self-consistent</text>
          </g>
        </svg>
      );
    }

    // ── 2. MANY-BODY PROBLEM ──────────────────────────────────────────────
    case "many_body": {
      const tOp = ease(clamp01(t * 4));

      const lines = [
        { text: "The Problem:",                    color: P.blue,   delay: 0.04 },
        { text: "Electrons and nuclei interact",   color: P.ink,    delay: 0.10 },
        { text: "through 4 types of forces:",      color: P.ink,    delay: 0.14 },
        { text: "",                                color: P.muted,  delay: 0.17 },
        { text: "1. Electrons move (kinetic E)",   color: P.green,  delay: 0.20 },
        { text: "",                                color: P.muted,  delay: 0.24 },
        { text: "2. Electrons repel each other",   color: P.warn,   delay: 0.27 },
        { text: "   (this is the HARD part!)",     color: P.warn,   delay: 0.31 },
        { text: "",                                color: P.muted,  delay: 0.34 },
        { text: "3. Nuclei attract electrons",     color: P.amber,  delay: 0.37 },
        { text: "",                                color: P.muted,  delay: 0.41 },
        { text: "4. Nuclei move (very slowly)",    color: P.purple, delay: 0.44 },
        { text: "",                                color: P.muted,  delay: 0.48 },
        { text: "To solve exactly, you need the",  color: P.ink,    delay: 0.52 },
        { text: "position of every electron at",   color: P.ink,    delay: 0.56 },
        { text: "once: 3 coords × N electrons",    color: P.ink,    delay: 0.60 },
        { text: "",                                color: P.muted,  delay: 0.64 },
        { text: "N=10 → need ~10³⁰ numbers!",     color: P.red,    delay: 0.67 },
        { text: "This is completely impossible.",   color: P.red,    delay: 0.72 },
      ];

      const boxX = RX + 16, boxY = 78;
      const electrons = [
        { x: 64,  y: 54  },
        { x: 152, y: 36  },
        { x: 238, y: 66  },
        { x: 74,  y: 148 },
        { x: 184, y: 132 },
        { x: 268, y: 168 },
      ];
      const nuclei = [
        { x: 118, y: 98,  Z: "11" },
        { x: 218, y: 110, Z: "8"  },
      ];

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>The Many-Body Problem</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT panel */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {lines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={70 + i*23} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT panel */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={RX+RW/2} y={68} textAnchor="middle" fill={P.blue} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            N electrons + M nuclei
          </text>

          {/* Box for particles */}
          <rect x={boxX} y={boxY} width={RW-32} height={212} rx="6"
            fill="none" stroke={P.dim} strokeWidth="1" opacity={ease(clamp01((t-0.08)*5))*0.6} />

          {/* e-e repulsion arrows */}
          {electrons.map((e1, i) => electrons.map((e2, j) => {
            if (j <= i) return null;
            const op = ease(clamp01((t-0.32)*5)) * 0.3;
            return (
              <line key={`ee-${i}-${j}`}
                x1={boxX+e1.x} y1={boxY+e1.y} x2={boxX+e2.x} y2={boxY+e2.y}
                stroke={P.warn} strokeWidth="0.9" opacity={op} strokeDasharray="3,2" />
            );
          }))}

          {/* e-nucleus attraction arrows */}
          {electrons.map((e, i) => nuclei.map((n, j) => {
            const op = ease(clamp01((t-0.38)*5)) * 0.45;
            return (
              <line key={`en-${i}-${j}`}
                x1={boxX+e.x} y1={boxY+e.y} x2={boxX+n.x} y2={boxY+n.y}
                stroke={P.green} strokeWidth="1" opacity={op} strokeDasharray="2,3" />
            );
          }))}

          {/* Electrons */}
          {electrons.map((e, i) => {
            const op = ease(clamp01((t - 0.10 - i*0.05) * 5));
            return (
              <g key={i} opacity={op}>
                <circle cx={boxX+e.x} cy={boxY+e.y} r={13} fill={P.blue+"28"} stroke={P.blue} strokeWidth="1.5" />
                <text x={boxX+e.x} y={boxY+e.y+4} textAnchor="middle" fill={P.blue}
                  fontSize="11.5" fontWeight="500" fontFamily="'Inter',sans-serif">e⁻</text>
              </g>
            );
          })}

          {/* Nuclei */}
          {nuclei.map((n, i) => {
            const op = ease(clamp01((t - 0.08 - i*0.08) * 5));
            return (
              <g key={i} opacity={op}>
                <circle cx={boxX+n.x} cy={boxY+n.y} r={22} fill={P.red+"28"} stroke={P.red} strokeWidth="2" />
                <text x={boxX+n.x} y={boxY+n.y-3} textAnchor="middle" fill={P.red}
                  fontSize="11.5" fontFamily="'Inter',sans-serif">Z={n.Z}</text>
                <text x={boxX+n.x} y={boxY+n.y+13} textAnchor="middle" fill={P.red}
                  fontSize="12.5" fontWeight="500" fontFamily="'Inter',sans-serif">+</text>
              </g>
            );
          })}

          {/* Legend */}
          <g opacity={ease(clamp01((t-0.55)*4))}>
            <rect x={RX+16} y={302} width={RW-32} height={116} rx="6"
              fill={P.panel} stroke={P.border} strokeWidth="1" />
            <circle cx={RX+36} cy={322} r={7} fill={P.blue+"28"} stroke={P.blue} strokeWidth="1.5"/>
            <text x={RX+54} y={326} fill={P.blue} fontSize="12" fontFamily="'Inter',sans-serif">electrons (blue)</text>
            <circle cx={RX+36} cy={347} r={9} fill={P.red+"28"} stroke={P.red} strokeWidth="2"/>
            <text x={RX+54} y={351} fill={P.red} fontSize="12" fontFamily="'Inter',sans-serif">nuclei (red, +)</text>
            <line x1={RX+24} y1={372} x2={RX+48} y2={372} stroke={P.warn} strokeWidth="1.5" strokeDasharray="3,2"/>
            <text x={RX+54} y={376} fill={P.warn} fontSize="12" fontFamily="'Inter',sans-serif">e⁻-e⁻ repulsion</text>
            <line x1={RX+24} y1={397} x2={RX+48} y2={397} stroke={P.green} strokeWidth="1.5" strokeDasharray="2,3"/>
            <text x={RX+54} y={401} fill={P.green} fontSize="12" fontFamily="'Inter',sans-serif">e⁻-nucleus attraction</text>
          </g>

          {/* Complexity badge */}
          <g opacity={ease(clamp01((t-0.72)*4))}>
            <rect x={RX+16} y={428} width={RW-32} height={88} rx="6"
              fill={P.red+"12"} stroke={P.red+"55"} strokeWidth="1.5" />
            <text x={RX+RW/2} y={452} textAnchor="middle" fill={P.red} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Exponential Wall!</text>
            <text x={RX+RW/2} y={476} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">Ψ lives in 3N-dimensional space</text>
            <text x={RX+RW/2} y={499} textAnchor="middle" fill={P.warn} fontSize="12" fontWeight="500"
              fontFamily="'Inter',sans-serif">N=10 → ~10³⁰ numbers → intractable</text>
          </g>
          </g>
        </svg>
      );
    }

    // ── 3. BORN-OPPENHEIMER ───────────────────────────────────────────────
    case "born_opp": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "Key idea: separate fast & slow", color: P.blue,   delay: 0.04 },
        { text: "",                              color: P.muted,  delay: 0.08 },
        { text: "A proton is 1836× heavier",     color: P.amber,  delay: 0.11 },
        { text: "than an electron",               color: P.amber,  delay: 0.15 },
        { text: "→ nuclei move much slower!",     color: P.green,  delay: 0.19 },
        { text: "",                              color: P.muted,  delay: 0.23 },
        { text: "So we can:",                    color: P.blue,   delay: 0.26 },
        { text: "1. Freeze the nuclei in place", color: P.ink,    delay: 0.30 },
        { text: "2. Solve for electrons only",   color: P.ink,    delay: 0.34 },
        { text: "3. Get the energy at that",     color: P.ink,    delay: 0.38 },
        { text: "   nuclear arrangement",         color: P.ink,    delay: 0.42 },
        { text: "",                              color: P.muted,  delay: 0.46 },
        { text: "Repeat for different nuclear",  color: P.purple, delay: 0.49 },
        { text: "positions → you map out the",   color: P.purple, delay: 0.53 },
        { text: "Potential Energy Surface (PES)", color: P.green,  delay: 0.57 },
        { text: "",                              color: P.muted,  delay: 0.61 },
        { text: "PES tells nuclei where to go:", color: P.teal,   delay: 0.64 },
        { text: "the valley = equilibrium",       color: P.teal,   delay: 0.68 },
        { text: "structure of the material",      color: P.muted,  delay: 0.72 },
      ];

      // Animated electrons on fast orbits
      const fastAngle = t * Math.PI * 8;
      const ePts = [
        { cx: 112, cy: 154, rx: 52, ry: 24, phase: 0.0 },
        { cx: 112, cy: 154, rx: 34, ry: 44, phase: 0.3 },
        { cx: 246, cy: 154, rx: 50, ry: 26, phase: 0.6 },
        { cx: 179, cy: 154, rx: 82, ry: 32, phase: 0.15 },
      ];
      // Slow nuclei positions (barely move)
      const nucPos = [
        { x: 112, y: 154 },
        { x: 246, y: 154 },
      ];
      const pesX0 = RX + 42, pesX1 = RX + RW - 18, pesW = pesX1 - pesX0;
      const pesCx = pesX0 + pesW / 2;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Born-Oppenheimer Approximation</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={70+i*23} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />

          {/* Timescale labels */}
          <g opacity={ease(clamp01((t-0.10)*5))}>
            <text x={RX+RW/2} y={68} textAnchor="middle" fill={P.blue} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Two Timescales</text>
          </g>

          {/* Electron cloud shading */}
          {ePts.map((o, i) => {
            const op = ease(clamp01((t - 0.12 - i*0.05) * 5));
            return (
              <ellipse key={`cloud-${i}`} cx={RX+o.cx} cy={o.cy}
                rx={o.rx} ry={o.ry}
                fill={P.blue+"0a"} stroke={P.blue} strokeWidth="0.8"
                opacity={op * 0.5} />
            );
          })}

          {/* Animated electrons */}
          {ePts.map((o, i) => {
            const angle = fastAngle + o.phase * Math.PI * 2;
            const ex = RX + o.cx + o.rx * Math.cos(angle);
            const ey = o.cy + o.ry * Math.sin(angle);
            const op = ease(clamp01((t - 0.15 - i*0.05) * 5));
            return (
              <circle key={`el-${i}`} cx={ex} cy={ey} r={5}
                fill={P.blue} opacity={op * 0.9} />
            );
          })}

          {/* Nuclei (fixed) */}
          {nucPos.map((n, i) => {
            const op = ease(clamp01((t - 0.10 - i*0.06) * 5));
            return (
              <g key={`nuc-${i}`} opacity={op}>
                <circle cx={RX+n.x} cy={n.y} r={15} fill={P.red+"25"} stroke={P.red} strokeWidth="2"/>
                <line x1={RX+n.x-10} y1={n.y} x2={RX+n.x+10} y2={n.y} stroke={P.red} strokeWidth="2.5"/>
                <line x1={RX+n.x} y1={n.y-10} x2={RX+n.x} y2={n.y+10} stroke={P.red} strokeWidth="2.5"/>
                <text x={RX+n.x} y={n.y+34} textAnchor="middle" fill={P.red} fontSize="11.5"
                  fontFamily="'Inter',sans-serif">{svgFx(`R_${i+1} fixed`)}</text>
              </g>
            );
          })}

          {/* Speed labels */}
          <g opacity={ease(clamp01((t-0.40)*5))}>
            <text x={RX+RW/2} y={224} textAnchor="middle" fill={P.blue} fontSize="12.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">electrons: fast (fs timescale)</text>
            <text x={RX+RW/2} y={246} textAnchor="middle" fill={P.red} fontSize="12.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">nuclei: slow (ps timescale)</text>
          </g>

          {/* PES diagram */}
          <g opacity={ease(clamp01((t-0.55)*4))}>
            <text x={RX+RW/2} y={286} textAnchor="middle" fill={P.amber} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">Potential Energy Surface E(R)</text>
            {/* Axes */}
            <line x1={pesX0} y1={480} x2={pesX1} y2={480} stroke={P.muted} strokeWidth="1"/>
            <line x1={pesX0} y1={306} x2={pesX0} y2={480} stroke={P.muted} strokeWidth="1"/>
            <text x={pesCx} y={506} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">Nuclear coordinate R</text>
            <text x={RX+24} y={393} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif" transform={`rotate(-90 ${RX+24} 393)`}>E (eV)</text>
            {/* PES valley curve */}
            <path d={Array.from({length:50}, (_,i) => {
              const frac = i / 49;
              const u = frac * 2 - 1;
              const x = pesX0 + 8 + frac * (pesW - 16);
              const y = 452 - 128 * u * u;
              return `${i===0?'M':'L'}${x},${y}`;
            }).join(' ')} fill="none" stroke={P.green} strokeWidth="2.4"/>
            {/* Equilibrium marker */}
            <circle cx={pesCx} cy={452} r={5.5} fill={P.amber} opacity={0.95}/>
            <line x1={pesCx} y1={452} x2={pesCx} y2={480} stroke={P.amber} strokeWidth="1.2" strokeDasharray="4,3" opacity={0.65}/>
            <text x={pesCx+12} y={442} fill={P.amber} fontSize="12" fontWeight="500"
              fontFamily="'Inter',sans-serif">{svgFx("R_eq")}</text>
          </g>
          </g>
        </svg>
      );
    }

    // ── 4. HOHENBERG-KOHN ─────────────────────────────────────────────────
    case "hohenberg_kohn": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "Two Breakthrough Theorems (1964)", color: P.amber, delay: 0.04 },
        { text: "",                               color: P.muted,  delay: 0.08 },
        { text: "Theorem 1:",                     color: P.blue,   delay: 0.11 },
        { text: "The electron density n(r)",      color: P.ink,    delay: 0.15 },
        { text: "uniquely determines everything", color: P.ink,    delay: 0.19 },
        { text: "about the ground state.",         color: P.ink,    delay: 0.23 },
        { text: "",                               color: P.muted,  delay: 0.27 },
        { text: "Theorem 2:",                     color: P.purple, delay: 0.30 },
        { text: "The true density minimizes",     color: P.ink,    delay: 0.34 },
        { text: "the total energy. Any wrong",    color: P.ink,    delay: 0.38 },
        { text: "density gives higher energy.",    color: P.ink,    delay: 0.42 },
        { text: "",                               color: P.muted,  delay: 0.46 },
        { text: "Why this changes everything:",   color: P.green,  delay: 0.49 },
        { text: "The wavefunction Ψ lives in",    color: P.muted,  delay: 0.53 },
        { text: "3N dimensions (N = # electrons)", color: P.muted, delay: 0.57 },
        { text: "",                               color: P.muted,  delay: 0.61 },
        { text: "But the density n(r) lives in",  color: P.pink,   delay: 0.64 },
        { text: "just 3 dimensions!",              color: P.pink,   delay: 0.68 },
        { text: "100 electrons: 300D → 3D",        color: P.pink,   delay: 0.72 },
      ];

      // Triangle nodes — apex up, centred in right panel
      const triCx = RX + RW/2;
      const triNodes = [
        { label: "v_ext(r)",   sub: "external potential", x: triCx,      y: 114, w: 152, col: P.amber  },
        { label: "n(r)",       sub: "ground density",     x: triCx - 92, y: 284, w: 142, col: P.green  },
        { label: "Ψ(r₁…r_N)",  sub: "many-body Ψ",        x: triCx + 92, y: 284, w: 146, col: P.purple },
      ];

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Hohenberg-Kohn Theorems</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={70+i*23} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />

          <text x={triCx} y={68} textAnchor="middle" fill={P.amber} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            The HK Triangle
          </text>

          {/* Triangle edges */}
          <g opacity={ease(clamp01((t - 0.28) * 5))}>
            {/* n(r) -> v_ext(r) */}
            <line x1={triCx - 76} y1={258} x2={triCx - 24} y2={144} stroke={P.blue} strokeWidth="1.6" strokeDasharray="5,3"/>
            <polygon points={`${triCx-28},${142} ${triCx-19},${146} ${triCx-20},${136}`} fill={P.blue}/>
            <rect x={triCx - 102} y={187} width={52} height={20} rx="4" fill={P.bg}/>
            <text x={triCx - 76} y={201} textAnchor="middle" fill={P.blue} fontSize="11.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">HK1</text>
          </g>
          <g opacity={ease(clamp01((t - 0.36) * 5))}>
            {/* v_ext(r) -> Psi */}
            <line x1={triCx + 24} y1={144} x2={triCx + 76} y2={252} stroke={P.ink} strokeWidth="1.6" strokeDasharray="5,3"/>
            <polygon points={`${triCx+71},${252} ${triCx+80},${248} ${triCx+80},${259}`} fill={P.ink}/>
            <rect x={triCx + 24} y={187} width={88} height={20} rx="4" fill={P.bg}/>
            <text x={triCx + 68} y={201} textAnchor="middle" fill={P.ink} fontSize="11.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">Schrödinger</text>
          </g>
          <g opacity={ease(clamp01((t - 0.44) * 5))}>
            {/* Psi -> n(r) */}
            <line x1={triCx + 18} y1={284} x2={triCx - 12} y2={284} stroke={P.teal} strokeWidth="1.8" strokeDasharray="4,2"/>
            <polygon points={`${triCx-12},${280} ${triCx-12},${288} ${triCx-20},${284}`} fill={P.teal}/>
            <text x={triCx} y={332} textAnchor="middle" fill={P.teal} fontSize="11.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">density def.</text>
          </g>

          {/* Triangle nodes */}
          {triNodes.map((n, i) => {
            const op = ease(clamp01((t - 0.18 - i*0.08) * 5));
            return (
              <g key={i} opacity={op}>
                <rect x={n.x - n.w/2} y={n.y - 24} width={n.w} height={48} rx="10"
                  fill={n.col+"1a"} stroke={n.col+"90"} strokeWidth="1.8"/>
                <text x={n.x} y={n.y - 3} textAnchor="middle" fill={n.col} fontSize="13" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{svgFx(n.label)}</text>
                <text x={n.x} y={n.y + 15} textAnchor="middle" fill={P.muted} fontSize="11.5"
                  fontFamily="'Inter',sans-serif">{svgFx(n.sub)}</text>
              </g>
            );
          })}

          {/* Dimensionality reduction visual — centred below triangle */}
          <g opacity={ease(clamp01((t-0.62)*4))}>
            <rect x={RX+16} y={356} width={RW-32} height={154} rx="8"
              fill={P.panel} stroke={P.border} strokeWidth="1"/>
            <text x={triCx} y={384} textAnchor="middle" fill={P.pink} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">Dimensionality Reduction</text>
            {/* 3N box */}
            <rect x={triCx-122} y={404} width={96} height={42} rx="6" fill={P.warn+"20"} stroke={P.warn} strokeWidth="1.5"/>
            <text x={triCx-74} y={430} textAnchor="middle" fill={P.warn} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">3N = 300</text>
            {/* Arrow */}
            <line x1={triCx-20} y1={425} x2={triCx+22} y2={425} stroke={P.green} strokeWidth="2.2"/>
            <polygon points={`${triCx+22},${420} ${triCx+22},${430} ${triCx+31},${425}`} fill={P.green}/>
            <text x={triCx+2} y={415} textAnchor="middle" fill={P.green} fontSize="11.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">HK</text>
            {/* 3D box */}
            <rect x={triCx+36} y={404} width={80} height={42} rx="6" fill={P.green+"20"} stroke={P.green} strokeWidth="1.5"/>
            <text x={triCx+76} y={430} textAnchor="middle" fill={P.green} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">3D</text>
            <text x={triCx} y={482} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">n(r) encodes the full ground state</text>
          </g>
          </g>
        </svg>
      );
    }

    // ── 5. KOHN-SHAM ─────────────────────────────────────────────────────
    case "kohn_sham": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "The Kohn-Sham Trick (1965)",     color: P.purple, delay: 0.04 },
        { text: "",                               color: P.muted,  delay: 0.08 },
        { text: "Replace interacting electrons",  color: P.blue,   delay: 0.11 },
        { text: "with fictional independent ones", color: P.blue,  delay: 0.15 },
        { text: "that give the same density!",    color: P.blue,   delay: 0.19 },
        { text: "",                               color: P.muted,  delay: 0.23 },
        { text: "Each electron feels 3 things:",  color: P.purple, delay: 0.26 },
        { text: "",                               color: P.muted,  delay: 0.30 },
        { text: "1. Nuclear attraction",          color: P.amber,  delay: 0.33 },
        { text: "   (pulled toward nuclei)",       color: P.muted,  delay: 0.37 },
        { text: "",                               color: P.muted,  delay: 0.40 },
        { text: "2. Hartree repulsion",           color: P.blue,   delay: 0.43 },
        { text: "   (repelled by other e\u207B)",  color: P.muted,  delay: 0.47 },
        { text: "",                               color: P.muted,  delay: 0.50 },
        { text: "3. XC correction",               color: P.pink,   delay: 0.53 },
        { text: "   (quantum exchange + corr.)",  color: P.warn,   delay: 0.57 },
        { text: "   This part is approximate!",   color: P.warn,   delay: 0.61 },
        { text: "",                               color: P.muted,  delay: 0.65 },
        { text: "Solve for each orbital, get",    color: P.ok,     delay: 0.68 },
        { text: "density, repeat until stable",   color: P.ok,     delay: 0.72 },
      ];

      // Circular SCF flowchart
      const fcCx = RX + RW/2;
      const fcCy = 224;
      const fcRx = 112, fcRy = 102;
      const fcNodes = [
        { label: "Initial n(r)", sub: "guess",          angle: -90, col: P.blue   },
        { label: "Build v_KS",   sub: "v_ext+v_H+v_xc", angle: -18, col: P.purple },
        { label: "Solve KS",     sub: "get φᵢ, εᵢ",     angle: 54,  col: P.amber  },
        { label: "New n(r)",     sub: "Σᵢ fᵢ |φᵢ|²",    angle: 126, col: P.green  },
        { label: "Converged?",   sub: "|Δn| < tol",     angle: 198, col: P.ok     },
      ];

      // Moving dot along the ellipse
      const dotAngle = (t * 2.5 % 1) * 2 * Math.PI - Math.PI/2;
      const dotX = fcCx + fcRx * Math.cos(dotAngle);
      const dotY = fcCy + fcRy * Math.sin(dotAngle);

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Kohn-Sham Equations</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={66+i*22} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={fcCx} y={68} textAnchor="middle" fill={P.purple} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            SCF Flowchart
          </text>

          {/* Ring track */}
          <ellipse cx={fcCx} cy={fcCy} rx={fcRx} ry={fcRy} fill="none" stroke={P.dim}
            strokeWidth="1.4" opacity={ease(clamp01((t-0.15)*5))*0.55} strokeDasharray="6,4"/>

          {/* Moving dot */}
          {ease(clamp01((t-0.35)*4)) > 0 && (
            <circle cx={dotX} cy={dotY} r={6.5} fill={P.amber}
              opacity={ease(clamp01((t-0.35)*4))*0.9}/>
          )}

          {/* Nodes */}
          {fcNodes.map((node, i) => {
            const op = ease(clamp01((t - 0.18 - i*0.07) * 5));
            const rad = (node.angle * Math.PI) / 180;
            const nx = fcCx + fcRx * Math.cos(rad);
            const ny = fcCy + fcRy * Math.sin(rad);
            return (
              <g key={i} opacity={op}>
                <rect x={nx - 58} y={ny - 22} width={116} height={44} rx="10"
                  fill={P.bg} stroke={node.col+"90"} strokeWidth="1.8"/>
                <rect x={nx - 58} y={ny - 22} width={116} height={44} rx="10"
                  fill={node.col+"18"}/>
                <text x={nx} y={ny - 3} textAnchor="middle" fill={node.col}
                  fontSize="12" fontWeight="500" fontFamily="'Inter',sans-serif">{svgFx(node.label)}</text>
                <text x={nx} y={ny + 14} textAnchor="middle" fill={P.muted}
                  fontSize="11.5" fontFamily="'Inter',sans-serif">{svgFx(node.sub)}</text>
              </g>
            );
          })}

          {/* Yes/No feedback */}
          <g opacity={ease(clamp01((t-0.72)*4))}>
            <text x={fcCx - 98} y={146} textAnchor="middle" fill={P.warn} fontSize="11.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">No (loop)</text>
            <line x1={fcCx} y1={336} x2={fcCx} y2={370} stroke={P.ok} strokeWidth="2"/>
            <polygon points={`${fcCx-4},${366} ${fcCx+4},${366} ${fcCx},${374}`} fill={P.ok}/>
            <text x={fcCx + 24} y={358} fill={P.ok} fontSize="12" fontWeight="500"
              fontFamily="'Inter',sans-serif">Yes</text>
          </g>

          {/* Output box */}
          <g opacity={ease(clamp01((t-0.83)*4))}>
            <rect x={RX+16} y={378} width={RW-32} height={134} rx="8"
              fill={P.ok+"12"} stroke={P.ok+"50"} strokeWidth="1.5"/>
            <text x={fcCx} y={404} textAnchor="middle" fill={P.ok} fontSize="14" fontWeight="500"
              fontFamily="'Inter',sans-serif">Converged!</text>
            <text x={fcCx} y={430} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">{svgFx("Output: E_tot, n(r), {φᵢ}, {εᵢ}")}</text>
            <text x={fcCx} y={456} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">→ band structure, forces, DOS</text>
            <text x={fcCx} y={484} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif">typical: 20–100 SCF iterations</text>
          </g>
          </g>
        </svg>
      );
    }

    // ── 6. XC FUNCTIONAL ─────────────────────────────────────────────────
    case "xc_functional": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "The XC Functional",               color: P.pink,   delay: 0.04 },
        { text: "Nobody knows the exact form!",     color: P.warn,   delay: 0.08 },
        { text: "We use approximations:",           color: P.muted,  delay: 0.12 },
        { text: "",                                color: P.muted,  delay: 0.16 },
        { text: "LDA: pretend electrons are a",     color: P.blue,   delay: 0.19 },
        { text: "uniform gas. Simplest, cheapest.", color: P.muted,  delay: 0.23 },
        { text: "",                                color: P.muted,  delay: 0.27 },
        { text: "GGA (PBE): also look at how",     color: P.green,  delay: 0.30 },
        { text: "fast density changes. Better",     color: P.muted,  delay: 0.34 },
        { text: "for molecules and surfaces.",      color: P.muted,  delay: 0.38 },
        { text: "",                                color: P.muted,  delay: 0.42 },
        { text: "meta-GGA: adds kinetic energy",   color: P.teal,   delay: 0.45 },
        { text: "density info. Even more accurate.", color: P.muted, delay: 0.49 },
        { text: "",                                color: P.muted,  delay: 0.53 },
        { text: "Hybrid (HSE06): mixes in 25%",    color: P.purple, delay: 0.56 },
        { text: "exact exchange from HF theory.",   color: P.muted,  delay: 0.60 },
        { text: "Best for band gaps, expensive.",   color: P.muted,  delay: 0.64 },
        { text: "",                                color: P.muted,  delay: 0.68 },
        { text: "Higher rung = more accurate",     color: P.pink,   delay: 0.71 },
        { text: "but more computationally costly",  color: P.pink,   delay: 0.75 },
      ];

      // Jacob's Ladder rungs
      const rungs = [
        { label: "LDA",          sub: "local density",      col: P.blue,   y: 392, w: 152 },
        { label: "GGA (PBE)",    sub: "density + gradient", col: P.green,  y: 334, w: 180 },
        { label: "meta-GGA",     sub: "+ KE density τ",     col: P.teal,   y: 276, w: 208 },
        { label: "Hybrid HSE06", sub: "25% HF exchange",    col: P.purple, y: 218, w: 236 },
        { label: "RPA / exact",  sub: "full correlation",   col: P.pink,   y: 160, w: 264 },
      ];
      const ladderX = RX + 44;
      const railX1  = ladderX - 8;
      const railX2  = ladderX + 272;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Exchange-Correlation Functionals</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={66+i*22} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />

          <text x={RX+RW/2} y={68} textAnchor="middle" fill={P.amber} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.04)*5))}>
            Jacob's Ladder of DFT
          </text>

          {/* Ladder rails */}
          {ease(clamp01((t-0.14)*5)) > 0 && (() => {
            const op = ease(clamp01((t-0.14)*5));
            return (
              <g opacity={op}>
                <line x1={railX1} y1={144} x2={railX1} y2={448} stroke={P.dim} strokeWidth="3" strokeLinecap="round"/>
                <line x1={railX2} y1={144} x2={railX2} y2={448} stroke={P.dim} strokeWidth="3" strokeLinecap="round"/>
              </g>
            );
          })()}

          {/* Heaven label */}
          <g opacity={ease(clamp01((t-0.16)*5))}>
            <text x={RX+RW/2} y={102} textAnchor="middle" fill={P.amber} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">Chemical Accuracy Heaven</text>
            <line x1={RX+RW/2-88} y1={112} x2={RX+RW/2+88} y2={112} stroke={P.amber} strokeWidth="1" opacity={0.4} strokeDasharray="4,3"/>
          </g>

          {/* Axis labels */}
          <g opacity={ease(clamp01((t-0.18)*5))}>
            <text x={RX+20} y={294} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif" transform={`rotate(-90 ${RX+20} 294)`}>Accuracy</text>
            <text x={RX+RW-16} y={294} textAnchor="middle" fill={P.warn} fontSize="12"
              fontFamily="'Inter',sans-serif" transform={`rotate(90 ${RX+RW-16} 294)`}>Cost</text>
          </g>

          {/* Rung bars */}
          {rungs.map((rung, i) => {
            const op = ease(clamp01((t - 0.22 - i*0.09) * 5));
            return (
              <g key={i} opacity={op}>
                <rect x={ladderX} y={rung.y} width={rung.w} height={46} rx="7"
                  fill={rung.col+"1a"} stroke={rung.col+"80"} strokeWidth="2"/>
                <text x={ladderX+12} y={rung.y+19} fill={rung.col} fontSize="12.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{rung.label}</text>
                <text x={ladderX+12} y={rung.y+37} fill={P.muted} fontSize="11.5"
                  fontFamily="'Inter',sans-serif">{rung.sub}</text>
                {/* Cost indicator dot */}
                <circle cx={ladderX + rung.w - 16} cy={rung.y+23}
                  r={lerp(4, 9.5, i/4)} fill={rung.col} opacity={0.75}/>
              </g>
            );
          })}

          {/* Bottom label */}
          <g opacity={ease(clamp01((t-0.72)*4))}>
            <text x={RX+RW/2} y={478} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">More rungs = more accuracy &amp; cost</text>
            <text x={RX+RW/2} y={502} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">GGA-PBE: workhorse of DFT</text>
          </g>
          </g>
        </svg>
      );
    }

    // ── 7. SCF CYCLE ─────────────────────────────────────────────────────
    case "scf_cycle": {
      const tOp = ease(clamp01(t * 4));

      const steps = [
        { text: "How SCF Works (Na atom):",       color: P.amber,  delay: 0.04 },
        { text: "",                               color: P.muted,  delay: 0.07 },
        { text: "Step 1: Make an initial guess",  color: P.blue,   delay: 0.10 },
        { text: "for the electron density",        color: P.muted,  delay: 0.14 },
        { text: "",                               color: P.muted,  delay: 0.17 },
        { text: "Step 2: Build the effective",    color: P.purple, delay: 0.20 },
        { text: "potential each electron feels",   color: P.muted,  delay: 0.24 },
        { text: "",                               color: P.muted,  delay: 0.27 },
        { text: "Step 3: Solve for orbitals",     color: P.amber,  delay: 0.30 },
        { text: "(where the electrons live)",      color: P.muted,  delay: 0.34 },
        { text: "",                               color: P.muted,  delay: 0.37 },
        { text: "Step 4: Compute new density",    color: P.green,  delay: 0.40 },
        { text: "from the orbitals you found",     color: P.muted,  delay: 0.44 },
        { text: "",                               color: P.muted,  delay: 0.48 },
        { text: "Step 5: Compare old vs new",     color: P.ok,     delay: 0.51 },
        { text: "If they match → done!",          color: P.ok,     delay: 0.55 },
        { text: "If not → go back to step 2",    color: P.warn,   delay: 0.59 },
        { text: "",                               color: P.muted,  delay: 0.63 },
        { text: "Typically converges in",         color: P.teal,   delay: 0.66 },
        { text: "20-100 iterations",               color: P.teal,   delay: 0.70 },
      ];

      // Convergence graph data (energy vs iteration)
      const convData = [
        { iter: 1, E: -161.2  },
        { iter: 2, E: -161.7  },
        { iter: 3, E: -161.84 },
        { iter: 4, E: -161.85 },
        { iter: 5, E: -161.855},
        { iter: 6, E: -161.856},
      ];
      const gX = RX + 44, gW = RW - 64, gYtop = 248, gH = 86;
      const Emin = -161.86, Emax = -161.15;
      const toGx = (iter) => gX + (iter-1)/(5) * gW;
      const toGy = (E) => gYtop + (1 - (E - Emin)/(Emax - Emin)) * gH;

      // SCF cycle nodes (compact version on right)
      const cx = RX + RW/2, cycleRx = 104, cycleRy = 50, cycleY = 144;
      const cycleNodes = [
        { label: "n(r)",     angle: -90, col: P.blue   },
        { label: "v_KS",     angle: -18, col: P.purple },
        { label: "KS solve", angle:  54, col: P.amber  },
        { label: "n_new",    angle: 126, col: P.green  },
        { label: "conv?",    angle: 198, col: P.ok     },
      ];
      const iterCount = Math.min(6, Math.floor(t * 10));

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>SCF Cycle — Na Atom Example</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {steps.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={66+i*22} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={cx} y={66} textAnchor="middle" fill={P.green} fontSize="14" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            SCF Loop
          </text>

          {/* Compact cycle */}
          <ellipse cx={cx} cy={cycleY} rx={cycleRx} ry={cycleRy} fill="none" stroke={P.dim}
            strokeWidth="1.2" opacity={ease(clamp01((t-0.15)*5))*0.55} strokeDasharray="5,3"/>
          {cycleNodes.map((node, i) => {
            const op = ease(clamp01((t-0.18-i*0.06)*5));
            const rad = (node.angle * Math.PI) / 180;
            const nx = cx + cycleRx * Math.cos(rad);
            const ny = cycleY + cycleRy * Math.sin(rad);
            return (
              <g key={i} opacity={op}>
                <rect x={nx - 34} y={ny - 14} width={68} height={28} rx="14"
                  fill={P.bg} stroke={node.col+"85"} strokeWidth="1.5"/>
                <rect x={nx - 34} y={ny - 14} width={68} height={28} rx="14"
                  fill={node.col+"1a"}/>
                <text x={nx} y={ny + 4} textAnchor="middle" fill={node.col}
                  fontSize="11.5" fontWeight="500" fontFamily="'Inter',sans-serif">{svgFx(node.label)}</text>
              </g>
            );
          })}
          <text x={cx} y={cycleY+5} textAnchor="middle" fill={P.amber} fontSize="12.5" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.40)*4))}>
            iter {iterCount}
          </text>

          {/* Convergence graph */}
          <g opacity={ease(clamp01((t-0.55)*4))}>
            <text x={cx} y={232} textAnchor="middle" fill={P.teal} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">Convergence — Na Total Energy</text>
            <line x1={gX} y1={gYtop} x2={gX} y2={gYtop+gH} stroke={P.muted} strokeWidth="1"/>
            <line x1={gX} y1={gYtop+gH} x2={gX+gW} y2={gYtop+gH} stroke={P.muted} strokeWidth="1"/>
            <text x={gX+gW/2} y={gYtop+gH+34} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif">SCF Iteration</text>
            <text x={RX+22} y={gYtop+gH/2} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif" transform={`rotate(-90 ${RX+22} ${gYtop+gH/2})`}>E (eV)</text>
            {/* Converged line */}
            <line x1={gX} y1={toGy(-161.856)} x2={gX+gW} y2={toGy(-161.856)}
              stroke={P.ok} strokeWidth="1" strokeDasharray="4,3" opacity={0.55}/>
            {/* Curve */}
            {convData.map((d, i) => {
              if (i === 0) return null;
              const x1c = toGx(convData[i-1].iter), y1c = toGy(convData[i-1].E);
              const x2c = toGx(d.iter), y2c = toGy(d.E);
              return <line key={i} x1={x1c} y1={y1c} x2={x2c} y2={y2c}
                stroke={P.green} strokeWidth="2.2" strokeLinecap="round"/>;
            })}
            {/* Dots */}
            {convData.map((d, i) => (
              <circle key={i} cx={toGx(d.iter)} cy={toGy(d.E)} r={4}
                fill={i === convData.length-1 ? P.ok : P.green}/>
            ))}
            {/* Axis tick labels */}
            {convData.map((d, i) => (
              <text key={i} x={toGx(d.iter)} y={gYtop+gH+15} textAnchor="middle"
                fill={P.muted} fontSize="11.5" fontFamily="'Inter',sans-serif">{d.iter}</text>
            ))}
          </g>

          {/* Density profile for Na */}
          <g opacity={ease(clamp01((t-0.75)*4))}>
            <text x={cx} y={396} textAnchor="middle" fill={P.purple} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">Na Radial Density n(r)</text>
            <line x1={gX} y1={410} x2={gX} y2={484} stroke={P.muted} strokeWidth="1"/>
            <line x1={gX} y1={484} x2={gX+gW} y2={484} stroke={P.muted} strokeWidth="1"/>
            {/* 1s peak */}
            {Array.from({length:40}, (_,i) => {
              const x = i/39;
              const y = Math.exp(-x*25)*66 + Math.exp(-(x-0.12)*2/0.001)*10
                + Math.exp(-(x-0.25)*2/0.004)*16 + Math.exp(-(x-0.85)*2/0.025)*8;
              const px = gX + x*gW;
              const py = 484 - Math.min(y, 70);
              if (i === 0) return null;
              const px0 = gX + (i-1)/39*gW;
              const py0 = 484 - Math.min(
                Math.exp(-(i-1)/39*25)*66 + Math.exp(-((i-1)/39-0.25)*2/0.004)*16
                + Math.exp(-((i-1)/39-0.85)*2/0.025)*8, 70);
              return <line key={i} x1={px0} y1={py0} x2={px} y2={py}
                stroke={P.blue} strokeWidth="1.8"/>;
            })}
            <text x={gX+16} y={424} fill={P.muted} fontSize="11.5" fontFamily="'Inter',sans-serif">1s</text>
            <text x={gX+gW*0.26} y={454} fill={P.muted} fontSize="11.5" fontFamily="'Inter',sans-serif">2s, 2p</text>
            <text x={gX+gW*0.78} y={468} fill={P.muted} fontSize="11.5" fontFamily="'Inter',sans-serif">3s</text>
            <text x={gX+gW/2} y={508} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif">r (au)</text>
          </g>
          </g>
        </svg>
      );
    }

    // ── 8. BASIS SETS ─────────────────────────────────────────────────────
    case "basis_sets": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "What is a Basis Set?",            color: P.amber,  delay: 0.04 },
        { text: "Building blocks for describing",  color: P.muted,  delay: 0.08 },
        { text: "where electrons can be.",          color: P.muted,  delay: 0.12 },
        { text: "",                               color: P.muted,  delay: 0.16 },
        { text: "For crystals: Plane Waves",      color: P.blue,   delay: 0.19 },
        { text: "Simple sine waves added up.",     color: P.muted,  delay: 0.23 },
        { text: "More waves = sharper picture.",   color: P.muted,  delay: 0.27 },
        { text: "Energy cutoff controls how",      color: P.green,  delay: 0.31 },
        { text: "many waves you include.",          color: P.green,  delay: 0.35 },
        { text: "",                               color: P.muted,  delay: 0.39 },
        { text: "For molecules: Gaussians",       color: P.green,  delay: 0.42 },
        { text: "Atom-centered bell curves.",      color: P.muted,  delay: 0.46 },
        { text: "Good for isolated systems.",      color: P.muted,  delay: 0.50 },
        { text: "",                               color: P.muted,  delay: 0.54 },
        { text: "The core electron trick:",       color: P.purple, delay: 0.57 },
        { text: "Inner electrons rarely change,", color: P.muted,  delay: 0.61 },
        { text: "so replace them with a smooth",  color: P.teal,   delay: 0.65 },
        { text: "effective potential (pseudo-",    color: P.teal,   delay: 0.69 },
        { text: "potential). PAW recovers full",   color: P.pink,   delay: 0.73 },
        { text: "detail near nuclei when needed.", color: P.muted,  delay: 0.77 },
      ];

      const psX0 = RX + 40, psW = RW - 58;
      const bzCx = RX + RW/2, bzCy = 310, bzR = 72;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>Basis Sets &amp; Pseudopotentials</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={66+i*22} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />

          {/* Pseudo vs AE wavefunction diagram */}
          <g opacity={ease(clamp01((t-0.12)*5))}>
            <text x={RX+RW/2} y={66} textAnchor="middle" fill={P.purple} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">Pseudopotential Concept</text>
            <line x1={psX0} y1={150} x2={psX0} y2={80} stroke={P.muted} strokeWidth="1"/>
            <line x1={psX0} y1={150} x2={psX0+psW} y2={150} stroke={P.muted} strokeWidth="1"/>
            <text x={psX0+psW/2} y={166} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif">r</text>
            <text x={RX+20} y={116} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif" transform={`rotate(-90 ${RX+20} 116)`}>ψ(r)</text>

            {/* All-electron wavefunction (oscillates near nucleus) */}
            {Array.from({length:55}, (_,i) => {
              const x0 = i/54; const x1 = (i+1)/54;
              const ae0 = x0 < 0.35
                ? Math.sin(x0*Math.PI*8)*24 * Math.exp(-x0*3)
                : Math.sin(x0*Math.PI*1.5)*16 * Math.exp(-(x0-0.35)*1.5);
              const ae1 = x1 < 0.35
                ? Math.sin(x1*Math.PI*8)*24 * Math.exp(-x1*3)
                : Math.sin(x1*Math.PI*1.5)*16 * Math.exp(-(x1-0.35)*1.5);
              const px0 = psX0+x0*psW, py0 = 115 - ae0;
              const px1 = psX0+x1*psW, py1 = 115 - ae1;
              return <line key={i} x1={px0} y1={py0} x2={px1} y2={py1}
                stroke={P.warn} strokeWidth="1.6" opacity={0.85}/>;
            })}

            {/* Pseudo wavefunction (smooth) */}
            {Array.from({length:55}, (_,i) => {
              const x0 = i/54; const x1 = (i+1)/54;
              const ps = x => Math.sin(x*Math.PI*1.4)*14 * Math.exp(-x*1.2);
              const px0 = psX0+x0*psW, py0 = 115 - ps(x0);
              const px1 = psX0+x1*psW, py1 = 115 - ps(x1);
              return <line key={i} x1={px0} y1={py0} x2={px1} y2={py1}
                stroke={P.teal} strokeWidth="2" strokeDasharray="4,2" opacity={0.9}/>;
            })}

            {/* r_c vertical line */}
            <line x1={psX0+0.35*psW} y1={80} x2={psX0+0.35*psW} y2={150}
              stroke={P.amber} strokeWidth="1.3" strokeDasharray="4,3"/>
            <text x={psX0+0.35*psW+6} y={92} fill={P.amber} fontSize="11.5"
              fontFamily="'Inter',sans-serif">{svgFx("r_c")}</text>

            {/* Legend */}
            <line x1={RX+38} y1={186} x2={RX+62} y2={186} stroke={P.warn} strokeWidth="2"/>
            <text x={RX+68} y={190} fill={P.warn} fontSize="11.5" fontFamily="'Inter',sans-serif">all-electron</text>
            <line x1={RX+192} y1={186} x2={RX+216} y2={186} stroke={P.teal} strokeWidth="2" strokeDasharray="4,2"/>
            <text x={RX+222} y={190} fill={P.teal} fontSize="11.5" fontFamily="'Inter',sans-serif">pseudo</text>
          </g>

          {/* Brillouin Zone */}
          <g opacity={ease(clamp01((t-0.45)*5))}>
            <text x={RX+RW/2} y={220} textAnchor="middle" fill={P.blue} fontSize="13.5" fontWeight="500"
              fontFamily="'Inter',sans-serif">Brillouin Zone &amp; k-points</text>

            {/* Hexagonal BZ */}
            {(() => {
              const pts = Array.from({length:6}, (_,i) => {
                const a = (i*60 - 30)*Math.PI/180;
                return `${bzCx+bzR*Math.cos(a)},${bzCy+bzR*Math.sin(a)}`;
              }).join(' ');
              return <polygon points={pts} fill={P.blue+"0a"} stroke={P.blue+"60"} strokeWidth="1.6"/>;
            })()}

            {/* k-point grid (Monkhorst-Pack) */}
            {Array.from({length:5}, (_,i) => Array.from({length:5}, (_,j) => {
              const kx = bzCx + (i-2)*26;
              const ky = bzCy + (j-2)*26;
              const dist = Math.sqrt((kx-bzCx)**2 + (ky-bzCy)**2);
              if (dist > bzR - 8) return null;
              return <circle key={`${i}-${j}`} cx={kx} cy={ky} r={3.2}
                fill={P.pink} opacity={0.85}/>;
            }))}

            {/* High-symmetry points */}
            {[
              { label: "Γ", x: bzCx,                                   y: bzCy,                                   dx: 10, dy: -4 },
              { label: "K", x: bzCx+bzR,                               y: bzCy,                                   dx: 10, dy: 4  },
              { label: "M", x: bzCx+bzR*Math.cos(30*Math.PI/180),      y: bzCy+bzR*Math.sin(30*Math.PI/180),      dx: 10, dy: 8  },
            ].map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={5} fill={P.amber} opacity={0.9}/>
                <text x={p.x+p.dx} y={p.y+p.dy} fill={P.amber} fontSize="12.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{p.label}</text>
              </g>
            ))}
            <text x={RX+RW/2} y={bzCy+bzR+24} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">5×5 Monkhorst-Pack grid</text>
          </g>

          {/* ENCUT info */}
          <g opacity={ease(clamp01((t-0.72)*4))}>
            <rect x={RX+16} y={422} width={RW-32} height={92} rx="8"
              fill={P.panel} stroke={P.border} strokeWidth="1"/>
            <text x={RX+RW/2} y={446} textAnchor="middle" fill={P.green} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">Convergence Parameters</text>
            <text x={RX+RW/2} y={472} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">{svgFx("E_cut: 300–600 eV (plane waves)")}</text>
            <text x={RX+RW/2} y={496} textAnchor="middle" fill={P.muted} fontSize="12"
              fontFamily="'Inter',sans-serif">k-mesh: denser → better bands</text>
          </g>
          </g>
        </svg>
      );
    }

    // ── 9. DFT OUTPUTS ────────────────────────────────────────────────────
    case "output": {
      const tOp = ease(clamp01(t * 4));

      const eqLines = [
        { text: "What DFT Tells You:",             color: P.ok,     delay: 0.04 },
        { text: "",                               color: P.muted,  delay: 0.07 },
        { text: "1. Total energy",                color: P.blue,   delay: 0.10 },
        { text: "   Is this structure stable?",    color: P.muted,  delay: 0.14 },
        { text: "",                               color: P.muted,  delay: 0.18 },
        { text: "2. Forces on atoms",             color: P.green,  delay: 0.21 },
        { text: "   Which way do atoms want",      color: P.muted,  delay: 0.25 },
        { text: "   to move? (relax structure)",   color: P.muted,  delay: 0.29 },
        { text: "",                               color: P.muted,  delay: 0.33 },
        { text: "3. Band structure",              color: P.purple, delay: 0.36 },
        { text: "   Metal or insulator?",          color: P.muted,  delay: 0.40 },
        { text: "   What is the band gap?",        color: P.muted,  delay: 0.44 },
        { text: "",                               color: P.muted,  delay: 0.48 },
        { text: "4. Density of states (DOS)",     color: P.amber,  delay: 0.51 },
        { text: "   Which orbitals contribute?",   color: P.muted,  delay: 0.55 },
        { text: "",                               color: P.muted,  delay: 0.59 },
        { text: "5. Charge density map",          color: P.teal,   delay: 0.62 },
        { text: "   Where is the electron glue?", color: P.muted,  delay: 0.66 },
        { text: "   (bonding visualization)",      color: P.muted,  delay: 0.70 },
      ];

      // Band structure
      const bsX = RX + 48, bsW = 196, bsYt = 80, bsH = 186;
      const kPts = [0, 65, 131, 196];
      const kLbs = ["Γ", "K", "M", "Γ"];

      const vb = [[0,174],[33,164],[65,156],[98,146],[131,156],[163,166],[196,174]];
      const cb = [[0,94],[33,86],[65,92],[98,78],[131,88],[163,96],[196,94]];

      const toBS = (pts) => pts.map(([kx,ky]) =>
        `${bsX+kx},${bsYt+ky}`).join(' ');

      // DOS
      const dosX = RX + 260;
      const dosData = [
        { ey: 82,  dos: 14 }, { ey: 94,  dos: 24 },
        { ey: 106, dos: 18 }, { ey: 118, dos: 8  },
        { ey: 152, dos: 16 }, { ey: 162, dos: 32 },
        { ey: 170, dos: 42 }, { ey: 178, dos: 26 },
        { ey: 184, dos: 12 },
      ];

      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
          <rect width={W} height={H} fill={P.bg} />
          <g transform="translate(0, 14)">
          <text x={W/2} y={32} textAnchor="middle" fill={P.ink} fontSize="17" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={tOp}>DFT Outputs</text>
          <line x1={344} y1={44} x2={344} y2={528} stroke={P.border} strokeWidth="1" opacity={tOp*0.6} />

          {/* LEFT */}
          <rect x={LX} y={44} width={LW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          {eqLines.map((ln, i) => {
            const op = ease(clamp01((t - ln.delay) * 5));
            if (!ln.text) return null;
            return (
              <text key={i} x={LX+14} y={68+i*22} fill={ln.color} fontSize="12"
                fontFamily="'Fira Code','Consolas',monospace" opacity={op}>{ln.text}</text>
            );
          })}

          {/* RIGHT */}
          <rect x={RX} y={44} width={RW} height={484} rx="8"
            fill={P.surface} stroke={P.border} strokeWidth="1" opacity={tOp*0.4} />
          <text x={RX+RW/2} y={66} textAnchor="middle" fill={P.purple} fontSize="13.5" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.05)*5))}>
            Band Structure + DOS — ZnTe
          </text>

          {/* Axes */}
          <g opacity={ease(clamp01((t-0.10)*5))}>
            <line x1={bsX} y1={bsYt} x2={bsX} y2={bsYt+bsH} stroke={P.muted} strokeWidth="1"/>
            <line x1={bsX} y1={bsYt+bsH} x2={bsX+bsW} y2={bsYt+bsH} stroke={P.muted} strokeWidth="1"/>
            <text x={RX+20} y={bsYt+bsH/2} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif" transform={`rotate(-90 ${RX+20} ${bsYt+bsH/2})`}>Energy (eV)</text>
            {kLbs.map((lb, i) => (
              <g key={i}>
                <line x1={bsX+kPts[i]} y1={bsYt} x2={bsX+kPts[i]} y2={bsYt+bsH}
                  stroke={P.dim} strokeWidth="0.6" opacity={0.6}/>
                <text x={bsX+kPts[i]} y={bsYt+bsH+17} textAnchor="middle"
                  fill={P.muted} fontSize="12" fontWeight="500" fontFamily="'Inter',sans-serif">{lb}</text>
              </g>
            ))}
          </g>

          {/* Fermi level */}
          <line x1={bsX} y1={bsYt+bsH} x2={bsX+bsW} y2={bsYt+bsH}
            stroke={P.muted} strokeWidth="0.9" strokeDasharray="4,3"
            opacity={ease(clamp01((t-0.12)*5))*0.5}/>
          <text x={bsX-6} y={bsYt+bsH+4} textAnchor="end" fill={P.muted} fontSize="11.5"
            fontFamily="'Inter',sans-serif" opacity={ease(clamp01((t-0.12)*5))}>{svgFx("E_F")}</text>

          {/* Valence band (filled) */}
          {ease(clamp01((t-0.18)*5)) > 0 && (() => {
            const op = ease(clamp01((t-0.18)*5));
            const vbFill = [...vb, [bsW, bsH], [0, bsH]];
            return (
              <g opacity={op}>
                <polygon points={vbFill.map(([kx,ky])=>`${bsX+kx},${bsYt+ky}`).join(' ')}
                  fill={P.purple+"22"}/>
                <polyline points={toBS(vb)} fill="none" stroke={P.purple} strokeWidth="2.2"/>
                <text x={bsX+98} y={bsYt+178} textAnchor="middle" fill={P.purple} fontSize="11.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">Valence Band</text>
              </g>
            );
          })()}

          {/* Conduction band */}
          {ease(clamp01((t-0.28)*5)) > 0 && (() => {
            const op = ease(clamp01((t-0.28)*5));
            return (
              <g opacity={op}>
                <polyline points={toBS(cb)} fill="none" stroke={P.blue} strokeWidth="2.2"/>
                <text x={bsX+98} y={bsYt+64} textAnchor="middle" fill={P.blue} fontSize="11.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">Conduction Band</text>
              </g>
            );
          })()}

          {/* Bandgap arrow */}
          {ease(clamp01((t-0.40)*5)) > 0 && (() => {
            const op = ease(clamp01((t-0.40)*5));
            const gapX = bsX + 98;
            const topY = bsYt + 82; const botY = bsYt + 144;
            const midY = (topY + botY) / 2;
            return (
              <g opacity={op}>
                <line x1={gapX} y1={topY} x2={gapX} y2={botY} stroke={P.ok} strokeWidth="1.6"/>
                <polygon points={`${gapX-4},${topY+6} ${gapX+4},${topY+6} ${gapX},${topY-2}`} fill={P.ok}/>
                <polygon points={`${gapX-4},${botY-6} ${gapX+4},${botY-6} ${gapX},${botY+2}`} fill={P.ok}/>
                <rect x={gapX+8} y={midY-19} width={78} height={38} rx="5"
                  fill={P.ok+"1a"} stroke={P.ok+"60"} strokeWidth="1"/>
                <text x={gapX+47} y={midY-3} textAnchor="middle" fill={P.ok} fontSize="12" fontWeight="500"
                  fontFamily="'Inter',sans-serif">{svgFx("E_g")}</text>
                <text x={gapX+47} y={midY+13} textAnchor="middle" fill={P.muted} fontSize="11.5"
                  fontFamily="'Inter',sans-serif">2.26 eV</text>
              </g>
            );
          })()}

          {/* DOS panel */}
          {ease(clamp01((t-0.50)*5)) > 0 && (() => {
            const op = ease(clamp01((t-0.50)*5));
            return (
              <g opacity={op}>
                <text x={dosX+26} y={bsYt+14} textAnchor="middle" fill={P.muted} fontSize="11.5" fontWeight="500"
                  fontFamily="'Inter',sans-serif">DOS</text>
                <line x1={dosX} y1={bsYt} x2={dosX} y2={bsYt+bsH} stroke={P.muted} strokeWidth="0.9"/>
                {dosData.map((d, i) => (
                  <rect key={i} x={dosX} y={bsYt+d.ey-5} width={d.dos} height={9} rx="1"
                    fill={d.ey < 130 ? P.blue : P.purple} opacity={0.75}/>
                ))}
                {/* Gap region */}
                <text x={dosX+22} y={bsYt+137} textAnchor="middle" fill={P.muted} fontSize="11.5"
                  fontFamily="'Inter',sans-serif">gap</text>
              </g>
            );
          })()}

          {/* ZnTe comparison table */}
          <g opacity={ease(clamp01((t-0.65)*4))}>
            <rect x={RX+16} y={298} width={RW-32} height={124} rx="8"
              fill={P.panel} stroke={P.border} strokeWidth="1"/>
            <text x={RX+RW/2} y={320} textAnchor="middle" fill={P.teal} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">ZnTe Bandgap Comparison</text>
            {[
              { label: "GGA-PBE", val: "2.26 eV", err: "-0.04 eV", col: P.green  },
              { label: "HSE06",   val: "2.50 eV", err: "+0.20 eV", col: P.purple },
              { label: "Expt.",   val: "2.30 eV", err: "ref",      col: P.ok     },
            ].map((row, i) => {
              const ry = 344 + i*23;
              return (
                <g key={i}>
                  <text x={RX+28} y={ry} fill={row.col} fontSize="12" fontWeight="500"
                    fontFamily="'Inter',sans-serif">{row.label}</text>
                  <text x={RX+142} y={ry} fill={P.ink} fontSize="12"
                    fontFamily="'Inter',sans-serif">{row.val}</text>
                  <text x={RX+238} y={ry} fill={P.muted} fontSize="11.5"
                    fontFamily="'Inter',sans-serif">{row.err}</text>
                </g>
              );
            })}
            <text x={RX+RW/2} y={414} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif">GGA underestimates · HSE06 more accurate</text>
          </g>

          {/* Summary box */}
          <g opacity={ease(clamp01((t-0.80)*4))}>
            <rect x={RX+16} y={432} width={RW-32} height={84} rx="8"
              fill={P.surface} stroke={P.ok+"50"} strokeWidth="1.5"/>
            <text x={RX+RW/2} y={456} textAnchor="middle" fill={P.ok} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">DFT: workhorse of computational</text>
            <text x={RX+RW/2} y={476} textAnchor="middle" fill={P.ok} fontSize="13" fontWeight="500"
              fontFamily="'Inter',sans-serif">materials science</text>
            <text x={RX+RW/2} y={500} textAnchor="middle" fill={P.muted} fontSize="11.5"
              fontFamily="'Inter',sans-serif">10,000+ publications per year use DFT</text>
          </g>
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
          <span style={{ padding: "4px 10px", fontSize: 13.5, fontWeight: 500, color: P.blue, letterSpacing: 0.4 }}>
            Scene {sceneIdx + 1}/{SCENES.length}
          </span>
          <span style={{ fontSize: 14.5, fontWeight: 500, color: P.ink }}>{scene.label}</span>
        </div>
        <div style={{ position: "absolute", top: 10, right: 14, zIndex: 2, fontSize: 13.5, color: P.muted, fontWeight: 500, opacity: 0.85 }}>
          DFT Basics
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
          justifyContent: "center", fontSize: 18, color: P.blue, fontWeight: 500, fontFamily: "inherit"
        }}>
          {playing ? "\u23F8" : (sceneIdx === SCENES.length - 1 && progress >= 1) ? "\u21BB" : "\u25B6"}
        </button>
        <button onClick={prevScene} disabled={sceneIdx === 0} style={{
          padding: "7px 14px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx > 0 ? "pointer" : "default",
          color: sceneIdx > 0 ? P.ink : P.dim, fontSize: 15, fontWeight: 500, textAlign: "center",
          fontFamily: "inherit", opacity: sceneIdx > 0 ? 1 : 0.4
        }}>{"\u2190"}</button>
        <button onClick={nextScene} disabled={sceneIdx === SCENES.length - 1} style={{
          padding: "7px 14px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx < SCENES.length - 1 ? "pointer" : "default",
          color: sceneIdx < SCENES.length - 1 ? P.ink : P.dim, fontSize: 15, fontWeight: 500, textAlign: "center",
          fontFamily: "inherit", opacity: sceneIdx < SCENES.length - 1 ? 1 : 0.4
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

      {/* Scene analogies */}
      {(() => {
        const analogies = {
          title: [
            { icon: "\uD83C\uDFA8", text: "DFT is like predicting the weather: instead of tracking every air molecule (impossible), you use the overall air density and temperature fields. DFT replaces tracking every electron with tracking the electron density." },
            { icon: "\uD83C\uDFB5", text: "Like reconstructing a song from its frequency spectrum instead of tracking each speaker cone vibration \u2014 the density contains all the physics, just as the spectrum contains all the music." },
          ],
          many_body: [
            { icon: "\uD83C\uDFAD", text: "Imagine choreographing a dance for 100 dancers where every dancer\u2019s move depends on all other dancers simultaneously. With 3 coordinates per dancer, you need a script written in 300-dimensional space \u2014 that\u2019s the many-body problem." },
            { icon: "\uD83C\uDFB2", text: "Like a chess game where every piece on the board changes the rules for every other piece on every turn. You can\u2019t simplify \u2014 every piece-to-piece interaction matters." },
            { icon: "\uD83C\uDF0A", text: "Think of waves in a crowded pool: each swimmer creates ripples that affect all other swimmers. Solving for all wave patterns simultaneously is exponentially hard as you add more swimmers." },
          ],
          born_opp: [
            { icon: "\uD83D\uDE82", text: "Nuclei are like slow freight trains and electrons are like buzzing flies around them. The flies adjust instantly to wherever the trains are, so you can solve the fly problem first at each train position." },
            { icon: "\uD83C\uDFAC", text: "Like filming a time-lapse of a glacier (nuclei) while hummingbirds (electrons) zip around it. At each glacier snapshot, the hummingbirds have already reached their equilibrium pattern." },
            { icon: "\u2693", text: "Imagine anchoring heavy ships (nuclei) in a harbor and watching how the water currents (electrons) flow around them. Move the ships slightly and the currents re-adjust almost instantly." },
          ],
          hohenberg_kohn: [
            { icon: "\uD83D\uDDFA\uFE0F", text: "HK1 is like saying: if you know the terrain map (density) of a landscape, you can uniquely reconstruct the gravitational field (external potential) that shaped it. No two different gravitational fields produce the same terrain." },
            { icon: "\uD83D\uDD0D", text: "Like a fingerprint: just as every person has a unique fingerprint, every external potential produces a unique ground-state density. The density is the fingerprint of the system." },
            { icon: "\uD83D\uDCE6", text: "Instead of shipping a 3N-dimensional package (the full wavefunction), HK says: just ship a 3D package (the density) \u2014 it contains all the same information. Massive compression!" },
          ],
          kohn_sham: [
            { icon: "\uD83C\uDFAD", text: "KS is a con artist\u2019s trick: replace the hard problem (interacting electrons) with a fake system of independent electrons that gives the same density. It\u2019s like replacing a tangled rope with separate strings that form the same shape." },
            { icon: "\uD83C\uDFB9", text: "Like playing a complex chord: instead of solving for all string vibrations coupled together, KS finds independent notes (orbitals) that, when combined, reproduce the correct sound (density)." },
            { icon: "\uD83C\uDFE0", text: "Building a house: instead of calculating every load simultaneously, engineers solve for each beam independently using an effective load that accounts for all the other beams. Same idea \u2014 single-particle equations with an effective potential." },
          ],
          xc_functional: [
            { icon: "\uD83C\uDF70", text: "The XC functional is like a recipe correction: LDA is \u2018use local ingredients only\u2019 (crude), GGA adds \u2018also taste the neighbors\u2019, meta-GGA adds \u2018and note the cooking temperature\u2019, hybrids add \u2018and a pinch of the exact spice\u2019." },
            { icon: "\uD83D\uDCF7", text: "Like image resolution: LDA is a blurry photo (just local color), GGA adds edges (gradients), meta-GGA adds texture, hybrid adds fine details from a reference photo (exact exchange). More information = clearer picture." },
            { icon: "\uD83E\uDE9C", text: "Jacob\u2019s Ladder is like map resolution \u2014 from a globe (LDA) to a country map (GGA) to Google Street View (hybrid). Each rung is more detailed but costs more to produce." },
          ],
          scf_cycle: [
            { icon: "\uD83C\uDFAF", text: "SCF is like adjusting a thermostat: you set a temperature (guess density), the heater responds (solve KS), the room reaches a new temperature (new density), and you re-adjust. Eventually the room stabilizes (convergence)." },
            { icon: "\uD83D\uDD04", text: "Like focusing binoculars: you start with a blurry image (initial guess), adjust the lens (solve equations), check if it\u2019s sharp (convergence test), and keep tweaking until the image is clear." },
            { icon: "\uD83C\uDF10", text: "Like a GPS finding your location: it starts with a rough estimate, uses satellites (KS equations) to refine, checks accuracy, and iterates until the position is pinpointed within tolerance." },
          ],
          basis_sets: [
            { icon: "\uD83E\uDDE9", text: "A basis set is your set of LEGO bricks. Plane waves are like uniform square bricks \u2014 great for building periodic patterns (crystals). Gaussians are like rounded bricks \u2014 better for building isolated shapes (molecules). More bricks = more detail, but costs more time." },
            { icon: "\uD83C\uDFB6", text: "Like synthesizing any sound from pure tones (Fourier): plane waves are the pure tones of crystal calculations. The energy cutoff is the highest pitch you include \u2014 more tones give a sharper wavefunction, like more overtones give a richer sound." },
            { icon: "\uD83D\uDCD6", text: "Pseudopotentials are like using cliff notes for the boring parts. Core electrons (near nuclei) are predictable and expensive to describe. The pseudopotential summarizes them, so you only compute the interesting valence electrons in full detail." },
          ],
          output: [
            { icon: "\uD83D\uDCCA", text: "DFT outputs are like a medical checkup for a material: total energy (overall health), band structure (how electrons flow = blood test), DOS (electron population = blood cell count), forces (structural stability = bone density scan)." },
            { icon: "\uD83D\uDD2C", text: "Like getting a lab report: the raw numbers (energies, eigenvalues) need interpretation. Band gap tells you insulator vs metal (conductivity), forces tell you stability (will it hold its shape), charge density shows bonding (where the glue is)." },
          ]
        };
        const items = analogies[scene.id];
        if (!items) return null;
        return (
          <div style={{ marginTop: 14, background: P.panel, borderRadius: 12, border: `1px solid ${P.border}`, padding: "18px 20px" }}>
            <div style={{ fontSize: 16.5, fontWeight: 500, color: P.blue, marginBottom: 12, letterSpacing: 0.3, textTransform: "none" }}>Analogies</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {items.map((a, i) => (
                <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 18, lineHeight: "28px", flexShrink: 0 }}>{a.icon}</span>
                  <div style={{ flex: 1, minWidth: 0, fontSize: 16.5, lineHeight: 1.78, color: P.ink, textAlign: "justify", textJustify: "inter-word" }}>{a.text}</div>
                </div>
              ))}
            </div>
            {/* Summary table for output scene */}
            {scene.id === "output" && (
              <div style={{ marginTop: 16, borderTop: `1px solid ${P.border}`, paddingTop: 14 }}>
                <div style={{ fontSize: 16.5, fontWeight: 500, color: P.purple, marginBottom: 10, letterSpacing: 0.3, textTransform: "none" }}>DFT Methods at a Glance</div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                  <thead>
                    <tr style={{ borderBottom: `2px solid ${P.border}` }}>
                      {["Method", "Accuracy", "Cost", "Best for"].map(h => (
                        <th key={h} style={{ padding: "8px 10px", textAlign: "left", color: P.blue, fontWeight: 500, fontSize: 14 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { m: "LDA",      acc: "Low",      cost: "1x",      use: "Quick estimates, trends",        col: P.blue   },
                      { m: "GGA-PBE",  acc: "Good",     cost: "1x",      use: "Structures, energetics, phonons", col: P.green  },
                      { m: "meta-GGA", acc: "Better",   cost: "2-3x",    use: "Diverse bonding, surfaces",      col: P.teal   },
                      { m: "DFT+U",    acc: "Good (d/f)", cost: "~1x",   use: "TM oxides, correlated systems",  col: P.amber  },
                      { m: "HSE06",    acc: "High",     cost: "10-100x", use: "Band gaps, defect levels",       col: P.purple },
                      { m: "GW",       acc: "Very high", cost: "1000x",  use: "Quasiparticle spectra",          col: P.pink   },
                    ].map((r, i) => (
                      <tr key={i} style={{ borderBottom: `1px solid ${P.dim}30` }}>
                        <td style={{ padding: "7px 10px", fontWeight: 500, color: r.col }}>{r.m}</td>
                        <td style={{ padding: "7px 10px", color: P.ink }}>{r.acc}</td>
                        <td style={{ padding: "7px 10px", color: P.muted, fontFamily: "monospace" }}>{r.cost}</td>
                        <td style={{ padding: "7px 10px", color: P.muted }}>{r.use}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* Scene chips */}
      <div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }}>
        {SCENES.map((s, i) => (
          <button key={s.id} onClick={() => goScene(i)} style={{
            padding: "7px 13px", borderRadius: 6, fontSize: 14, cursor: "pointer",
            background: i === sceneIdx ? P.blue+"20" : "transparent",
            border: `1px solid ${i === sceneIdx ? P.blue : P.border}`,
            color: i === sceneIdx ? P.blue : P.muted, textAlign: "center",
            fontWeight: 500, fontFamily: "inherit", transition: "all 0.15s"
          }}>
            {i + 1}. {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
