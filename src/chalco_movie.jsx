import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// CHALCO MOVIE — Animated cinematic walkthrough for ChalcoDB
// ═══════════════════════════════════════════════════════════════════════════

const P = {
  bg:      "#161411",
  panel:   "#161411",
  surface: "#161411",
  border:  "#3a342b",
  ink:     "#f1ece0",
  muted:   "#c2b8a6",
  dim:     "#7a7062",

  solar:   "#eb8c54",
  crystal: "#9aa6d6",
  defect:  "#f08273",
  electron:"#9aa6d6",
  hole:    "#f08273",
  dft:     "#c599e8",
  mlff:    "#78c989",
  heat:    "#eb8c54",
  photon:  "#e5b554",
  ok:      "#8cd49b",
  warn:    "#eb8c54",
  chalco:  "#eb8c54",
  teal:    "#9aa6d6"
};

// ── Scenes ──
const SCENES = [
  { id: "title",      label: "ChalcoDB",                duration: 4000 },
  { id: "challenge",  label: "The Challenge",           duration: 7000 },
  { id: "zincblende", label: "Crystal Structures",      duration: 7000 },
  { id: "properties", label: "Target Properties",       duration: 7000 },
  { id: "hse",        label: "HSE06 + SOC",             duration: 7000 },
  { id: "dataset",    label: "The Dataset",             duration: 7000 },
  { id: "features",   label: "Composition Features",    duration: 7000 },
  { id: "rf",         label: "Random Forest",           duration: 8000 },
  { id: "screening",  label: "Screening 500K",          duration: 7000 },
  { id: "mlff",       label: "Crystal Graph MLFF",      duration: 8000 },
  { id: "geometry",   label: "Geometry Optimization",   duration: 7000 },
  { id: "defecttol",  label: "Defect Tolerance",        duration: 7000 },
  { id: "champion",   label: "Champion Compound",       duration: 7000 },
  { id: "platform",   label: "ChalcoDB Platform",       duration: 7000 },
  { id: "finale",     label: "The Future",              duration: 7000 },
];

// ── Easing helpers ──
const ease = t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const clamp01 = t => Math.max(0, Math.min(1, t));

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
    out.push(<tspan key={k++} baselineShift={isSub ? "sub" : "super"} fontSize="0.72em">{body}</tspan>);
    last = m.index + m[0].length;
  }
  out.push(s.slice(last));
  return out;
}

