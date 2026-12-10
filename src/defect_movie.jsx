import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// DEFECT MOVIE — Animated cinematic walkthrough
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
  warn:    "#f0b45a"
};

// ── Scenes ──
const SCENES = [
  { id: "title",    label: "DefectDB",              duration: 4000 },
  { id: "howpv",    label: "How Solar Cells Work", duration: 8000 },
  { id: "compare",  label: "Cell Efficiencies",    duration: 7000 },
  { id: "crystal",  label: "Perfect Crystal",      duration: 5000 },
  { id: "defect",   label: "A Defect Is Born",     duration: 6000 },
  { id: "trap",     label: "The Carrier Trap",     duration: 7000 },
  { id: "srh",      label: "Recombination",        duration: 7000 },
  { id: "loss",     label: "Efficiency Lost",      duration: 6000 },
  { id: "dft",      label: "Enter DFT",            duration: 7000 },
  { id: "bottleneck", label: "The DFT Bottleneck", duration: 6000 },
  { id: "learn",    label: "How MLFF Learns",       duration: 8000 },
  { id: "dfe",      label: "Formation Energy",      duration: 9000 },
  { id: "mlff",     label: "MLFF Acceleration",    duration: 7000 },
  { id: "screen",   label: "Screening at Scale",   duration: 6000 },
  { id: "finale",   label: "The Future",           duration: 7000 },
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

export default function DefectMovieModule() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [progress, setProgress] = useState(0);        // 0..1 within scene
  const [playing, setPlaying] = useState(false);
  const [manualMode, setManualMode] = useState(false); // user took control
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

  // Manual scene advance (also runs scene animation)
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

  const t = progress; // 0-1 within current scene

  // Smooth fade-in / fade-out between scenes
  const fadeIn = clamp01(t * 8);       // fade in over first ~12%
  const isLastScene = sceneIdx === SCENES.length - 1;
  const keepVisible = isLastScene || !playing; // don't fade out on last scene or when paused
  const fadeOut = keepVisible ? 1 : clamp01((1 - t) * 8);
  const sceneOpacity = Math.min(fadeIn, fadeOut);

  // ═══════════════════════════════════════════════════════════════════════
  // CRYSTAL LATTICE GENERATOR
  // ═══════════════════════════════════════════════════════════════════════
  const GRID = 7;
  const SPACING = 52;
  const lattice = useMemo(() => {
    const atoms = [];
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const x = 110 + c * SPACING + (r % 2 === 1 ? SPACING / 2 : 0);
        const y = 62 + r * SPACING * 0.87;
        const isCd = (r + c) % 2 === 0;
        atoms.push({ x, y, r: r, c: c, elem: isCd ? "Cd" : "Te", color: isCd ? P.crystal : P.solar });
      }
    }
    return atoms;
  }, []);

  const defectIdx = 24; // center-ish atom to remove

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
          {/* Subtle grid */}
          {Array.from({ length: 15 }).map((_, i) => (
            <line key={`g${i}`} x1={0} y1={i * 28} x2={W} y2={i * 28}
              stroke={P.dim} strokeWidth="0.3" opacity={0.3} />
          ))}
          <text x={W / 2} y={132} textAnchor="middle" fill={P.ink} fontSize="28" fontWeight="500"
            fontFamily="'Inter',sans-serif" opacity={titleOp}>
            Defects in Solar Cells
          </text>
          <rect x={(W - lineW) / 2} y={150} width={lineW} height={3} rx="1.5"
            fill={P.solar} opacity={titleOp * 0.8} />
          <text x={W / 2} y={188} textAnchor="middle" fill={P.muted} fontSize="13.5"
            fontFamily="'Inter',sans-serif" opacity={subOp}>
            An Animated Journey from Atomistic Simulations to Machine Learning
          </text>
          <text x={W / 2} y={224} textAnchor="middle" fill={P.crystal} fontSize="13"
            fontFamily="'Inter',sans-serif" opacity={subOp * 0.9}>
            <tspan>CdTe</tspan>
            <tspan>{" \u00B7 CuInS"}</tspan><tspan dy="3" fontSize="11">2</tspan><tspan dy="-3">{" \u00B7 Cu"}</tspan><tspan dy="3" fontSize="11">2</tspan><tspan dy="-3">{"ZnSnS"}</tspan><tspan dy="3" fontSize="11">4</tspan><tspan dy="-3">{" \u00B7 CdSeTe"}</tspan>
          </text>
          {/* Subtle animated line */}
          {(() => {
            const lineOp = ease(clamp01((t - 0.5) * 2.5));
            const lineW2 = ease(clamp01((t - 0.55) * 2)) * 300;
            return (
              <rect x={(W - lineW2) / 2} y={258} width={lineW2} height={1} rx="0.5"
                fill={P.crystal} opacity={lineOp * 0.25} />
            );
          })()}
          {/* Author info */}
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

    // ── HOW SOLAR CELLS WORK ──
    case "howpv": {
      const sW = 720, sH = 500;
      const sunT = ease(clamp01(t * 2.5));
      const photonT = clamp01((t - 0.08) * 4.5);
      const pairT = ease(clamp01((t - 0.31) * 2.5));
      const driftT = ease(clamp01((t - 0.52) * 2.5));
      const currentT = ease(clamp01((t - 0.7) * 3));
      const photonY = 52 + photonT * 143; // photon falls into absorber
      const eY = pairT < 1 ? 195 - pairT * 65 : 130 - driftT * 34; // electron drifts up
      const hY = pairT < 1 ? 195 + pairT * 42 : 237 + driftT * 25; // hole drifts down

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={36} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={sunT}>
            How a solar cell works
          </text>

          {/* Sun */}
          <g opacity={sunT}>
            <circle cx={74} cy={96} r={28} fill={P.photon + "30"} stroke={P.photon} strokeWidth="2" />
            <text x={74} y={100} textAnchor="middle" fill={P.photon} fontSize="12" fontWeight="500">Sun</text>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
              const rad = deg * Math.PI / 180;
              return (
                <line key={i} x1={74 + Math.cos(rad) * 32} y1={96 + Math.sin(rad) * 32}
                  x2={74 + Math.cos(rad) * (37 + Math.sin(t * 8 + i) * 3)} y2={96 + Math.sin(rad) * (37 + Math.sin(t * 8 + i) * 3)}
                  stroke={P.photon} strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
              );
            })}
          </g>

          {/* Photon arrow from sun to cell */}
          <g opacity={sunT}>
            <line x1={116} y1={116} x2={216} y2={168} stroke={P.photon} strokeWidth="1.5" strokeDasharray="5,3" />
            <polygon points="213,162 222,171 210,170" fill={P.photon} />
            <text x={152} y={96} textAnchor="middle" fill={P.photon} fontSize="11.5" fontWeight="500">
              h{"\u03BD"} (photon)
            </text>
          </g>

          {/* Solar cell device (center) */}
          <g opacity={sunT}>
            {/* Device outline */}
            <rect x={220} y={66} width={272} height={272} rx="8" fill="none" stroke={P.border} strokeWidth="1.5" />
            {/* n-type top */}
            <rect x={226} y={72} width={260} height={54} rx="4" fill={P.electron + "10"} stroke={P.electron + "25"} strokeWidth="0.8" />
            <text x={238} y={94} textAnchor="start" fill={P.electron} fontSize="12" fontWeight="500">n-type (CdS)</text>
            <text x={238} y={114} textAnchor="start" fill={P.muted} fontSize="11.5">Electron-rich side</text>
            {/* Junction line */}
            <line x1={226} y1={132} x2={486} y2={132} stroke={P.ink} strokeWidth="1.5" strokeDasharray="4,3" />
            <text x={500} y={136} textAnchor="start" fill={P.ink} fontSize="11.5" fontWeight="500">p-n junction</text>
            {/* p-type absorber */}
            <rect x={226} y={138} width={260} height={144} rx="4" fill={P.solar + "08"} stroke={P.solar + "20"} strokeWidth="0.8" />
            <text x={238} y={168} textAnchor="start" fill={P.solar} fontSize="12" fontWeight="500">p-type (CdTe absorber)</text>
            <text x={238} y={190} textAnchor="start" fill={P.muted} fontSize="11.5">Photon absorbed here</text>
            <text x={238} y={208} textAnchor="start" fill={P.muted} fontSize="11.5">{"\u2192"} e{"\u207B"}/h{"\u207A"} pair created</text>
            {/* Back contact */}
            <rect x={226} y={288} width={260} height={42} rx="4" fill={P.dim + "15"} stroke={P.dim + "30"} strokeWidth="0.8" />
            <text x={356} y={313} textAnchor="middle" fill={P.muted} fontSize="11.5" fontWeight="500">Back contact (Cu/Mo)</text>
            {/* Built-in electric field arrow */}
            <line x1={204} y1={290} x2={204} y2={78} stroke={P.ok} strokeWidth="1.5" />
            <polygon points="200,82 208,82 204,71" fill={P.ok} />
            <text x={190} y={196} textAnchor="middle" fill={P.ok} fontSize="11.5" fontWeight="500"
              transform="rotate(-90,190,196)">Built-in E-field</text>
          </g>

          {/* Photon entering absorber */}
          {photonT > 0 && photonT < 1 && (
            <g>
              <circle cx={444} cy={photonY} r={12} fill={P.bg} stroke={P.photon} strokeWidth="1.8" />
              <circle cx={444} cy={photonY} r={12} fill={P.photon + "25"} stroke="none" />
              <text x={444} y={photonY + 4} textAnchor="middle" fill={P.photon} fontSize="11.5" fontWeight="500">h{"\u03BD"}</text>
            </g>
          )}

          {/* Electron-hole pair creation */}
          {pairT > 0 && (
            <g>
              {/* Burst at creation point */}
              {pairT < 0.5 && (
                <circle cx={444} cy={195} r={10 + pairT * 30} fill="none"
                  stroke={P.photon} strokeWidth={2 * (1 - pairT * 2)} opacity={1 - pairT * 2} />
              )}
              {/* Electron moving up */}
              <circle cx={424} cy={eY} r={12} fill={P.bg} stroke={P.electron} strokeWidth="1.8" />
              <circle cx={424} cy={eY} r={12} fill={P.electron + "25"} stroke="none" />
              <text x={424} y={eY + 4} textAnchor="middle" fill={P.ink} fontSize="11.5" fontWeight="500">e{"\u207B"}</text>
              {driftT > 0 && driftT < 1 && (
                <line x1={424} y1={eY + 13} x2={424} y2={eY + 30}
                  stroke={P.electron} strokeWidth="1.2" strokeDasharray="2,3" opacity="0.5" />
              )}
              {/* Hole moving down */}
              <circle cx={464} cy={hY} r={12} fill={P.bg} stroke={P.hole} strokeWidth="1.8" />
              <circle cx={464} cy={hY} r={12} fill={P.hole + "25"} stroke="none" />
              <text x={464} y={hY + 4} textAnchor="middle" fill={P.ink} fontSize="11.5" fontWeight="500">h{"\u207A"}</text>
              {driftT > 0 && driftT < 1 && (
                <line x1={464} y1={hY - 13} x2={464} y2={hY - 30}
                  stroke={P.hole} strokeWidth="1.2" strokeDasharray="2,3" opacity="0.5" />
              )}
            </g>
          )}

          {/* External circuit + load */}
          {currentT > 0 && (
            <g opacity={currentT}>
              {/* Wire top */}
              <line x1={486} y1={98} x2={642} y2={98} stroke={P.electron + "60"} strokeWidth="1.5" />
              <line x1={642} y1={98} x2={642} y2={212} stroke={P.electron + "60"} strokeWidth="1.5" />
              {/* Wire bottom */}
              <line x1={486} y1={308} x2={592} y2={308} stroke={P.electron + "60"} strokeWidth="1.5" />
              <line x1={592} y1={308} x2={592} y2={250} stroke={P.electron + "60"} strokeWidth="1.5" />
              {/* Load / bulb */}
              <rect x={577} y={212} width={80} height={38} rx="6" fill={P.photon + "15"} stroke={P.photon + "50"} strokeWidth="1.5" />
              <text x={617} y={236} textAnchor="middle" fill={P.photon} fontSize="12" fontWeight="500">Load</text>
              {/* Current direction */}
              <text x={670} y={158} textAnchor="middle" fill={P.electron} fontSize="11.5" fontWeight="500"
                transform="rotate(90,670,158)">Current {"\u2192"}</text>
              {/* Flowing electrons */}
              {[0, 0.33, 0.66].map((off, i) => {
                const phase = ((t * 3) + off) % 1;
                const ey2 = 98 + phase * 114;
                return <circle key={i} cx={642} cy={ey2} r={3.5} fill={P.electron} opacity="0.7" />;
              })}
            </g>
          )}

          {/* Step annotations */}
          <g opacity={currentT}>
            {[
              { n: "1", text: "Photon absorbed", x: 95, y: 382, color: P.photon },
              { n: "2", text: "e\u207B/h\u207A pair created", x: 265, y: 382, color: P.ink },
              { n: "3", text: "E-field separates", x: 445, y: 382, color: P.ok },
              { n: "4", text: "Current flows", x: 620, y: 382, color: P.electron },
            ].map((s, i) => (
              <g key={i}>
                <circle cx={s.x} cy={s.y} r={13} fill={s.color + "20"} stroke={s.color} strokeWidth="1.2" />
                <text x={s.x} y={s.y + 4} textAnchor="middle" fill={s.color} fontSize="11.5" fontWeight="500">{s.n}</text>
                <text x={s.x} y={s.y + 32} textAnchor="middle" fill={P.muted} fontSize="11.5" fontWeight="500">{s.text}</text>
              </g>
            ))}
          </g>

          <text x={sW / 2} y={sH - 22} textAnchor="middle" fill={P.muted} fontSize="12.5" opacity={sunT}>
            Photovoltaic effect: light energy {"\u2192"} electrical energy
          </text>
        </svg>
      );
    }

    // ── BEST RESEARCH-CELL EFFICIENCIES ──
    case "compare": {
      const sW = 680, sH = 480;
      const titleT = ease(clamp01(t * 3));
      const cells = [
        { name: "Perovskite/Si tandem", eff: 33.9, color: "#c2b8a6" },
        { name: "Crystalline Si (single)", eff: 27.9, color: "#c2b8a6" },
        { name: "Perovskite", eff: 26.1, color: "#c2b8a6" },
        { name: "CIGS", eff: 23.6, color: "#c2b8a6" },
        { name: "CdTe", eff: 22.5, color: P.solar },
        { name: "CZTSSe", eff: 13.0, color: P.dim },
      ];
      const maxEff = 40;
      const barX = 205, barMaxW = 395, barH = 30, barGap = 12;
      const startY = 62;

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={36} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Best research-cell efficiencies (2024)
          </text>

          {/* Bars */}
          {cells.map((c, i) => {
            const barT = ease(clamp01((t - 0.1 - i * 0.08) * 3));
            const by = startY + i * (barH + barGap);
            const bw = (c.eff / maxEff) * barMaxW * barT;
            const isCdTe = c.name === "CdTe";
            return (
              <g key={i}>
                {/* Label */}
                <text x={barX - 12} y={by + barH / 2 + 4} textAnchor="end"
                  fill={isCdTe ? c.color : P.ink} fontSize={isCdTe ? "12.5" : "12"} fontWeight="500">
                  {c.name}
                </text>
                {/* Bar */}
                <rect x={barX} y={by} width={Math.max(2, bw)} height={barH} rx="4"
                  fill={c.color + (isCdTe ? "90" : "70")} stroke={isCdTe ? c.color : "none"}
                  strokeWidth={isCdTe ? 2 : 0} />
                {/* Efficiency value */}
                {barT > 0.5 && (
                  <text x={barX + bw + 10} y={by + barH / 2 + 4}
                    fill={c.color === P.dim ? P.muted : c.color} fontSize="12.5" fontWeight="500" opacity={ease(clamp01((barT - 0.5) * 4))}>
                    {c.eff}%
                  </text>
                )}
                {/* Highlight CdTe */}
                {isCdTe && barT > 0.8 && (
                  <rect x={barX - 2} y={by - 3} width={bw + 4} height={barH + 6} rx="6"
                    fill="none" stroke={c.color} strokeWidth="1.5" strokeDasharray="4,3"
                    opacity={0.5 + Math.sin(t * 6) * 0.3} />
                )}
              </g>
            );
          })}

          {/* X axis */}
          {(() => {
            const axT = ease(clamp01((t - 0.15) * 3));
            const axY = startY + cells.length * (barH + barGap) + 8;
            return (
              <g opacity={axT}>
                <line x1={barX} y1={axY} x2={barX + barMaxW} y2={axY} stroke={P.dim} strokeWidth="1" />
                {[0, 5, 10, 15, 20, 25, 30, 35, 40].map(v => {
                  const xx = barX + (v / maxEff) * barMaxW;
                  return (
                    <g key={v}>
                      <line x1={xx} y1={axY} x2={xx} y2={axY + 5} stroke={P.dim} strokeWidth="0.8" />
                      <text x={xx} y={axY + 18} textAnchor="middle" fill={P.muted} fontSize="11.5">{v}</text>
                    </g>
                  );
                })}
                <text x={barX + barMaxW / 2} y={axY + 38} textAnchor="middle" fill={P.muted} fontSize="12" fontWeight="500">
                  Cell efficiency (%)
                </text>
              </g>
            );
          })()}

          {/* CdTe callout */}
          {(() => {
            const callT = ease(clamp01((t - 0.7) * 3));
            return callT > 0 ? (
              <g opacity={callT}>
                <rect x={80} y={376} width={520} height={60} rx="6" fill={P.solar + "10"} stroke={P.solar + "40"} strokeWidth="1.5" />
                <text x={340} y={399} textAnchor="middle" fill={P.solar} fontSize="12.5" fontWeight="500">
                  CdTe: dominant thin-film PV {"\u2014"} defects limit efficiency
                </text>
                <text x={340} y={421} textAnchor="middle" fill={P.muted} fontSize="11.5">
                  Shockley-Queisser limit ~32% {"\u2192"} ~10% lost to defect recombination
                </text>
              </g>
            ) : null;
          })()}

          <text x={sW / 2} y={sH - 14} textAnchor="middle" fill={P.muted} fontSize="11.5" opacity={titleT}>
            Source: NREL Best Research-Cell Efficiency Chart (2024)
          </text>
        </svg>
      );
    }

    // ── PERFECT CRYSTAL ──
    case "crystal": {
      const reveal = ease(clamp01(t * 2));
      const pulsePhase = t * Math.PI * 4;
      const atomR = 13;
      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }}>
          <rect width={W} height={H} fill={P.bg} />
          {/* Bonds terminated at atom radius so no line cuts through atom text */}
          {lattice.map((a, i) => {
            return lattice.filter((b, j) => {
              if (j <= i) return false;
              const dx = a.x - b.x, dy = a.y - b.y;
              return Math.sqrt(dx * dx + dy * dy) < SPACING * 1.15;
            }).map((b, bi) => {
              const dx = b.x - a.x, dy = b.y - a.y;
              const len = Math.sqrt(dx * dx + dy * dy) || 1;
              const trim = atomR + 1.5;
              const ux = dx / len, uy = dy / len;
              return (
                <line key={`b${i}-${bi}`}
                  x1={a.x + ux * trim} y1={a.y + uy * trim}
                  x2={b.x - ux * trim} y2={b.y - uy * trim}
                  stroke={P.dim} strokeWidth="1" opacity={reveal * 0.4} />
              );
            });
          })}
          {/* Atoms */}
          {lattice.map((a, i) => {
            const delay = (a.r * 0.08 + a.c * 0.06);
            const op = ease(clamp01((t * 2 - delay)));
            const pulse = 1 + Math.sin(pulsePhase + i * 0.5) * 0.06;
            const r = atomR * pulse;
            return (
              <g key={i} opacity={op}>
                <circle cx={a.x} cy={a.y} r={r} fill={P.bg} />
                <circle cx={a.x} cy={a.y} r={r} fill={a.color + "25"} stroke={a.color} strokeWidth="1.5" />
                <text x={a.x} y={a.y + 4} textAnchor="middle" fill={a.color} fontSize="11.5" fontWeight="500">{a.elem}</text>
              </g>
            );
          })}
          {/* Label */}
          <text x={W / 2} y={H - 18} textAnchor="middle" fill={P.muted} fontSize="13" fontWeight="500">
            Perfect CdTe crystal lattice {"\u2014"} every atom in its place
          </text>
        </svg>
      );
    }

    // ── DEFECT BIRTH ──
    case "defect": {
      const removeT = ease(clamp01((t - 0.15) * 3));
      const rippleT = clamp01((t - 0.35) * 2.5);
      const shakeT = clamp01((t - 0.3) * 4);
      const da = lattice[defectIdx];
      const rippleR = rippleT * 160;
      const labelOp = ease(clamp01((t - 0.6) * 3));
      const atomR = 13;
      const atomPos = lattice.map((a, i) => {
        const isDefect = i === defectIdx;
        const dist = Math.sqrt((a.x - da.x) ** 2 + (a.y - da.y) ** 2);
        const isNeighbor = !isDefect && dist < SPACING * 1.2;
        let dx = 0, dy = 0;
        if (isNeighbor && shakeT > 0) {
          const angle = Math.atan2(a.y - da.y, a.x - da.x);
          const disp = ease(shakeT) * 5;
          dx = Math.cos(angle) * disp;
          dy = Math.sin(angle) * disp;
        }
        return { x: a.x + dx, y: a.y + dy, isDefect, isNeighbor };
      });
      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }}>
          <rect width={W} height={H} fill={P.bg} />
          {/* Ripple */}
          {rippleT > 0 && (
            <circle cx={da.x} cy={da.y} r={rippleR} fill="none"
              stroke={P.defect} strokeWidth={2.5 * (1 - rippleT)} opacity={0.6 * (1 - rippleT)} />
          )}
          {/* Bonds terminated at atom radius so no line cuts through atom text */}
          {lattice.map((a, i) => {
            return lattice.map((b, j) => {
              if (j <= i) return null;
              const dx0 = a.x - b.x, dy0 = a.y - b.y;
              if (Math.sqrt(dx0 * dx0 + dy0 * dy0) >= SPACING * 1.15) return null;
              const touchesDefect = i === defectIdx || j === defectIdx;
              const pa = atomPos[i], pb = atomPos[j];
              const dx = pb.x - pa.x, dy = pb.y - pa.y;
              const len = Math.sqrt(dx * dx + dy * dy) || 1;
              const trimA = (i === defectIdx ? 16 : atomR + 1.5);
              const trimB = (j === defectIdx ? 16 : atomR + 1.5);
              if (len <= trimA + trimB) return null;
              const ux = dx / len, uy = dy / len;
              return (
                <line key={`b${i}-${j}`}
                  x1={pa.x + ux * trimA} y1={pa.y + uy * trimA}
                  x2={pb.x - ux * trimB} y2={pb.y - uy * trimB}
                  stroke={touchesDefect ? P.defect + "40" : P.dim}
                  strokeWidth={touchesDefect ? 1.5 : 1}
                  opacity={touchesDefect ? (1 - removeT) * 0.6 : 0.4}
                  strokeDasharray={touchesDefect ? "4,3" : "none"} />
              );
            });
          })}
          {/* Atoms */}
          {lattice.map((a, i) => {
            const p = atomPos[i];
            if (p.isDefect) {
              const r = atomR + removeT * 6;
              return (
                <g key={i} opacity={1 - removeT}>
                  <circle cx={a.x} cy={a.y} r={r} fill={P.bg} />
                  <circle cx={a.x} cy={a.y} r={r} fill={P.defect + "30"}
                    stroke={P.defect} strokeWidth="2" strokeDasharray="3,2" />
                  <text x={a.x} y={a.y + 4} textAnchor="middle" fill={P.defect} fontSize="11.5" fontWeight="500">{a.elem}</text>
                </g>
              );
            }
            return (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={atomR} fill={P.bg} />
                <circle cx={p.x} cy={p.y} r={atomR}
                  fill={(p.isNeighbor ? a.color + "35" : a.color + "25")}
                  stroke={p.isNeighbor ? P.defect + "80" : a.color} strokeWidth="1.5" />
                <text x={p.x} y={p.y + 4} textAnchor="middle"
                  fill={p.isNeighbor ? P.defect : a.color} fontSize="11.5" fontWeight="500">{a.elem}</text>
              </g>
            );
          })}
          {/* Vacancy marker */}
          {removeT > 0.5 && (
            <g opacity={labelOp}>
              <circle cx={da.x} cy={da.y} r={15} fill={P.bg} stroke={P.defect}
                strokeWidth="2" strokeDasharray="4,3" />
              <text x={da.x} y={da.y + 4} textAnchor="middle" fill={P.defect} fontSize="12" fontWeight="500">V</text>
            </g>
          )}
          {/* Label */}
          <text x={W / 2} y={H - 18} textAnchor="middle" fill={P.defect} fontSize="13" fontWeight="500" opacity={labelOp}>
            {svgFx("V_Cd vacancy created \u2014 neighbors relax outward")}
          </text>
        </svg>
      );
    }

    // ── CARRIER TRAP (band diagram with electron approaching) ──
    case "trap": {
      const vbTop = 270, cbBot = 105, mid = (vbTop + cbBot) / 2;
      const trapAppear = ease(clamp01(t * 3));
      const ePos = clamp01((t - 0.25) * 2); // electron travels from CB toward trap
      const eY = lerp(cbBot + 16, mid, ease(ePos));
      const eOp = clamp01((t - 0.2) * 4);
      const trapGlow = Math.sin(t * Math.PI * 6) * 0.3 + 0.7;
      const captureFlash = clamp01((t - 0.7) * 5);
      return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }}>
          <rect width={W} height={H} fill={P.bg} />
          {/* VB */}
          <rect x={85} y={vbTop} width={390} height={50} fill={P.hole + "10"} stroke={P.hole + "50"} strokeWidth="1.5" rx="4" />
          <text x={280} y={vbTop + 30} textAnchor="middle" fill={P.hole} fontSize="13.5" fontWeight="500">Valence Band</text>
          {/* CB */}
          <rect x={85} y={cbBot - 45} width={390} height={45} fill={P.electron + "10"} stroke={P.electron + "50"} strokeWidth="1.5" rx="4" />
          <text x={280} y={cbBot - 17} textAnchor="middle" fill={P.electron} fontSize="13.5" fontWeight="500">Conduction Band</text>
          {/* Band gap */}
          <text x={54} y={mid} textAnchor="middle" fill={P.muted} fontSize="11.5"
            transform={`rotate(-90,54,${mid})`}>{svgFx("E_g = 1.5 eV")}</text>
          {/* Deep trap level */}
          <line x1={195} y1={mid} x2={365} y2={mid} stroke={P.defect}
            strokeWidth={3} opacity={trapAppear} strokeDasharray="none" />
          <circle cx={280} cy={mid} r={20 * trapGlow * trapAppear} fill={P.defect + "15"}
            stroke="none" />
          <text x={375} y={mid + 4} textAnchor="start" fill={P.defect} fontSize="12"
            fontWeight="500" opacity={trapAppear}>{svgFx("Deep Trap (V_Cd)")}</text>
          {/* Electron falling */}
          {eOp > 0 && (
            <g opacity={eOp}>
              <circle cx={280} cy={eY} r={12} fill={P.bg} stroke={P.electron} strokeWidth="1.8" />
              <circle cx={280} cy={eY} r={12} fill={P.electron + "25"} stroke="none" />
              <text x={280} y={eY + 4} textAnchor="middle" fill={P.ink} fontSize="11.5" fontWeight="500">e{"\u207B"}</text>
              {/* Trail */}
              {ePos > 0.1 && ePos < 1 && (
                <line x1={280} y1={cbBot + 4} x2={280} y2={eY - 13}
                  stroke={P.electron} strokeWidth="1.2" strokeDasharray="3,4" opacity="0.5" />
              )}
            </g>
          )}
          {/* Capture flash */}
          {captureFlash > 0 && (
            <circle cx={280} cy={mid} r={14 + captureFlash * 30}
              fill="none" stroke={P.defect} strokeWidth={2 * (1 - captureFlash)}
              opacity={0.7 * (1 - captureFlash)} />
          )}
          {/* Label */}
          <text x={W / 2} y={H - 22} textAnchor="middle" fill={P.muted} fontSize="13" fontWeight="500">
            {ePos < 0.8 ? "Electron drifting toward deep-level trap..." : "Electron captured by the defect!"}
          </text>
        </svg>
      );
    }

    // ── SRH RECOMBINATION (full cycle) ──
    case "srh": {
      const sW = 640, sH = 460;
      const vbTop = 290, cbBot = 110, mid = (vbTop + cbBot) / 2;
      // Phase 1: electron captured (0-0.35)
      const eCapture = ease(clamp01(t / 0.35));
      // Phase 2: hole captured (0.35-0.7)
      const hCapture = ease(clamp01((t - 0.35) / 0.35));
      // Phase 3: heat release (0.7-1.0)
      const heatT = clamp01((t - 0.7) / 0.3);

      const eY = lerp(cbBot + 16, mid, eCapture);
      const hY = lerp(vbTop - 16, mid, hCapture);
      const heatWaves = heatT > 0;

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          {/* VB */}
          <rect x={50} y={vbTop} width={370} height={50} fill={P.hole + "10"} stroke={P.hole + "50"} strokeWidth="1.5" rx="4" />
          <text x={235} y={vbTop + 30} textAnchor="middle" fill={P.hole} fontSize="13.5" fontWeight="500">Valence Band</text>
          {/* CB */}
          <rect x={50} y={cbBot - 48} width={370} height={48} fill={P.electron + "10"} stroke={P.electron + "50"} strokeWidth="1.5" rx="4" />
          <text x={235} y={cbBot - 18} textAnchor="middle" fill={P.electron} fontSize="13.5" fontWeight="500">Conduction Band</text>
          {/* Trap */}
          <line x1={165} y1={mid} x2={305} y2={mid} stroke={P.defect} strokeWidth="3" />
          <text x={152} y={mid + 4} textAnchor="end" fill={P.defect} fontSize="12" fontWeight="500">Deep Trap</text>

          {/* Step labels */}
          <g>
            <text x={445} y={155} textAnchor="start" fill={t < 0.35 ? P.electron : P.dim} fontSize="12" fontWeight="500">
              1. e{"\u207B"} capture {t >= 0.35 ? "\u2713" : ""}
            </text>
            <text x={445} y={182} textAnchor="start" fill={t >= 0.35 && t < 0.7 ? P.hole : P.dim} fontSize="12" fontWeight="500">
              2. h{"\u207A"} capture {t >= 0.7 ? "\u2713" : ""}
            </text>
            <text x={445} y={209} textAnchor="start" fill={t >= 0.7 ? P.heat : P.dim} fontSize="12" fontWeight="500">
              3. Heat released {heatT > 0.5 ? "\u2713" : ""}
            </text>
          </g>

          {/* Electron */}
          {eCapture < 1 && (
            <g>
              <circle cx={215} cy={eY} r={12} fill={P.bg} stroke={P.electron} strokeWidth="1.8" />
              <circle cx={215} cy={eY} r={12} fill={P.electron + "25"} stroke="none" />
              <text x={215} y={eY + 4} textAnchor="middle" fill={P.ink} fontSize="11.5" fontWeight="500">e{"\u207B"}</text>
              <line x1={215} y1={cbBot + 4} x2={215} y2={eY - 13}
                stroke={P.electron} strokeWidth="1.2" strokeDasharray="3,4" opacity="0.4" />
            </g>
          )}

          {/* Hole */}
          {t >= 0.35 && hCapture < 1 && (
            <g>
              <circle cx={255} cy={hY} r={12} fill={P.bg} stroke={P.hole} strokeWidth="1.8" />
              <circle cx={255} cy={hY} r={12} fill={P.hole + "25"} stroke="none" />
              <text x={255} y={hY + 4} textAnchor="middle" fill={P.ink} fontSize="11.5" fontWeight="500">h{"\u207A"}</text>
              <line x1={255} y1={vbTop - 4} x2={255} y2={hY + 13}
                stroke={P.hole} strokeWidth="1.2" strokeDasharray="3,4" opacity="0.4" />
            </g>
          )}

          {/* Annihilation flash + heat waves */}
          {heatWaves && (
            <g>
              <circle cx={235} cy={mid} r={12 + heatT * 42} fill="none"
                stroke={P.heat} strokeWidth={2 * (1 - heatT)} opacity={0.6 * (1 - heatT)} />
              {[0, 60, 120, 180, 240, 300].map((angle, i) => {
                const rad = (angle * Math.PI) / 180;
                const dist = 22 + heatT * 34;
                return (
                  <text key={i} x={235 + Math.cos(rad) * dist} y={mid + Math.sin(rad) * dist + 4}
                    textAnchor="middle" fill={P.heat} fontSize={12 + (1 - heatT) * 4}
                    opacity={0.85 * (1 - heatT * 0.5)} fontWeight="500">
                    {"\u223C"}
                  </text>
                );
              })}
              {heatT > 0.3 && (
                <text x={235} y={378} textAnchor="middle"
                  fill={P.heat} fontSize="13.5" fontWeight="500" opacity={ease(clamp01((heatT - 0.3) * 3))}>
                  Energy lost as heat
                </text>
              )}
            </g>
          )}

          {/* Label */}
          <text x={sW / 2} y={sH - 22} textAnchor="middle" fill={P.defect} fontSize="13" fontWeight="500">
            Shockley-Read-Hall Recombination {"\u2014"} photocurrent destroyed
          </text>
        </svg>
      );
    }

    // ── EFFICIENCY LOSS ──
    case "loss": {
      const sW = 740, sH = 510;
      const barH = 190;
      const nDefects = Math.floor(ease(clamp01(t * 1.5)) * 6);
      const efficiencies = [32.1, 30.2, 28.0, 26.1, 24.5, 23.2, 22.1];
      const eff = efficiencies[nDefects];
      const fillH = (eff / 35) * barH;
      const lossColor = eff > 25 ? P.ok : eff > 18 ? P.solar : P.defect;
      const defectIcons = Array.from({ length: nDefects });
      const bulbBright = eff / 32.1; // dims as efficiency drops
      const circuitT = ease(clamp01((t - 0.1) * 2));
      const electronFlow = (t * 4) % 1; // looping electron flow

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />

          {/* ── Sun rays shining on cell ── */}
          {[220, 274, 328, 382, 436, 490].map((x, i) => {
            const rayLen = 22 + Math.sin(t * 8 + i) * 4;
            return (
              <g key={`r${i}`} opacity={0.55 + Math.sin(t * 6 + i * 0.8) * 0.2}>
                <line x1={x} y1={44} x2={x} y2={44 + rayLen} stroke={P.photon} strokeWidth="1.5" />
                <polygon points={`${x},${44 + rayLen} ${x - 3},${44 + rayLen - 6} ${x + 3},${44 + rayLen - 6}`} fill={P.photon} />
              </g>
            );
          })}
          {/* Sun label */}
          <text x={357} y={34} textAnchor="middle" fill={P.photon} fontSize="11.5" fontWeight="500" opacity="0.85">Sunlight (photons)</text>

          {/* ── Full CdTe solar cell architecture ── */}
          {(() => {
            const cx = 178, cw = 358, cy0 = 78;
            const layers = [
              { h: 24, fill: P.ink + "12",     stroke: P.ink + "30",     label: "Glass substrate",       role: "Mechanical support",       lc: P.muted },
              { h: 22, fill: "#e5b554" + "12", stroke: "#e5b554" + "30", label: "ITO / FTO",              role: "Transparent conductor",    lc: "#e5b554" },
              { h: 22, fill: "#9aa6d6" + "12", stroke: "#9aa6d6" + "30", label: "ZnO buffer",             role: "Shunt prevention",         lc: "#9aa6d6" },
              { h: 26, fill: P.electron + "12", stroke: P.electron + "30", label: "n-CdS window",          role: "n-type partner",           lc: P.electron },
              { h: 92, fill: P.solar + "10",   stroke: P.solar + "30",   label: "p-CdTe absorber",       role: "Absorber (1.5 eV)",        lc: P.solar },
              { h: 24, fill: "#c2b8a6" + "10", stroke: "#c2b8a6" + "30", label: "ZnTe:Cu buffer",        role: "Ohmic back barrier",       lc: "#c2b8a6" },
              { h: 24, fill: P.dim + "25",     stroke: P.dim + "50",     label: "Cu / Mo contact",       role: "Current collection",       lc: P.muted },
            ];
            let yy = cy0;
            return (
              <g>
                <rect x={cx - 3} y={cy0 - 3} width={cw + 6} height={layers.reduce((s, l) => s + l.h + 3, 0) + 3}
                  rx="6" fill="none" stroke={P.border} strokeWidth="1" />
                {layers.map((l, i) => {
                  const ly = yy;
                  yy += l.h + 3;
                  return (
                    <g key={`ly${i}`}>
                      <rect x={cx} y={ly} width={cw} height={l.h} rx="3"
                        fill={l.fill} stroke={l.stroke} strokeWidth="0.8" />
                      <text x={cx + 8} y={l.h > 40 ? ly + l.h - 8 : ly + l.h / 2 + 4} fill={l.lc} fontSize="11.5" fontWeight="500">{l.label}</text>
                      <text x={cx + cw - 8} y={l.h > 40 ? ly + l.h - 8 : ly + l.h / 2 + 4} textAnchor="end" fill={P.muted} fontSize="11.5">{l.role}</text>
                    </g>
                  );
                })}
              </g>
            );
          })()}

          {/* Defect markers inside CdTe absorber (starts y=184, height 92) */}
          {defectIcons.map((_, i) => {
            const dx = 232 + (i % 3) * 116;
            const dy = 203 + Math.floor(i / 3) * 32;
            const pop = ease(clamp01((t * 1.5 - i * 0.15) * 4));
            return (
              <g key={i} opacity={pop}>
                <circle cx={dx} cy={dy} r={11} fill={P.defect + "25"} stroke={P.defect} strokeWidth="1.5" />
                <text x={dx} y={dy + 4} textAnchor="middle" fill={P.defect} fontSize="11.5" fontWeight="500">V</text>
                <text x={dx + 18} y={dy + 3} fill={P.heat} fontSize="11.5" opacity={0.6 + Math.sin(t * 10 + i) * 0.25}>{"\u223C"}</text>
              </g>
            );
          })}

          {/* ── Moving carriers in CdS layer ── */}
          {circuitT > 0 && [318, 344, 370, 396].map((ex, i) => {
            const ey = 166 + Math.sin(t * 5 + i * 2) * 4;
            const op = ease(clamp01(circuitT - i * 0.1));
            return (
              <circle key={`eh${i}`} cx={ex} cy={ey} r={4} fill={P.electron} opacity={op * 0.8} />
            );
          })}

          {/* ── Circuit wires from cell to bulb ── */}
          <g opacity={circuitT}>
            {/* Top wire (from ITO layer) */}
            <line x1={536} y1={116} x2={665} y2={116} stroke={P.electron + "60"} strokeWidth="1.5" />
            <line x1={665} y1={116} x2={665} y2={264} stroke={P.electron + "60"} strokeWidth="1.5" />
            {/* Bottom wire (from back contact) */}
            <line x1={536} y1={318} x2={630} y2={318} stroke={P.electron + "60"} strokeWidth="1.5" />
            <line x1={630} y1={318} x2={630} y2={264} stroke={P.electron + "60"} strokeWidth="1.5" />
            {/* Flowing electrons along circuit */}
            {[0, 0.25, 0.5, 0.75].map((offset, i) => {
              const phase = (electronFlow + offset) % 1;
              let ex2, ey2;
              if (phase < 0.3) {
                ex2 = 536 + phase / 0.3 * 129;
                ey2 = 116;
              } else if (phase < 0.7) {
                ex2 = 665;
                ey2 = 116 + (phase - 0.3) / 0.4 * 148;
              } else {
                ex2 = 665 - (phase - 0.7) / 0.3 * 35;
                ey2 = 264;
              }
              return (
                <circle key={`fe${i}`} cx={ex2} cy={ey2} r={3.5}
                  fill={P.electron} opacity={bulbBright * 0.85} />
              );
            })}
          </g>

          {/* ── Light bulb ── */}
          <g opacity={circuitT}>
            {/* Bulb base */}
            <rect x={631} y={264} width={34} height={14} rx="3" fill={P.dim + "40"} stroke={P.dim} strokeWidth="1" />
            {/* Bulb glass */}
            <ellipse cx={648} cy={244} rx={20} ry={22}
              fill={P.photon + (bulbBright > 0.7 ? "25" : "08")}
              stroke={P.photon + "60"} strokeWidth="1.5" />
            {/* Filament */}
            <path d="M641,248 Q644,236 648,248 Q652,236 655,248"
              fill="none" stroke={bulbBright > 0.7 ? P.photon : P.dim} strokeWidth="1.5" />
            {/* Glow when bright */}
            {bulbBright > 0.7 && (
              <ellipse cx={648} cy={244} rx={26 * bulbBright} ry={28 * bulbBright}
                fill={P.photon + "08"} opacity={bulbBright * 0.5} />
            )}
            {/* Light rays from bulb */}
            {bulbBright > 0.5 && [0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
              const rad = deg * Math.PI / 180;
              const r1 = 24, r2 = 24 + bulbBright * 12;
              return (
                <line key={`bl${i}`} x1={648 + Math.cos(rad) * r1} y1={244 + Math.sin(rad) * r1}
                  x2={648 + Math.cos(rad) * r2} y2={244 + Math.sin(rad) * r2}
                  stroke={P.photon} strokeWidth="1.2" opacity={bulbBright * 0.45}
                  strokeLinecap="round" />
              );
            })}
            <text x={648} y={298} textAnchor="middle" fill={P.muted} fontSize="11.5">
              {bulbBright > 0.7 ? "Bright" : bulbBright > 0.5 ? "Dimming" : "Dim"}
            </text>
          </g>

          {/* ── Efficiency bar (left) ── */}
          <rect x={58} y={84} width={76} height={barH} fill={P.surface} stroke={P.border} strokeWidth="1.5" rx="6" />
          <rect x={60} y={84 + (barH - fillH)} width={72} height={fillH - 2} rx="4"
            fill={lossColor + "40"} stroke={lossColor} strokeWidth="1.5" />
          <text x={96} y={70} textAnchor="middle" fill={lossColor} fontSize="18" fontWeight="500">
            {eff.toFixed(1)}%
          </text>
          <text x={96} y={barH + 106} textAnchor="middle" fill={P.muted} fontSize="12">Efficiency</text>
          {/* Scale markers */}
          {[0, 10, 20, 30].map(v => {
            const yy = 84 + barH - (v / 35) * barH;
            return (
              <g key={v}>
                <line x1={52} y1={yy} x2={58} y2={yy} stroke={P.dim} strokeWidth="0.8" />
                <text x={48} y={yy + 4} textAnchor="end" fill={P.muted} fontSize="11.5">{v}%</text>
              </g>
            );
          })}

          {/* Arrow connecting defects to efficiency */}
          <path d={`M 175,205 Q 156,205 140,${84 + barH - fillH + 10}`}
            fill="none" stroke={P.defect} strokeWidth="1.5" strokeDasharray="4,3" opacity="0.5" />

          {/* Energy lost as heat label */}
          {nDefects > 2 && (
            <text x={357} y={356} textAnchor="middle" fill={P.heat} fontSize="12" fontWeight="500"
              opacity={ease(clamp01((t - 0.4) * 3))}>
              Energy lost as heat {"\u2014"} {(32.1 - eff).toFixed(1)}% wasted
            </text>
          )}

          {/* Layer descriptions (2 clean columns) */}
          <g opacity={circuitT}>
            <text x={42} y={384} fill={P.muted} fontSize="11.5" fontWeight="500">
              Glass {"\u2014"} optical superstrate &amp; support
            </text>
            <text x={42} y={404} fill={P.muted} fontSize="11.5" fontWeight="500">
              ITO/FTO {"\u2014"} transparent front electrode
            </text>
            <text x={42} y={424} fill={P.muted} fontSize="11.5" fontWeight="500">
              CdS/CdTe {"\u2014"} p-n junction separates pairs
            </text>
            <text x={386} y={384} fill={P.muted} fontSize="11.5" fontWeight="500">
              {svgFx("p-CdTe \u2014 main absorber (E_g \u2248 1.5 eV)")}
            </text>
            <text x={386} y={404} fill={P.muted} fontSize="11.5" fontWeight="500">
              {svgFx("CdSeTe \u2014 graded gap, boosts V_oc")}
            </text>
            <text x={386} y={424} fill={P.muted} fontSize="11.5" fontWeight="500">
              ZnTe:Cu {"\u2014"} lowers hole contact barrier
            </text>
          </g>

          {/* Bottom text */}
          <text x={sW / 2} y={sH - 40} textAnchor="middle" fill={P.defect} fontSize="14" fontWeight="500">
            More defects {"\u2192"} more recombination {"\u2192"} lower efficiency
          </text>
          <text x={sW / 2} y={sH - 16} textAnchor="middle" fill={P.muted} fontSize="12">
            {nDefects} deep-level defects active | bulb dims as carriers recombine at traps
          </text>
        </svg>
      );
    }

    // ── ENTER DFT ──
    case "dft": {
      const sW = 740, sH = 500;
      const buildT = ease(clamp01(t * 1.8));
      const relaxT = ease(clamp01((t - 0.25) * 2.0)); // atoms relax during this phase
      const convergeT = ease(clamp01((t - 0.25) * 2.5));
      const resultT = ease(clamp01((t - 0.7) * 3));
      // Mini supercell
      const SC = 5, sp = 36;
      const defR = 2, defC = 2;
      const cellOx = 42, cellOy = 54;
      const cellSize = SC * sp + 18;
      const scAtoms = [];
      for (let r = 0; r < SC; r++) for (let c = 0; c < SC; c++) {
        const bx = cellOx + c * sp + 27;
        const by = cellOy + r * sp + 27;
        const isCd = (r + c) % 2 === 0;
        const isDef = r === defR && c === defC;
        const dist = Math.sqrt((r - defR) ** 2 + (c - defC) ** 2);
        const isNear = !isDef && dist < 1.6;
        // Relaxation displacement: neighbors move outward from vacancy
        let dx = 0, dy = 0;
        if (isNear) {
          const angle = Math.atan2(r - defR, c - defC);
          dx = Math.cos(angle) * 7 * relaxT;
          dy = Math.sin(angle) * 7 * relaxT;
        }
        scAtoms.push({ bx, by, dx, dy, isCd, isDef, isNear, elem: isCd ? "Cd" : "Te" });
      }
      // Energy convergence
      const energies = [-540, -544.5, -547.2, -548.0, -548.04, -548.05];
      const nSteps = Math.floor(convergeT * energies.length);

      // Initial vs final comparison boxes
      const compY = 312;

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          {/* Main supercell box */}
          <rect x={cellOx} y={cellOy} width={cellSize} height={cellSize}
            fill={P.dft + "08"} stroke={P.dft} strokeWidth="1.5" rx="6"
            strokeDasharray={buildT < 1 ? "6,4" : "none"} opacity={buildT} />
          <text x={cellOx + cellSize / 2} y={cellOy - 10} textAnchor="middle" fill={P.dft} fontSize="12.5" fontWeight="500" opacity={buildT}>
            DFT supercell
          </text>
          {/* Atoms with relaxation */}
          {scAtoms.map((a, i) => {
            const op = ease(clamp01(buildT * 3 - (a.bx + a.by) * 0.002));
            if (a.isDef) {
              return (
                <g key={i} opacity={op}>
                  <circle cx={a.bx} cy={a.by} r={11} fill="none" stroke={P.defect}
                    strokeWidth="1.5" strokeDasharray="3,2" />
                  <text x={a.bx} y={a.by + 4} textAnchor="middle" fill={P.defect} fontSize="11.5" fontWeight="500">V</text>
                </g>
              );
            }
            const cx = a.bx + a.dx;
            const cy = a.by + a.dy;
            return (
              <g key={i} opacity={op}>
                <circle cx={cx} cy={cy} r={8}
                  fill={(a.isCd ? P.crystal : P.solar) + "30"}
                  stroke={a.isNear ? P.dft : (a.isCd ? P.crystal : P.solar)} strokeWidth={a.isNear ? 1.5 : 1} />
                {a.isNear && relaxT > 0.1 && (
                  <line x1={a.bx} y1={a.by} x2={cx} y2={cy}
                    stroke={P.dft} strokeWidth="0.9" strokeDasharray="2,2" opacity="0.55" />
                )}
              </g>
            );
          })}
          {/* Electron density cloud (animated) */}
          {convergeT > 0 && scAtoms.filter(a => !a.isDef).map((a, i) => (
            <circle key={`c${i}`} cx={a.bx + a.dx} cy={a.by + a.dy}
              r={12 + Math.sin(t * 20 + i) * 2}
              fill={P.dft + "06"} opacity={convergeT * 0.4} />
          ))}

          {/* Initial vs Final comparison */}
          {resultT > 0 && (() => {
            const miniSp = 18, miniSC = 5;
            const miniW = miniSC * miniSp + 14;
            const miniH = miniSC * miniSp + 14;
            const box1x = 24, box2x = 164;
            const renderMiniCell = (ox, oy, relaxed, dispScale) => {
              const els = [];
              for (let r2 = 0; r2 < miniSC; r2++) for (let c2 = 0; c2 < miniSC; c2++) {
                const mx = ox + c2 * miniSp + 16;
                const my = oy + r2 * miniSp + 16;
                const isCd2 = (r2 + c2) % 2 === 0;
                const isDef2 = r2 === defR && c2 === defC;
                const dist2 = Math.sqrt((r2 - defR) ** 2 + (c2 - defC) ** 2);
                const isNear2 = !isDef2 && dist2 < 1.6;
                let ddx = 0, ddy = 0;
                if (relaxed && isNear2) {
                  const ang = Math.atan2(r2 - defR, c2 - defC);
                  ddx = Math.cos(ang) * dispScale;
                  ddy = Math.sin(ang) * dispScale;
                }
                if (isDef2) {
                  els.push(<circle key={`m${r2}${c2}`} cx={mx} cy={my} r={4.5} fill="none" stroke={P.defect} strokeWidth="1.2" strokeDasharray="2,1" />);
                } else {
                  els.push(<circle key={`m${r2}${c2}`} cx={mx + ddx} cy={my + ddy} r={4.5}
                    fill={(isCd2 ? P.crystal : P.solar) + "40"}
                    stroke={isNear2 && relaxed ? P.dft : (isCd2 ? P.crystal : P.solar)} strokeWidth="0.9" />);
                }
              }
              return els;
            };
            return (
              <g opacity={resultT}>
                {/* Initial (unrelaxed) */}
                <rect x={box1x} y={compY} width={miniW} height={miniH}
                  fill={P.surface} stroke={P.border} strokeWidth="1" rx="4" />
                <text x={box1x + miniW / 2} y={compY - 10} textAnchor="middle"
                  fill={P.muted} fontSize="11.5" fontWeight="500">Initial (unrelaxed)</text>
                {renderMiniCell(box1x, compY, false, 0)}
                {/* Arrow */}
                <text x={146} y={compY + miniH / 2 + 5}
                  textAnchor="middle" fill={P.dft} fontSize="16" fontWeight="500">{"\u2192"}</text>
                {/* Final q = -2 */}
                <rect x={box2x} y={compY} width={miniW} height={miniH}
                  fill={P.dft + "08"} stroke={P.dft} strokeWidth="1" rx="4" />
                <text x={box2x + miniW / 2} y={compY - 10} textAnchor="middle"
                  fill={P.dft} fontSize="11.5" fontWeight="500">Final (q = -2)</text>
                {renderMiniCell(box2x, compY, true, 5)}
                {/* Label */}
                <text x={146} y={compY + miniH + 20} textAnchor="middle"
                  fill={P.muted} fontSize="11.5">Outward neighbor relaxation at q = -2</text>
              </g>
            );
          })()}

          {/* Energy convergence panel */}
          <rect x={320} y={38} width={390} height={178} rx="8" fill={P.surface} stroke={P.border} strokeWidth="1" />
          <text x={515} y={60} textAnchor="middle" fill={P.dft} fontSize="12.5" fontWeight="500">SCF energy convergence</text>
          {/* Plot */}
          {nSteps > 0 && (() => {
            const px = 348, py = 74, pw2 = 250, ph2 = 102;
            const eMin = -549, eMax = -538;
            const pts = energies.slice(0, nSteps).map((e, i) => ({
              x: px + (i / (energies.length - 1)) * pw2,
              y: py + ((eMax - e) / (eMax - eMin)) * ph2
            }));
            return (
              <g>
                <line x1={px} y1={py} x2={px} y2={py + ph2} stroke={P.dim} strokeWidth="0.8" />
                <line x1={px} y1={py + ph2} x2={px + pw2} y2={py + ph2} stroke={P.dim} strokeWidth="0.8" />
                <polyline points={pts.map(p => `${p.x},${p.y}`).join(" ")}
                  fill="none" stroke={P.dft} strokeWidth="2.2" strokeLinejoin="round" />
                {pts.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={3.5} fill={P.dft} />
                ))}
                {nSteps > 0 && (
                  <text x={pts[pts.length - 1].x + 8} y={pts[pts.length - 1].y - 5}
                    fill={P.dft} fontSize="11.5" fontWeight="500">
                    {energies[nSteps - 1].toFixed(2)} eV
                  </text>
                )}
                <text x={px + pw2 / 2} y={py + ph2 + 22} textAnchor="middle" fill={P.muted} fontSize="11.5">SCF iteration</text>
              </g>
            );
          })()}

          {/* Result */}
          {resultT > 0 && (
            <g opacity={resultT}>
              <rect x={320} y={232} width={390} height={64} rx="8" fill={P.dft + "15"} stroke={P.dft} strokeWidth="1.5" />
              <text x={515} y={258} textAnchor="middle" fill={P.dft} fontSize="13" fontWeight="500">
                {svgFx("E_tot[V_Cd\u00B2\u207B] = -548.05 eV")}
              </text>
              <text x={515} y={282} textAnchor="middle" fill={P.muted} fontSize="11.5">
                512 cores {"\u00D7"} 8 hrs = 4,096 core-hours
              </text>
            </g>
          )}

          {/* Details box */}
          {resultT > 0 && (
            <g opacity={resultT}>
              <rect x={320} y={312} width={390} height={94} rx="8" fill={P.surface} stroke={P.border} strokeWidth="1" />
              <text x={340} y={338} fill={P.muted} fontSize="11.5" fontWeight="500">Forces converged:</text>
              <text x={690} y={338} textAnchor="end" fill={P.ok} fontSize="11.5" fontWeight="500">{"< 0.01 eV/\u00C5"}</text>
              <text x={340} y={364} fill={P.muted} fontSize="11.5" fontWeight="500">Neighbor displacement:</text>
              <text x={690} y={364} textAnchor="end" fill={P.dft} fontSize="11.5" fontWeight="500">0.12 {"\u00C5"} outward</text>
              <text x={340} y={390} fill={P.muted} fontSize="11.5" fontWeight="500">Charge state:</text>
              <text x={690} y={390} textAnchor="end" fill={P.defect} fontSize="11.5" fontWeight="500">q = -2</text>
            </g>
          )}

          <text x={sW / 2} y={sH - 22} textAnchor="middle" fill={P.dft} fontSize="13" fontWeight="500">
            DFT relaxes atoms around the vacancy until forces converge
          </text>
        </svg>
      );
    }

    // ── DFT BOTTLENECK ──
    case "bottleneck": {
      const sW = 660, sH = 480;
      const clockT = t;
      const costVal = Math.floor(ease(clamp01(t * 1.5)) * 409600);
      const barFill = ease(clamp01(t * 1.3));
      const panicT = clamp01((t - 0.6) * 3);

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          {/* Clock */}
          <circle cx={148} cy={175} r={74} fill={P.surface} stroke={P.border} strokeWidth="2" />
          <circle cx={148} cy={175} r={68} fill="none" stroke={P.dft + "30"} strokeWidth="4" />
          {/* Clock arc (progress) */}
          {(() => {
            const angle = clockT * 720 * (Math.PI / 180);
            const arcX = 148 + 62 * Math.sin(angle);
            const arcY = 175 - 62 * Math.cos(angle);
            return <circle cx={arcX} cy={arcY} r={4.5} fill={P.defect} />;
          })()}
          {/* Clock hands */}
          <line x1={148} y1={175} x2={148 + Math.sin(clockT * Math.PI * 8) * 46}
            y2={175 - Math.cos(clockT * Math.PI * 8) * 46}
            stroke={P.ink} strokeWidth="2" strokeLinecap="round" />
          <line x1={148} y1={175} x2={148 + Math.sin(clockT * Math.PI * 0.5) * 34}
            y2={175 - Math.cos(clockT * Math.PI * 0.5) * 34}
            stroke={P.defect} strokeWidth="3" strokeLinecap="round" />
          <circle cx={148} cy={175} r={3.5} fill={P.ink} />

          {/* Cost counter */}
          <text x={148} y={278} textAnchor="middle" fill={panicT > 0 ? P.defect : P.muted} fontSize="13" fontWeight="500">
            Time elapsed
          </text>

          {/* Cost bar */}
          <rect x={285} y={64} width={330} height={36} rx="6" fill={P.surface} stroke={P.border} strokeWidth="1" />
          <rect x={287} y={66} width={326 * barFill} height={32} rx="4"
            fill={barFill > 0.7 ? P.defect + "55" : P.dft + "40"}
            stroke="none" />
          <text x={450} y={87} textAnchor="middle" fill={P.ink} fontSize="13" fontWeight="500">
            {costVal.toLocaleString()} core-hours
          </text>
          <text x={450} y={50} textAnchor="middle" fill={P.muted} fontSize="12">
            Computational Cost (1 composition)
          </text>

          {/* Defect list stacking up */}
          {[
            { name: "V_Cd (5 charges)", y: 116 },
            { name: "V_Te (5 charges)", y: 150 },
            { name: "Te_Cd (5 charges)", y: 184 },
            { name: "Cd_Te (5 charges)", y: 218 },
            { name: "Cl_Te (5 charges)", y: 252 },
            { name: "Cu_Cd (5 charges)", y: 286 },
            { name: "+ 14 more defects...", y: 320 },
          ].map((d, i) => {
            const op = ease(clamp01((t - i * 0.1) * 3));
            return (
              <g key={i} opacity={op}>
                <rect x={285} y={d.y} width={330} height={28} rx="4"
                  fill={i < 6 ? P.dft + "10" : P.defect + "10"}
                  stroke={i < 6 ? P.dft + "30" : P.defect + "30"} strokeWidth="1" />
                <text x={300} y={d.y + 19} fill={i < 6 ? P.dft : P.defect} fontSize="12" fontWeight="500">{svgFx(d.name)}</text>
              </g>
            );
          })}

          {/* Panic text */}
          {panicT > 0 && (
            <g opacity={panicT}>
              <text x={sW / 2} y={sH - 64} textAnchor="middle" fill={P.defect} fontSize="16" fontWeight="500">
                409,600 core-hours for one composition!
              </text>
              <text x={sW / 2} y={sH - 36} textAnchor="middle" fill={P.muted} fontSize="13">
                Need 100+ compositions {"\u2192"} brute-force DFT is impossible
              </text>
            </g>
          )}
        </svg>
      );
    }

    // ── HOW MLFF LEARNS FROM DFT ──
    case "learn": {
      const sW = 750, sH = 510;
      const titleT = ease(clamp01(t * 3));
      const dftDataT = ease(clamp01((t - 0.08) * 2.5));
      const arrowT = ease(clamp01((t - 0.22) * 3));
      const nnT = ease(clamp01((t - 0.32) * 2.5));
      const trainT = clamp01((t - 0.45) * 2.2); // training progress
      const predictT = ease(clamp01((t - 0.7) * 3));
      const compareT = ease(clamp01((t - 0.82) * 4));

      // DFT data points (energy, forces from supercell configs)
      const nConfigs = Math.floor(dftDataT * 6);
      const configs = [
        { label: "Cfg 1", e: "-548.05", f: "0.12" },
        { label: "Cfg 2", e: "-547.91", f: "0.18" },
        { label: "Cfg 3", e: "-548.12", f: "0.09" },
        { label: "Cfg 4", e: "-547.68", f: "0.24" },
        { label: "Cfg 5", e: "-548.03", f: "0.11" },
        { label: "Cfg 6", e: "-547.85", f: "0.15" },
      ];

      // Neural network layers
      const layers = [4, 8, 8, 6, 3]; // node counts per layer
      const nnX = 290, nnY = 74, nnW = 204, nnH = 230;
      const dftX = 18, dftW = 216;
      const outX = 556, outW = 176;
      const midY = 189; // vertical center of main content

      // Training loss curve
      const lossPoints = [];
      const lossSteps = 20;
      for (let i = 0; i <= lossSteps; i++) {
        const frac = i / lossSteps;
        const loss = 0.8 * Math.exp(-3 * frac) + 0.02 + 0.03 * Math.sin(frac * 12) * Math.exp(-2 * frac);
        lossPoints.push({ x: frac, y: loss });
      }
      const visibleLoss = Math.floor(trainT * lossSteps);

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.mlff} fontSize="16" fontWeight="500" opacity={titleT}>
            How MLFF learns from DFT
          </text>
          <text x={sW / 2} y={56} textAnchor="middle" fill={P.muted} fontSize="12" opacity={titleT}>
            Training a neural network potential on ab initio data
          </text>

          {/* LEFT: DFT training data */}
          <g opacity={dftDataT}>
            <rect x={dftX} y={74} width={dftW} height={230} rx="8" fill={P.dft + "08"} stroke={P.dft + "40"} strokeWidth="1" />
            <text x={dftX + dftW / 2} y={96} textAnchor="middle" fill={P.dft} fontSize="12" fontWeight="500">DFT training data</text>
            <text x={dftX + dftW / 2} y={114} textAnchor="middle" fill={P.muted} fontSize="11.5">HSE06 supercells</text>
            {/* Header row */}
            <text x={dftX + 10} y={136} fill={P.muted} fontSize="11.5" fontWeight="500">Cfg</text>
            <text x={dftX + 114} y={136} textAnchor="middle" fill={P.muted} fontSize="11.5" fontWeight="500">E (eV)</text>
            <text x={dftX + dftW - 10} y={136} textAnchor="end" fill={P.muted} fontSize="11.5" fontWeight="500">F (eV/{"\u00C5"})</text>
            <line x1={dftX + 8} y1={142} x2={dftX + dftW - 8} y2={142} stroke={P.border} strokeWidth="0.6" />
            {configs.slice(0, nConfigs).map((c, i) => {
              const cy = 162 + i * 24;
              const flash = i === nConfigs - 1 ? 1 : 0;
              return (
                <g key={i}>
                  <rect x={dftX + 5} y={cy - 13} width={dftW - 10} height={20} rx="3"
                    fill={flash ? P.dft + "15" : "transparent"} />
                  <text x={dftX + 10} y={cy} fill={P.dft} fontSize="11.5" fontWeight="500">{c.label}</text>
                  <text x={dftX + 114} y={cy} textAnchor="middle" fill={P.ink} fontSize="11.5">{c.e}</text>
                  <text x={dftX + dftW - 10} y={cy} textAnchor="end" fill={P.ink} fontSize="11.5">{c.f}</text>
                </g>
              );
            })}
          </g>

          {/* ARROW: DFT → NN */}
          <g opacity={arrowT}>
            <line x1={dftX + dftW + 6} y1={midY} x2={nnX - 10} y2={midY}
              stroke={P.mlff} strokeWidth="1.5" strokeDasharray="4,3" />
            <polygon points={`${nnX - 12},${midY - 4} ${nnX - 4},${midY} ${nnX - 12},${midY + 4}`} fill={P.mlff} />
            <text x={(dftX + dftW + nnX) / 2} y={midY - 10} textAnchor="middle" fill={P.mlff} fontSize="11.5" fontWeight="500">Train</text>
          </g>

          {/* CENTER: Neural Network */}
          <g opacity={nnT}>
            <rect x={nnX} y={nnY} width={nnW} height={nnH} rx="10"
              fill={P.mlff + "06"} stroke={P.mlff + "30"} strokeWidth="1" />
            <text x={nnX + nnW / 2} y={nnY + 22} textAnchor="middle" fill={P.mlff} fontSize="12" fontWeight="500">
              Neural network potential
            </text>
            <text x={nnX + nnW / 2} y={nnY + 40} textAnchor="middle" fill={P.muted} fontSize="11.5">
              M3GNet / MACE / CHGNet
            </text>
            {/* Draw layers */}
            {layers.map((nNodes, li) => {
              const lx = nnX + 24 + li * ((nnW - 48) / (layers.length - 1));
              const layerH = nnH - 86;
              return (
                <g key={`l${li}`}>
                  {Array.from({ length: nNodes }).map((_, ni) => {
                    const ny = nnY + 54 + (layerH / (nNodes + 1)) * (ni + 1);
                    const pulse = trainT > 0 ? (Math.sin(trainT * 20 + li * 2 + ni) * 0.3 + 0.7) : 0.5;
                    return (
                      <g key={`n${ni}`}>
                        {/* Connections to next layer */}
                        {li < layers.length - 1 && Array.from({ length: layers[li + 1] }).map((_, nj) => {
                          const nx = nnX + 24 + (li + 1) * ((nnW - 48) / (layers.length - 1));
                          const nny = nnY + 54 + ((nnH - 86) / (layers[li + 1] + 1)) * (nj + 1);
                          return (
                            <line key={`c${nj}`} x1={lx} y1={ny} x2={nx} y2={nny}
                              stroke={trainT > 0 ? P.mlff + "30" : P.dim} strokeWidth="0.5" />
                          );
                        })}
                        <circle cx={lx} cy={ny} r={4.5}
                          fill={trainT > 0 ? `rgba(120,201,137,${pulse * 0.65})` : P.dim + "40"}
                          stroke={P.mlff + "70"} strokeWidth="0.9" />
                      </g>
                    );
                  })}
                  {/* Layer label */}
                  <text x={lx} y={nnY + nnH - 12} textAnchor="middle" fill={P.muted} fontSize="11.5">
                    {li === 0 ? "In" : li === layers.length - 1 ? "Out" : `H${li}`}
                  </text>
                </g>
              );
            })}
          </g>

          {/* ARROW: NN → Output */}
          <g opacity={predictT}>
            <line x1={nnX + nnW + 6} y1={midY} x2={outX - 10} y2={midY}
              stroke={P.ok} strokeWidth="1.5" strokeDasharray="4,3" />
            <polygon points={`${outX - 12},${midY - 4} ${outX - 4},${midY} ${outX - 12},${midY + 4}`} fill={P.ok} />
            <text x={(nnX + nnW + outX) / 2} y={midY - 10} textAnchor="middle" fill={P.ok} fontSize="11.5" fontWeight="500">Predict</text>
          </g>

          {/* RIGHT: MLFF output */}
          <g opacity={predictT}>
            <rect x={outX} y={84} width={outW} height={210} rx="8"
              fill={P.ok + "08"} stroke={P.ok + "40"} strokeWidth="1" />
            <text x={outX + outW / 2} y={108} textAnchor="middle" fill={P.ok} fontSize="12.5" fontWeight="500">MLFF output</text>
            <text x={outX + outW / 2} y={126} textAnchor="middle" fill={P.muted} fontSize="11.5">DFT accuracy</text>

            <text x={outX + 16} y={154} fill={P.ink} fontSize="11.5" fontWeight="500">Energy</text>
            <text x={outX + 16} y={172} fill={P.mlff} fontSize="12">{"\u2248"} -548.04 eV</text>

            <text x={outX + 16} y={200} fill={P.ink} fontSize="11.5" fontWeight="500">Forces</text>
            <text x={outX + 16} y={218} fill={P.mlff} fontSize="12">{"\u2248"} 0.11 eV/{"\u00C5"}</text>

            <text x={outX + 16} y={246} fill={P.ink} fontSize="11.5" fontWeight="500">Stress tensor</text>
            <text x={outX + 16} y={264} fill={P.mlff} fontSize="12">{"\u2248"} 0.02 GPa</text>
          </g>

          {/* Training loss curve (bottom left) */}
          {trainT > 0 && (() => {
            const boxX = 18, boxY = 324, boxW = 292, boxH = 132;
            const px = 68, py = 356, pw = 224, ph = 72;
            return (
              <g>
                <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="6"
                  fill={P.surface} stroke={P.border} strokeWidth="1" />
                <text x={boxX + boxW / 2} y={boxY + 20} textAnchor="middle" fill={P.mlff} fontSize="11.5" fontWeight="500">
                  Training loss
                </text>
                {/* Axes */}
                <line x1={px} y1={py} x2={px} y2={py + ph} stroke={P.dim} strokeWidth="0.9" />
                <line x1={px} y1={py + ph} x2={px + pw} y2={py + ph} stroke={P.dim} strokeWidth="0.9" />
                <text x={px - 6} y={py + 10} fill={P.muted} fontSize="11.5" textAnchor="end">High</text>
                <text x={px - 6} y={py + ph - 2} fill={P.muted} fontSize="11.5" textAnchor="end">Low</text>
                <text x={px + pw / 2} y={py + ph + 19} textAnchor="middle" fill={P.muted} fontSize="11.5">Epochs</text>
                {/* Loss curve */}
                {visibleLoss > 1 && (
                  <polyline fill="none" stroke={P.mlff} strokeWidth="1.8"
                    points={lossPoints.slice(0, visibleLoss + 1).map(p =>
                      `${px + 4 + p.x * (pw - 8)},${py + 6 + (1 - p.y) * (ph - 12)}`
                    ).join(" ")} />
                )}
                {visibleLoss > 0 && (() => {
                  const lp = lossPoints[visibleLoss];
                  return <circle cx={px + 4 + lp.x * (pw - 8)} cy={py + 6 + (1 - lp.y) * (ph - 12)} r={3.5} fill={P.mlff} />;
                })()}
              </g>
            );
          })()}

          {/* Comparison callout (bottom right) */}
          {compareT > 0 && (
            <g opacity={compareT}>
              <rect x={336} y={334} width={396} height={112} rx="8" fill={P.mlff + "10"} stroke={P.mlff + "50"} strokeWidth="1.5" />
              <text x={534} y={364} textAnchor="middle" fill={P.mlff} fontSize="13" fontWeight="500">
                Train once {"\u2192"} predict thousands
              </text>
              <text x={534} y={392} textAnchor="middle" fill={P.muted} fontSize="11.5">
                Energy MAE {"<"} 5 meV/atom {"\u00B7"} Force MAE {"<"} 50 meV/{"\u00C5"}
              </text>
              <text x={534} y={418} textAnchor="middle" fill={P.muted} fontSize="11.5">
                ~1000 DFT configs {"\u2192"} universal potential for CdTe
              </text>
            </g>
          )}

          <text x={sW / 2} y={sH - 18} textAnchor="middle" fill={P.muted} fontSize="12.5" opacity={titleT}>
            MLFF learns the DFT potential energy surface from reference calculations
          </text>
        </svg>
      );
    }

    // ── DEFECT FORMATION ENERGY vs FERMI LEVEL ──
    case "dfe": {
      const sW = 680, sH = 490;
      const titleT = ease(clamp01(t * 3));
      const axesT = ease(clamp01((t - 0.05) * 3));
      const dftT = ease(clamp01((t - 0.15) * 2.5));
      const mlffT = ease(clamp01((t - 0.4) * 2.5));
      const labelT = ease(clamp01((t - 0.6) * 3));
      const compareT = ease(clamp01((t - 0.75) * 4));

      // Plot area
      const px = 92, py = 74, pw = 510, ph = 240;
      const bandgap = 1.5; // eV

      // DFT defect formation energy lines (charge states: q=0, -1, -2)
      const dftLines = [
        { q: 0,  e0: 2.8, slope: 0,  color: P.dft,     dash: "none" },
        { q: -1, e0: 2.2, slope: -1, color: P.dft,     dash: "none" },
        { q: -2, e0: 1.4, slope: -2, color: P.dft,     dash: "none" },
      ];
      // MLFF predicted (slightly offset to show agreement)
      const mlffLines = [
        { q: 0,  e0: 2.85, slope: 0,  color: P.mlff,   dash: "6,3" },
        { q: -1, e0: 2.25, slope: -1, color: P.mlff,   dash: "6,3" },
        { q: -2, e0: 1.45, slope: -2, color: P.mlff,   dash: "6,3" },
      ];

      // Convert Ef, Eform to pixel coords
      const toX = (ef) => px + (ef / bandgap) * pw;
      const toY = (eForm) => py + ph - (eForm / 4.0) * ph; // 0 to 4 eV range

      const trans01 = 0.6;
      const trans12 = 0.8;

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={32} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={titleT}>
            Defect formation energy vs Fermi level
          </text>
          <text x={sW / 2} y={54} textAnchor="middle" fill={P.muted} fontSize="12" opacity={titleT}>
            {svgFx("V_Cd in CdTe \u2014 DFT (HSE06) vs MLFF prediction")}
          </text>

          {/* Axes */}
          <g opacity={axesT}>
            {/* Y axis */}
            <line x1={px} y1={py} x2={px} y2={py + ph} stroke={P.dim} strokeWidth="1.5" />
            {/* X axis */}
            <line x1={px} y1={py + ph} x2={px + pw} y2={py + ph} stroke={P.dim} strokeWidth="1.5" />
            {/* Y label */}
            <text x={34} y={py + ph / 2} textAnchor="middle" fill={P.muted} fontSize="12" fontWeight="500"
              transform={`rotate(-90,34,${py + ph / 2})`}>
              Formation energy (eV)
            </text>
            {/* X label */}
            <text x={px + pw / 2} y={py + ph + 38} textAnchor="middle" fill={P.muted} fontSize="12" fontWeight="500">
              Fermi level (eV)
            </text>
            {/* Y ticks */}
            {[0, 1, 2, 3, 4].map(v => {
              const yy = toY(v);
              return (
                <g key={`yt${v}`}>
                  <line x1={px - 5} y1={yy} x2={px} y2={yy} stroke={P.dim} strokeWidth="1" />
                  <text x={px - 11} y={yy + 4} textAnchor="end" fill={P.muted} fontSize="11.5">{v}</text>
                  <line x1={px} y1={yy} x2={px + pw} y2={yy} stroke={P.dim} strokeWidth="0.3" opacity="0.5" />
                </g>
              );
            })}
            {/* X ticks */}
            {[0, 0.3, 0.6, 0.9, 1.2, 1.5].map(v => {
              const xx = toX(v);
              return (
                <g key={`xt${v}`}>
                  <line x1={xx} y1={py + ph} x2={xx} y2={py + ph + 5} stroke={P.dim} strokeWidth="1" />
                  <text x={xx} y={py + ph + 19} textAnchor="middle" fill={P.muted} fontSize="11.5">{v.toFixed(1)}</text>
                </g>
              );
            })}
            {/* VBM and CBM labels */}
            <text x={px} y={py + ph + 38} textAnchor="middle" fill={P.hole} fontSize="11.5" fontWeight="500">VBM</text>
            <text x={px + pw} y={py + ph + 38} textAnchor="middle" fill={P.electron} fontSize="11.5" fontWeight="500">CBM</text>
            {/* Band gap shading */}
            <rect x={px} y={py} width={pw} height={ph} fill={P.ink + "02"} />
          </g>

          {/* DFT lines (solid) */}
          <g opacity={dftT}>
            {dftLines.map((l, i) => {
              const pts = [];
              for (let ef = 0; ef <= bandgap; ef += 0.01) {
                const eForm = l.e0 + l.slope * ef;
                if (eForm >= 0 && eForm <= 4) pts.push(`${toX(ef)},${toY(eForm)}`);
              }
              const visiblePts = pts.slice(0, Math.floor(pts.length * dftT));
              return visiblePts.length > 1 ? (
                <polyline key={`dft${i}`} fill="none" stroke={l.color} strokeWidth="2.5"
                  strokeDasharray={l.dash} points={visiblePts.join(" ")} />
              ) : null;
            })}
            {/* Charge state labels for DFT */}
            {dftT > 0.8 && (
              <g opacity={ease(clamp01((dftT - 0.8) * 5))}>
                <text x={toX(0.15)} y={toY(2.8) - 10} fill={P.dft} fontSize="11.5" fontWeight="500">q = 0</text>
                <text x={toX(1.22)} y={toY(2.2 - 1.22) - 12} fill={P.dft} fontSize="11.5" fontWeight="500">q = -1</text>
                <text x={toX(0.22)} y={toY(1.4 - 0.44) + 22} fill={P.dft} fontSize="11.5" fontWeight="500">q = -2</text>
              </g>
            )}
          </g>

          {/* MLFF lines (dashed) */}
          <g opacity={mlffT}>
            {mlffLines.map((l, i) => {
              const pts = [];
              for (let ef = 0; ef <= bandgap; ef += 0.01) {
                const eForm = l.e0 + l.slope * ef;
                if (eForm >= 0 && eForm <= 4) pts.push(`${toX(ef)},${toY(eForm)}`);
              }
              const visiblePts = pts.slice(0, Math.floor(pts.length * mlffT));
              return visiblePts.length > 1 ? (
                <polyline key={`mlff${i}`} fill="none" stroke={l.color} strokeWidth="2"
                  strokeDasharray={l.dash} points={visiblePts.join(" ")} />
              ) : null;
            })}
          </g>

          {/* Transition level markers */}
          <g opacity={labelT}>
            {/* 0/-1 transition */}
            <line x1={toX(trans01)} y1={py + 5} x2={toX(trans01)} y2={py + ph - 5}
              stroke={P.defect} strokeWidth="1" strokeDasharray="3,4" opacity="0.55" />
            <text x={toX(trans01)} y={py + 18} textAnchor="middle" fill={P.defect} fontSize="11.5" fontWeight="500">
              {"\u03B5"}(0/-1)
            </text>
            {/* -1/-2 transition */}
            <line x1={toX(trans12)} y1={py + 5} x2={toX(trans12)} y2={py + ph - 5}
              stroke={P.defect} strokeWidth="1" strokeDasharray="3,4" opacity="0.55" />
            <text x={toX(trans12)} y={py + 38} textAnchor="middle" fill={P.defect} fontSize="11.5" fontWeight="500">
              {"\u03B5"}(-1/-2)
            </text>
          </g>

          {/* Legend */}
          <g opacity={labelT}>
            <line x1={px + pw - 152} y1={py + 16} x2={px + pw - 124} y2={py + 16}
              stroke={P.dft} strokeWidth="2.5" />
            <text x={px + pw - 118} y={py + 20} fill={P.dft} fontSize="11.5" fontWeight="500">DFT (HSE06)</text>
            <line x1={px + pw - 152} y1={py + 38} x2={px + pw - 124} y2={py + 38}
              stroke={P.mlff} strokeWidth="2" strokeDasharray="6,3" />
            <text x={px + pw - 118} y={py + 42} fill={P.mlff} fontSize="11.5" fontWeight="500">MLFF (M3GNet)</text>
          </g>

          {/* Comparison callout */}
          {compareT > 0 && (
            <g opacity={compareT}>
              <rect x={90} y={370} width={500} height={66} rx="8"
                fill={P.mlff + "10"} stroke={P.mlff + "40"} strokeWidth="1.5" />
              <text x={sW / 2} y={395} textAnchor="middle" fill={P.mlff} fontSize="12.5" fontWeight="500">
                MLFF reproduces DFT transition levels within ~0.05 eV
              </text>
              <text x={sW / 2} y={419} textAnchor="middle" fill={P.muted} fontSize="11.5">
                Charge transition levels {"\u03B5"}(0/-1) and {"\u03B5"}(-1/-2) accurately predicted
              </text>
            </g>
          )}

          <text x={sW / 2} y={sH - 18} textAnchor="middle" fill={P.muted} fontSize="12.5" opacity={titleT}>
            Formation energy diagram validates MLFF accuracy for defect thermodynamics
          </text>
        </svg>
      );
    }

    // ── MLFF ACCELERATION ──
    case "mlff": {
      const sW = 660, sH = 460;
      const introT = ease(clamp01(t * 2.5));
      const raceT = clamp01((t - 0.25) * 1.8);
      const dftProgress = ease(clamp01(raceT * 0.3));  // DFT barely moves
      const mlffProgress = ease(clamp01(raceT));        // MLFF zooms
      const resultT = ease(clamp01((t - 0.75) * 4));

      const trackY1 = 132, trackY2 = 216, trackLeft = 100, trackW = 440;

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={40} textAnchor="middle" fill={P.mlff} fontSize="17" fontWeight="500" opacity={introT}>
            MLFF vs DFT: the race
          </text>
          <text x={sW / 2} y={64} textAnchor="middle" fill={P.muted} fontSize="12.5" opacity={introT}>
            {svgFx("Relaxing V_Cd in a 3\u00D73\u00D73 CdTe supercell")}
          </text>

          {/* Track backgrounds */}
          <rect x={trackLeft} y={trackY1 - 14} width={trackW} height={32} rx="6" fill={P.surface} stroke={P.border} strokeWidth="1" />
          <rect x={trackLeft} y={trackY2 - 14} width={trackW} height={32} rx="6" fill={P.surface} stroke={P.border} strokeWidth="1" />

          {/* Labels */}
          <text x={trackLeft - 12} y={trackY1 + 6} textAnchor="end" fill={P.dft} fontSize="13" fontWeight="500">DFT</text>
          <text x={trackLeft - 12} y={trackY2 + 6} textAnchor="end" fill={P.mlff} fontSize="13" fontWeight="500">MLFF</text>

          {/* DFT progress bar */}
          <rect x={trackLeft + 2} y={trackY1 - 12} width={Math.max(4, (trackW - 4) * dftProgress)} height={28} rx="4"
            fill={P.dft + "35"} stroke="none" />
          <circle cx={trackLeft + 2 + (trackW - 4) * dftProgress} cy={trackY1 + 2} r={8} fill={P.dft} />
          <text x={trackLeft + trackW + 16} y={trackY1 + 6} textAnchor="start"
            fill={P.dft} fontSize="12.5" fontWeight="500">
            {(dftProgress * 100).toFixed(0)}%
          </text>

          {/* MLFF progress bar */}
          <rect x={trackLeft + 2} y={trackY2 - 12} width={Math.max(4, (trackW - 4) * mlffProgress)} height={28} rx="4"
            fill={P.mlff + "35"} stroke="none" />
          <circle cx={trackLeft + 2 + (trackW - 4) * mlffProgress} cy={trackY2 + 2} r={8} fill={P.mlff} />
          {/* Speed trail */}
          {mlffProgress > 0.1 && mlffProgress < 1 && (
            <line x1={trackLeft + (trackW - 4) * mlffProgress * 0.6}
              y1={trackY2 + 2} x2={trackLeft + (trackW - 4) * mlffProgress - 10}
              y2={trackY2 + 2} stroke={P.mlff} strokeWidth="3" opacity="0.35" strokeLinecap="round" />
          )}
          <text x={trackLeft + trackW + 16} y={trackY2 + 6} textAnchor="start"
            fill={P.mlff} fontSize="12.5" fontWeight="500">
            {(mlffProgress * 100).toFixed(0)}%
          </text>

          {/* Finish line */}
          <line x1={trackLeft + trackW} y1={trackY1 - 24} x2={trackLeft + trackW} y2={trackY2 + 28}
            stroke={P.ink} strokeWidth="1.5" strokeDasharray="4,3" />
          <text x={trackLeft + trackW} y={trackY1 - 32} textAnchor="middle" fill={P.muted} fontSize="11.5">Finish</text>

          {/* Time comparison */}
          <g opacity={introT}>
            <text x={trackLeft + 6} y={trackY1 + 38} fill={P.dft} fontSize="12" fontWeight="500">
              4,096 core-hours
            </text>
            <text x={trackLeft + 6} y={trackY2 + 38} fill={P.mlff} fontSize="12" fontWeight="500">
              0.53 core-hours
            </text>
          </g>

          {/* Result callout */}
          {resultT > 0 && (
            <g opacity={resultT}>
              <rect x={110} y={290} width={440} height={84} rx="10" fill={P.mlff + "15"} stroke={P.mlff} strokeWidth="2" />
              <text x={sW / 2} y={326} textAnchor="middle" fill={P.mlff} fontSize="22" fontWeight="500">
                ~8,000{"\u00D7"} faster
              </text>
              <text x={sW / 2} y={354} textAnchor="middle" fill={P.muted} fontSize="12.5">
                Same accuracy {"\u2014"} M3GNet trained on HSE06 data
              </text>
            </g>
          )}
          <text x={sW / 2} y={sH - 22} textAnchor="middle" fill={P.mlff} fontSize="13" fontWeight="500">
            Machine Learning Force Field: DFT accuracy at classical speed
          </text>
        </svg>
      );
    }

    // ── SCREENING AT SCALE ──
    case "screen": {
      const sW = 740, sH = 500;
      const cols = 8, rows = 5;
      const cellW = 80, cellH = 54, gap = 8;
      const ox = (sW - (cols * cellW + (cols - 1) * gap)) / 2;
      const oy = 56;
      const fillCount = Math.floor(ease(clamp01(t * 1.5)) * cols * rows);

      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          <text x={sW / 2} y={34} textAnchor="middle" fill={P.mlff} fontSize="16" fontWeight="500">
            High-throughput defect screening with MLFF
          </text>
          {/* Grid of defect calculations */}
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((_, c) => {
              const idx = r * cols + c;
              const filled = idx < fillCount;
              const justFilled = idx === fillCount - 1;
              const x = ox + c * (cellW + gap);
              const y = oy + r * (cellH + gap);
              const defNames = ["V_Cd","V_Te","Te_Cd","Cl_Te","Cu_Cd","As_Te","O_Te","V_Se",
                                "V_Cd\u00B2\u207B","V_Te\u00B2\u207A","Se_Te","Cd_i","Cu_i","N_Te","P_Te","Sb_Te",
                                "V_Cd+Cl","As+V","Cu+Cl","Sn_Cd","Bi_Te","In_Cd","Ga_Cd","Fe_Cd",
                                "V_Cd\u207B","Te_i","Cd_i\u207A","Cl_Se","O_Se","Zn_Cd","Hg_Cd","Na_Cd",
                                "K_Cd","Li_Cd","Ag_Cd","Au_Cd","Mn_Cd","Co_Cd","Ni_Cd","V_S"];
              const isDeep = [1, 2, 6, 8, 9, 19, 23].includes(idx);
              return (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width={cellW} height={cellH} rx="5"
                    fill={filled ? (isDeep ? P.defect + "20" : P.mlff + "15") : P.surface}
                    stroke={filled ? (isDeep ? P.defect + "60" : P.mlff + "40") : P.border}
                    strokeWidth={justFilled ? 2 : 1} />
                  {filled && (
                    <text x={x + cellW - 7} y={y + 16} textAnchor="end"
                      fill={isDeep ? P.defect : P.ok} fontSize="11.5" fontWeight="500">
                      {isDeep ? "\u2717" : "\u2713"}
                    </text>
                  )}
                  <text x={x + cellW / 2} y={y + 38} textAnchor="middle"
                    fill={filled ? (isDeep ? P.defect : P.mlff) : P.dim}
                    fontSize="11.5" fontWeight="500">
                    {svgFx(defNames[idx] || `D${idx}`)}
                  </text>
                </g>
              );
            })
          )}
          {/* Legend */}
          <g>
            <circle cx={225} cy={388} r={6} fill={P.mlff + "40"} stroke={P.mlff} strokeWidth="1" />
            <text x={238} y={392} fill={P.mlff} fontSize="12" fontWeight="500">Shallow / benign</text>
            <circle cx={405} cy={388} r={6} fill={P.defect + "40"} stroke={P.defect} strokeWidth="1" />
            <text x={418} y={392} fill={P.defect} fontSize="12" fontWeight="500">Deep / harmful</text>
          </g>
          {/* Stats */}
          <text x={sW / 2} y={sH - 56} textAnchor="middle" fill={P.ink} fontSize="14" fontWeight="500">
            {fillCount}/{cols * rows} defects screened {"\u2014"} total cost: ~50 core-hours
          </text>
          <text x={sW / 2} y={sH - 28} textAnchor="middle" fill={P.muted} fontSize="12">
            vs ~400,000 core-hours with pure DFT
          </text>
        </svg>
      );
    }

    // ── FINALE ──
    case "finale": {
      const sW = 700, sH = 500;
      const line1 = ease(clamp01(t * 2.5));
      const line2 = ease(clamp01((t - 0.15) * 2.5));
      const line3 = ease(clamp01((t - 0.3) * 2.5));
      const expT = ease(clamp01((t - 0.45) * 2.5));
      const glow = ease(clamp01((t - 0.65) * 3));
      return (
        <svg viewBox={`0 0 ${sW} ${sH}`} style={{ width: "100%" }}>
          <rect width={sW} height={sH} fill={P.bg} />
          {/* Gradient glow */}
          <defs>
            <radialGradient id="finGlow">
              <stop offset="0%" stopColor={P.mlff} stopOpacity="0.12" />
              <stop offset="100%" stopColor={P.bg} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={sW / 2} cy={sH / 2} r={210 * glow} fill="url(#finGlow)" />

          <text x={sW / 2} y={38} textAnchor="middle" fill={P.ink} fontSize="15" fontWeight="500" opacity={line1}>
            Computational + experimental workflow
          </text>

          {/* Flow row 1: Model → Identify → Design (3 boxes) */}
          {[
            { x: 34,  label: "Model", sub: "DFT + MLFF", color: P.mlff },
            { x: 257, label: "Identify", sub: "harmful defects", color: P.defect },
            { x: 480, label: "Design", sub: "defect-tolerant PV", color: P.dft },
          ].map((box, i) => {
            const op = [line1, line2, line3][i];
            return (
              <g key={i} opacity={op}>
                <rect x={box.x} y={58} width={186} height={68} rx="8"
                  fill={box.color + "12"} stroke={box.color} strokeWidth="1.5" />
                <text x={box.x + 93} y={86} textAnchor="middle" fill={box.color} fontSize="14.5" fontWeight="500">{box.label}</text>
                <text x={box.x + 93} y={109} textAnchor="middle" fill={P.muted} fontSize="11.5">{box.sub}</text>
                {i < 2 && (
                  <text x={box.x + 204} y={97} textAnchor="middle" fill={P.ink} fontSize="18" fontWeight="500" opacity={op * 0.7}>{"\u2192"}</text>
                )}
              </g>
            );
          })}

          {/* Experimental validation row */}
          {expT > 0 && (
            <g opacity={expT}>
              {/* Connecting arrow down from center */}
              <line x1={sW / 2} y1={130} x2={sW / 2} y2={152} stroke={P.solar} strokeWidth="1.5" strokeDasharray="3,2" />
              <polygon points={`${sW / 2 - 4},152 ${sW / 2 + 4},152 ${sW / 2},159`} fill={P.solar} />

              <text x={sW / 2} y={178} textAnchor="middle" fill={P.solar} fontSize="13" fontWeight="500">
                Experimental validation
              </text>

              {/* 3 experimental boxes */}
              {[
                { x: 30,  label: "MLFF-optimized", sub: "defect structures", color: P.mlff },
                { x: 255, label: "XANES fitting", sub: "from MLFF configs", color: P.solar },
                { x: 480, label: "Exp. correlation", sub: "validate predictions", color: P.ok },
              ].map((box, i) => {
                const eop = ease(clamp01((expT - i * 0.15) * 3));
                return (
                  <g key={`e${i}`} opacity={eop}>
                    <rect x={box.x} y={192} width={190} height={64} rx="7"
                      fill={box.color + "0a"} stroke={box.color + "50"} strokeWidth="1" strokeDasharray="4,3" />
                    <text x={box.x + 95} y={219} textAnchor="middle" fill={box.color} fontSize="12.5" fontWeight="500">{box.label}</text>
                    <text x={box.x + 95} y={241} textAnchor="middle" fill={P.muted} fontSize="11.5">{box.sub}</text>
                    {i < 2 && (
                      <text x={box.x + 207} y={229} textAnchor="middle" fill={P.ink} fontSize="16" fontWeight="500" opacity={eop * 0.6}>{"\u2192"}</text>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Impact numbers */}
          {glow > 0 && (
            <g opacity={glow}>
              {[
                { x: 130, val: "8,000\u00D7", label: "speedup", color: P.mlff },
                { x: 350, val: "1000s", label: "of defects screened", color: P.solar },
                { x: 570, val: ">30%", label: "efficiency target", color: P.ok },
              ].map((s, i) => (
                <g key={i}>
                  <text x={s.x} y={324} textAnchor="middle" fill={s.color} fontSize="24" fontWeight="500">{s.val}</text>
                  <text x={s.x} y={348} textAnchor="middle" fill={P.muted} fontSize="12">{s.label}</text>
                </g>
              ))}
            </g>
          )}

          <text x={sW / 2} y={sH - 86} textAnchor="middle" fill={P.ink} fontSize="14" fontWeight="500" opacity={glow}>
            Data-driven defect engineering validated by experiment
          </text>
          <text x={sW / 2} y={sH - 58} textAnchor="middle" fill={P.muted} fontSize="12" opacity={glow}>
            MLFF structures {"\u2192"} simulated XANES spectra {"\u2192"} comparison with experimental spectra
          </text>
          <text x={sW / 2} y={sH - 30} textAnchor="middle" fill={P.muted} fontSize="11.5" opacity={glow}>
            M.H. Rahman et al. {"\u00B7"} Purdue University
          </text>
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
          fontSize: 24, fontWeight: 500, color: P.defect, marginBottom: 6
        }}>DefectDB {"\u2014"} Solar Cells Under the Microscope</div>
        <div style={{ fontSize: 16.5, color: P.muted, lineHeight: 1.78, textAlign: "justify" }}>
          Watch how defects destroy solar cell efficiency, and how DFT + machine learning fight back.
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
            fontSize: 13.5, fontWeight: 500, color: P.defect, letterSpacing: 1 }}>Scene {sceneIdx + 1}/{SCENES.length}</span>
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
        <div style={{ opacity: sceneOpacity, transition: "opacity 0.15s ease" }}>
          {renderScene()}
        </div>

        {/* Scene progress bar */}
        <div style={{
          height: 3, background: P.dim + "30", position: "relative"
        }}>
          <div style={{
            height: "100%", background: P.solar,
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
        {/* Play / Pause */}
        <button onClick={sceneIdx === SCENES.length - 1 && !playing ? playAll : togglePause} style={{
          width: 40, height: 40, borderRadius: 10, border: `2px solid ${P.solar}`,
          background: P.solar + "15", cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "center", fontSize: 18,
          color: P.solar, fontWeight: 500, fontFamily: "inherit", textAlign: "center"
        }}>
          {playing ? "\u23F8" : (sceneIdx === SCENES.length - 1 && progress >= 1) ? "\u21BB" : "\u25B6"}
        </button>

        {/* Prev / Next */}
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

        {/* Global progress */}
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
              height: "100%", background: `linear-gradient(90deg, ${P.defect}, ${P.dft}, ${P.mlff})`,
              width: `${globalProgress * 100}%`, borderRadius: 3
            }} />
            {/* Scene tick marks */}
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

        {/* Time */}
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
            background: i === sceneIdx ? P.solar + "20" : "transparent",
            border: `1px solid ${i === sceneIdx ? P.solar : P.border}`,
            color: i === sceneIdx ? P.solar : i < sceneIdx ? P.mlff : P.muted,
            fontWeight: 500, fontFamily: "inherit", textAlign: "center",
            transition: "all 0.15s"
          }}>
            {i + 1}. {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
