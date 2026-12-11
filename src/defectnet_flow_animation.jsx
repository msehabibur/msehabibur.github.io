import { useState, useEffect, useRef, useCallback } from "react";
import { tint } from "./blogPalette.js";

function svgFx(s) {
  if (typeof s !== "string" || !/[_^]/.test(s)) return s;
  const norm = s.replace(/k_BT/g, "k_{B}T");
  const pat = /(_)([A-Za-z0-9]+(?:[,.][A-Za-z0-9]+)*|\{[^}]{1,20}\})|(\^)([A-Za-z0-9+\-]+|\{[^}]{1,20}\}|\([^)]{1,18}\))/g;
  const out = [];
  let last = 0, m, k = 0;
  while ((m = pat.exec(norm)) !== null) {
    if (m.index === 0 || /\s/.test(norm[m.index - 1])) continue;
    out.push(norm.slice(last, m.index));
    const isSub = Boolean(m[1]);
    const raw = isSub ? m[2] : m[4];
    const body = raw.replace(/^[{(]|[})]$/g, "");
    out.push(
      <tspan key={k++} baselineShift={isSub ? "sub" : "super"} fontSize="0.72em">
        {body}
      </tspan>
    );
    last = m.index + m[0].length;
  }
  out.push(norm.slice(last));
  return out;
}

// ─── THEME (light palette) ─────────────────────────────────────────
const T = {
  bg: "var(--paper)",
  card: "var(--panel)",
  border: "var(--line)",
  accent: "var(--ch-rust)",
  accentLight: "var(--paper-2)",
  highlight: "var(--ch-accent)",
  highlightLight: "var(--sunk)",
  text: "var(--ink)",
  textMid: "var(--ch-indigo)",
  textLight: "var(--muted)",
  green: "var(--ch-accent)",
  greenLight: "var(--paper-2)",
  purple: "var(--ch-accent)",
  purpleLight: "var(--sunk)",
  red: "var(--ch-rust)",
  redLight: "var(--paper-2)",
  node: "var(--ch-accent)",
  nodeLight: "var(--paper-2)",
  edge: "var(--ch-accent)",
  particle: "var(--ch-amber)"
};

// ─── PIPELINE STAGES ───────────────────────────────────────────────
const STAGES = [
  {
    id: "crystal",
    label: "Crystal Structure",
    sub: "CdTe supercell with Cd vacancy",
    subShort: "CdTe + Cd vacancy",
    color: T.accent,
    bgColor: T.accentLight,
    icon: ""
  },
  {
    id: "graph",
    label: "Graph Construction",
    sub: "Atoms → nodes, bonds → edges (K=12 neighbors)",
    subShort: "Nodes & edges",
    color: T.purple,
    bgColor: T.purpleLight,
    icon: ""
  },
  {
    id: "features",
    label: "Feature Encoding",
    sub: "Gaussian smearing + angular basis + charge/theory conditioning",
    subShort: "Gaussian + angular",
    color: T.green,
    bgColor: T.greenLight,
    icon: ""
  },
  {
    id: "interaction",
    label: "Interaction (×4)",
    sub: "2-body (pairwise) + 3-body (angular) convolutions",
    subShort: "2-body + 3-body",
    color: T.highlight,
    bgColor: T.highlightLight,
    icon: ""
  },
  {
    id: "output",
    label: "Output",
    sub: "Energy E, Forces F, Stress σ",
    subShort: "Energy, Forces, σ",
    color: T.red,
    bgColor: T.redLight,
    icon: ""
  },
];

// ─── CRYSTAL LATTICE DATA ──────────────────────────────────────────
const LATTICE_ATOMS = [
  { x: 40, y: 30, el: "Cd", color: "var(--ch-accent)" },
  { x: 100, y: 30, el: "Te", color: "var(--ch-indigo)" },
  { x: 160, y: 30, el: "Cd", color: "var(--ch-accent)" },
  { x: 70, y: 74, el: "Te", color: "var(--ch-indigo)" },
  { x: 130, y: 74, el: "Cd", color: "var(--ch-accent)" },
  { x: 40, y: 118, el: "Cd", color: "var(--ch-accent)" },
  { x: 100, y: 118, el: "V", color: "var(--ch-rust)" }, // vacancy
  { x: 160, y: 118, el: "Te", color: "var(--ch-indigo)" },
];