export default function ChalcoMovieModule() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(null);
  const scene = SCENES[sceneIdx];

  // ── Auto-play engine ──
  const tick = useCallback((ts) => {
    if (!startRef.current) startRef.current = ts;
    const elapsed = ts - startRef.current;
    const dur = SCENES[sceneIdx].duration;
    const p = Math.min(elapsed / dur, 1);
    setProgress(p);
    if (p >= 1) {
      if (sceneIdx < SCENES.length - 1) {
        setSceneIdx(i => i + 1);
        startRef.current = null;
      } else {
        setPlaying(false);
        return;
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [sceneIdx]);

  useEffect(() => {
    if (playing) {
      startRef.current = null;
      rafRef.current = requestAnimationFrame(tick);
    }
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [playing, sceneIdx, tick]);

  useEffect(() => {
    if (manualMode && !playing) {
      startRef.current = null;
      setProgress(0);
      const dur = SCENES[sceneIdx].duration;
      let id;
      const run = (ts) => {
        if (!startRef.current) startRef.current = ts;
        const p = Math.min((ts - startRef.current) / dur, 1);
        setProgress(p);
        if (p < 1) id = requestAnimationFrame(run);
      };
      id = requestAnimationFrame(run);
      return () => cancelAnimationFrame(id);
    }
  }, [sceneIdx, manualMode, playing]);

  const goScene = (i) => {
    setPlaying(false);
    setManualMode(true);
    setSceneIdx(i);
    setProgress(0);
    startRef.current = null;
  };

  const playAll = () => {
    setManualMode(false);
    setSceneIdx(0);
    setProgress(0);
    startRef.current = null;
    setPlaying(true);
  };

  const togglePause = () => {
    if (playing) {
      setPlaying(false);
      setManualMode(true);
    } else {
      setManualMode(false);
      startRef.current = null;
      setPlaying(true);
    }
  };

  const nextScene = () => {
    if (sceneIdx < SCENES.length - 1) goScene(sceneIdx + 1);
  };
  const prevScene = () => {
    if (sceneIdx > 0) goScene(sceneIdx - 1);
  };

  const t = progress;

  // ═══════════════════════════════════════════════════════════════════════
  // SCENE RENDERERS
  // ═══════════════════════════════════════════════════════════════════════

  const renderScene = () => {
    const W = 560, H = 420;

    switch (scene.id) {

    // ── TITLE ──
    case "title": {
      const titleOp = ease(clamp01(t * 3));
      const subOp = ease(clamp01((t - 0.3) * 3));
      const lineW = ease(clamp01((t - 0.2) * 2.5)) * 200;
      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }}>
          <rect width={W} height={H} fill={P.bg} />
          {Array.from({ length: 15 }).map((_, i) => (
            <line key={`g${i}`} x1={0} y1={i * 28} x2={W} y2={i * 28}
              stroke={P.dim} strokeWidth="0.3" opacity={0.3} />
          ))}
          <text x={W / 2} y={122} textAnchor="middle" fill={P.ink} fontSize="28" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={titleOp}>
            ChalcoDB
          </text>
          <rect x={(W - lineW) / 2} y={140} width={lineW} height={3} rx="1.5"
            fill={P.chalco} opacity={titleOp * 0.8} />
          <text x={W / 2} y={174} textAnchor="middle" fill={P.muted} fontSize="13.5"
            fontFamily="'Inter',sans-serif" opacity={subOp}>
            Data-Driven Design of Multinary Chalcogenide Semiconductors
          </text>
          <text x={W / 2} y={199} textAnchor="middle" fill={P.muted} fontSize="12.5"
            fontFamily="'Inter',sans-serif" opacity={subOp * 0.9}>
            High-Throughput DFT + Machine Learning for Solar Absorbers
          </text>
          <text x={W / 2} y={228} textAnchor="middle" fill={P.crystal} fontSize="13"
            fontFamily="'Inter',sans-serif" opacity={subOp * 0.9}>
            <tspan>{"A"}</tspan><tspan dy="3" fontSize="11">2</tspan><tspan dy="-3">{"BCX"}</tspan><tspan dy="3" fontSize="11">4</tspan>
            <tspan dy="-3">{" \u00B7 ABX"}</tspan><tspan dy="3" fontSize="11">2</tspan>
            <tspan dy="-3">{" \u00B7 Zincblende-derived"}</tspan>
          </text>
          {(() => {
            const lineOp = ease(clamp01((t - 0.5) * 2.5));
            const lineW2 = ease(clamp01((t - 0.55) * 2)) * 300;
            return (
              <rect x={(W - lineW2) / 2} y={260} width={lineW2} height={1} rx="0.5"
                fill={P.chalco} opacity={lineOp * 0.25} />
            );
          })()}
          {(() => {
            const infoOp = ease(clamp01((t - 0.55) * 2.5));
            return (
              <g opacity={infoOp}>
                <text x={W / 2} y={306} textAnchor="middle" fill={P.muted} fontSize="12"
                  fontFamily="'Inter',sans-serif">
                  Developed by Habibur Rahman {"\u00B7"} mhrahman@lbl.gov
                </text>
                <text x={W / 2} y={330} textAnchor="middle" fill={P.dim} fontSize="11.5"
                  fontFamily="'Inter',sans-serif">
                  Lawrence Berkeley National Laboratory
                </text>
              </g>
            );
          })()}
        </svg>
      );
    }

    // ── THE CHALLENGE ──
    case "challenge": {
      const sW = 700, sH = 480;
      const titleT = ease(clamp01(t * 3));
      const box1T = ease(clamp01((t - 0.15) * 3));
      const box2T = ease(clamp01((t - 0.3) * 3));
      const box3T = ease(clamp01((t - 0.45) * 3));
      const arrowT = ease(clamp01((t - 0.6) * 3));
      const questionT = ease(clamp01((t - 0.75) * 3));
      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={36} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            The Chalcogenide Challenge
          </text>
          {/* Vast compositional space */}
          <g opacity={box1T} transform={`translate(${24 + (1 - box1T) * 14}, 60)`}>
            <rect width={196} height={104} rx="8" fill={P.chalco + "20"} stroke={P.chalco} strokeWidth="1.5" />
            <text x={98} y={28} textAnchor="middle" fill={P.chalco} fontSize="12.5" fontWeight="500">Vast Chemical</text>
            <text x={98} y={46} textAnchor="middle" fill={P.chalco} fontSize="12.5" fontWeight="500">Space</text>
            <text x={98} y={70} textAnchor="middle" fill={P.muted} fontSize="11.5">500,000+ possible</text>
            <text x={98} y={88} textAnchor="middle" fill={P.muted} fontSize="11.5">compositions</text>
          </g>
          {/* Good optoelectronic properties */}
          <g opacity={box2T} transform={`translate(${252 + (1 - box2T) * 14}, 60)`}>
            <rect width={196} height={104} rx="8" fill={P.ok + "20"} stroke={P.ok} strokeWidth="1.5" />
            <text x={98} y={28} textAnchor="middle" fill={P.ok} fontSize="12.5" fontWeight="500">Excellent</text>
            <text x={98} y={46} textAnchor="middle" fill={P.ok} fontSize="12.5" fontWeight="500">Optoelectronics</text>
            <text x={98} y={70} textAnchor="middle" fill={P.muted} fontSize="11.5">Tunable band gaps</text>
            <text x={98} y={88} textAnchor="middle" fill={P.muted} fontSize="11.5">Earth-abundant</text>
          </g>
          {/* But defects limit */}
          <g opacity={box3T} transform={`translate(${480 + (1 - box3T) * 14}, 60)`}>
            <rect width={196} height={104} rx="8" fill={P.warn + "20"} stroke={P.warn} strokeWidth="1.5" />
            <text x={98} y={28} textAnchor="middle" fill={P.warn} fontSize="12.5" fontWeight="500">Poor Defect</text>
            <text x={98} y={46} textAnchor="middle" fill={P.warn} fontSize="12.5" fontWeight="500">Tolerance</text>
            <text x={98} y={70} textAnchor="middle" fill={P.muted} fontSize="11.5">Unfavorable doping</text>
            <text x={98} y={88} textAnchor="middle" fill={P.muted} fontSize="11.5">Limits performance</text>
          </g>
          {/* Arrows between boxes */}
          <g opacity={arrowT}>
            <line x1={224} y1={112} x2={248} y2={112} stroke={P.dim} strokeWidth="1.5" markerEnd="url(#arrowC)" />
            <line x1={452} y1={112} x2={476} y2={112} stroke={P.dim} strokeWidth="1.5" markerEnd="url(#arrowC)" />
          </g>
          {/* Solution arrow */}
          <g opacity={questionT}>
            <line x1={sW / 2} y1={172} x2={sW / 2} y2={198} stroke={P.chalco} strokeWidth="2" markerEnd="url(#arrowP)" />
            <rect x={60} y={206} width={580} height={122} rx="10" fill={P.surface} stroke={P.chalco} strokeWidth="1.5" />
            <text x={sW / 2} y={234} textAnchor="middle" fill={P.chalco} fontSize="14" fontWeight="500">
              Composition Engineering + Data-Driven Design
            </text>
            <text x={sW / 2} y={260} textAnchor="middle" fill={P.muted} fontSize="12">
              Simultaneously optimize bulk stability, electronic structure,
            </text>
            <text x={sW / 2} y={280} textAnchor="middle" fill={P.muted} fontSize="12">
              and defect physics using high-throughput DFT + ML
            </text>
            <text x={sW / 2} y={308} textAnchor="middle" fill={P.ink} fontSize="12.5" fontWeight="500">
              DFT (HSE06+SOC) + Random Forest + Crystal Graph MLFF
            </text>
          </g>
          {/* Key materials */}
          {(() => {
            const matT = ease(clamp01((t - 0.85) * 4));
            const mats = ["CdTe", "CuInS\u2082", "Cu\u2082ZnSnS\u2084", "CZTSSe", "CuGaSe\u2082"];
            return (
              <g opacity={matT}>
                <text x={sW / 2} y={368} textAnchor="middle" fill={P.muted} fontSize="12" fontWeight="500">
                  Target materials space
                </text>
                {mats.map((m, i) => (
                  <g key={i}>
                    <rect x={27 + i * 132} y={384} width={118} height={36} rx="6"
                      fill={P.chalco + "15"} stroke={P.chalco + "40"} strokeWidth="1" />
                    <text x={86 + i * 132} y={407} textAnchor="middle" fill={P.crystal} fontSize="12" fontWeight="500">
                      {m}
                    </text>
                  </g>
                ))}
              </g>
            );
          })()}
          <defs>
            <marker id="arrowC" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6" fill="none" stroke={P.dim} strokeWidth="1" />
            </marker>
            <marker id="arrowP" markerWidth="6" markerHeight="6" refX="3" refY="5" orient="auto">
              <path d="M0,0 L3,6 L6,0" fill="none" stroke={P.chalco} strokeWidth="1" />
            </marker>
          </defs>
        </svg>
      );
    }

    // ── ZINCBLENDE STRUCTURES ──
    case "zincblende": {
      const sW = 680, sH = 480;
      const titleT = ease(clamp01(t * 3));
      const struct1T = ease(clamp01((t - 0.1) * 3));
      const struct2T = ease(clamp01((t - 0.35) * 3));
      const labelT = ease(clamp01((t - 0.6) * 3));
      // Draw a simple zincblende-derived unit cell
      const drawCell = (ox, oy, label, sublabel, atoms, op) => {
        const cellW = 170, cellH = 136;
        return (
          <g opacity={op}>
            <rect x={ox} y={oy} width={cellW} height={cellH} rx="6"
              fill={P.surface} stroke={P.chalco + "60"} strokeWidth="1.5" />
            {atoms.map((a, i) => (
              <circle key={i} cx={ox + a.x} cy={oy + a.y} r={a.r}
                fill={a.color} opacity={0.85} />
            ))}
            {/* Bonds */}
            {atoms.map((a, i) => atoms.slice(i + 1).map((b, j) => {
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              return d < 62 ? (
                <line key={`${i}-${j}`} x1={ox + a.x} y1={oy + a.y} x2={ox + b.x} y2={oy + b.y}
                  stroke={P.dim} strokeWidth="0.9" opacity={0.5} />
              ) : null;
            }))}
            <text x={ox + cellW / 2} y={oy + cellH + 22} textAnchor="middle"
              fill={P.ink} fontSize="13.5" fontWeight="500">{label}</text>
            <text x={ox + cellW / 2} y={oy + cellH + 42} textAnchor="middle"
              fill={P.muted} fontSize="11.5">{sublabel}</text>
          </g>
        );
      };

      const a2bcx4Atoms = [
        { x: 36, y: 34, r: 9, color: P.crystal },   // A
        { x: 85, y: 28, r: 9, color: P.crystal },   // A
        { x: 134, y: 40, r: 8, color: P.chalco },   // B
        { x: 60, y: 68, r: 8, color: P.ok },        // C
        { x: 36, y: 102, r: 7, color: P.solar },    // X
        { x: 85, y: 96, r: 7, color: P.solar },     // X
        { x: 134, y: 102, r: 7, color: P.solar },   // X
        { x: 110, y: 68, r: 7, color: P.solar },    // X
      ];

      const abx2Atoms = [
        { x: 48, y: 34, r: 9, color: P.crystal },   // A
        { x: 122, y: 40, r: 8, color: P.chalco },   // B
        { x: 36, y: 78, r: 7, color: P.solar },     // X
        { x: 85, y: 72, r: 7, color: P.solar },     // X
        { x: 134, y: 78, r: 7, color: P.solar },    // X
        { x: 85, y: 112, r: 8, color: P.crystal },  // A repeat
      ];

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={36} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Zincblende-Derived Crystal Structures
          </text>

          {drawCell(110, 56, "A\u2082BCX\u2084", "e.g. Cu\u2082ZnSnS\u2084", a2bcx4Atoms, struct1T)}
          {drawCell(400, 56, "ABX\u2082", "e.g. CuInS\u2082", abx2Atoms, struct2T)}

          {/* Legend */}
          <g opacity={labelT}>
            <circle cx={54} cy={272} r={6} fill={P.crystal} />
            <text x={68} y={276} fill={P.ink} fontSize="11.5">A (Cu, Ag...)</text>
            <circle cx={194} cy={272} r={6} fill={P.chalco} />
            <text x={208} y={276} fill={P.ink} fontSize="11.5">B (Zn, Cd, Ca...)</text>
            <circle cx={360} cy={272} r={6} fill={P.ok} />
            <text x={374} y={276} fill={P.ink} fontSize="11.5">C (Sn, Ge...)</text>
            <circle cx={500} cy={272} r={6} fill={P.solar} />
            <text x={514} y={276} fill={P.ink} fontSize="11.5">X (S, Se, Te)</text>
          </g>

          {/* Description box */}
          {(() => {
            const descT = ease(clamp01((t - 0.7) * 3));
            return (
              <g opacity={descT}>
                <rect x={46} y={308} width={588} height={136} rx="8" fill={P.surface} stroke={P.border} strokeWidth="1" />
                <text x={sW / 2} y={336} textAnchor="middle" fill={P.chalco} fontSize="13" fontWeight="500">
                  Pre-Defined Chemical Space
                </text>
                <text x={sW / 2} y={364} textAnchor="middle" fill={P.muted} fontSize="11.5">
                  Cation sites: Cu, Ag, Li, Na, K, Tl, Ba, Ca, Sr, Cd, Zn, Hg, Mg, Be
                </text>
                <text x={sW / 2} y={388} textAnchor="middle" fill={P.muted} fontSize="11.5">
                  B-site: Sn, Ge, Si, Pb, Ti, Zr, Hf {"\u00B7"} Anion: S, Se, Te
                </text>
                <text x={sW / 2} y={420} textAnchor="middle" fill={P.ink} fontSize="13" fontWeight="500">
                  {"\u2192"} ~500,000 candidate compositions
                </text>
              </g>
            );
          })()}
        </svg>
      );
    }

    // ── TARGET PROPERTIES ──
    case "properties": {
      const sW = 680, sH = 490;
      const titleT = ease(clamp01(t * 3));
      const props = [
        { name: "Band Gap (E_g)", icon: "\u2600", desc: "1.0\u20131.8 eV ideal for solar", color: P.solar },
        { name: "Decomposition Energy", icon: "\u0394", desc: "\u0394H_d < 0 for thermodynamic stability", color: P.ok },
        { name: "PV Efficiency (SLME)", icon: "\u26A1", desc: "Spectroscopic limited max efficiency", color: P.chalco },
        { name: "Defect Formation E_f", icon: "\u2B24", desc: "Point defect tolerance criterion", color: P.warn },
        { name: "Lattice Parameters", icon: "\u25A3", desc: "Optimized a, b, c for alloy matching", color: P.crystal },
      ];
      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Target Properties
          </text>
          <text x={sW / 2} y={56} textAnchor="middle" fill={P.muted} fontSize="12" opacity={titleT}>
            What we compute for each compound
          </text>
          {props.map((p, i) => {
            const pT = ease(clamp01((t - 0.1 - i * 0.1) * 3));
            const by = 72 + i * 72;
            return (
              <g key={i} opacity={pT} transform={`translate(${(1 - pT) * 20}, 0)`}>
                <rect x={70} y={by} width={540} height={62} rx="8"
                  fill={p.color + "12"} stroke={p.color + "40"} strokeWidth="1" />
                <text x={104} y={by + 38} textAnchor="middle" fill={p.color} fontSize="20">{p.icon}</text>
                <text x={138} y={by + 25} fill={P.ink} fontSize="13.5" fontWeight="500">{svgFx(p.name)}</text>
                <text x={138} y={by + 47} fill={P.muted} fontSize="12">{svgFx(p.desc)}</text>
              </g>
            );
          })}
          {(() => {
            const noteT = ease(clamp01((t - 0.8) * 4));
            return (
              <text x={sW / 2} y={464} textAnchor="middle" fill={P.chalco} fontSize="13" fontWeight="500" opacity={noteT}>
                All computed with hybrid HSE06 + spin-orbit coupling
              </text>
            );
          })()}
        </svg>
      );
    }

    // ── HSE06 + SOC ──
    case "hse": {
      const sW = 740, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const cellT = ease(clamp01((t - 0.1) * 3));
      const scfT = ease(clamp01((t - 0.3) * 3));
      const detailT = ease(clamp01((t - 0.5) * 3));
      const resultT = ease(clamp01((t - 0.7) * 3));
      // SCF convergence animation
      const scfSteps = 8;
      const scfProgress = clamp01((t - 0.35) * 3);
      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            High-Throughput HSE06 + SOC
          </text>

          {/* Unit cell */}
          <g opacity={cellT}>
            <rect x={24} y={56} width={180} height={174} rx="8" fill={P.surface} stroke={P.dft + "60"} strokeWidth="1.5" />
            <text x={114} y={80} textAnchor="middle" fill={P.dft} fontSize="12.5" fontWeight="500">Unit Cell</text>
            {/* Simple atom arrangement */}
            {[
              { x: 58, y: 108, r: 8, c: P.crystal },
              { x: 102, y: 102, r: 7, c: P.solar },
              { x: 146, y: 114, r: 8, c: P.chalco },
              { x: 78, y: 148, r: 7, c: P.solar },
              { x: 120, y: 154, r: 8, c: P.crystal },
              { x: 164, y: 142, r: 7, c: P.solar },
              { x: 64, y: 192, r: 7, c: P.ok },
              { x: 114, y: 198, r: 7, c: P.solar },
            ].map((a, i) => (
              <circle key={i} cx={a.x} cy={a.y} r={a.r} fill={a.c} opacity={0.85} />
            ))}
          </g>

          {/* Arrow to SCF */}
          <g opacity={scfT}>
            <line x1={212} y1={143} x2={246} y2={143} stroke={P.dft} strokeWidth="1.5" markerEnd="url(#arwHSE)" />
          </g>

          {/* SCF convergence */}
          <g opacity={scfT}>
            <rect x={252} y={56} width={236} height={174} rx="8" fill={P.surface} stroke={P.dft + "40"} strokeWidth="1" />
            <text x={370} y={80} textAnchor="middle" fill={P.dft} fontSize="12.5" fontWeight="500">SCF Convergence</text>
            {/* Energy convergence plot */}
            {Array.from({ length: scfSteps }).map((_, i) => {
              const frac = i / (scfSteps - 1);
              const show = frac <= scfProgress;
              if (!show) return null;
              const px = 276 + frac * 188;
              const energy = 0.5 * Math.exp(-3 * frac) + 0.05;
              const py = 100 + (1 - energy) * 92;
              return (
                <g key={i}>
                  <circle cx={px} cy={py} r={3.5} fill={P.dft} />
                  {i > 0 && (
                    <line x1={276 + (i - 1) / (scfSteps - 1) * 188}
                      y1={100 + (1 - (0.5 * Math.exp(-3 * (i - 1) / (scfSteps - 1)) + 0.05)) * 92}
                      x2={px} y2={py} stroke={P.dft} strokeWidth="1.5" opacity={0.65} />
                  )}
                </g>
              );
            })}
            <text x={370} y={216} textAnchor="middle" fill={P.muted} fontSize="11.5">SCF iteration</text>
          </g>

          {/* Arrow to result */}
          <g opacity={resultT}>
            <line x1={496} y1={143} x2={530} y2={143} stroke={P.dft} strokeWidth="1.5" markerEnd="url(#arwHSE)" />
          </g>

          {/* Result */}
          <g opacity={resultT}>
            <rect x={536} y={56} width={180} height={174} rx="8" fill={P.dft + "15"} stroke={P.dft} strokeWidth="1.5" />
            <text x={626} y={80} textAnchor="middle" fill={P.dft} fontSize="12.5" fontWeight="500">Output</text>
            <text x={626} y={106} textAnchor="middle" fill={P.ink} fontSize="11.5">{svgFx("E_total")}</text>
            <text x={626} y={130} textAnchor="middle" fill={P.ink} fontSize="11.5">Band gap</text>
            <text x={626} y={154} textAnchor="middle" fill={P.ink} fontSize="11.5">Forces</text>
            <text x={626} y={178} textAnchor="middle" fill={P.ink} fontSize="11.5">Stress tensor</text>
            <text x={626} y={202} textAnchor="middle" fill={P.ok} fontSize="11.5" fontWeight="500">SLME</text>
          </g>

          {/* Details box */}
          <g opacity={detailT}>
            <rect x={40} y={256} width={660} height={130} rx="8" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={284} textAnchor="middle" fill={P.dft} fontSize="13.5" fontWeight="500">
              Why HSE06 + SOC?
            </text>
            <text x={sW / 2} y={310} textAnchor="middle" fill={P.muted} fontSize="12">
              GGA underestimates band gaps by 30{"\u2013"}50% {"\u2014"} HSE06 hybrid functional
            </text>
            <text x={sW / 2} y={332} textAnchor="middle" fill={P.muted} fontSize="12">
              includes exact exchange for accurate gaps; SOC is critical for Te, Se, Cd
            </text>
            <text x={sW / 2} y={362} textAnchor="middle" fill={P.ink} fontSize="12.5" fontWeight="500">
              Cost: ~100{"\u00D7"} more expensive than GGA {"\u2192"} need ML acceleration
            </text>
          </g>

          {/* Bottom stat */}
          {(() => {
            const statT = ease(clamp01((t - 0.85) * 4));
            return (
              <g opacity={statT}>
                <text x={sW / 2} y={434} textAnchor="middle" fill={P.chalco} fontSize="13.5" fontWeight="500">
                  Thousands of HSE06+SOC calculations performed
                </text>
                <text x={sW / 2} y={462} textAnchor="middle" fill={P.muted} fontSize="12">
                  Each compound: geometry optimization + electronic structure + defect calculations
                </text>
              </g>
            );
          })()}

          <defs>
            <marker id="arwHSE" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6" fill="none" stroke={P.dft} strokeWidth="1" />
            </marker>
          </defs>
        </svg>
      );
    }

    // ── THE DATASET ──
    case "dataset": {
      const sW = 740, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const cols = [
        { name: "Compound", x: 24, w: 152, cx: 100 },
        { name: "a (\u00C5)", x: 182, w: 100, cx: 232 },
        { name: "E_g (eV)", x: 288, w: 104, cx: 340 },
        { name: "\u0394H_d", x: 398, w: 100, cx: 448 },
        { name: "SLME (%)", x: 504, w: 102, cx: 555 },
        { name: "E_f (eV)", x: 612, w: 104, cx: 664 },
      ];
      const rows = [
        ["Cu\u2082ZnSnS\u2084", "5.43", "1.50", "-0.12", "28.1", "0.85"],
        ["CuInS\u2082", "5.52", "1.53", "-0.34", "29.5", "1.12"],
        ["Cu\u2082CdSnS\u2084", "5.58", "1.38", "-0.08", "25.6", "0.62"],
        ["AgGaSe\u2082", "5.76", "1.68", "-0.22", "26.3", "0.95"],
        ["Cu\u2082CaSnS\u2084", "5.61", "1.45", "-0.15", "27.8", "1.05"],
        ["\u22EE", "\u22EE", "\u22EE", "\u22EE", "\u22EE", "\u22EE"],
      ];
      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            The DFT Dataset
          </text>
          <text x={sW / 2} y={56} textAnchor="middle" fill={P.muted} fontSize="12" opacity={titleT}>
            Thousands of compounds computed at HSE06+SOC level
          </text>

          {/* Table header */}
          {cols.map((c, i) => {
            const colT = ease(clamp01((t - 0.1) * 3));
            return (
              <g key={i} opacity={colT}>
                <rect x={c.x} y={72} width={c.w} height={30} rx="5" fill={P.dft + "20"} />
                <text x={c.cx} y={92} textAnchor="middle" fill={P.dft} fontSize="11.5" fontWeight="500">{svgFx(c.name)}</text>
              </g>
            );
          })}

          {/* Table rows */}
          {rows.map((row, ri) => {
            const rowT = ease(clamp01((t - 0.2 - ri * 0.07) * 3));
            const ry = 110 + ri * 32;
            return (
              <g key={ri} opacity={rowT}>
                <rect x={24} y={ry} width={692} height={28} rx="4"
                  fill={ri % 2 === 0 ? P.surface : "transparent"} />
                {row.map((val, ci) => (
                  <text key={ci} x={cols[ci].cx} y={ry + 19} textAnchor="middle"
                    fill={ci === 0 ? P.crystal : P.ink} fontSize="11.5"
                    fontWeight={ci === 0 ? "500" : "400"}>
                    {val}
                  </text>
                ))}
              </g>
            );
          })}

          {/* Summary stats */}
          {(() => {
            const statT = ease(clamp01((t - 0.7) * 3));
            const stats = [
              { label: "Compounds", value: "~3,000", color: P.chalco },
              { label: "Properties", value: "6+", color: P.dft },
              { label: "CPU hours", value: "~2M", color: P.warn },
            ];
            return (
              <g opacity={statT}>
                {stats.map((s, i) => (
                  <g key={i}>
                    <rect x={76 + i * 205} y={326} width={178} height={86} rx="8"
                      fill={s.color + "12"} stroke={s.color + "30"} strokeWidth="1" />
                    <text x={165 + i * 205} y={362} textAnchor="middle"
                      fill={s.color} fontSize="20" fontWeight="500">{s.value}</text>
                    <text x={165 + i * 205} y={392} textAnchor="middle"
                      fill={P.muted} fontSize="12" fontWeight="500">{s.label}</text>
                  </g>
                ))}
              </g>
            );
          })()}

          {/* Bottom note */}
          {(() => {
            const noteT = ease(clamp01((t - 0.85) * 4));
            return (
              <text x={sW / 2} y={458} textAnchor="middle" fill={P.muted} fontSize="12" opacity={noteT}>
                {svgFx("Dataset includes lattice parameters, decomposition energy, band gap, SLME, and defect E_f")}
              </text>
            );
          })()}
        </svg>
      );
    }

    // ── COMPOSITION FEATURES ──
    case "features": {
      const sW = 720, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const featT = ease(clamp01((t - 0.15) * 3));
      const formulaT = ease(clamp01((t - 0.35) * 3));
      const vecT = ease(clamp01((t - 0.55) * 3));
      const descT = ease(clamp01((t - 0.75) * 3));

      const feats = [
        "Electronegativity", "Ionic radius", "Atomic mass",
        "Electron affinity", "1st ionization E", "Mendeleev #",
      ];
      const barHeights = [16, 28, 12, 32, 22, 18, 30, 15, 26, 20, 34, 17];

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Composition-Weighted Elemental Features
          </text>

          {/* Formula example */}
          <g opacity={formulaT}>
            <rect x={170} y={52} width={380} height={46} rx="8" fill={P.surface} stroke={P.chalco + "50"} strokeWidth="1.5" />
            <text x={sW / 2} y={81} textAnchor="middle" fill={P.crystal} fontSize="14.5" fontWeight="500">
              Cu{"\u2082"}ZnSnS{"\u2084"} {"\u2192"} feature vector
            </text>
          </g>

          {/* Feature boxes */}
          <g opacity={featT}>
            {feats.map((f, i) => {
              const row = Math.floor(i / 3);
              const col = i % 3;
              const fx = 42 + col * 220;
              const fy = 116 + row * 58;
              return (
                <g key={i}>
                  <rect x={fx} y={fy} width={196} height={44} rx="6"
                    fill={P.dft + "12"} stroke={P.dft + "30"} strokeWidth="1" />
                  <text x={fx + 98} y={fy + 27} textAnchor="middle" fill={P.ink} fontSize="12" fontWeight="500">
                    {f}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Arrow down */}
          <g opacity={vecT}>
            <line x1={sW / 2} y1={226} x2={sW / 2} y2={258} stroke={P.chalco} strokeWidth="2" markerEnd="url(#arwFeat)" />
          </g>

          {/* Feature vector visualization */}
          <g opacity={vecT}>
            <rect x={64} y={266} width={592} height={56} rx="8" fill={P.surface} stroke={P.chalco + "40"} strokeWidth="1" />
            <text x={84} y={299} fill={P.chalco} fontSize="12.5" fontWeight="500">x =</text>
            {barHeights.map((bh, i) => {
              const bx = 122 + i * 32;
              return (
                <rect key={i} x={bx} y={312 - bh} width={22} height={bh} rx="2"
                  fill={P.chalco + "60"} />
              );
            })}
            <text x={640} y={299} textAnchor="end" fill={P.muted} fontSize="11.5">... 145 features</text>
          </g>

          {/* Description */}
          <g opacity={descT}>
            <rect x={64} y={346} width={592} height={114} rx="8" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={376} textAnchor="middle" fill={P.chalco} fontSize="13.5" fontWeight="500">
              Composition-Weighted Averaging
            </text>
            <text x={sW / 2} y={406} textAnchor="middle" fill={P.muted} fontSize="12">
              Each element{"\u2019"}s property weighted by stoichiometric fraction
            </text>
            <text x={sW / 2} y={434} textAnchor="middle" fill={P.muted} fontSize="12">
              Statistics: mean, std, min, max, range {"\u2192"} fixed-length descriptor
            </text>
          </g>

          <defs>
            <marker id="arwFeat" markerWidth="6" markerHeight="6" refX="3" refY="5" orient="auto">
              <path d="M0,0 L3,6 L6,0" fill="none" stroke={P.chalco} strokeWidth="1" />
            </marker>
          </defs>
        </svg>
      );
    }

    // ── RANDOM FOREST ──
    case "rf": {
      const sW = 740, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const inputT = ease(clamp01((t - 0.1) * 3));
      const treeT = ease(clamp01((t - 0.25) * 3));
      const outputT = ease(clamp01((t - 0.5) * 3));
      const metricsT = ease(clamp01((t - 0.7) * 3));

      // Draw a simple tree
      const drawTree = (ox, oy, scale, op) => (
        <g opacity={op} transform={`translate(${ox},${oy}) scale(${scale})`}>
          <line x1={25} y1={0} x2={10} y2={20} stroke={P.ok} strokeWidth="1.5" />
          <line x1={25} y1={0} x2={40} y2={20} stroke={P.ok} strokeWidth="1.5" />
          <line x1={10} y1={20} x2={2} y2={38} stroke={P.ok} strokeWidth="1" />
          <line x1={10} y1={20} x2={18} y2={38} stroke={P.ok} strokeWidth="1" />
          <line x1={40} y1={20} x2={32} y2={38} stroke={P.ok} strokeWidth="1" />
          <line x1={40} y1={20} x2={48} y2={38} stroke={P.ok} strokeWidth="1" />
          <circle cx={25} cy={0} r={5} fill={P.ok} />
          <circle cx={10} cy={20} r={4} fill={P.ok + "90"} />
          <circle cx={40} cy={20} r={4} fill={P.ok + "90"} />
          <circle cx={2} cy={38} r={3} fill={P.ok + "60"} />
          <circle cx={18} cy={38} r={3} fill={P.ok + "60"} />
          <circle cx={32} cy={38} r={3} fill={P.ok + "60"} />
          <circle cx={48} cy={38} r={3} fill={P.ok + "60"} />
        </g>
      );

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Random Forest Regression
          </text>

          {/* Input */}
          <g opacity={inputT}>
            <rect x={20} y={78} width={148} height={104} rx="8" fill={P.surface} stroke={P.chalco + "50"} strokeWidth="1.5" />
            <text x={94} y={108} textAnchor="middle" fill={P.chalco} fontSize="12.5" fontWeight="500">Features</text>
            <text x={94} y={134} textAnchor="middle" fill={P.muted} fontSize="11.5">145-dim vector</text>
            <text x={94} y={156} textAnchor="middle" fill={P.muted} fontSize="11.5">per composition</text>
          </g>

          {/* Arrow */}
          <g opacity={treeT}>
            <line x1={174} y1={130} x2={202} y2={130} stroke={P.dim} strokeWidth="1.5" markerEnd="url(#arwRF)" />
          </g>

          {/* Trees */}
          <g opacity={treeT}>
            <rect x={208} y={58} width={306} height={148} rx="8" fill={P.surface} stroke={P.ok + "40"} strokeWidth="1" />
            <text x={361} y={84} textAnchor="middle" fill={P.ok} fontSize="12.5" fontWeight="500">Ensemble of 500 Trees</text>
            {drawTree(228, 112, 1.05, treeT)}
            {drawTree(298, 112, 1.05, treeT)}
            {drawTree(368, 112, 1.05, treeT)}
            {drawTree(438, 116, 0.9, treeT * 0.6)}
          </g>

          {/* Arrow */}
          <g opacity={outputT}>
            <line x1={520} y1={130} x2={548} y2={130} stroke={P.dim} strokeWidth="1.5" markerEnd="url(#arwRF)" />
          </g>

          {/* Output */}
          <g opacity={outputT}>
            <rect x={554} y={58} width={166} height={148} rx="8" fill={P.chalco + "15"} stroke={P.chalco} strokeWidth="1.5" />
            <text x={637} y={84} textAnchor="middle" fill={P.chalco} fontSize="12.5" fontWeight="500">Predictions</text>
            <text x={637} y={110} textAnchor="middle" fill={P.ink} fontSize="11.5">Band gap</text>
            <text x={637} y={132} textAnchor="middle" fill={P.ink} fontSize="11.5">{svgFx("\u0394H_{decomp}")}</text>
            <text x={637} y={154} textAnchor="middle" fill={P.ink} fontSize="11.5">SLME</text>
            <text x={637} y={176} textAnchor="middle" fill={P.ink} fontSize="11.5">{svgFx("Defect E_f")}</text>
          </g>

          {/* Metrics */}
          <g opacity={metricsT}>
            <rect x={56} y={236} width={628} height={146} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={266} textAnchor="middle" fill={P.ok} fontSize="14" fontWeight="500">
              Model Performance
            </text>
            {[
              { prop: "Band Gap", r2: "0.92", mae: "0.15 eV" },
              { prop: "Decomp. Energy", r2: "0.88", mae: "0.03 eV/atom" },
              { prop: "SLME", r2: "0.90", mae: "2.1%" },
            ].map((m, i) => (
              <g key={i}>
                <text x={100} y={300 + i * 30} fill={P.ink} fontSize="12.5" fontWeight="500">{m.prop}</text>
                <text x={340} y={300 + i * 30} fill={P.ok} fontSize="12.5">R{"\u00B2"} = {m.r2}</text>
                <text x={490} y={300 + i * 30} fill={P.muted} fontSize="12.5">MAE = {m.mae}</text>
              </g>
            ))}
          </g>

          {/* Bottom note */}
          {(() => {
            const noteT = ease(clamp01((t - 0.85) * 4));
            return (
              <g opacity={noteT}>
                <text x={sW / 2} y={432} textAnchor="middle" fill={P.chalco} fontSize="13.5" fontWeight="500">
                  Deploy to predict ~500,000 compositions in seconds
                </text>
                <text x={sW / 2} y={460} textAnchor="middle" fill={P.muted} fontSize="12">
                  Train on ~3,000 DFT data points {"\u2192"} predict entire chemical space
                </text>
              </g>
            );
          })()}

          <defs>
            <marker id="arwRF" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6" fill="none" stroke={P.dim} strokeWidth="1" />
            </marker>
          </defs>
        </svg>
      );
    }

    // ── SCREENING 500K ──
    case "screening": {
      const sW = 680, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const funnelT = ease(clamp01((t - 0.15) * 2.5));
      const stages = [
        { label: "Chemical Space", count: "~500,000", w: 540, color: P.muted },
        { label: "Stability Filter (\u0394H < 0)", count: "~50,000", w: 450, color: P.chalco },
        { label: "Band Gap 1.0\u20131.8 eV", count: "~12,000", w: 365, color: P.dft },
        { label: "SLME > 20%", count: "~4,500", w: 285, color: P.solar },
        { label: "Defect Tolerant", count: "~1,200", w: 220, color: P.ok },
      ];
      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Screening at Scale
          </text>

          {/* Funnel */}
          {stages.map((s, i) => {
            const sT = ease(clamp01((funnelT - i * 0.15) * 3));
            const sy = 54 + i * 68;
            const sx = (sW - s.w) / 2;
            return (
              <g key={i} opacity={sT} transform={`translate(0, ${(1 - sT) * 8})`}>
                <rect x={sx} y={sy} width={s.w} height={54} rx="6"
                  fill={s.color + "18"} stroke={s.color} strokeWidth="1.5" />
                <text x={sW / 2} y={sy + 21} textAnchor="middle"
                  fill={P.ink} fontSize="12" fontWeight="500">{s.label}</text>
                <text x={sW / 2} y={sy + 43} textAnchor="middle"
                  fill={s.color} fontSize="14" fontWeight="500">{s.count}</text>
                {i < stages.length - 1 && (
                  <line x1={sW / 2} y1={sy + 56} x2={sW / 2} y2={sy + 66}
                    stroke={P.dim} strokeWidth="1.2" strokeDasharray="3,2" opacity={0.6} />
                )}
              </g>
            );
          })}

          {/* Result callout */}
          {(() => {
            const resT = ease(clamp01((t - 0.8) * 4));
            return (
              <g opacity={resT}>
                <rect x={80} y={416} width={520} height={52} rx="8"
                  fill={P.ok + "15"} stroke={P.ok} strokeWidth="1.5" />
                <text x={sW / 2} y={447} textAnchor="middle" fill={P.ok} fontSize="13.5" fontWeight="500">
                  ~1,200 stable compounds with ideal PV properties
                </text>
              </g>
            );
          })()}
        </svg>
      );
    }

    // ── CRYSTAL GRAPH MLFF ──
    case "mlff": {
      const sW = 740, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const graphT = ease(clamp01((t - 0.1) * 3));
      const nnT = ease(clamp01((t - 0.3) * 3));
      const trainT = ease(clamp01((t - 0.5) * 3));
      const resultT = ease(clamp01((t - 0.7) * 3));

      const graphNodes = [
        { x: 58, y: 112, c: P.crystal },
        { x: 114, y: 104, c: P.solar },
        { x: 172, y: 118, c: P.chalco },
        { x: 74, y: 156, c: P.ok },
        { x: 128, y: 162, c: P.crystal },
        { x: 180, y: 152, c: P.solar },
        { x: 96, y: 198, c: P.solar },
        { x: 152, y: 192, c: P.chalco },
      ];

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Crystal Graph Neural Network MLFF
          </text>

          {/* Crystal graph */}
          <g opacity={graphT}>
            <rect x={24} y={58} width={192} height={168} rx="8" fill={P.surface} stroke={P.crystal + "50"} strokeWidth="1.5" />
            <text x={120} y={82} textAnchor="middle" fill={P.crystal} fontSize="12.5" fontWeight="500">Crystal Graph</text>
            {/* Nodes and deterministic edges */}
            {graphNodes.map((n, i, arr) => (
              <g key={i}>
                {arr.slice(i + 1).map((m, j) => {
                  const d = Math.hypot(n.x - m.x, n.y - m.y);
                  return d < 88 ? (
                    <line key={j} x1={n.x} y1={n.y} x2={m.x} y2={m.y}
                      stroke={P.dim} strokeWidth="0.8" opacity={0.45} />
                  ) : null;
                })}
                <circle cx={n.x} cy={n.y} r={6} fill={n.c} opacity={0.9} />
              </g>
            ))}
          </g>

          {/* Arrow */}
          <g opacity={nnT}>
            <line x1={224} y1={142} x2={258} y2={142} stroke={P.mlff} strokeWidth="1.5" markerEnd="url(#arwML)" />
          </g>

          {/* Neural network */}
          <g opacity={nnT}>
            <rect x={264} y={58} width={212} height={168} rx="8" fill={P.surface} stroke={P.mlff + "50"} strokeWidth="1.5" />
            <text x={370} y={82} textAnchor="middle" fill={P.mlff} fontSize="12.5" fontWeight="500">GNN Layers</text>
            {/* Message passing visualization */}
            {[0, 1, 2].map(layer => {
              const lx = 304 + layer * 66;
              return Array.from({ length: 4 }).map((_, ni) => {
                const ny = 108 + ni * 28;
                return (
                  <g key={`${layer}-${ni}`}>
                    {layer < 2 && Array.from({ length: 4 }).map((_, nj) => (
                      <line key={nj} x1={lx} y1={ny} x2={lx + 66} y2={108 + nj * 28}
                        stroke={P.mlff} strokeWidth="0.5" opacity={0.35} />
                    ))}
                    <circle cx={lx} cy={ny} r={5.5} fill={P.mlff + "90"} />
                  </g>
                );
              });
            })}
          </g>

          {/* Arrow */}
          <g opacity={resultT}>
            <line x1={484} y1={142} x2={518} y2={142} stroke={P.mlff} strokeWidth="1.5" markerEnd="url(#arwML)" />
          </g>

          {/* Output */}
          <g opacity={resultT}>
            <rect x={524} y={58} width={192} height={168} rx="8" fill={P.mlff + "15"} stroke={P.mlff} strokeWidth="1.5" />
            <text x={620} y={82} textAnchor="middle" fill={P.mlff} fontSize="12.5" fontWeight="500">Predictions</text>
            <text x={620} y={108} textAnchor="middle" fill={P.ink} fontSize="11.5">E (energy)</text>
            <text x={620} y={130} textAnchor="middle" fill={P.ink} fontSize="11.5">F (forces)</text>
            <text x={620} y={152} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u03C3"} (stress)</text>
            <text x={620} y={180} textAnchor="middle" fill={P.ok} fontSize="12" fontWeight="500">~1000{"\u00D7"} faster</text>
            <text x={620} y={200} textAnchor="middle" fill={P.ok} fontSize="12" fontWeight="500">than DFT</text>
          </g>

          {/* Training details */}
          <g opacity={trainT}>
            <rect x={40} y={256} width={660} height={146} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={286} textAnchor="middle" fill={P.mlff} fontSize="13.5" fontWeight="500">
              Training: DFT Data {"\u2192"} Neural Network Potential
            </text>
            <text x={sW / 2} y={316} textAnchor="middle" fill={P.muted} fontSize="12">
              Input: atomic positions + species {"\u2192"} crystal graph representation
            </text>
            <text x={sW / 2} y={342} textAnchor="middle" fill={P.muted} fontSize="12">
              Message passing between neighboring atoms learns local chemical environments
            </text>
            <text x={sW / 2} y={374} textAnchor="middle" fill={P.ink} fontSize="12.5" fontWeight="500">
              Models: M3GNet / MACE / CHGNet architectures
            </text>
          </g>

          {/* Bottom */}
          {(() => {
            const noteT = ease(clamp01((t - 0.85) * 4));
            return (
              <text x={sW / 2} y={454} textAnchor="middle" fill={P.chalco} fontSize="13" fontWeight="500" opacity={noteT}>
                Enables rapid geometry optimization for new configurations
              </text>
            );
          })()}

          <defs>
            <marker id="arwML" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6" fill="none" stroke={P.mlff} strokeWidth="1" />
            </marker>
          </defs>
        </svg>
      );
    }

    // ── GEOMETRY OPTIMIZATION ──
    case "geometry": {
      const sW = 700, sH = 490;
      const titleT = ease(clamp01(t * 3));
      const initialT = ease(clamp01((t - 0.1) * 3));
      const arrowT = ease(clamp01((t - 0.35) * 3));
      const relaxT = ease(clamp01((t - 0.5) * 3));
      const compareT = ease(clamp01((t - 0.7) * 3));

      // Atoms that "relax" over time (relative to box top-left)
      const relaxProgress = clamp01((t - 0.5) * 2);
      const initialAtoms = [
        { x: 48, y: 58, r: 8 }, { x: 106, y: 50, r: 7 }, { x: 154, y: 66, r: 8 },
        { x: 38, y: 98, r: 7 }, { x: 96, y: 104, r: 8 }, { x: 146, y: 92, r: 7 },
        { x: 54, y: 138, r: 7 }, { x: 112, y: 132, r: 8 }, { x: 158, y: 142, r: 7 },
      ];
      const finalAtoms = [
        { x: 44, y: 56, r: 8 }, { x: 100, y: 56, r: 7 }, { x: 156, y: 56, r: 8 },
        { x: 44, y: 98, r: 7 }, { x: 100, y: 98, r: 8 }, { x: 156, y: 98, r: 7 },
        { x: 44, y: 140, r: 7 }, { x: 100, y: 140, r: 8 }, { x: 156, y: 140, r: 7 },
      ];
      const colors = [P.crystal, P.solar, P.chalco, P.solar, P.crystal, P.ok, P.chalco, P.solar, P.crystal];

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Rapid Geometry Optimization
          </text>

          {/* Initial structure */}
          <g opacity={initialT}>
            <rect x={36} y={60} width={200} height={166} rx="8" fill={P.surface} stroke={P.warn + "50"} strokeWidth="1.5" />
            <text x={136} y={84} textAnchor="middle" fill={P.warn} fontSize="13" fontWeight="500">Unrelaxed</text>
            {initialAtoms.map((a, i) => (
              <circle key={i} cx={36 + a.x} cy={60 + a.y} r={a.r} fill={colors[i]} opacity={0.85} />
            ))}
          </g>

          {/* MLFF arrow */}
          <g opacity={arrowT}>
            <rect x={290} y={122} width={120} height={44} rx="6" fill={P.mlff + "20"} stroke={P.mlff} strokeWidth="1.2" />
            <text x={350} y={149} textAnchor="middle" fill={P.mlff} fontSize="13" fontWeight="500">MLFF</text>
            <line x1={244} y1={144} x2={284} y2={144} stroke={P.mlff} strokeWidth="1.5" markerEnd="url(#arwGeo)" />
            <line x1={416} y1={144} x2={456} y2={144} stroke={P.mlff} strokeWidth="1.5" markerEnd="url(#arwGeo)" />
          </g>

          {/* Relaxed structure */}
          <g opacity={relaxT}>
            <rect x={464} y={60} width={200} height={166} rx="8" fill={P.surface} stroke={P.ok + "50"} strokeWidth="1.5" />
            <text x={564} y={84} textAnchor="middle" fill={P.ok} fontSize="13" fontWeight="500">Relaxed</text>
            {finalAtoms.map((a, i) => {
              const cx = lerp(initialAtoms[i].x, a.x, relaxProgress);
              const cy = lerp(initialAtoms[i].y, a.y, relaxProgress);
              return (
                <circle key={i} cx={464 + cx} cy={60 + cy} r={a.r} fill={colors[i]} opacity={0.85} />
              );
            })}
          </g>

          {/* Comparison */}
          <g opacity={compareT}>
            <rect x={48} y={258} width={604} height={148} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={288} textAnchor="middle" fill={P.mlff} fontSize="13.5" fontWeight="500">
              MLFF vs DFT Geometry Optimization
            </text>
            <text x={185} y={320} textAnchor="middle" fill={P.warn} fontSize="12.5" fontWeight="500">DFT (HSE06)</text>
            <text x={185} y={344} textAnchor="middle" fill={P.muted} fontSize="12">~48 hours / compound</text>
            <text x={sW / 2} y={332} textAnchor="middle" fill={P.muted} fontSize="16">vs</text>
            <text x={515} y={320} textAnchor="middle" fill={P.ok} fontSize="12.5" fontWeight="500">MLFF</text>
            <text x={515} y={344} textAnchor="middle" fill={P.muted} fontSize="12">~3 minutes / compound</text>
            <text x={sW / 2} y={384} textAnchor="middle" fill={P.ok} fontSize="13.5" fontWeight="500">
              ~1000{"\u00D7"} speedup with DFT-level accuracy
            </text>
          </g>

          {/* Bottom */}
          {(() => {
            const noteT = ease(clamp01((t - 0.85) * 4));
            return (
              <text x={sW / 2} y={456} textAnchor="middle" fill={P.muted} fontSize="12" opacity={noteT}>
                Both bulk and defect-containing configurations optimized with MLFF
              </text>
            );
          })()}

          <defs>
            <marker id="arwGeo" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6" fill="none" stroke={P.mlff} strokeWidth="1" />
            </marker>
          </defs>
        </svg>
      );
    }

    // ── DEFECT TOLERANCE ──
    case "defecttol": {
      const sW = 720, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const goodT = ease(clamp01((t - 0.4) * 3));
      const badT = ease(clamp01((t - 0.55) * 3));
      const criteriaT = ease(clamp01((t - 0.75) * 3));

      const px = 78, py = 96, pw = 240, ph = 128;
      const px2 = 422;

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Defect Tolerance Screening
          </text>

          {/* Formation energy plot - Good */}
          <g opacity={goodT}>
            <rect x={32} y={58} width={312} height={228} rx="8" fill={P.surface} stroke={P.ok + "40"} strokeWidth="1" />
            <text x={188} y={82} textAnchor="middle" fill={P.ok} fontSize="13" fontWeight="500">
              Defect Tolerant
            </text>
            {/* Axes */}
            <line x1={px} y1={py + ph} x2={px + pw} y2={py + ph} stroke={P.dim} strokeWidth="1.2" />
            <line x1={px} y1={py} x2={px} y2={py + ph} stroke={P.dim} strokeWidth="1.2" />
            <text x={px + pw / 2} y={py + ph + 20} textAnchor="middle" fill={P.muted} fontSize="11.5">{svgFx("E_Fermi")}</text>
            <text x={56} y={py + ph / 2} textAnchor="middle" fill={P.muted} fontSize="11.5"
              transform={`rotate(-90 56 ${py + ph / 2})`}>{svgFx("E_f")}</text>
            {/* High formation energy lines */}
            <line x1={px + 12} y1={py + 22} x2={px + pw / 2} y2={py + 44}
              stroke={P.ok} strokeWidth="2.2" />
            <line x1={px + pw / 2} y1={py + 44} x2={px + pw - 12} y2={py + 32}
              stroke={P.ok} strokeWidth="2.2" />
            <line x1={px + 22} y1={py + 38} x2={px + pw - 22} y2={py + 26}
              stroke={P.crystal} strokeWidth="1.6" strokeDasharray="4,2" />
            <text x={188} y={270} textAnchor="middle" fill={P.ok} fontSize="12" fontWeight="500">
              {svgFx("High E_f \u2192 few defects")}
            </text>
          </g>

          {/* Formation energy plot - Bad */}
          <g opacity={badT}>
            <rect x={376} y={58} width={312} height={228} rx="8" fill={P.surface} stroke={P.warn + "40"} strokeWidth="1" />
            <text x={532} y={82} textAnchor="middle" fill={P.warn} fontSize="13" fontWeight="500">
              Not Tolerant
            </text>
            <line x1={px2} y1={py + ph} x2={px2 + pw} y2={py + ph} stroke={P.dim} strokeWidth="1.2" />
            <line x1={px2} y1={py} x2={px2} y2={py + ph} stroke={P.dim} strokeWidth="1.2" />
            <text x={px2 + pw / 2} y={py + ph + 20} textAnchor="middle" fill={P.muted} fontSize="11.5">{svgFx("E_Fermi")}</text>
            <text x={400} y={py + ph / 2} textAnchor="middle" fill={P.muted} fontSize="11.5"
              transform={`rotate(-90 400 ${py + ph / 2})`}>{svgFx("E_f")}</text>
            {/* Low formation energy */}
            <line x1={px2 + 12} y1={py + ph - 18} x2={px2 + pw / 2} y2={py + ph - 38}
              stroke={P.warn} strokeWidth="2.2" />
            <line x1={px2 + pw / 2} y1={py + ph - 38} x2={px2 + pw - 12} y2={py + ph - 22}
              stroke={P.warn} strokeWidth="2.2" />
            <line x1={px2 + 22} y1={py + ph - 10} x2={px2 + pw - 22} y2={py + ph - 30}
              stroke={P.defect} strokeWidth="1.6" strokeDasharray="4,2" />
            <text x={532} y={270} textAnchor="middle" fill={P.warn} fontSize="12" fontWeight="500">
              {svgFx("Low E_f \u2192 many defects")}
            </text>
          </g>

          {/* Criteria box */}
          <g opacity={criteriaT}>
            <rect x={48} y={314} width={624} height={148} rx="10" fill={P.surface} stroke={P.chalco + "40"} strokeWidth="1" />
            <text x={sW / 2} y={344} textAnchor="middle" fill={P.chalco} fontSize="13.5" fontWeight="500">
              Defect Tolerance Criteria
            </text>
            <text x={sW / 2} y={376} textAnchor="middle" fill={P.muted} fontSize="12">
              1. No deep trap levels in the band gap (shallow defects only)
            </text>
            <text x={sW / 2} y={404} textAnchor="middle" fill={P.muted} fontSize="12">
              2. High formation energy for killer defects (vacancies, antisites)
            </text>
            <text x={sW / 2} y={432} textAnchor="middle" fill={P.muted} fontSize="12">
              3. Favorable doping: n-type or p-type dopability without compensation
            </text>
          </g>
        </svg>
      );
    }

    // ── CHAMPION COMPOUND ──
    case "champion": {
      const sW = 700, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const formulaT = ease(clamp01((t - 0.15) * 3));
      const propsT = ease(clamp01((t - 0.35) * 3));
      const structT = ease(clamp01((t - 0.55) * 3));
      const whyT = ease(clamp01((t - 0.75) * 3));

      const props = [
        { label: "Band Gap", value: "~1.4 eV", status: "\u2713", color: P.ok },
        { label: "Stability", value: "\u0394H < 0", status: "\u2713", color: P.ok },
        { label: "SLME", value: "> 28%", status: "\u2713", color: P.ok },
        { label: "Defect Tolerance", value: "High E_f", status: "\u2713", color: P.ok },
      ];

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Champion Compound
          </text>

          {/* Formula */}
          <g opacity={formulaT}>
            <rect x={130} y={52} width={440} height={56} rx="10"
              fill={P.chalco + "15"} stroke={P.chalco} strokeWidth="2" />
            <text x={sW / 2} y={88} textAnchor="middle" fill={P.ink} fontSize="22" fontWeight="500"
              fontFamily="'Inter',sans-serif">
              <tspan>Cu</tspan><tspan dy="5" fontSize="14">2</tspan>
              <tspan dy="-5">Ca</tspan><tspan dy="5" fontSize="14">0.5</tspan>
              <tspan dy="-5">Cd</tspan><tspan dy="5" fontSize="14">0.5</tspan>
              <tspan dy="-5">SnS</tspan><tspan dy="5" fontSize="14">4</tspan>
            </text>
          </g>

          {/* Properties checklist */}
          <g opacity={propsT}>
            {props.map((p, i) => {
              const py = 126 + i * 42;
              return (
                <g key={i}>
                  <rect x={100} y={py} width={500} height={34} rx="6"
                    fill={p.color + "10"} stroke={p.color + "30"} strokeWidth="1" />
                  <text x={124} y={py + 23} fill={p.color} fontSize="14" fontWeight="500">{p.status}</text>
                  <text x={152} y={py + 22} fill={P.ink} fontSize="12.5" fontWeight="500">{p.label}</text>
                  <text x={576} y={py + 22} textAnchor="end" fill={p.color} fontSize="12.5" fontWeight="500">{svgFx(p.value)}</text>
                </g>
              );
            })}
          </g>

          {/* Structure description */}
          <g opacity={structT}>
            <rect x={30} y={310} width={640} height={74} rx="8" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={338} textAnchor="middle" fill={P.chalco} fontSize="13" fontWeight="500">
              Zincblende-derived kesterite structure
            </text>
            <text x={sW / 2} y={364} textAnchor="middle" fill={P.muted} fontSize="12">
              Ca/Cd mixing on the II-site enables band gap tuning while maintaining stability
            </text>
          </g>

          {/* Why it matters */}
          <g opacity={whyT}>
            <rect x={30} y={402} width={640} height={74} rx="8" fill={P.ok + "10"} stroke={P.ok + "40"} strokeWidth="1" />
            <text x={sW / 2} y={430} textAnchor="middle" fill={P.ok} fontSize="13" fontWeight="500">
              Why this matters
            </text>
            <text x={sW / 2} y={456} textAnchor="middle" fill={P.muted} fontSize="12">
              Satisfies all three criteria: thermodynamic stability + PV band gap + defect tolerance
            </text>
          </g>
        </svg>
      );
    }

    // ── CHALCODB PLATFORM ──
    case "platform": {
      const sW = 740, sH = 500;
      const titleT = ease(clamp01(t * 3));
      const logoT = ease(clamp01((t - 0.15) * 3));
      const featuresT = ease(clamp01((t - 0.35) * 3));
      const workflowT = ease(clamp01((t - 0.6) * 3));

      const features = [
        { label: "Search Compounds", desc: "Query by composition, E_g, stability", icon: "\uD83D\uDD0D" },
        { label: "Predict Properties", desc: "RF models for instant predictions", icon: "\u26A1" },
        { label: "Optimize Structures", desc: "MLFF geometry optimization", icon: "\uD83D\uDD27" },
        { label: "Download Data", desc: "Full DFT dataset available", icon: "\uD83D\uDCBE" },
      ];

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            ChalcoDB on nanoHUB
          </text>

          {/* Platform box */}
          <g opacity={logoT}>
            <rect x={170} y={52} width={400} height={60} rx="10"
              fill={P.chalco + "15"} stroke={P.chalco} strokeWidth="2" />
            <text x={sW / 2} y={79} textAnchor="middle" fill={P.chalco} fontSize="20" fontWeight="500">
              ChalcoDB
            </text>
            <text x={sW / 2} y={100} textAnchor="middle" fill={P.muted} fontSize="12">
              Open-access tool on nanoHUB.org
            </text>
          </g>

          {/* Features */}
          {features.map((f, i) => {
            const fT = ease(clamp01((featuresT - i * 0.1) * 3));
            const row = Math.floor(i / 2);
            const col = i % 2;
            const fx = 40 + col * 344;
            const fy = 132 + row * 82;
            return (
              <g key={i} opacity={fT}>
                <rect x={fx} y={fy} width={316} height={66} rx="8"
                  fill={P.surface} stroke={P.chalco + "30"} strokeWidth="1" />
                <text x={fx + 18} y={fy + 29} fill={P.chalco} fontSize="14">{f.icon}</text>
                <text x={fx + 44} y={fy + 28} fill={P.ink} fontSize="13" fontWeight="500">{f.label}</text>
                <text x={fx + 44} y={fy + 51} fill={P.muted} fontSize="11.5">{svgFx(f.desc)}</text>
              </g>
            );
          })}

          {/* Workflow */}
          <g opacity={workflowT}>
            <rect x={24} y={306} width={692} height={148} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={336} textAnchor="middle" fill={P.chalco} fontSize="13.5" fontWeight="500">
              Complete Computational Workflow
            </text>
            {[
              { label: "Input\nComposition", x: 100, color: P.crystal },
              { label: "RF\nScreening", x: 235, color: P.ok },
              { label: "MLFF\nRelaxation", x: 370, color: P.mlff },
              { label: "Property\nPrediction", x: 505, color: P.chalco },
              { label: "Result\nExport", x: 640, color: P.solar },
            ].map((s, i, arr) => (
              <g key={i}>
                <rect x={s.x - 57} y={358} width={114} height={66} rx="6"
                  fill={s.color + "15"} stroke={s.color + "40"} strokeWidth="1" />
                {s.label.split("\n").map((line, li) => (
                  <text key={li} x={s.x} y={386 + li * 20} textAnchor="middle"
                    fill={s.color} fontSize="11.5" fontWeight="500">{line}</text>
                ))}
                {i < arr.length - 1 && (
                  <line x1={s.x + 60} y1={391} x2={arr[i + 1].x - 60} y2={391}
                    stroke={P.dim} strokeWidth="1.2" markerEnd="url(#arwPlat)" />
                )}
              </g>
            ))}
          </g>

          <defs>
            <marker id="arwPlat" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6" fill="none" stroke={P.dim} strokeWidth="1" />
            </marker>
          </defs>
        </svg>
      );
    }

    // ── FINALE ──
    case "finale": {
      const sW = 740, sH = 510;
      const titleT = ease(clamp01(t * 3));
      const box1T = ease(clamp01((t - 0.15) * 3));
      const box2T = ease(clamp01((t - 0.35) * 3));
      const impactT = ease(clamp01((t - 0.6) * 3));
      const futureT = ease(clamp01((t - 0.8) * 3));

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            The Future of Chalcogenide Design
          </text>

          {/* Key achievements */}
          <g opacity={box1T}>
            <rect x={30} y={56} width={328} height={140} rx="8" fill={P.surface} stroke={P.chalco + "40"} strokeWidth="1" />
            <text x={194} y={82} textAnchor="middle" fill={P.chalco} fontSize="13" fontWeight="500">What We Achieved</text>
            <text x={194} y={108} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u2022"} 500K compositions screened</text>
            <text x={194} y={132} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u2022"} ~1,200 stable candidates found</text>
            <text x={194} y={156} textAnchor="middle" fill={P.ink} fontSize="11.5">{svgFx("\u2022 Champion: Cu_2Ca_{0.5}Cd_{0.5}SnS_4")}</text>
            <text x={194} y={180} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u2022"} ChalcoDB released on nanoHUB</text>
          </g>

          {/* Methods */}
          <g opacity={box2T}>
            <rect x={382} y={56} width={328} height={140} rx="8" fill={P.surface} stroke={P.mlff + "40"} strokeWidth="1" />
            <text x={546} y={82} textAnchor="middle" fill={P.mlff} fontSize="13" fontWeight="500">Methods Developed</text>
            <text x={546} y={108} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u2022"} HSE06+SOC high-throughput DFT</text>
            <text x={546} y={132} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u2022"} RF regression (composition features)</text>
            <text x={546} y={156} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u2022"} Crystal graph MLFF models</text>
            <text x={546} y={180} textAnchor="middle" fill={P.ink} fontSize="11.5">{"\u2022"} Defect tolerance screening</text>
          </g>

          {/* Impact numbers */}
          <g opacity={impactT}>
            {[
              { label: "Speedup", value: "1000\u00D7", sub: "MLFF vs DFT", color: P.mlff, x: 140 },
              { label: "Candidates", value: "~1,200", sub: "stable compounds", color: P.ok, x: 370 },
              { label: "Community", value: "Open", sub: "nanoHUB access", color: P.chalco, x: 600 },
            ].map((s, i) => (
              <g key={i}>
                <text x={s.x} y={242} textAnchor="middle" fill={s.color} fontSize="24" fontWeight="500">{s.value}</text>
                <text x={s.x} y={266} textAnchor="middle" fill={P.ink} fontSize="12.5" fontWeight="500">{s.label}</text>
                <text x={s.x} y={286} textAnchor="middle" fill={P.muted} fontSize="11.5">{s.sub}</text>
              </g>
            ))}
          </g>

          {/* Future directions */}
          <g opacity={futureT}>
            <rect x={50} y={312} width={640} height={136} rx="10" fill={P.surface} stroke={P.border} strokeWidth="1" />
            <text x={sW / 2} y={340} textAnchor="middle" fill={P.chalco} fontSize="13.5" fontWeight="500">
              Next Steps
            </text>
            {[
              { label: "Experimental validation of predicted champion compounds", x: sW / 2, y: 370 },
              { label: "Extend to pentanary and higher-order alloys", x: sW / 2, y: 398 },
              { label: "Active learning: iterative DFT + MLFF refinement", x: sW / 2, y: 426 },
            ].map((s, i) => (
              <text key={i} x={s.x} y={s.y} textAnchor="middle" fill={P.muted} fontSize="12">
                {i + 1}. {s.label}
              </text>
            ))}
          </g>

          {/* Sign off */}
          {(() => {
            const signT = ease(clamp01((t - 0.9) * 5));
            return (
              <text x={sW / 2} y={482} textAnchor="middle" fill={P.chalco} fontSize="12.5" fontWeight="500" opacity={signT}>
                ChalcoDB {"\u2014"} Accelerating chalcogenide discovery with data-driven design
              </text>
            );
          })()}
        </svg>
      );
    }

    default: return null;
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // LAYOUT
  // ═══════════════════════════════════════════════════════════════════════
  const totalDuration = SCENES.reduce((s, sc) => s + sc.duration, 0);
  const elapsed = SCENES.slice(0, sceneIdx).reduce((s, sc) => s + sc.duration, 0) + progress * scene.duration;
  const globalProgress = elapsed / totalDuration;

  return (
    <div style={{
      maxWidth: 1100, margin: "0 auto", padding: "20px 22px",
      background: P.bg, color: P.ink, borderRadius: 14, border: `1px solid ${P.border}`,
      fontFamily: 'var(--sans)'
    }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{
          fontSize: 13.5, letterSpacing: 2, color: P.muted, textTransform: "none", marginBottom: 4
        }}>Animated Module</div>
        <div style={{
          fontSize: 24, fontWeight: 500, color: P.chalco, marginBottom: 6
        }}>ChalcoDB {"\u2014"} Data-Driven Chalcogenide Design</div>
        <div style={{ fontSize: 16.5, color: P.muted, lineHeight: 1.78, textAlign: "justify" }}>
          From high-throughput DFT to machine learning: designing multinary chalcogenide solar absorbers.
        </div>
      </div>

      {/* Cinema screen */}
      <div style={{
        background: P.bg, borderRadius: 16, overflow: "hidden",
        border: `2px solid ${P.border}`, position: "relative"
      }}>
        {/* Scene title overlay */}
        <div style={{
          position: "absolute", top: 10, left: 14, zIndex: 2,
          display: "flex", alignItems: "center", gap: 8
        }}>
          <span style={{ padding: "3px 10px",
            fontSize: 13.5, fontWeight: 500, color: P.chalco, letterSpacing: 1 }}>Scene {sceneIdx + 1}/{SCENES.length}</span>
          <span style={{ fontSize: 14.5, fontWeight: 500, color: P.ink }}>{scene.label}</span>
        </div>

        {/* Author watermark */}
        <div style={{
          position: "absolute", top: 10, right: 14, zIndex: 2,
          fontSize: 13.5, color: "#c2b8a6", fontWeight: 500, opacity: 0.85
        }}>
          Developed by Habibur Rahman {"\u00B7"} mhrahman@lbl.gov
        </div>

        {/* SVG Scene */}
        {renderScene()}

        {/* Scene progress bar */}
        <div style={{
          height: 3, background: P.dim + "30", position: "relative"
        }}>
          <div style={{
            height: "100%", background: P.chalco,
            width: `${progress * 100}%`, borderRadius: 2,
            transition: playing ? "none" : "width 0.1s"
          }} />
        </div>
      </div>

      {/* Controls */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8, marginTop: 14,
        background: P.panel, padding: "10px 14px", borderRadius: 12,
        border: `1px solid ${P.border}`
      }}>
        <button onClick={sceneIdx === SCENES.length - 1 && !playing ? playAll : togglePause} style={{
          width: 40, height: 40, borderRadius: 10, border: `2px solid ${P.chalco}`,
          background: P.chalco + "15", cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "center", fontSize: 18,
          color: P.chalco, fontWeight: 500, fontFamily: "inherit", textAlign: "center"
        }}>
          {playing ? "\u23F8" : (sceneIdx === SCENES.length - 1 && progress >= 1) ? "\u21BB" : "\u25B6"}
        </button>

        <button onClick={prevScene} disabled={sceneIdx === 0} style={{
          padding: "7px 15px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx > 0 ? "pointer" : "default",
          color: sceneIdx > 0 ? P.ink : P.dim, fontSize: 15, fontWeight: 500,
          fontFamily: "inherit", opacity: sceneIdx > 0 ? 1 : 0.4, textAlign: "center"
        }}>{"\u2190"}</button>
        <button onClick={nextScene} disabled={sceneIdx === SCENES.length - 1} style={{
          padding: "7px 15px", borderRadius: 8, border: `1px solid ${P.border}`,
          background: "transparent", cursor: sceneIdx < SCENES.length - 1 ? "pointer" : "default",
          color: sceneIdx < SCENES.length - 1 ? P.ink : P.dim, fontSize: 15, fontWeight: 500,
          fontFamily: "inherit", opacity: sceneIdx < SCENES.length - 1 ? 1 : 0.4, textAlign: "center"
        }}>{"\u2192"}</button>

        <div style={{ flex: 1, marginLeft: 8 }}>
          <div style={{
            height: 6, background: P.dim + "30", borderRadius: 3, position: "relative", cursor: "pointer"
          }} onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickRatio = (e.clientX - rect.left) / rect.width;
            let accum = 0;
            for (let i = 0; i < SCENES.length; i++) {
              const sceneFrac = SCENES[i].duration / totalDuration;
              if (accum + sceneFrac >= clickRatio) {
                goScene(i);
                break;
              }
              accum += sceneFrac;
            }
          }}>
            <div style={{
              height: "100%", background: `linear-gradient(90deg, ${P.chalco}, ${P.dft}, ${P.mlff})`,
              width: `${globalProgress * 100}%`, borderRadius: 3
            }} />
            {SCENES.map((_, i) => {
              const pos = SCENES.slice(0, i).reduce((s, sc) => s + sc.duration, 0) / totalDuration;
              return i > 0 ? (
                <div key={i} style={{
                  position: "absolute", left: `${pos * 100}%`, top: -2,
                  width: 1, height: 10, background: P.dim
                }} />
              ) : null;
            })}
          </div>
        </div>

        <span style={{ fontSize: 14, color: P.muted, fontFamily: "monospace", minWidth: 84, textAlign: "right" }}>
          {Math.floor(elapsed / 1000)}s / {Math.floor(totalDuration / 1000)}s
        </span>
      </div>

      {/* Scene selector chips */}
      <div style={{
        display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap"
      }}>
        {SCENES.map((s, i) => (
          <button key={s.id} onClick={() => goScene(i)} style={{
            padding: "7px 13px", borderRadius: 6, fontSize: 14, cursor: "pointer",
            background: i === sceneIdx ? P.chalco + "20" : "transparent",
            border: `1px solid ${i === sceneIdx ? P.chalco : P.border}`,
            color: i === sceneIdx ? P.chalco : i < sceneIdx ? P.mlff : P.muted,
            fontWeight: 500, fontFamily: "inherit", textAlign: "center",
            transition: "all 0.15s"
          }}>
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      {/* References */}
      <div style={{ marginTop: 32, padding: "18px 20px", borderRadius: 12, background: P.panel, border: `1px solid ${P.border}` }}>
        <div style={{ fontSize: 16.5, fontWeight: 500, color: P.ink, marginBottom: 12, letterSpacing: 0.5 }}>References</div>
        {[
          "Zakutayev, A. et al. Defect Tolerant Semiconductors for Solar Energy Conversion. J. Phys. Chem. Lett. 5, 1117 (2014)",
          "Wuttig, M. & Yamada, N. Phase-Change Materials for Rewriteable Data Storage. Nat. Mater. 6, 824 (2007)",
          <>Todorov, T.K. et al. Beyond 11% Efficiency: Characteristics of State-of-the-Art Cu<sub>2</sub>ZnSn(S,Se)<sub>4</sub> Solar Cells. Adv. Energy Mater. 3, 34 (2013)</>,
          <>Walsh, A. et al. Kesterite Thin-Film Solar Cells: Advances in Materials Modelling of Cu<sub>2</sub>ZnSnS<sub>4</sub>. Adv. Mater. 24, 5413 (2012)</>,
          "Shi, T. et al. Multi-Scale Computational Screening of Defect-Tolerant Semiconductors. iScience 25, 104837 (2022)",
        ].map((ref, i) => (
          <div key={i} style={{ fontSize: 14.5, color: P.muted, lineHeight: 1.7, marginBottom: 6, paddingLeft: 16, textIndent: -16, textAlign: "left" }}>
            [{i + 1}] {ref}
          </div>
        ))}
      </div>
    </div>
  );
}