const LATTICE_BONDS = [
  [0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4],
  [3, 5], [3, 6], [4, 6], [4, 7], [5, 6], [6, 7],
];

// ─── GRAPH NODES / EDGES ────────────────────────────────────────────
const GRAPH_NODES = [
  { x: 40, y: 40, label: "Cd₁" },
  { x: 110, y: 25, label: "Te₁" },
  { x: 170, y: 50, label: "Cd₂" },
  { x: 60, y: 90, label: "Te₂" },
  { x: 140, y: 85, label: "Cd₃" },
  { x: 30, y: 130, label: "Cd₄" },
  { x: 170, y: 125, label: "Te₃" },
];

const GRAPH_EDGES = [
  [0, 1], [1, 2], [0, 3], [1, 4], [2, 4],
  [3, 5], [4, 6], [3, 4], [5, 3], [2, 6],
];

// ─── SMALL NEURAL NETWORK DRAWING ──────────────────────────────────
function NeuralNetMini({ cx, cy, w, h, activeLayer, t }) {
  const layers = [3, 5, 5, 3];
  const layerX = layers.map((_, i) => cx - w / 2 + (w / (layers.length - 1)) * i);
  const nodes = [];
  layers.forEach((n, li) => {
    const gap = h / (n + 1);
    for (let ni = 0; ni < n; ni++) {
      nodes.push({
        lx: layerX[li],
        ly: cy - h / 2 + gap * (ni + 1),
        li,
        ni
      });
    }
  });

  // edges
  const edges = [];
  let prevStart = 0;
  let prevCount = layers[0];
  for (let li = 1; li < layers.length; li++) {
    const curStart = prevStart + prevCount;
    for (let pi = prevStart; pi < prevStart + prevCount; pi++) {
      for (let ci = curStart; ci < curStart + layers[li]; ci++) {
        const active = li - 1 === activeLayer;
        edges.push({ from: nodes[pi], to: nodes[ci], active });
      }
    }
    prevStart = curStart;
    prevCount = layers[li];
  }

  return (
    <g>
      {edges.map((e, i) => (
        <line
          key={i}
          x1={e.from.lx} y1={e.from.ly}
          x2={e.to.lx} y2={e.to.ly}
          stroke={e.active ? T.highlight : T.edge}
          strokeWidth={e.active ? 1.5 : 0.6}
          opacity={e.active ? 0.7 + 0.3 * Math.sin(t * 3 + i) : 0.25}
        />
      ))}
      {nodes.map((n, i) => {
        const isActive = n.li === activeLayer || n.li === activeLayer + 1;
        return (
          <circle
            key={i}
            cx={n.lx} cy={n.ly}
            r={isActive ? 5 : 4}
            fill={isActive ? T.highlight : T.nodeLight}
            stroke={isActive ? T.highlight : T.node}
            strokeWidth={1}
            opacity={isActive ? 0.8 + 0.2 * Math.sin(t * 4 + i * 0.5) : 0.5}
          />
        );
      })}
    </g>
  );
}

// ─── PARTICLE SYSTEM (data flowing through pipeline) ────────────────
function FlowParticles({ fromX, fromY, toX, toY, count, t, color }) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    const phase = (t * 0.5 + i / count) % 1;
    const x = fromX + (toX - fromX) * phase;
    const y = fromY + (toY - fromY) * phase;
    const r = 3 + Math.sin(phase * Math.PI) * 2;
    particles.push(
      <circle
        key={i}
        cx={x} cy={y} r={r}
        fill={color || T.particle}
        opacity={0.3 + 0.5 * Math.sin(phase * Math.PI)}
      />
    );
  }
  return <g>{particles}</g>;
}

// ─── MAIN COMPONENT ────────────────────────────────────────────────
export default function DefectNetFlowAnimation() {
  const [activeStage, setActiveStage] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);

  // animation loop
  useEffect(() => {
    if (!playing) return;
    const animate = (time) => {
      if (lastTimeRef.current === 0) lastTimeRef.current = time;
      const dt = (time - lastTimeRef.current) / 1000;
      lastTimeRef.current = time;
      setT((prev) => prev + dt);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing]);

  // auto-advance stages
  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % STAGES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [playing]);

  const W = 960;
  const H = 442;
  const stageW = 174;
  const stageH = 88;
  const stageGap = 12;
  const totalW = STAGES.length * stageW + (STAGES.length - 1) * stageGap;
  const startX = (W - totalW) / 2;
  const stageY = 20;

  const stagePositions = STAGES.map((_, i) => ({
    x: startX + i * (stageW + stageGap),
    y: stageY,
    cx: startX + i * (stageW + stageGap) + stageW / 2,
    cy: stageY + stageH / 2
  }));

  // detail panel area
  const detailY = stageY + stageH + 28;
  const detailH = H - detailY - 34;

  return (
    <div style={{
      background: T.bg,
      borderRadius: 16,
      padding: 20,
      maxWidth: W + 40,
      margin: "0 auto",
      fontFamily: "'Inter', 'Segoe UI', sans-serif"
    }}>
      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <h2 style={{ color: T.text, fontSize: 22, fontWeight: 500, margin: 0 }}>
          DefectNet: Information Flow
        </h2>
        <p style={{ color: T.textMid, fontSize: 16.5, lineHeight: 1.6, margin: "4px 0 0", textAlign: "center" }}>
          Crystal Structure → Graph → Features → Message Passing → Predictions
        </p>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 12 }}>
        <button
          onClick={() => setPlaying(!playing)}
          style={{
            background: playing ? T.redLight : T.greenLight,
            color: playing ? T.red : T.green,
            border: `1px solid ${playing ? T.red : T.green}`,
            borderRadius: 6, padding: "4px 14px", cursor: "pointer",
            fontSize: 15, fontWeight: 500
          }}
        >
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        {STAGES.map((s, i) => (
          <button
            key={i}
            onClick={() => { setActiveStage(i); setPlaying(false); }}
            style={{
              background: activeStage === i ? s.bgColor : "var(--panel)",
              color: activeStage === i ? s.color : T.textMid,
              border: `1px solid ${activeStage === i ? s.color : T.border}`,
              borderRadius: 6, padding: "5px 11px", cursor: "pointer",
              fontSize: 15, fontWeight: activeStage === i ? 500 : 400
            }}
          >
            {s.label.split(" ")[0]}
          </button>
        ))}
      </div>

      {/* Main SVG */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        style={{ background: "var(--panel)", borderRadius: 12, border: `1px solid ${T.border}` }}
      >
        {/* ── Pipeline boxes ── */}
        {STAGES.map((s, i) => {
          const pos = stagePositions[i];
          const isActive = i === activeStage;
          const pulse = isActive ? 1 + 0.02 * Math.sin(t * 4) : 1;
          return (
            <g key={i} onClick={() => { setActiveStage(i); setPlaying(false); }} style={{ cursor: "pointer" }}>
              <rect
                x={pos.x} y={pos.y}
                width={stageW} height={stageH}
                rx={10}
                fill={isActive ? s.bgColor : "var(--panel)"}
                stroke={isActive ? s.color : T.border}
                strokeWidth={isActive ? 2.5 : 1}
                transform={`scale(${pulse})`}
                style={{ transformOrigin: `${pos.cx}px ${pos.cy}px` }}
              />
              <text
                x={pos.cx} y={pos.y + 44}
                textAnchor="middle"
                fill={isActive ? s.color : T.text}
                fontSize={16} fontWeight={500}
              >
                {s.label}
              </text>
              <text
                x={pos.cx} y={pos.y + 68}
                textAnchor="middle"
                fill={T.textLight}
                fontSize={16}
              >
                {s.subShort}
              </text>
              {/* stage number circle */}
              <circle cx={pos.x + 15} cy={pos.y + 15} r={11}
                fill={isActive ? s.color : T.border} />
              <text x={pos.x + 15} y={pos.y + 20}
                textAnchor="middle" fill={isActive ? "var(--ch-on-accent)" : T.text} fontSize={16} fontWeight={500}>
                {i + 1}
              </text>
            </g>
          );
        })}

        {/* ── Arrows between stages ── */}
        {STAGES.slice(0, -1).map((_, i) => {
          const from = stagePositions[i];
          const to = stagePositions[i + 1];
          const ax = from.x + stageW + 2;
          const bx = to.x - 2;
          const ay = stageY + stageH / 2;
          const isFlowing = i === activeStage || i === activeStage - 1;
          return (
            <g key={`arrow-${i}`}>
              <line x1={ax} y1={ay} x2={bx} y2={ay}
                stroke={isFlowing ? STAGES[i + 1].color : T.border}
                strokeWidth={isFlowing ? 2 : 1}
                markerEnd="url(#arrowhead)"
              />
              {isFlowing && (
                <FlowParticles
                  fromX={ax} fromY={ay} toX={bx} toY={ay}
                  count={3} t={t} color={STAGES[i + 1].color}
                />
              )}
            </g>
          );
        })}

        {/* arrowhead marker */}
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill={T.textMid} />
          </marker>
        </defs>

        {/* ── Active stage indicator line ── */}
        <line
          x1={stagePositions[activeStage].cx}
          y1={stageY + stageH + 5}
          x2={stagePositions[activeStage].cx}
          y2={detailY - 5}
          stroke={STAGES[activeStage].color}
          strokeWidth={2}
          strokeDasharray="4,3"
          opacity={0.5}
        />

        {/* ── DETAIL PANELS ── */}
        <rect x={20} y={detailY} width={W - 40} height={detailH}
          rx={12} fill={STAGES[activeStage].bgColor} stroke={STAGES[activeStage].color}
          strokeWidth={1.5} opacity={0.3} />

        {/* Stage 0: Crystal */}
        {activeStage === 0 && (
          <g>
            <text x={W / 2} y={detailY + 28} textAnchor="middle"
              fill={T.accent} fontSize={17.5} fontWeight={500}>
              Crystal Structure Input
            </text>
            {/* Lattice */}
            <g transform={`translate(${W / 2 - 330}, ${detailY + 40}) scale(1.5)`}>
              {LATTICE_BONDS.map(([a, b], i) => {
                const aa = LATTICE_ATOMS[a], bb = LATTICE_ATOMS[b];
                const dx = bb.x - aa.x, dy = bb.y - aa.y, len = Math.hypot(dx, dy) || 1;
                const rA = aa.el === "V" ? 23 : 18;
                const rB = bb.el === "V" ? 23 : 18;
                if (len <= rA + rB + 2) return null;
                return (
                  <line key={i}
                    x1={aa.x + (dx / len) * rA} y1={aa.y + (dy / len) * rA}
                    x2={bb.x - (dx / len) * rB} y2={bb.y - (dy / len) * rB}
                    stroke={T.edge} strokeWidth={1.5} />
                );
              })}
              {LATTICE_ATOMS.map((a, i) => {
                const pulse = a.el === "V" ? 1 + 0.08 * Math.sin(t * 3) : 1;
                const rad = a.el === "V" ? 21 * pulse : 17;
                return (
                  <g key={i}>
                    <circle cx={a.x} cy={a.y} r={rad} fill="var(--panel)" />
                    <circle cx={a.x} cy={a.y} r={rad}
                      fill={a.color} opacity={a.el === "V" ? 0.92 : 1}
                      stroke={a.el === "V" ? T.red : "var(--panel)"} strokeWidth={a.el === "V" ? 2 : 1} />
                    <text x={a.x} y={a.y + 5} textAnchor="middle"
                      fill="var(--ch-on-accent)" fontSize={16} fontWeight={500}>
                      {a.el === "V" ? svgFx("V_Cd") : a.el}
                    </text>
                  </g>
                );
              })}
            </g>
            {/* Info text */}
            <g transform={`translate(${W / 2 + 40}, ${detailY + 72})`}>
              {[
                "• CdTe zinc-blende supercell",
                "• Cd vacancy (V_Cd) highlighted in red",
                "• Positions: fractional → Cartesian",
                "• Charge state q and DFT level",
                "  encoded as global conditioning",
                "• PBC: periodic boundary conditions",
              ].map((line, i) => (
                <text key={i} x={line.startsWith(" ") ? 10 : 0} y={i * 26} fill={T.text} fontSize={16}>
                  {svgFx(line.trim())}
                </text>
              ))}
            </g>
          </g>
        )}

        {/* Stage 1: Graph Construction */}
        {activeStage === 1 && (
          <g>
            <text x={W / 2} y={detailY + 28} textAnchor="middle"
              fill={T.purple} fontSize={17.5} fontWeight={500}>
              Graph Construction: Atoms → Nodes, Bonds → Directed Edges
            </text>
            <g transform={`translate(${W / 2 - 330}, ${detailY + 34}) scale(1.5)`}>
              {/* Edges with animation (terminated cleanly at node radius) */}
              {GRAPH_EDGES.map(([a, b], i) => {
                const na = GRAPH_NODES[a];
                const nb = GRAPH_NODES[b];
                const dx = nb.x - na.x, dy = nb.y - na.y, len = Math.hypot(dx, dy) || 1;
                const pad = 21;
                const x1 = na.x + (dx / len) * pad, y1 = na.y + (dy / len) * pad;
                const x2 = nb.x - (dx / len) * pad, y2 = nb.y - (dy / len) * pad;
                const progress = ((t * 0.8 + i * 0.3) % 2) / 2;
                return (
                  <g key={i}>
                    {len > pad * 2 + 2 && (
                      <>
                        <line x1={x1} y1={y1} x2={x2} y2={y2}
                          stroke={T.purple} strokeWidth={1.2} opacity={0.5} />
                        <circle
                          cx={x1 + (x2 - x1) * progress}
                          cy={y1 + (y2 - y1) * progress}
                          r={3} fill={T.purple}
                          opacity={0.4 + 0.6 * Math.sin(progress * Math.PI)}
                        />
                      </>
                    )}
                  </g>
                );
              })}
              {/* Nodes */}
              {GRAPH_NODES.map((n, i) => (
                <g key={i}>
                  <circle cx={n.x} cy={n.y} r={20}
                    fill={T.purpleLight} stroke={T.purple} strokeWidth={1.5} />
                  <text x={n.x} y={n.y + 5} textAnchor="middle"
                    fill={T.purple} fontSize={16} fontWeight={500}>
                    {n.label}
                  </text>
                </g>
              ))}
            </g>
            <g transform={`translate(${W / 2 + 40}, ${detailY + 92})`}>
              {[
                "• Each atom becomes a graph node",
                "• Bonds within cutoff r_c = 5 Å → edges",
                "• Directed edges: r_ij = r_j + o_ij − r_i",
                "• Keep K = 12 nearest neighbors per atom",
                "• 3-body: store angle θ_jik for triplets",
                "• Periodic boundary via Cartesian offsets",
              ].map((line, i) => (
                <text key={i} x={0} y={i * 26} fill={T.text} fontSize={16}>
                  {svgFx(line)}
                </text>
              ))}
            </g>
          </g>
        )}

        {/* Stage 2: Feature Encoding */}
        {activeStage === 2 && (
          <g>
            <text x={W / 2} y={detailY + 28} textAnchor="middle"
              fill={T.green} fontSize={17.5} fontWeight={500}>
              Feature Encoding
            </text>
            {/* Gaussian smearing visualization */}
            <g transform={`translate(${50}, ${detailY + 55})`}>
              <text x={110} y={0} textAnchor="middle" fill={T.green} fontSize={16} fontWeight={500}>
                Gaussian Smearing (80 centers)
              </text>
              {/* Draw Gaussian curves */}
              {[0, 1, 2, 3, 4].map((mu, i) => {
                const pts = [];
                for (let x = 0; x < 220; x += 2) {
                  const d = (x / 220) * 5;
                  const val = Math.exp(-((d - mu) ** 2) / 0.64);
                  pts.push(`${x},${106 - val * 70}`);
                }
                const shift = (t * 30 + i * 10) % 220;
                return (
                  <g key={i}>
                    <polyline points={pts.join(" ")}
                      fill="none" stroke={T.green} strokeWidth={1.5}
                      opacity={0.3 + 0.15 * i} />
                    <circle cx={shift} cy={106 - Math.exp(-((shift / 220 * 5 - mu) ** 2) / 0.64) * 70}
                      r={3} fill={T.green} opacity={0.8} />
                  </g>
                );
              })}
              <line x1={0} y1={106} x2={220} y2={106} stroke={T.textLight} strokeWidth={0.5} />
              <text x={0} y={125} textAnchor="start" fill={T.textLight} fontSize={16}>0 Å</text>
              <text x={220} y={125} textAnchor="end" fill={T.textLight} fontSize={16}>5 Å</text>
            </g>

            {/* Angular basis */}
            <g transform={`translate(${310}, ${detailY + 55})`}>
              <text x={100} y={0} textAnchor="middle" fill={T.green} fontSize={16} fontWeight={500}>
                Angular Basis (16 centers)
              </text>
              {[...Array(4)].map((_, i) => {
                const ctr = -1 + i * 0.67;
                const pts = [];
                for (let x = 0; x < 200; x += 2) {
                  const cosT = -1 + (x / 200) * 2;
                  const val = Math.exp(-((cosT - ctr) ** 2) / 0.25);
                  pts.push(`${x},${106 - val * 70}`);
                }
                return (
                  <polyline key={i} points={pts.join(" ")}
                    fill="none" stroke={T.green} strokeWidth={1.5}
                    opacity={0.3 + 0.15 * i} />
                );
              })}
              <line x1={0} y1={106} x2={200} y2={106} stroke={T.textLight} strokeWidth={0.5} />
              <text x={0} y={125} textAnchor="start" fill={T.textLight} fontSize={16}>cos θ = −1</text>
              <text x={200} y={125} textAnchor="end" fill={T.textLight} fontSize={16}>cos θ = 1</text>
            </g>

            {/* Feature list */}
            <g transform={`translate(${544}, ${detailY + 54})`}>
              {[
                ["Atom embed:", "Z → h_i ∈ ℝ^F (learnable)"],
                ["Global cond:", "[charge, theory] → MLP → ℝ^F"],
                ["Gaussian:", "d → exp(−(d−μ_k)²/σ²), k=1..80"],
                ["Cosine cutoff:", "w(d) = ½[cos(dπ/r_c)+1]"],
                ["Angular:", "cosθ → exp(−(cosθ−c_k)²/σ²)"],
                ["Envelope:", "u(d) = smooth → 0 at r_c"],
              ].map(([label, desc], i) => {
                const isHighlighted = Math.floor(t % 6) === i;
                return (
                  <g key={i}>
                    <rect x={-6} y={i * 30 - 4} width={394} height={26} rx={4}
                      fill={isHighlighted ? T.greenLight : "transparent"} />
                    <text x={0} y={i * 30 + 14} fill={T.green} fontSize={16} fontWeight={500}>
                      {label}
                    </text>
                    <text x={118} y={i * 30 + 14} fill={T.text} fontSize={16}>
                      {svgFx(desc)}
                    </text>
                  </g>
                );
              })}
            </g>
          </g>
        )}

        {/* Stage 3: Interaction Blocks */}
        {activeStage === 3 && (
          <g>
            <text x={W / 2} y={detailY + 28} textAnchor="middle"
              fill={T.highlight} fontSize={17.5} fontWeight={500}>
              Message Passing: 4 Interaction Blocks
            </text>

            {/* Neural network mini visualization */}
            <NeuralNetMini
              cx={296} cy={detailY + 114} w={280} h={140}
              activeLayer={Math.floor(t * 0.8) % 3} t={t}
            />

            {/* Block labels */}
            <g transform={`translate(${476}, ${detailY + 52})`}>
              <text x={0} y={0} fill={T.highlight} fontSize={16} fontWeight={500}>
                2-body convolution (CGCNN-style):
              </text>
              <text x={0} y={24} fill={T.text} fontSize={16}>
                {svgFx("h'_i = sp( h_i + BN( Σ_j σ(W[h_i, h_j, e_ij]) ⊙ sp(·) ) )")}
              </text>

              <text x={0} y={58} fill={T.highlight} fontSize={16} fontWeight={500}>
                3-body convolution (angular):
              </text>
              <text x={0} y={82} fill={T.text} fontSize={16}>
                {svgFx("h''_i = sp( h'_i + BN( Σ_j,k g(h'_i, e_ij, e_ik, a_jik) ) )")}
              </text>

              <line x1={0} y1={102} x2={350} y2={102} stroke={T.border} strokeWidth={0.5} />

              {[
                "• Gating: σ(·) ⊙ softplus(·) controls info flow",
                "• Messages weighted by cosine cutoff w(d)",
                "• Residual connection + BatchNorm for stability",
                "• 4 blocks → progressively richer atom features",
              ].map((line, i) => (
                <text key={i} x={0} y={124 + i * 24} fill={T.text} fontSize={16}>
                  {line}
                </text>
              ))}
            </g>

            {/* Block iteration indicator */}
            <g transform={`translate(${124}, ${detailY + 206})`}>
              {[1, 2, 3, 4].map((block, i) => {
                const isActive = Math.floor(t % 4) === i;
                return (
                  <g key={i}>
                    <rect x={i * 92} y={0} width={70} height={30} rx={6}
                      fill={isActive ? T.highlightLight : "var(--panel)"}
                      stroke={isActive ? T.highlight : T.border}
                      strokeWidth={isActive ? 2 : 1} />
                    <text x={i * 92 + 35} y={20} textAnchor="middle"
                      fill={isActive ? T.highlight : T.textMid}
                      fontSize={16} fontWeight={isActive ? 500 : 400}>
                      Block {block}
                    </text>
                    {i < 3 && (
                      <text x={i * 92 + 81} y={20} textAnchor="middle" fill={T.textLight} fontSize={16}>→</text>
                    )}
                  </g>
                );
              })}
            </g>
          </g>
        )}

        {/* Stage 4: Output */}
        {activeStage === 4 && (
          <g>
            <text x={W / 2} y={detailY + 28} textAnchor="middle"
              fill={T.red} fontSize={17.5} fontWeight={500}>
              Output: Energy, Forces, Stress
            </text>

            {/* Three output cards */}
            {[
              {
                title: "Energy E",
                eq: "ε_i = MLP(h_i) → E = Σ_i ε_i",
                desc: "Per-atom energies summed\nto total system energy",
                x: 38, color: "var(--ch-accent-2)"
              },
              {
                title: "Forces F",
                eq: "F_i = −∂E / ∂r_i  (autograd)",
                desc: "Analytical gradients via\nautomatic differentiation",
                x: 347, color: "var(--ch-accent-2)"
              },
              {
                title: "Stress σ",
                eq: "σ = (1/V) ∂E/∂ε |_{ε=0}",
                desc: "Strain derivative for\nlattice optimization",
                x: 656, color: "var(--ch-accent-2)"
              },
            ].map((out, i) => {
              const isHighlighted = Math.floor(t % 3) === i;
              const cardW = 266;
              const cardH = 152;
              const cy = detailY + 46;
              return (
                <g key={i}>
                  <rect x={out.x} y={cy} width={cardW} height={cardH} rx={10}
                    fill={isHighlighted ? T.redLight : "var(--panel)"}
                    stroke={out.color} strokeWidth={isHighlighted ? 2.5 : 1.5} />
                  <text x={out.x + cardW / 2} y={cy + 30} textAnchor="middle"
                    fill={out.color} fontSize={16} fontWeight={500}>
                    {out.title}
                  </text>
                  <rect x={out.x + 8} y={cy + 44} width={cardW - 16} height={32} rx={5}
                    fill={T.bg} />
                  <text x={out.x + cardW / 2} y={cy + 65} textAnchor="middle"
                    fill={T.text} fontSize={16} fontWeight={500}>
                    {svgFx(out.eq)}
                  </text>
                  {out.desc.split("\n").map((line, j) => (
                    <text key={j} x={out.x + cardW / 2} y={cy + 100 + j * 21}
                      textAnchor="middle" fill={T.textMid} fontSize={16}>
                      {line}
                    </text>
                  ))}
                  {/* Pulsing indicator */}
                  {isHighlighted && (
                    <circle cx={out.x + cardW / 2} cy={cy + 138}
                      r={4 + Math.sin(t * 5) * 2}
                      fill={out.color} opacity={0.6} />
                  )}
                </g>
              );
            })}

            {/* Arrow from Energy to Forces to Stress */}
            <g>
              <text x={325} y={detailY + 128} textAnchor="middle" fill={T.textMid} fontSize={20}>→</text>
              <text x={634} y={detailY + 128} textAnchor="middle" fill={T.textMid} fontSize={20}>→</text>
              <line x1={325} y1={detailY + 136} x2={325} y2={detailY + 202} stroke={T.border} strokeWidth={1} strokeDasharray="3,3" />
              <line x1={634} y1={detailY + 136} x2={634} y2={detailY + 202} stroke={T.border} strokeWidth={1} strokeDasharray="3,3" />
              <text x={325} y={detailY + 218} textAnchor="middle" fill={T.textLight} fontSize={16}>differentiate</text>
              <text x={634} y={detailY + 218} textAnchor="middle" fill={T.textLight} fontSize={16}>strain derivative</text>
            </g>
          </g>
        )}

        {/* Footer info */}
        <text x={W / 2} y={H - 12} textAnchor="middle" fill={T.textLight} fontSize={16}>
          {svgFx("DefectNet: 257,921 params | F=64, r_c=5 Å, 80 Gaussians, 16 angular bases, 4 interaction blocks")}
        </text>
      </svg>
    </div>
  );
}
