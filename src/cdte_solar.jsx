import { useState, useEffect, useRef, useMemo } from "react";
import { tint } from "./blogPalette.js";
import ChapterShell from "./chapter_shell.jsx";
import DefectMovieModule from "./defect_movie.jsx";
import SolarCellDegradationMovie from "./solar_degradation_movie.jsx";
import fx from "./fx.jsx";

// ═══════════════════════════════════════════════════════════════════════════
// UNIFIED THEME — Light gray, readable on any screen (copy from materials_lab)
// ═══════════════════════════════════════════════════════════════════════════
const T = {
  bg:      "var(--paper)",
  panel:   "var(--panel)",
  surface: "var(--sunk)",
  border:  "var(--line)",
  ink:     "var(--ink)",
  muted:   "var(--muted)",
  dim:     "var(--line)",
  gold:    "var(--ch-accent)",

  // DefectNet accents (darkened for light bg)
  dn1: "var(--ch-accent-2)",
  dn2: "var(--ch-stone)",
  dn3: "var(--ch-accent-2)",
  dn4: "var(--ch-rust)",
  dn5: "var(--ch-accent)",
  dn6: "var(--ch-rust)",

  // Electron Origins accents (distinct theme-aware warm archival tokens)
  eo_e:       "var(--ch-accent-2)",
  eo_hole:    "var(--ch-rust)",
  eo_photon:  "var(--ch-amber)",
  eo_valence: "var(--ch-sage)",
  eo_core:    "var(--ch-stone)",
  eo_gap:     "var(--ch-plum)",
  eo_cond:    "var(--ch-indigo)",

  // Convex Hull accents
  ch_main:   "var(--ch-accent-2)",
  ch_stable: "var(--ch-rust)",
  ch_unstab: "var(--ch-accent)",
  ch_hull:   "var(--ch-stone)",
  ch_accent: "var(--ch-accent-2)",
  ch_warm:   "var(--ch-sage)",

  // FNV Correction accents
  fnv_main:   "var(--ch-rust)",
  fnv_elec:   "var(--ch-accent-2)",
  fnv_align:  "var(--ch-stone)",
  fnv_warn:   "var(--ch-sage)",
  fnv_accent: "var(--ch-accent-2)",
  fnv_warm:   "var(--ch-accent)",

  // Force Field accents
  ff_bond:  "var(--ch-stone)",
  ff_angle: "var(--ch-accent-2)",
  ff_vdw:   "var(--ch-sage)",
  ff_coul:  "var(--ch-stone)",
  ff_dih:   "var(--ch-accent-2)",
  ff_morse: "var(--ch-accent)",
  ff_fit:   "var(--ch-rust)",
  ff_mlff:  "var(--ch-accent)",

  // DFT Basics accents
  dft_main:   "var(--ch-accent-2)",
  dft_eqn:    "var(--ch-accent-2)",
  dft_xc:     "var(--ch-sage)",
  dft_basis:  "var(--ch-stone)",
  dft_warn:   "var(--ch-accent)",
  dft_accent: "var(--ch-accent-2)",
  dft_warm:   "var(--ch-rust)",

  // Molecular Dynamics accents
  md_main:    "var(--ch-accent-2)",
  md_newton:  "var(--ch-accent-2)",
  md_thermo:  "var(--ch-accent)",
  md_aimd:    "var(--ch-accent-2)",
  md_class:   "var(--ch-stone)",
  md_prop:    "var(--ch-rust)",
  md_warn:    "var(--ch-sage)",

  // Monte Carlo accents
  mc_main:    "var(--ch-rust)",
  mc_metro:   "var(--ch-accent)",
  mc_moves:   "var(--ch-sage)",
  mc_ising:   "var(--ch-accent-2)",
  mc_ce:      "var(--ch-stone)",
  mc_kmc:     "var(--ch-accent-2)",
  mc_accent:  "var(--ch-accent-2)",
  mc_warn:    "var(--ch-indigo)"
};

// ── SHARED HELPERS ───────────────────────────────────────────────────────
function NextTopicCard({ sections, activeId }) {
  const idx = sections.findIndex(s => s.id === activeId);
  const current = sections[idx];
  const next = sections[idx + 1];
  if (!current?.nextReason) return null;
  const col = current.color || T.dn1;
  return (
    <div style={{
      marginTop: 28, padding: "14px 18px", borderRadius: 10,
      background: tint(col, "0a"), border: `1.5px solid ${tint(col, "22")}` 
    }}>
      <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
        {current.nextReason}
        {next && (
          <span> Up next: <span style={{ fontWeight: 500, color: next.color || col }}>{next.label}</span>.</span>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════

// ── TINY HELPERS ───────────────────────────────────────────────────────────
const lerp = (a, b, t) => a + (b - a) * t;

function Tag({ color, children }) {
  return (
    <span style={{ display: "inline-block",
      padding: "2px 9px",
      fontSize: 12.5,
      fontWeight: 500,
      color,
      letterSpacing: 0.5 }}>{children}</span>
  );
}

function SectionTitle({ color, icon, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
      {icon && <div style={{ width: 32, height: 32,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 16 }}>{icon}</div>}
      <div style={{
        fontSize: 16, fontWeight: 500, color,
        letterSpacing: 0.6, textTransform: "none"
      }}>{children}</div>
    </div>
  );
}

// ── SHARED STYLES ─────────────────────────────────────────────────────────
const infoBox = (color) => ({
  background: tint(color, "08"), border: `1px solid ${tint(color, "22")}`,
  borderRadius: 8, padding: "12px 16px", marginBottom: 12
});
const sectionPanel = {
  background: T.surface, borderRadius: 10, padding: 16,
  border: `1px solid ${T.border}`, marginBottom: 12
};
const labelUpper = {
  fontSize: 13, fontWeight: 500, color: T.muted, marginBottom: 10,
  letterSpacing: 0.8, textTransform: "none"
};
const monoStep = {
  fontFamily: "monospace", fontSize: 12.5, lineHeight: 1.85,
  color: T.ink, background: T.surface, borderRadius: 6, padding: "10px 12px",
  textAlign: "left"
};

// ── SECTION 1: ATOM STRUCTURE — Cd & Te ──────────────────────────────────
function AtomSection() {
  const [selAtom, setSelAtom] = useState(0);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 60);
    return () => clearInterval(id);
  }, []);

  const atoms = [
    {
      sym: "Cd", Z: 48, color: T.eo_valence,
      shells: [2, 8, 18, 18, 2],
      labels: ["1s²", "2s²2p⁶", "3s²3p⁶3d¹⁰", "4s²4p⁶4d¹⁰", "5s²"],
      valence: 2, eneg: 1.69,
      config: "[Kr] 4d¹⁰ 5s²",
      desc: "Cadmium has 2 valence electrons in the outer 5s shell. These are loosely held (low electronegativity 1.69) and will be donated to form bonds with Te. The filled 4d shell acts as core electrons.",
      orbitalNote: "5s orbital: spherical. Both electrons sit here. During sp³ hybridization, one electron promotes to 5p to create 4 equivalent hybrid orbitals."
    },
    {
      sym: "Te", Z: 52, color: T.eo_hole,
      shells: [2, 8, 18, 18, 6],
      labels: ["1s²", "2s²2p⁶", "3s²3p⁶3d¹⁰", "4s²4p⁶4d¹⁰", "5s²5p⁴"],
      valence: 6, eneg: 2.10,
      config: "[Kr] 4d¹⁰ 5s² 5p⁴",
      desc: "Tellurium has 6 valence electrons: 2 in 5s and 4 in 5p. The 5p shell needs 2 more electrons to be full — these come from Cd. Higher electronegativity (2.10) means Te pulls electron density toward itself.",
      orbitalNote: "5s: spherical (2e). 5p: three dumbbell-shaped orbitals (4e total, 2 orbitals full + 1 half). The two empty slots accept Cd electrons."
    },
  ];

  const a = atoms[selAtom];
  const cx = 166, cy = 180;
  const radii = [34, 56, 82, 110, 140];
  const labelAnchorAngles = [-55, -35, 0, 32, 50];
  const labelYs = [72, 126, 180, 234, 288];

  return (
    <div>
    <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}>
      {/* Atom selector */}
      <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
        {atoms.map((at, i) => (
          <button key={i} onClick={() => setSelAtom(i)} style={{
            padding: "8px 22px",
            borderRadius: 10,
            border: `2px solid ${i === selAtom ? at.color : T.border}`,
            background: i === selAtom ? tint(at.color, "22") : T.surface,
            color: at.color,
            cursor: "pointer",
            fontSize: 15,
            fontWeight: 500
          }}>{at.sym} <span style={{ fontSize: 12, color: T.muted }}>Z={at.Z}</span></button>
        ))}
      </div>

      {/* Bohr model SVG */}
      <svg viewBox="10 20 400 320" style={{ width: "100%", maxWidth: 540, display: "block", margin: "0 auto" }}>
        <rect width={460} height={360} fill={T.bg} rx={12} />
        <g>
        {a.shells.map((_, i) => (
          <circle key={i} cx={cx} cy={cy} r={radii[i]}
            fill="none" stroke={i === a.shells.length - 1 ? tint(a.color, "55") : T.dim}
            strokeWidth={i === a.shells.length - 1 ? 1.5 : 1}
            strokeDasharray={i === a.shells.length - 1 ? "4 3" : "2 4"} />
        ))}
        <circle cx={cx} cy={cy} r={24} fill={tint(a.color, "33")} stroke={a.color} strokeWidth={2} />
        <text x={cx} y={cy - 4} textAnchor="middle" fill={a.color} fontSize={14} fontWeight="500">{a.sym}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill={T.muted} fontSize={11.5}>Z={a.Z}</text>
        {a.shells.map((count, si) => {
          const r = radii[si];
          const isValence = si === a.shells.length - 1;
          const speed = isValence ? 0.008 : 0.003 * (si + 1);
          return Array.from({ length: Math.min(count, 8) }, (_, ei) => {
            const baseAngle = (ei / Math.min(count, 8)) * Math.PI * 2;
            const angle = baseAngle + frame * speed * (si % 2 === 0 ? 1 : -1);
            const ex = cx + r * Math.cos(angle);
            const ey = cy + r * Math.sin(angle);
            return (
              <g key={`${si}-${ei}`}>
                {isValence && <circle cx={ex} cy={ey} r={8} fill={tint(a.color, "15")} />}
                <circle cx={ex} cy={ey} r={isValence ? 5 : 3}
                  fill={isValence ? a.color : T.eo_core}
                  opacity={isValence ? 1 : 0.6} />
              </g>
            );
          });
        })}
        {a.shells.map((_, i) => {
          const rad = (labelAnchorAngles[i] * Math.PI) / 180;
          const sx1 = cx + radii[i] * Math.cos(rad);
          const sy1 = cy + radii[i] * Math.sin(rad);
          const ly = labelYs[i];
          const isVal = i === a.shells.length - 1;
          return (
            <g key={i}>
              <polyline points={`${sx1.toFixed(1)},${sy1.toFixed(1)} 318,${ly} 334,${ly}`}
                fill="none" stroke={isVal ? tint(a.color, "88") : T.border} strokeWidth={isVal ? 1.2 : 0.9} />
              <text x={342} y={ly + 4} textAnchor="start"
                fill={isVal ? a.color : T.muted}
                fontSize={isVal ? 12.5 : 11.5} fontWeight={isVal ? 500 : 400}>
                {a.labels[i]}
              </text>
            </g>
          );
        })}
        </g>
      </svg>

      {/* Info panel */}
      <div style={{ width: "100%" }}>
        <div style={{ fontSize: 20, fontWeight: 500, color: a.color, marginBottom: 4 }}>
          {a.sym} — {a.Z} electrons
        </div>
        <div style={{ fontSize: 13.5, color: T.muted, marginBottom: 10, fontFamily: "monospace" }}>{a.config}</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
          <Tag color={T.eo_core}>Core: {a.shells.slice(0, -1).reduce((s, v) => s + v, 0)}e</Tag>
          <Tag color={a.color}>Valence: {a.valence}e</Tag>
          <Tag color={T.eo_photon}>EN: {a.eneg}</Tag>
        </div>
        <p style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, marginBottom: 12 }}>{a.desc}</p>

        {/* Orbital note */}
        <div style={infoBox(a.color)}>
          <div style={{ fontSize: 13.5, color: a.color, fontWeight: 500, marginBottom: 6 }}>Orbital character</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.75 }}>{a.orbitalNote}</div>
        </div>

        {/* Shell breakdown */}
        <div style={{ background: T.bg, borderRadius: 8, padding: 12, border: `1px solid ${T.border}`, marginBottom: 12 }}>
          <div style={labelUpper}>Shell breakdown</div>
          {a.shells.map((count, i) => {
            const isV = i === a.shells.length - 1;
            return (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "5px 8px", borderRadius: 6, marginBottom: 3,
                background: isV ? tint(a.color, "15") : "transparent",
                border: isV ? `1px solid ${tint(a.color, "33")}` : "1px solid transparent"
              }}>
                <div style={{ fontSize: 12, color: isV ? a.color : T.muted, minWidth: 105, fontFamily: "monospace" }}>{a.labels[i]}</div>
                <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
                  {Array.from({ length: Math.min(count, 10) }, (_, j) => (
                    <div key={j} style={{
                      width: 7, height: 7, borderRadius: "50%",
                      background: isV ? a.color : T.eo_core,
                      opacity: isV ? 1 : 0.5
                    }} />
                  ))}
                  {count > 10 && <span style={{ fontSize: 12, color: T.muted }}>+{count - 10}</span>}
                </div>
                <div style={{ fontSize: 12.5, color: isV ? a.color : T.muted, fontWeight: isV ? 500 : 400 }}>
                  {count}e {isV ? "valence" : "core"}
                </div>
              </div>
            );
          })}
        </div>

        {/* Electronegativity comparison */}
        <div style={{ background: T.bg, borderRadius: 8, padding: 12, border: `1px solid ${T.border}` }}>
          <div style={labelUpper}>Electronegativity (Pauling scale)</div>
          {atoms.map((at, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 28, fontSize: 13, color: at.color, fontWeight: 500 }}>{at.sym}</span>
              <div style={{ flex: 1, height: 12, background: T.surface, borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: `${at.eneg / 3 * 100}%`, height: "100%", background: tint(at.color, "66"), borderRadius: 4 }} />
              </div>
              <span style={{ fontSize: 13, color: at.color, fontFamily: "monospace", width: 38 }}>{at.eneg}</span>
            </div>
          ))}
          <div style={{ fontSize: 14, color: T.muted, marginTop: 8, lineHeight: 1.75 }}>
            Te &gt; Cd: Te pulls electron density toward itself in CdTe bonds, giving partial ionic character (ΔEN = 0.41).
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── SECTION 2: CRYSTAL FORMATION & HYBRIDIZATION ─────────────────────────
function CrystalSection() {
  const [stage, setStage] = useState(0);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 50);
    return () => clearInterval(id);
  }, []);

  const stages = [
    { label: "Isolated atoms", desc: "Cd and Te atoms exist separately. Cd has 2 valence electrons in 5s. Te has 6 valence electrons in 5s²5p⁴. No overlap." },
    { label: "Atoms approach", desc: "As Cd and Te come close, their valence electron clouds begin to overlap. The 5s orbital of Cd 'sees' the 5p orbitals of Te." },
    { label: "sp³ hybridization", desc: "Both Cd and Te hybridize their s and p orbitals into 4 equivalent sp³ hybrid orbitals, each pointing toward a corner of a tetrahedron (109.5° apart). Cd promotes one 5s electron to 5p to form 4 half-filled sp³ orbitals." },
    { label: "Bond formation", desc: "Each Cd sp³ orbital overlaps with a Te sp³ orbital, sharing 2 electrons per bond. Cd forms 4 bonds with 4 Te neighbors. Te forms 4 bonds with 4 Cd neighbors. This is the zincblende structure." },
    { label: "Unit cell", desc: "The CdTe zincblende unit cell has 8 atoms (4 Cd + 4 Te). Two interpenetrating FCC sublattices offset by (a/4, a/4, a/4). Lattice constant a = 6.48 Å. Space group F-43m (#216)." },
    { label: "64-atom supercell", desc: "For defect calculations, we replicate the 8-atom cell 2×2×2 into 64 atoms (32 Cd + 32 Te). This gives 256 valence electrons (32×2 + 32×6). Large enough to isolate a single point defect from its periodic images." },
  ];

  // Atom positions depend on stage
  const spread = stage < 2 ? 1 : stage < 4 ? 0.6 : 0.45;
  const atomPos = [
    [190 - 82 * spread, 116], [190 + 82 * spread, 116],
    [190 - 82 * spread, 268], [190 + 82 * spread, 268],
  ];
  const bonds = [[0,1],[0,2],[1,3],[2,3],[0,3],[1,2]];

  return (
    <div>
    <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
      <div style={{ flex: "0 0 340px" }}>
        <svg viewBox="34 0 309 350" style={{ display: "block", width: "100%", maxWidth: 460, margin: "0 auto" }}>
          <rect width={380} height={350} fill={T.bg} rx={10} />

          {/* Bonds in stage 3+ */}
          {stage >= 3 && stage < 5 && bonds.slice(0, 4).map(([a, b], i) => (
            <line key={i} x1={atomPos[a][0]} y1={atomPos[a][1]}
              x2={atomPos[b][0]} y2={atomPos[b][1]}
              stroke={T.eo_valence} strokeWidth={2} strokeDasharray="4 3" opacity={0.5} />
          ))}

          {/* sp3 lobes in stage 2 */}
          {stage === 2 && atomPos.map(([ax, ay], i) => {
            const angles = [0, Math.PI/2, Math.PI, 3*Math.PI/2];
            return angles.map((ang, li) => {
              const lx = ax + 30 * Math.cos(ang + frame * 0.01);
              const ly = ay + 30 * Math.sin(ang + frame * 0.01);
              return <ellipse key={`${i}-${li}`} cx={lx} cy={ly} rx={12} ry={8}
                transform={`rotate(${ang * 180/Math.PI}, ${lx}, ${ly})`}
                fill={tint((i % 2 === 0 ? T.eo_valence : T.eo_hole), "22")}
                stroke={(i % 2 === 0 ? T.eo_valence : T.eo_hole)} strokeWidth={1} opacity={0.6} />;
            });
          })}

          {/* Electron sea in stage 4+ */}
          {stage === 4 && Array.from({ length: 16 }, (_, i) => {
            const t = (frame * 0.012 + i * 0.4) % 1;
            const path = [[atomPos[0][0], atomPos[0][1]], [atomPos[1][0], atomPos[1][1]],
              [atomPos[3][0], atomPos[3][1]], [atomPos[2][0], atomPos[2][1]], [atomPos[0][0], atomPos[0][1]]];
            const seg = Math.floor(t * 4);
            const segT = (t * 4) - seg;
            const from = path[Math.min(seg, 3)];
            const to = path[Math.min(seg + 1, 4)];
            const ex = lerp(from[0], to[0], segT) + Math.sin(frame * 0.08 + i) * 15;
            const ey = lerp(from[1], to[1], segT) + Math.cos(frame * 0.06 + i * 1.2) * 15;
            return <circle key={i} cx={ex} cy={ey} r={3.5} fill={T.eo_e} opacity={0.7} />;
          })}

          {/* 64-atom grid in stage 5 */}
          {stage === 5 && Array.from({ length: 64 }, (_, i) => {
            const row = Math.floor(i / 8);
            const col = i % 8;
            const isCd = (row + col) % 2 === 0;
            return <circle key={i} cx={52 + col * 39} cy={48 + row * 36} r={isCd ? 5.5 : 6.5}
              fill={isCd ? T.eo_valence : T.eo_hole} opacity={0.7} />;
          })}

          {/* Atoms (stages 0-4) */}
          {stage < 5 && atomPos.map(([ax, ay], i) => {
            const isCd = i % 2 === 0;
            const color = isCd ? T.eo_valence : T.eo_hole;
            return (
              <g key={i}>
                <circle cx={ax} cy={ay} r={28} fill={T.bg} />
                <circle cx={ax} cy={ay} r={28} fill={tint(color, "22")} stroke={color} strokeWidth={2} />
                <text x={ax} y={ay - 3} textAnchor="middle" fill={color} fontSize={13.5} fontWeight="500">
                  {isCd ? "Cd" : "Te"}
                </text>
                <text x={ax} y={ay + 13} textAnchor="middle" fill={T.muted} fontSize={11.5}>
                  {isCd ? "2e" : "6e"}
                </text>
                {stage < 2 && Array.from({ length: isCd ? 2 : 6 }, (_, ei) => {
                  const angle = (ei / (isCd ? 2 : 6)) * Math.PI * 2 + frame * 0.03;
                  return <circle key={ei} cx={ax + 40 * Math.cos(angle)} cy={ay + 40 * Math.sin(angle)}
                    r={4} fill={T.eo_e} />;
                })}
              </g>
            );
          })}

          <text x={190} y={24} textAnchor="middle" fill={T.muted} fontSize={13.5} fontWeight="500">
            {stages[stage].label}
          </text>
          {stage === 5 && <text x={190} y={334} textAnchor="middle" fill={T.eo_e} fontSize={12} fontWeight="500">
            2×2×2 supercell: 32 Cd + 32 Te = 64 atoms
          </text>}
        </svg>

        <div style={{ display: "flex", gap: 6, marginTop: 8, maxWidth: 420, marginLeft: "auto", marginRight: "auto" }}>
          {stages.map((s, i) => (
            <button key={i} onClick={() => setStage(i)} style={{
              flex: 1, padding: "6px 4px", fontSize: 12.5, borderRadius: 6,
              background: i === stage ? tint(T.eo_valence, "22") : T.surface,
              border: `1px solid ${i === stage ? T.eo_valence : T.border}`,
              color: i === stage ? T.eo_valence : T.muted, cursor: "pointer", fontWeight: i === stage ? 500 : 400
            }}>{i + 1}</button>
          ))}
        </div>
      </div>

      <div style={{ flex: "1 1 300px" }}>
        <div style={infoBox(T.eo_valence)}>
          <div style={{ fontSize: 14.5, fontWeight: 500, color: T.eo_valence, marginBottom: 6 }}>
            Stage {stage + 1}: {stages[stage].label}
          </div>
          <p style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, margin: 0 }}>{stages[stage].desc}</p>
        </div>

        {/* sp3 hybridization detail (always visible) */}
        <div style={sectionPanel}>
          <div style={labelUpper}>sp³ Hybridization in CdTe</div>
          <div style={monoStep}>
            <div><span style={{ color: T.eo_valence, fontWeight: 500 }}>Cd:</span> 5s² → promote → 5s¹5p¹ → hybridize → 4 × sp³ (half-filled)</div>
            <div><span style={{ color: T.eo_hole, fontWeight: 500 }}>Te:</span> 5s²5p⁴ → hybridize → 4 × sp³ (2 bonding + 2 lone pairs)</div>
            <div style={{ color: T.muted }}>Each sp³ = 25% s-character + 75% p-character</div>
            <div style={{ color: T.muted }}>Tetrahedral geometry: 109.5° between bonds</div>
            <div><span style={{ color: T.eo_e, fontWeight: 500 }}>Bond:</span> Cd(sp³) + Te(sp³) → σ bond, 2 electrons shared</div>
          </div>
        </div>

        {/* Electron counting */}
        <div style={sectionPanel}>
          <div style={labelUpper}>CdTe 64-atom supercell electrons</div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
            <div style={{ padding: "5px 10px", fontSize: 13, color: T.eo_valence, fontFamily: "monospace" }}>
              32 Cd × 2e = 64e
            </div>
            <span style={{ color: T.muted }}>+</span>
            <div style={{ padding: "5px 10px", fontSize: 13, color: T.eo_hole, fontFamily: "monospace" }}>
              32 Te × 6e = 192e
            </div>
            <span style={{ color: T.muted }}>=</span>
            <div style={{ padding: "5px 10px", fontSize: 13, color: T.eo_e, fontFamily: "monospace", fontWeight: 500 }}>
              NELECT = 256
            </div>
          </div>
          <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>
            With 128 bonds sharing two electrons each, all 256 bonding electrons fill the valence band completely.
            Zero electrons sit in the conduction band at 0 K. Every electron came from an atom — none from outside.
          </div>
        </div>

        {/* Zincblende structure info */}
        <div style={sectionPanel}>
          <div style={labelUpper}>Zincblende Structure</div>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "5px 14px", fontSize: 13 }}>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Space group</span><span style={{ color: T.ink }}>F-43m (#216)</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Lattice const.</span><span style={{ color: T.ink }}>a = 6.48 Å</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Bond length</span><span style={{ color: T.ink }}>d(Cd-Te) = 2.81 Å = a√3/4</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Coordination</span><span style={{ color: T.ink }}>4 (tetrahedral for both Cd and Te)</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Conventional cell</span><span style={{ color: T.ink }}>8 atoms (4 Cd + 4 Te)</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>2×2×2 supercell</span><span style={{ color: T.ink }}>64 atoms (32 Cd + 32 Te)</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Structure</span><span style={{ color: T.ink }}>Two interpenetrating FCC sublattices</span>
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── SECTION 3: 64-ATOM SUPERCELL ─────────────────────────────────────────
function SupercellSection() {
  return (
    <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
      <div style={{ flex: "0 0 340px" }}>
        {/* 64-atom supercell visualization */}
        <svg viewBox="0 0 380 375" style={{ display: "block", width: "100%", maxWidth: 460, margin: "0 auto" }}>
          <rect width={380} height={375} fill={T.bg} rx={10} />
          {/* Draw 64 atoms in an 8x8 grid with bonds */}
          {Array.from({ length: 64 }, (_, i) => {
            const row = Math.floor(i / 8);
            const col = i % 8;
            const isCd = (row + col) % 2 === 0;
            const x = 42 + col * 42;
            const y = 38 + row * 38;
            return (
              <g key={i}>
                {col < 7 && <line x1={x + 6} y1={y} x2={x + 36} y2={y} stroke={T.border} strokeWidth={0.7} opacity={0.35} />}
                {row < 7 && <line x1={x} y1={y + 6} x2={x} y2={y + 32} stroke={T.border} strokeWidth={0.7} opacity={0.35} />}
                <circle cx={x} cy={y} r={isCd ? 6.5 : 7.5}
                  fill={isCd ? tint(T.eo_valence, "cc") : tint(T.eo_hole, "cc")}
                  stroke={isCd ? T.eo_valence : T.eo_hole} strokeWidth={1} />
                {i < 8 && row === 0 && <text x={x} y={y - 14} textAnchor="middle" fill={T.muted} fontSize={11.5}>{col}</text>}
              </g>
            );
          })}
          {/* Legend */}
          <circle cx={142} cy={330} r={5} fill={T.eo_valence} />
          <text x={152} y={334} fill={T.eo_valence} fontSize={12}>Cd</text>
          <circle cx={206} cy={330} r={5} fill={T.eo_hole} />
          <text x={216} y={334} fill={T.eo_hole} fontSize={12}>Te</text>
          <text x={190} y={360} textAnchor="middle" fill={T.eo_e} fontSize={13} fontWeight="500">
            2×2×2 CdTe supercell — 64 atoms
          </text>
        </svg>
      </div>

      <div style={{ flex: "1 1 300px" }}>
        <div style={infoBox(T.eo_e)}>
          <div style={{ fontSize: 14.5, fontWeight: 500, color: T.eo_e, marginBottom: 6 }}>Why 64 atoms?</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
            A single unit cell (8 atoms) is too small for defect calculations — the defect would interact with its own periodic images.
            A 2×2×2 supercell gives enough separation (~13 Å between defect images) while keeping the computation feasible.
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Supercell construction</div>
          <div style={monoStep}>
            <div><span style={{ color: T.eo_valence, fontWeight: 500 }}>Primitive cell:</span> 2 atoms (1 Cd + 1 Te), FCC Bravais</div>
            <div><span style={{ color: T.eo_cond, fontWeight: 500 }}>Conventional cell:</span> 8 atoms (4 Cd + 4 Te), cubic a=6.48 Å</div>
            <div><span style={{ color: T.eo_e, fontWeight: 500 }}>2×2×2 supercell:</span> 64 atoms (32 Cd + 32 Te)</div>
            <div><span style={{ color: T.muted }}>Supercell vectors:</span> [12.96, 0, 0] [0, 12.96, 0] [0, 0, 12.96] Å</div>
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Periodic Boundary Conditions (PBC)</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, marginBottom: 10 }}>
            The 64-atom box is replicated infinitely in all 3 directions. An atom near the right edge "sees" atoms
            on the left edge as neighbors. This simulates an <b>infinite crystal</b> using a finite number of atoms.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "5px 14px", fontSize: 13 }}>
            <span style={{ color: T.eo_e, fontWeight: 500 }}>Total atoms</span><span>64 (32 Cd + 32 Te)</span>
            <span style={{ color: T.eo_e, fontWeight: 500 }}>Valence e⁻</span><span>32×2 + 32×6 = 256 (NELECT)</span>
            <span style={{ color: T.eo_e, fontWeight: 500 }}>Total e⁻ (all)</span><span>32×48 + 32×52 = 3200 (but PAW treats core implicitly)</span>
            <span style={{ color: T.eo_e, fontWeight: 500 }}>k-points</span><span>2×2×2 Gamma-centered (sufficient for 64-atom cell)</span>
            <span style={{ color: T.eo_e, fontWeight: 500 }}>ENCUT</span><span>~350 eV (plane-wave cutoff for CdTe)</span>
          </div>
        </div>


        <div style={infoBox(T.eo_gap)}>
          <div style={{ fontSize: 13.5, color: T.eo_gap, fontWeight: 500, marginBottom: 6 }}>Defect in supercell</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.75 }}>
            Removing one Cd atom leaves 63 atoms and 254 electrons, creating a V<sub>Cd</sub> vacancy.
            In this supercell that corresponds to 1/32 of Cd sites (3.125%), whereas in real CdTe the typical
            concentration is ~10¹⁴–10¹⁶ cm⁻³ (parts per million).
          </div>
        </div>
      </div>
    </div>
  );
}

// ── SECTION 4: ENERGY BANDS ────────────────────────────────────────────────
function BandSection() {
  const [temp, setTemp] = useState(0);
  const [light, setLight] = useState(false);
  const [frame, setFrame] = useState(0);
  const [act, setAct] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 40);
    return () => clearInterval(id);
  }, []);

  // Auto-advance acts every ~220 frames (~9 s) when playing
  useEffect(() => {
    if (!playing) return;
    if (frame > 0 && frame % 220 === 0) setAct(a => (a < 3 ? a + 1 : 0));
  }, [frame, playing]);

  const ACTS = [
    {
      id: 0, label: "Isolated atoms",
      desc: "Each isolated Cd and Te atom has sharp, discrete energy levels — like a quantum fingerprint. Cd's outer electrons sit in the 5s orbital; Te's in the 5p orbital. No interaction, no sharing."
    },
    {
      id: 1, label: "2-atom molecule",
      desc: "When Cd and Te bond, quantum mechanical interference splits every atomic level into two: a lower bonding state (electrons pulled between nuclei) and a higher antibonding state (electrons pushed out). 1 level → 2 levels."
    },
    {
      id: 2, label: "8-atom cluster",
      desc: "With 8 atoms, each original atomic level splits into 8 closely spaced levels. They are starting to form clusters — embryonic bands. The gap between them is still visible but narrowing."
    },
    {
      id: 3, label: "Crystal  (N → ∞)",
      desc: "In a real crystal (~10²³ atoms), the discrete levels merge into continuous energy bands. A forbidden gap of 1.44 eV opens. The lower band (VB) is fully filled with Te 5p electrons; the upper band (CB) is empty."
    },
  ];

  // ── Band formation SVG ────────────────────────────────────────────────────
  const W = 600, H = 350;
  const xL = 82, xR = 456;
  const bW = xR - xL;
  const yVB = 228;   // valence band center y
  const yCB = 98;    // conduction band center y

  const renderAct = () => {
    const els = [];
    const t = (frame % 220) / 220; // 0-1 within current act

    // ── Energy axis ──
    els.push(
      <line key="eax" x1={xL - 12} y1={18} x2={xL - 12} y2={H - 22}
        stroke={T.border} strokeWidth={1.5} />,
      <text key="elbl" x={22} y={H / 2} textAnchor="middle"
        fontSize={12} fill={T.muted} transform={`rotate(-90,22,${H / 2})`}>Energy (eV)</text>,
      <text key="hi" x={xL - 18} y={24} textAnchor="end" fontSize={11.5} fill={T.muted}>high</text>,
      <text key="lo" x={xL - 18} y={H - 20} textAnchor="end" fontSize={11.5} fill={T.muted}>low</text>,
    );

    // ── Act 0: isolated atoms ──────────────────────────────────────────────
    if (act === 0) {
      const orbitPulse = 1.0 + 0.08 * Math.sin(frame * 0.07);
      const atomY = H - 56;
      // Cd atom + 5s level
      const cdX = W * 0.28;
      els.push(
        <circle key="cd" cx={cdX} cy={atomY} r={26} fill={tint(T.eo_cond, "33")} stroke={T.eo_cond} strokeWidth={2} />,
        <text key="cdl" x={cdX} y={atomY - 2} textAnchor="middle" fontSize={14} fontWeight="500" fill={T.eo_cond}>Cd</text>,
        <text key="cds" x={cdX} y={atomY + 14} textAnchor="middle" fontSize={11.5} fill={T.muted}>5s²</text>,
        // orbital glow strictly outside atom circle
        ...Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2 + frame * 0.03;
          return <circle key={`co${i}`} cx={cdX + Math.cos(a) * 37 * orbitPulse} cy={atomY + Math.sin(a) * 34 * orbitPulse} r={2.5} fill={T.eo_cond} opacity={0.55} />;
        }),
        // energy level line
        <line key="cdlvl" x1={cdX - 48} y1={yCB} x2={cdX + 48} y2={yCB}
          stroke={T.eo_cond} strokeWidth={2.5} />,
        <text key="cdlvlt" x={cdX + 56} y={yCB + 4} fontSize={12.5} fill={T.eo_cond} fontWeight="500">Cd 5s</text>,
      );
      // Te atom + 5p level
      const teX = W * 0.66;
      els.push(
        <circle key="te" cx={teX} cy={atomY} r={28} fill={tint(T.eo_valence, "33")} stroke={T.eo_valence} strokeWidth={2} />,
        <text key="tel" x={teX} y={atomY - 2} textAnchor="middle" fontSize={14} fontWeight="500" fill={T.eo_valence}>Te</text>,
        <text key="tes" x={teX} y={atomY + 14} textAnchor="middle" fontSize={11.5} fill={T.muted}>5p⁴</text>,
        ...Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2 - frame * 0.03;
          return <circle key={`to${i}`} cx={teX + Math.cos(a) * 40 * orbitPulse} cy={atomY + Math.sin(a) * 36 * orbitPulse} r={2.5} fill={T.eo_valence} opacity={0.55} />;
        }),
        <line key="telvl" x1={teX - 48} y1={yVB} x2={teX + 48} y2={yVB}
          stroke={T.eo_valence} strokeWidth={2.5} />,
        <text key="telvlt" x={teX + 56} y={yVB + 4} fontSize={12.5} fill={T.eo_valence} fontWeight="500">Te 5p</text>,
      );
      // label: no interaction
      els.push(
        <text key="sep" x={W / 2} y={H / 2 - 4} textAnchor="middle" fontSize={12.5} fill={T.muted} fontStyle="italic">
          — — no interaction — —
        </text>
      );
    }

    // ── Act 1: diatomic molecule — level splitting ─────────────────────────
    if (act === 1) {
      const split = 16 + 18 * Math.min(t * 3, 1); // keep >=16px so labels never collide
      const bondPulse = 0.5 + 0.5 * Math.abs(Math.sin(frame * 0.06));
      // Atoms side by side
      els.push(
        <circle key="cd1" cx={W * 0.38} cy={H - 54} r={22} fill={tint(T.eo_cond, "33")} stroke={T.eo_cond} strokeWidth={2} />,
        <text key="cd1l" x={W * 0.38} y={H - 49} textAnchor="middle" fontSize={13.5} fontWeight="500" fill={T.eo_cond}>Cd</text>,
        <circle key="te1" cx={W * 0.58} cy={H - 54} r={24} fill={tint(T.eo_valence, "33")} stroke={T.eo_valence} strokeWidth={2} />,
        <text key="te1l" x={W * 0.58} y={H - 49} textAnchor="middle" fontSize={13.5} fontWeight="500" fill={T.eo_valence}>Te</text>,
        // bond
        <line key="bond" x1={W * 0.38 + 22} y1={H - 54} x2={W * 0.58 - 24} y2={H - 54}
          stroke={T.eo_e} strokeWidth={2.5} opacity={bondPulse} />,
        // animated bond electrons (strictly between atom edges)
        ...[0, 1].map(i => {
          const bx = W * 0.38 + 28 + ((frame * 1.1 + i * 31) % 62);
          return <circle key={`be${i}`} cx={bx} cy={H - 54} r={3} fill={T.eo_e} opacity={0.8} />;
        }),
      );
      // CB: split into bonding (lower) + antibonding (upper)
      els.push(
        <line key="cb_anti" x1={xL + 26} y1={yCB - split} x2={xR - 14} y2={yCB - split}
          stroke={T.eo_cond} strokeWidth={2} strokeDasharray="6,3" />,
        <text key="anti_lbl" x={xR - 6} y={yCB - split + 4} fontSize={11.5} fill={T.eo_cond}>σ* (antibonding)</text>,
        <line key="cb_bond" x1={xL + 26} y1={yCB + split * 0.55} x2={xR - 14} y2={yCB + split * 0.55}
          stroke={T.eo_cond} strokeWidth={2} />,
        <text key="bond_lbl" x={xR - 6} y={yCB + split * 0.55 + 4} fontSize={11.5} fill={T.eo_cond}>σ (bonding)</text>,
        // split arrows
        split > 4 && <path key="sarr1" d={`M ${xL + 12},${yCB - 4} L ${xL + 12},${yCB - split + 4}`}
          stroke={T.eo_cond} strokeWidth={1} markerEnd="url(#arrowSmall)" opacity={0.5} />,
        split > 4 && <path key="sarr2" d={`M ${xL + 12},${yCB + 4} L ${xL + 12},${yCB + split * 0.55 - 4}`}
          stroke={T.eo_cond} strokeWidth={1} opacity={0.5} />,
      );
      // VB: split into bonding (lower) + antibonding (upper)
      els.push(
        <line key="vb_anti" x1={xL + 26} y1={yVB - split * 0.8} x2={xR - 14} y2={yVB - split * 0.8}
          stroke={T.eo_valence} strokeWidth={2} strokeDasharray="6,3" />,
        <text key="vb_anti_lbl" x={xR - 6} y={yVB - split * 0.8 + 4} fontSize={11.5} fill={T.eo_valence}>π* (antibonding)</text>,
        <line key="vb_bond" x1={xL + 26} y1={yVB + split} x2={xR - 14} y2={yVB + split}
          stroke={T.eo_valence} strokeWidth={2} />,
        <text key="vb_bond_lbl" x={xR - 6} y={yVB + split + 4} fontSize={11.5} fill={T.eo_valence}>π (bonding)</text>,
        <text key="cnt" x={W / 2} y={H - 12} textAnchor="middle" fontSize={12} fill={T.muted}>
          1 level → 2 levels per orbital
        </text>,
      );
    }

    // ── Act 2: 8-atom cluster ──────────────────────────────────────────────
    if (act === 2) {
      const nAt = 8;
      const spread = 46;
      // Show 8 small atoms
      for (let i = 0; i < nAt; i++) {
        const ax = xL + 16 + (i / (nAt - 1)) * (bW - 32);
        const isCd = i % 2 === 0;
        els.push(
          <circle key={`at${i}`} cx={ax} cy={H - 46} r={16}
            fill={tint((isCd ? T.eo_cond : T.eo_valence), "33")}
            stroke={isCd ? T.eo_cond : T.eo_valence} strokeWidth={1.5} />,
          <text key={`atl${i}`} x={ax} y={H - 42} textAnchor="middle" fontSize={11.5} fontWeight="500"
            fill={isCd ? T.eo_cond : T.eo_valence}>{isCd ? "Cd" : "Te"}</text>,
        );
        if (i < nAt - 1) {
          const ax2 = xL + 16 + ((i + 1) / (nAt - 1)) * (bW - 32);
          els.push(
            <line key={`ab${i}`} x1={ax + 16} y1={H - 46} x2={ax2 - 16} y2={H - 46}
              stroke={T.eo_e} strokeWidth={1} opacity={0.5} />
          );
        }
      }
      // 8 levels per band region
      for (let i = 0; i < nAt; i++) {
        const offset = (i / (nAt - 1) - 0.5) * spread * 2;
        const wiggle = Math.sin(frame * 0.04 + i * 0.9) * 1.5;
        // CB levels
        els.push(
          <line key={`cbl${i}`} x1={xL + 10} y1={yCB + offset + wiggle} x2={xR - 10} y2={yCB + offset + wiggle}
            stroke={T.eo_cond} strokeWidth={1.5} opacity={0.65} />
        );
        // VB levels
        els.push(
          <line key={`vbl${i}`} x1={xL + 10} y1={yVB + offset + wiggle} x2={xR - 10} y2={yVB + offset + wiggle}
            stroke={T.eo_valence} strokeWidth={1.5} opacity={0.65} />
        );
      }
      els.push(
        <text key="cnt2" x={(xL + xR) / 2} y={(yCB + yVB) / 2 + 4} textAnchor="middle" fontSize={12.5} fill={T.eo_gap} fontWeight="500">
          Gap narrowing...
        </text>,
        <text key="lbl2" x={(xL + xR) / 2} y={H - 12} textAnchor="middle" fontSize={12} fill={T.muted}>
          1 level → 8 levels — quasi-bands forming
        </text>,
      );
    }

    // ── Act 3: full crystal / continuous bands ─────────────────────────────
    if (act === 3) {
      const bandH = 52;
      // VB filled band
      els.push(
        <rect key="vbr" x={xL} y={yVB - bandH / 2} width={bW} height={bandH}
          fill={T.eo_valence} opacity={0.18} rx={4} />,
        <line key="vbt" x1={xL} y1={yVB - bandH / 2} x2={xR} y2={yVB - bandH / 2}
          stroke={T.eo_valence} strokeWidth={2.5} />,
        <line key="vbb" x1={xL} y1={yVB + bandH / 2} x2={xR} y2={yVB + bandH / 2}
          stroke={T.eo_valence} strokeWidth={2.5} />,
        <text key="vblbl" x={(xL + xR) / 2} y={yVB + 2} textAnchor="middle" fontSize={13.5} fontWeight="500" fill={T.eo_valence}>Valence Band</text>,
        <text key="vbsub" x={(xL + xR) / 2} y={yVB + 18} textAnchor="middle" fontSize={11.5} fill={T.muted}>Te 5p — fully filled (256 e⁻)</text>,
      );
      // CB empty band
      els.push(
        <rect key="cbr" x={xL} y={yCB - bandH / 2} width={bW} height={bandH}
          fill={T.eo_cond} opacity={0.08} rx={4} />,
        <line key="cbt" x1={xL} y1={yCB - bandH / 2} x2={xR} y2={yCB - bandH / 2}
          stroke={T.eo_cond} strokeWidth={2.5} />,
        <line key="cbb" x1={xL} y1={yCB + bandH / 2} x2={xR} y2={yCB + bandH / 2}
          stroke={T.eo_cond} strokeWidth={2.5} />,
        <text key="cblbl" x={(xL + xR) / 2} y={yCB + 2} textAnchor="middle" fontSize={13.5} fontWeight="500" fill={T.eo_cond}>Conduction Band</text>,
        <text key="cbsub" x={(xL + xR) / 2} y={yCB + 18} textAnchor="middle" fontSize={11.5} fill={T.muted}>Cd 5s* — empty at 0 K</text>,
      );
      // Gap bracket + label
      const gapTop = yCB + bandH / 2;
      const gapBot = yVB - bandH / 2;
      els.push(
        <rect key="gapr" x={xL} y={gapTop} width={bW} height={gapBot - gapTop}
          fill={T.bg} opacity={0.7} />,
        <line key="gapl" x1={xR + 8} y1={gapTop} x2={xR + 8} y2={gapBot}
          stroke={T.eo_gap} strokeWidth={1.5} />,
        <line key="gaptt" x1={xR + 4} y1={gapTop} x2={xR + 12} y2={gapTop}
          stroke={T.eo_gap} strokeWidth={1.5} />,
        <line key="gapbt" x1={xR + 4} y1={gapBot} x2={xR + 12} y2={gapBot}
          stroke={T.eo_gap} strokeWidth={1.5} />,
        <text key="gaplbl" x={xR + 20} y={(gapTop + gapBot) / 2 - 14} fontSize={13} fontWeight="500" fill={T.eo_gap}>1.44 eV</text>,
        <text key="gaplbl2" x={xR + 20} y={(gapTop + gapBot) / 2 + 4} fontSize={11.5} fill={T.eo_gap}>band gap</text>,
        <text key="gapdirect" x={xR + 20} y={(gapTop + gapBot) / 2 + 20} fontSize={11.5} fill={T.muted}>direct at Γ</text>,
      );
      // Animated electrons drifting along the top edge of the VB (above the centred band labels)
      for (let i = 0; i < 10; i++) {
        const span = bW - 24;
        const ex = xL + 12 + ((i * (span / 10) + frame * 0.6) % span);
        const ey = yVB - 18 + Math.sin(frame * 0.06 + i * 0.8) * 2;
        els.push(
          <circle key={`ve${i}`} cx={ex} cy={ey} r={3} fill={T.eo_valence} opacity={0.7} />
        );
      }
      // Label: N atoms
      els.push(
        <text key="natoms" x={(xL + xR) / 2} y={H - 12} textAnchor="middle" fontSize={12} fill={T.muted}>
          ~10²³ atoms → continuous bands — 1.44 eV gap opens
        </text>
      );
    }

    return els;
  };

  const kT = [0, 0.026, 0.08][temp];
  const thermalExcited = temp === 0 ? 0 : temp === 1 ? 2 : 5;
  const lightExcited = light ? 4 : 0;
  const totalExcited = thermalExcited + lightExcited;
  const VBtop = 256, CBbot = 116, BW = 400;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* ── MOVIE: How bands form ─────────────────────────────────────── */}
      <div style={{ background: T.panel, borderRadius: 12, border: `1px solid ${T.border}`, overflow: "hidden" }}>
        {/* Act selector */}
        <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`, background: T.surface }}>
          {ACTS.map((a, i) => (
            <button key={a.id} onClick={() => { setAct(i); setPlaying(false); }} style={{
              flex: 1, padding: "9px 6px", border: "none", borderRight: `1px solid ${T.border}`,
              background: act === i ? tint(T.eo_cond, "15") : "transparent",
              borderBottom: act === i ? `2.5px solid ${T.eo_cond}` : "2.5px solid transparent",
              cursor: "pointer", fontFamily: "inherit"
            }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: act === i ? T.eo_cond : T.muted, marginBottom: 2 }}>
                Act {i + 1}
              </div>
              <div style={{ fontSize: 12.5, color: act === i ? T.ink : T.muted, lineHeight: 1.3 }}>{a.label}</div>
            </button>
          ))}
          <button onClick={() => setPlaying(p => !p)} style={{
            padding: "9px 14px", border: "none", background: "transparent",
            cursor: "pointer", fontSize: 16, color: T.muted
          }}>{playing ? "⏸" : "▶"}</button>
        </div>

        {/* Animation SVG */}
        <svg viewBox={`-17 0 ${W - 6} ${H}`} style={{ display: "block", background: T.bg, width: "100%", maxWidth: 720, margin: "0 auto" }}>
          <defs>
            <marker id="arrowSmall" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill={T.eo_cond} />
            </marker>
          </defs>
          {renderAct()}
        </svg>

        {/* Act description */}
        <div style={{ padding: "14px 18px", borderTop: `1px solid ${T.border}`, fontSize: 14.5, color: T.ink, lineHeight: 1.75, minHeight: 52 }}>
          <strong style={{ fontWeight: 500, color: T.eo_cond }}>Act {act + 1} — {ACTS[act].label}: </strong>
          {ACTS[act].desc}
        </div>

        {/* Progress dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: 8, padding: "8px 0", borderTop: `1px solid ${T.border}` }}>
          {ACTS.map((_, i) => (
            <div key={i} onClick={() => { setAct(i); setPlaying(false); }} style={{
              width: act === i ? 22 : 8, height: 8, borderRadius: 4,
              background: act === i ? T.eo_cond : T.dim,
              cursor: "pointer", transition: "all 0.3s"
            }} />
          ))}
        </div>
      </div>

      {/* ── Interactive band diagram (existing) ──────────────────────── */}
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <div style={{ flex: "0 0 340px" }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: T.muted, letterSpacing: 0.8, textTransform: "none", marginBottom: 8 }}>Interactive Band Diagram</div>
          <svg viewBox={`0 0 ${BW} 350`} style={{ display: "block", width: "100%", maxWidth: 480, margin: "0 auto" }}>
            <rect width={BW} height={350} fill={T.bg} rx={10} />
            <rect x={20} y={VBtop} width={BW - 72} height={68} rx={4} fill={tint(T.eo_valence, "22")} stroke={T.eo_valence} strokeWidth={1.5} />
            <text x={(BW - 32) / 2} y={VBtop + 22} textAnchor="middle" fill={T.eo_valence} fontSize={13.5} fontWeight="500">Valence Band</text>
            <text x={(BW - 32) / 2} y={VBtop + 41} textAnchor="middle" fill={T.muted} fontSize={11.5}>Te 5p character (bonding)</text>
            <rect x={20} y={24} width={BW - 72} height={62} rx={4} fill={tint(T.eo_cond, "11")} stroke={T.eo_cond} strokeWidth={1.5} />
            <text x={(BW - 32) / 2} y={48} textAnchor="middle" fill={T.eo_cond} fontSize={13.5} fontWeight="500">Conduction Band</text>
            <text x={(BW - 32) / 2} y={68} textAnchor="middle" fill={T.muted} fontSize={11.5}>Cd 5s* character (antibonding)</text>
            <rect x={20} y={CBbot} width={BW - 72} height={VBtop - CBbot} fill={T.bg} />
            <line x1={20} y1={(CBbot + VBtop) / 2} x2={BW - 52} y2={(CBbot + VBtop) / 2} stroke={T.border} strokeDasharray="4 4" />
            <text x={BW - 36} y={(CBbot + VBtop) / 2 + 4} fill={T.eo_gap} fontSize={12} fontWeight="500">Gap</text>
            <line x1={BW - 44} y1={CBbot + 2} x2={BW - 44} y2={VBtop - 2} stroke={T.eo_gap} strokeWidth={1.2} />
            <text x={(20 + BW - 52) / 2} y={(CBbot + VBtop) / 2 - 8} textAnchor="middle" fill={T.eo_gap} fontSize={12.5} fontWeight="500">1.44 eV (direct at Γ)</text>
            <path d={`M 114,${CBbot - 28} Q 184,${CBbot + 28} 254,${CBbot - 28}`} fill="none" stroke={T.eo_cond} strokeWidth={1.5} opacity={0.5} />
            <path d={`M 114,${VBtop} Q 184,${VBtop - 26} 254,${VBtop}`} fill="none" stroke={T.eo_valence} strokeWidth={1.5} opacity={0.5} />
            <text x={184} y={CBbot + 16} textAnchor="middle" fill={T.muted} fontSize={12}>Γ</text>
            {Array.from({ length: totalExcited }, (_, i) => {
              const isLight = i >= thermalExcited;
              const ex = 48 + i * 32;
              const eyStart = VBtop + 54;
              const bounce = Math.abs(Math.sin(frame * 0.04 + i));
              return (
                <g key={i}>
                  <line x1={ex} y1={VBtop} x2={ex} y2={184} stroke={isLight ? T.eo_photon : T.eo_hole} strokeWidth={1} strokeDasharray="3 3" opacity={0.3} />
                  <line x1={ex} y1={164} x2={ex} y2={86} stroke={isLight ? T.eo_photon : T.eo_hole} strokeWidth={1} strokeDasharray="3 3" opacity={0.3} />
                  <circle cx={ex} cy={eyStart} r={4} fill="none" stroke={T.eo_hole} strokeWidth={1.5} opacity={0.7} />
                  <circle cx={ex} cy={77 + bounce * 4} r={4} fill={T.eo_e} opacity={0.9} />
                </g>
              );
            })}
            {Array.from({ length: 10 }, (_, i) => 48 + i * 32)
              .filter(x => !Array.from({ length: totalExcited }, (_, j) => 48 + j * 32).some(hx => Math.abs(hx - x) < 10))
              .map(x => (
              <circle key={x} cx={x} cy={VBtop + 56} r={4} fill={T.eo_valence} opacity={0.6} />
            ))}
          </svg>
          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6, maxWidth: 420, marginLeft: "auto", marginRight: "auto" }}>
            <div style={{ fontSize: 12.5, color: T.muted, letterSpacing: 0.8, textTransform: "none", fontWeight: 500 }}>Temperature</div>
            <div style={{ display: "flex", gap: 6 }}>
              {["0 K", "300 K", "Hot"].map((t, i) => (
                <button key={i} onClick={() => setTemp(i)} style={{
                  flex: 1, padding: "7px 0", borderRadius: 6, fontSize: 12.5,
                  background: temp === i ? tint(T.eo_hole, "22") : T.surface,
                  border: `1px solid ${temp === i ? T.eo_hole : T.border}`,
                  color: temp === i ? T.eo_hole : T.muted, cursor: "pointer", fontWeight: temp === i ? 500 : 400
                }}>{t}</button>
              ))}
            </div>
            <button onClick={() => setLight(l => !l)} style={{
              padding: "8px 0", borderRadius: 6, fontSize: 13,
              background: light ? tint(T.eo_photon, "22") : T.surface,
              border: `1px solid ${light ? T.eo_photon : T.border}`,
              color: light ? T.eo_photon : T.muted, cursor: "pointer", fontWeight: light ? 500 : 400
            }}>{light ? "Light ON (hν > 1.44 eV)" : "Light OFF"}</button>
          </div>
        </div>

        <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={sectionPanel}>
            <div style={labelUpper}>Current state</div>
            <div style={{ fontSize: 20, fontWeight: 500, color: totalExcited > 0 ? T.eo_e : T.eo_valence, marginBottom: 6 }}>
              {totalExcited} free electron-hole pairs
            </div>
            <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>
              {temp === 0 && !light && "Perfect insulator at 0 K. All 256 electrons are locked inside the valence band."}
              {temp === 1 && !light && "Room temp: thermal energy kT (0.026 eV) is far below the 1.44 eV gap, so thermal excitation probability is near e⁻⁵⁵ — negligible intrinsic carriers."}
              {temp === 2 && !light && "High temp: intrinsic carrier concentration rises exponentially with T."}
              {light && "Photons with E > 1.44 eV excite electrons across the gap. CdTe absorbs 99% of sunlight in just ~2 μm."}
            </div>
          </div>

          <div style={sectionPanel}>
            <div style={labelUpper}>Why 1.44 eV is ideal for solar cells</div>
            <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, marginBottom: 10 }}>
              The Shockley-Queisser limit peaks at ~1.34 eV. CdTe at <b>1.44 eV</b> is nearly optimal — absorbs most solar photons, maintains good voltage. Record: <b>22.1%</b> (First Solar).
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "5px 14px", fontSize: 13 }}>
              {[
                ["Band gap", "1.44 eV (direct at Γ-point)"],
                ["Absorption", "~10⁵ cm⁻¹ (100× stronger than Si)"],
                ["Thickness needed", "~2 μm (vs ~200 μm for Si)"],
                ["Direct gap", "No phonon needed for absorption"],
                ["VB character", "Te 5p (bonding orbitals)"],
                ["CB character", "Cd 5s* (antibonding orbitals)"],
              ].map(([k, v]) => (
                <>
                  <span key={k} style={{ color: T.eo_cond, fontWeight: 500 }}>{k}</span>
                  <span key={v}>{v}</span>
                </>
              ))}
            </div>
          </div>

          <div style={sectionPanel}>
            <div style={labelUpper}>Where do free electrons come from?</div>
            {[
              { title: "From atom valence electrons", desc: "All 256 electrons came from Cd (2e each) and Te (6e each). The valence band acts as the main reservoir.", color: T.eo_valence },
              { title: "Thermal: kT kicks them up", desc: "At 300 K, thermal energy kT (0.026 eV) is far smaller than the 1.44 eV gap, giving probability ~ e⁻⁵⁵ and intrinsic carrier density ~ 10⁶ cm⁻³.", color: T.eo_hole },
              { title: "Light: photon energy > 1.44 eV", desc: "Solar photons (visible + near-IR) have enough energy. CdTe absorbs almost all of them in 2 μm.", color: T.eo_photon },
              { title: "Defect: V_Cd creates gap states", desc: "Vacancy creates levels inside the gap — much easier to thermally excite than crossing the full 1.44 eV.", color: T.eo_gap },
            ].map(({ title, desc, color }) => (
              <div key={title} style={{ borderLeft: `4px solid ${color}`, paddingLeft: 12, marginBottom: 10 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color, marginBottom: 3 }}>{fx(title)}</div>
                <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── SECTION 5: BOND NATURE ──────────────────────────────────────────────────
function BondNatureSection() {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 50);
    return () => clearInterval(id);
  }, []);

  const ionicity = 0.72; // Phillips ionicity
  const covalency = 1 - ionicity;
  return (
    <div>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <svg viewBox="37 52 306 196" style={{ display: "block", background: T.bg, borderRadius: 8, width: "100%", maxWidth: 460, margin: "0 auto" }}>
          {/* Cd atom (left) */}
          <circle cx={115} cy={150} r={32} fill={tint(T.eo_valence, "33")} stroke={T.eo_valence} strokeWidth={2} />
          <text x={115} y={155} textAnchor="middle" fill={T.eo_valence} fontSize={15} fontWeight="500">Cd</text>
          <text x={115} y={108} textAnchor="middle" fill={T.muted} fontSize={12}>+0.8e</text>

          {/* Te atom (right) — slightly larger due to gaining electrons */}
          <circle cx={265} cy={150} r={38} fill={tint(T.eo_hole, "33")} stroke={T.eo_hole} strokeWidth={2} />
          <text x={265} y={155} textAnchor="middle" fill={T.eo_hole} fontSize={15} fontWeight="500">Te</text>
          <text x={265} y={95} textAnchor="middle" fill={T.muted} fontSize={12}>-0.8e</text>

          {/* Bond line */}
          <line x1={147} y1={150} x2={227} y2={150} stroke={T.eo_valence} strokeWidth={2} />

          {/* Animated electrons flowing from Cd to Te */}
          {[0,1,2,3].map(i => {
            const progress = ((frame * 0.02 + i * 0.25) % 1);
            const ex = 147 + progress * 80;
            return <circle key={i} cx={ex} cy={150 + Math.sin(progress * Math.PI) * 9} r={3.5} fill={T.eo_e} opacity={0.4 + progress * 0.5} />;
          })}

          {/* Electron cloud around Te — denser, pulsing */}
          {Array.from({length: 20}, (_, i) => {
            const angle = (i / 20) * Math.PI * 2 + frame * 0.01;
            const r = 32 + 10 * Math.sin(frame * 0.03 + i);
            return <circle key={`te${i}`} cx={265 + Math.cos(angle) * r} cy={150 + Math.sin(angle) * r} r={2} fill={T.eo_e} opacity={0.3} />;
          })}

          {/* Electron cloud around Cd — sparser */}
          {Array.from({length: 8}, (_, i) => {
            const angle = (i / 8) * Math.PI * 2 - frame * 0.01;
            const r = 26 + 6 * Math.sin(frame * 0.03 + i);
            return <circle key={`cd${i}`} cx={115 + Math.cos(angle) * r} cy={150 + Math.sin(angle) * r} r={2} fill={T.eo_e} opacity={0.2} />;
          })}

          {/* Dipole arrow */}
          <text x={190} y={210} textAnchor="middle" fill={T.eo_gap} fontSize={13} fontWeight="500">{"δ+ → δ-"}</text>

          {/* Ionicity label */}
          <text x={190} y={70} textAnchor="middle" fill={T.ink} fontSize={14} fontWeight="500">Charge Transfer in CdTe Bond</text>
          <text x={190} y={240} textAnchor="middle" fill={T.muted} fontSize={12}>Electrons pulled toward Te (higher electronegativity)</text>
        </svg>
      </div>
      <div>
        <div style={infoBox(T.eo_valence)}>
          <div style={{ fontSize: 14.5, fontWeight: 500, color: T.eo_valence, marginBottom: 6 }}>CdTe Bond: Partially Ionic, Partially Covalent</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
            CdTe bonds are <b>not purely covalent</b> (like Si-Si) nor <b>purely ionic</b> (like NaCl).
            Te is more electronegative (2.10) than Cd (1.69), so it pulls electron density toward itself.
            The result: each bond has significant <b>charge transfer</b> from Cd to Te.
          </div>
        </div>

        {/* Ionicity bar */}
        <div style={sectionPanel}>
          <div style={labelUpper}>Phillips Ionicity Scale</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, color: T.eo_valence, fontWeight: 500 }}>Covalent</span>
            <div style={{ flex: 1, height: 20, background: T.bg, borderRadius: 4, overflow: "hidden", position: "relative", border: `1px solid ${T.border}` }}>
              <div style={{ position: "absolute", left: 0, top: 0, height: "100%", width: `${ionicity * 100}%`, background: `linear-gradient(90deg, ${tint(T.eo_valence, "44")}, ${tint(T.eo_hole, "66")})`, borderRadius: 4 }} />
              <div style={{ position: "absolute", left: `${ionicity * 100}%`, top: -2, width: 3, height: 24, background: T.eo_gap, borderRadius: 2 }} />
            </div>
            <span style={{ fontSize: 12.5, color: T.eo_hole, fontWeight: 500 }}>Ionic</span>
          </div>
          <div style={{ textAlign: "center", fontSize: 14, fontWeight: 500, color: T.eo_e }}>
            CdTe: f<sub>i</sub> = {ionicity.toFixed(2)} ({(ionicity * 100).toFixed(0)}% ionic)
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 10 }}>
            {[
              { name: "Si", fi: 0.0, color: T.eo_valence },
              { name: "GaAs", fi: 0.31, color: T.eo_cond },
              { name: "CdTe", fi: 0.72, color: T.eo_e },
            ].map(m => (
              <div key={m.name} style={{ textAlign: "center", padding: "8px 6px", borderRadius: 6, background: tint(m.color, "11"), border: `1px solid ${tint(m.color, "33")}` }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: m.color }}>{m.name}</div>
                <div style={{ fontSize: 12.5, color: T.muted }}>f<sub>i</sub> = {m.fi.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Charge transfer */}
        <div style={sectionPanel}>
          <div style={labelUpper}>Charge transfer in CdTe</div>
          <div style={monoStep}>
            <div><span style={{ color: T.eo_valence }}>Cd:</span> donates ~0.5-0.8 e⁻ to each bond</div>
            <div><span style={{ color: T.eo_hole }}>Te:</span> gains ~0.5-0.8 e⁻ per bond</div>
            <div><span style={{ color: T.muted }}>Bader charge:</span> Cd ~ +0.8e, Te ~ -0.8e</div>
            <div><span style={{ color: T.muted }}>Born effective charge Z*:</span> Cd = +2.35, Te = -2.35</div>
            <div style={{ color: T.muted }}>(Much larger than nominal +2/-2, due to dynamic charge)</div>
          </div>
        </div>
      </div>

      <div>
        {/* Bond properties */}
        <div style={sectionPanel}>
          <div style={labelUpper}>CdTe bond properties</div>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "5px 14px", fontSize: 13 }}>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Bond length</span><span>2.81 Å</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Bond type</span><span>sp³ σ (sigma) bond</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Coordination</span><span>4-fold tetrahedral</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Bond angle</span><span>109.47° (tetrahedral)</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Bonds per atom</span><span>4 (each Cd bonded to 4 Te, vice versa)</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Bonds in 64-atom cell</span><span>128 bonds × 2e = 256 bonding electrons</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Bond energy</span><span>~1.0 eV per bond</span>
            <span style={{ color: T.eo_valence, fontWeight: 500 }}>Dielectric constant</span><span>ε∞ = 7.1 (high-freq), ε₀ = 10.2 (static)</span>
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Why ionicity matters for defects</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
            High ionicity means <b>stronger Coulomb interactions</b> between charged defects and carriers.
            A V<sub>Cd</sub>⁻² vacancy has a large electrostatic potential that can trap carriers from far away.
            This is why CdTe defect physics is dominated by <b>charged defects</b> — their formation energies
            depend strongly on the Fermi level position, unlike in purely covalent semiconductors like Si.
          </div>
        </div>

        <div style={infoBox(T.eo_photon)}>
          <div style={{ fontSize: 13.5, color: T.eo_photon, fontWeight: 500, marginBottom: 6 }}>Comparison with other solar materials</div>
          <div style={{ display: "grid", gridTemplateColumns: "auto auto auto auto", gap: "5px 14px", fontSize: 12.5, fontFamily: "monospace" }}>
            <span style={{ fontWeight: 500, color: T.muted }}>Material</span><span style={{ fontWeight: 500, color: T.muted }}>Gap</span><span style={{ fontWeight: 500, color: T.muted }}>Type</span><span style={{ fontWeight: 500, color: T.muted }}>Ionicity</span>
            <span style={{ color: T.eo_valence }}>Si</span><span>1.12 eV</span><span>indirect</span><span>0.00</span>
            <span style={{ color: T.eo_cond }}>GaAs</span><span>1.42 eV</span><span>direct</span><span>0.31</span>
            <span style={{ color: T.eo_e, fontWeight: 500 }}>CdTe</span><span style={{ fontWeight: 500 }}>1.44 eV</span><span style={{ fontWeight: 500 }}>direct</span><span style={{ fontWeight: 500 }}>0.72</span>
            <span style={{ color: T.eo_hole }}>CdS</span><span>2.42 eV</span><span>direct</span><span>0.69</span>
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── SECTION 6: DEFECT STATES ────────────────────────────────────────────────
function DefectSection() {
  const [frame, setFrame] = useState(0);
  const [charge, setCharge] = useState(0); // 0=neutral, 1=-1, 2=-2
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 50);
    return () => clearInterval(id);
  }, []);

  const VBtop = 248, defY = [112, 144, 176, 208];
  const fillings = [
    [2, 2, 1, 0], // neutral V_Cd: D1 full, D2 full, D3 half, D4 empty
    [2, 2, 2, 0], // V_Cd^-1: D3 now full
    [2, 2, 2, 1], // V_Cd^-2: D4 gains 1
  ];
  const filling = fillings[charge];
  const chargeLabels = ["V_Cd⁰ (neutral)", "V_Cd⁻¹", "V_Cd⁻²"];

  return (
    <div>
    <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
      <div style={{ flex: "0 0 340px" }}>
        <svg viewBox="7 11 352 344" style={{ display: "block", width: "100%", maxWidth: 460, margin: "0 auto" }}>
          <rect width={380} height={355} fill={T.bg} rx={10} />
          <rect x={20} y={24} width={250} height={44} rx={4} fill={tint(T.eo_cond, "11")} stroke={T.eo_cond} strokeWidth={1.5} />
          <text x={145} y={51} textAnchor="middle" fill={T.eo_cond} fontSize={13.5} fontWeight="500">Conduction Band</text>
          <rect x={20} y={VBtop} width={250} height={58} rx={4} fill={tint(T.eo_valence, "22")} stroke={T.eo_valence} strokeWidth={1.5} />
          <text x={145} y={VBtop + 22} textAnchor="middle" fill={T.eo_valence} fontSize={13.5} fontWeight="500">Valence Band</text>
          <text x={145} y={VBtop + 42} textAnchor="middle" fill={T.muted} fontSize={11.5}>Te 5p bonding states</text>
          <text x={326} y={148} fill={T.eo_gap} fontSize={13} fontWeight="500" textAnchor="middle">Gap</text>
          <text x={326} y={168} fill={T.muted} fontSize={12} textAnchor="middle">1.44 eV</text>

          {/* Defect levels D1-D4 */}
          {defY.map((y, i) => {
            const f = filling[i];
            return (
              <g key={i}>
                <line x1={55} y1={y} x2={235} y2={y}
                  stroke={T.eo_gap} strokeWidth={2} opacity={0.6} />
                <text x={40} y={y + 4} textAnchor="middle" fill={T.muted} fontSize={12}>
                  D{i + 1}
                </text>
                {f >= 1 && (
                  <circle cx={128} cy={y - 8} r={5.5} fill={T.eo_e}>
                    <animate attributeName="cy" values={`${y - 8};${y - 10};${y - 8}`}
                      dur="2s" repeatCount="indefinite" />
                  </circle>
                )}
                {f >= 2 && (
                  <circle cx={162} cy={y - 8} r={5.5} fill={T.eo_e}>
                    <animate attributeName="cy" values={`${y - 8};${y - 10};${y - 8}`}
                      dur="2.3s" repeatCount="indefinite" />
                  </circle>
                )}
                {f === 1 && (
                  <circle cx={162} cy={y - 8} r={5.5}
                    fill="none" stroke={T.eo_hole} strokeWidth={1.5} />
                )}
                {f === 0 && (
                  <>
                    <circle cx={128} cy={y - 8} r={5.5}
                      fill="none" stroke={T.muted} strokeWidth={1} opacity={0.4} />
                    <circle cx={162} cy={y - 8} r={5.5}
                      fill="none" stroke={T.muted} strokeWidth={1} opacity={0.4} />
                  </>
                )}
              </g>
            );
          })}

          {/* Vacancy site label */}
          <rect x={20} y={316} width={250} height={28} rx={5}
            fill={tint(T.eo_gap, "11")} stroke={T.eo_gap} strokeWidth={1} strokeDasharray="4 3" />
          <text x={145} y={335} textAnchor="middle" fill={T.eo_gap} fontSize={12.5} fontWeight="500">
            V<tspan baselineShift="sub" fontSize="0.72em">Cd</tspan>{charge === 0 ? "⁰ (neutral)" : charge === 1 ? "⁻¹" : "⁻²"}
          </text>
        </svg>
        {/* Charge state selector */}
        <div style={{ display: "flex", gap: 6, marginTop: 8, maxWidth: 420, marginLeft: "auto", marginRight: "auto" }}>
          {chargeLabels.map((cl, i) => (
            <button key={i} onClick={() => setCharge(i)} style={{
              flex: 1, padding: "6px 6px", fontSize: 12.5, borderRadius: 6,
              background: i === charge ? tint(T.eo_gap, "22") : T.surface,
              border: `1px solid ${i === charge ? T.eo_gap : T.border}`,
              color: i === charge ? T.eo_gap : T.muted, cursor: "pointer", fontWeight: i === charge ? 500 : 400
            }}>{fx(cl)}</button>
          ))}
        </div>
      </div>

      <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={infoBox(T.eo_gap)}>
          <div style={{ fontSize: 16, fontWeight: 500, color: T.eo_gap, marginBottom: 6 }}>
            V<sub>Cd</sub>: Cadmium Vacancy in CdTe
          </div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
            When a Cd atom is missing from the 64-atom supercell, 4 neighboring Te atoms
            have broken bonds pointing into empty space. These <b>dangling bonds</b> create
            electronic states inside the 1.44 eV band gap. In a {fx(chargeLabels[charge])} state,
            {charge === 0 && " 5 electrons occupy the 4 dangling bond states (D1 full, D2 full, D3 half-filled)."}
            {charge === 1 && " 6 electrons fill D1-D3 completely. The extra electron came from the Fermi sea."}
            {charge === 2 && " 7 electrons now occupy D1-D4. Two extra electrons were captured from the crystal."}
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Why dangling bonds?</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, marginBottom: 10 }}>
            Cd normally bonds to 4 Te atoms via sp³ orbitals. When a Cd atom is removed, each Te neighbor
            has one sp³ orbital pointing into empty space. These 4 dangling bonds
            hybridize into 4 defect levels (D1–D4) inside the gap.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 8 }}>
            {[
              { label: "Normal Te-Cd bond", state: "Te(sp³) — Cd(sp³)", color: T.eo_valence },
              { label: "Dangling bond (V_Cd)", state: "Te(sp³) — [vacancy]", color: T.eo_gap },
            ].map(({ label, state, color }) => (
              <div key={label} style={{ padding: "8px 10px", borderRadius: 6, background: tint(color, "11"), border: `1px solid ${tint(color, "33")}` }}>
                <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 3 }}>{fx(label)}</div>
                <div style={{ fontSize: 13, color, fontFamily: "monospace" }}>{state}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Charge states & transition levels</div>
          <div style={monoStep}>
            <div><span style={{ color: T.eo_gap }}>V<sub>Cd</sub>⁰:</span> neutral, 5 electrons in gap states, acceptor</div>
            <div><span style={{ color: T.eo_gap }}>V<sub>Cd</sub>⁻¹:</span> captured 1 e⁻, transition level ε(0/−1) ~ VBM + 0.2 eV</div>
            <div><span style={{ color: T.eo_gap }}>V<sub>Cd</sub>⁻²:</span> captured 2 e⁻, transition level ε(−1/−2) ~ VBM + 0.4 eV</div>
            <div style={{ color: T.muted }}>Both levels are shallow → V<sub>Cd</sub> is an efficient p-type dopant</div>
            <div style={{ color: T.muted }}>In 64-atom cell: 63 atoms, 254 valence electrons (lost 2 from Cd)</div>
          </div>
        </div>

        <div style={infoBox(T.eo_photon)}>
          <div style={{ fontSize: 13.5, color: T.eo_photon, fontWeight: 500, marginBottom: 6 }}>Why defect states kill solar cells</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.75 }}>
            Defect levels act as <b>stepping stones</b> — electrons recombine in two small jumps
            (conduction band to trap to valence band) instead of one big jump across 1.44 eV. Energy goes to heat, not light.
            This is SRH recombination — the dominant loss mechanism in CdTe solar cells.
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── SECTION 7: DEFECT CONFIGURATIONS — CdTe ─────────────────────────────
function DefectConfigSection() {
  const [selDefect, setSelDefect] = useState(0);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 50);
    return () => clearInterval(id);
  }, []);

  const defectTypes = [
    {
      id: "vacancy", label: "V_Cd (Cd vacancy)", icon: "V", color: T.eo_gap,
      desc: "A Cd atom is missing from the lattice. The 4 neighboring Te atoms each have one broken sp³ bond → 4 dangling bonds create D1-D4 levels in the gap. Most common native defect in CdTe.",
      electronEffect: "Removes 2 valence electrons (Cd's contribution). 4 Te dangling bonds create acceptor states in the gap. V_Cd is a shallow acceptor — the primary source of p-type conductivity in CdTe.",
      bandNote: "Acceptor levels near VBM: ε(0/−1) ~ VBM+0.2 eV, ε(−1/−2) ~ VBM+0.4 eV. Shallow → efficient p-type dopant."
    },
    {
      id: "interstitial", label: "Cd_i (Cd interstitial)", icon: "i", color: T.eo_cond,
      desc: "An extra Cd atom squeezed between lattice sites. Brings 2 extra valence electrons that don't belong to the bonding network. Forms in Cd-rich growth conditions.",
      electronEffect: "The extra Cd donates 2 electrons to shallow donor levels just below the conduction band. These easily thermalize to the CB → n-type conductivity. Compensates p-type V_Cd.",
      bandNote: "Shallow donor: ε(+2/+1) ~ CBM−0.1 eV. Easily ionized at room temperature."
    },
    {
      id: "antisite_cd", label: "Cd_Te (Cd on Te site)", icon: "AS", color: T.eo_photon,
      desc: "A Cd atom sits on a Te site. Cd has only 2 valence electrons but the Te site expects 6 for bonding. Creates a deep level — the most harmful recombination center in CdTe.",
      electronEffect: "4 missing electrons create deep levels in mid-gap. Acts as a powerful electron trap and non-radiative recombination center. This is the 'killer defect' for CdTe solar cells.",
      bandNote: "Deep mid-gap level: ε(+2/0) ~ VBM+0.7 eV. Deep traps act as strong SRH recombination centers."
    },
    {
      id: "antisite_te", label: "Te_Cd (Te on Cd site)", icon: "TA", color: T.eo_e,
      desc: "A Te atom sits on a Cd site. Te has 6 valence electrons but the Cd site expects only 2 for bonding. 4 extra electrons create donor levels.",
      electronEffect: "4 excess electrons fill deep donor states. Can act as a compensating donor that partially neutralizes p-type V_Cd defects, reducing net carrier concentration.",
      bandNote: "Deep donor: ε(0/+1) ~ CBM−0.5 eV. Compensates V_Cd acceptors."
    },
  ];

  const dt = defectTypes[selDefect];
  const sp = 64, ox = 46, oy = 80;
  const gridAtoms = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      gridAtoms.push({ r, c, x: ox + c * sp, y: oy + r * sp, type: (r + c) % 2 === 0 ? "Cd" : "Te" });
    }
  }
  const vacIdx = gridAtoms.findIndex(a => a.r === 1 && a.c === 1);
  const interX = ox + 1.5 * sp, interY = oy + 1.5 * sp;
  const antiIdx = gridAtoms.findIndex(a => a.r === (selDefect === 3 ? 2 : 1) && a.c === 2);
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.08);

  return (
    <div>
    <div style={{ display: "flex", gap: 20, flexDirection: "column" }}>
      <div style={{ flex: "0 0 340px" }}>
        <svg viewBox="0 0 420 350" style={{ display: "block", width: "100%", maxWidth: 520, margin: "0 auto" }}>
          <rect width={420} height={350} fill={T.bg} rx={10} />

          {/* Bond lines */}
          {gridAtoms.map((a, i) => {
            if (selDefect === 0 && i === vacIdx) return null;
            return gridAtoms.filter((b, j) => {
              if (j <= i) return false;
              if (selDefect === 0 && j === vacIdx) return false;
              return (Math.abs(a.r - b.r) + Math.abs(a.c - b.c)) === 1;
            }).map((b, bi) => (
              <line key={`${i}-${bi}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke={T.border} strokeWidth={1.2} opacity={0.5} />
            ));
          })}

          {/* Atoms */}
          {gridAtoms.map((a, i) => {
            const isVacancy = selDefect === 0 && i === vacIdx;
            const isAntisite = (selDefect === 2 || selDefect === 3) && i === antiIdx;
            const isNeighborOfVac = selDefect === 0 && (
              (Math.abs(a.r - gridAtoms[vacIdx].r) + Math.abs(a.c - gridAtoms[vacIdx].c)) === 1
            );
            if (isVacancy) {
              return (
                <g key={i}>
                  <circle cx={a.x} cy={a.y} r={19} fill="none"
                    stroke={T.eo_gap} strokeWidth={2} strokeDasharray="4 3" opacity={0.7} />
                  <text x={a.x} y={a.y + 4} textAnchor="middle" fill={T.eo_gap} fontSize={12.5} fontWeight="500">V</text>
                </g>
              );
            }
            const atomColor = a.type === "Cd" ? T.eo_cond : T.eo_valence;
            const displayType = isAntisite ? (selDefect === 2 ? "Cd" : "Te") : a.type;
            const displayColor = isAntisite ? (selDefect === 2 ? T.eo_cond : T.eo_hole) : atomColor;
            return (
              <g key={i}>
                {isNeighborOfVac && (
                  <circle cx={a.x} cy={a.y} r={24} fill={tint(T.eo_gap, "22")} stroke={T.eo_gap} strokeWidth={1} opacity={pulse} />
                )}
                {isAntisite && (
                  <circle cx={a.x} cy={a.y} r={24} fill="none"
                    stroke={T.eo_photon} strokeWidth={2} strokeDasharray="3 2" opacity={0.8} />
                )}
                <circle cx={a.x} cy={a.y} r={17} fill={tint(displayColor, "33")} stroke={displayColor} strokeWidth={1.5} />
                <text x={a.x} y={a.y + 4} textAnchor="middle" fill={displayColor} fontSize={12} fontWeight="500">
                  {displayType}
                </text>
              </g>
            );
          })}

          {/* Interstitial extra atom */}
          {selDefect === 1 && (
            <g>
              <circle cx={interX} cy={interY} r={22} fill={tint(T.eo_cond, "22")} stroke={T.eo_cond}
                strokeWidth={2} opacity={0.3 + 0.7 * pulse} />
              <circle cx={interX} cy={interY} r={18} fill={tint(T.eo_cond, "44")} stroke={T.eo_cond} strokeWidth={2} />
              <text x={interX} y={interY + 4} textAnchor="middle" fill={T.eo_cond} fontSize={11.5} fontWeight="500">Cd<tspan baselineShift="sub" fontSize="0.72em">i</tspan></text>
            </g>
          )}

          {/* Antisite label */}
          {(selDefect === 2 || selDefect === 3) && (
            <g>
              <rect x={gridAtoms[antiIdx].x - 37} y={gridAtoms[antiIdx].y - 38} width={74} height={14} fill={T.bg} />
              <text x={gridAtoms[antiIdx].x} y={gridAtoms[antiIdx].y - 27} textAnchor="middle"
                fill={selDefect === 2 ? T.eo_photon : T.eo_e} fontSize={11.5} fontWeight="500">wrong site!</text>
            </g>
          )}

          {/* Mini band diagram sidebar */}
          <rect x={286} y={24} width={116} height={304} rx={6} fill={T.panel} stroke={T.border} strokeWidth={1} />
          <rect x={296} y={36} width={96} height={28} rx={4}
            fill={tint(T.eo_cond, "11")} stroke={T.eo_cond} strokeWidth={1} />
          <text x={344} y={55} textAnchor="middle" fill={T.eo_cond} fontSize={12.5} fontWeight="500">CB</text>
          <rect x={296} y={262} width={96} height={28} rx={4}
            fill={tint(T.eo_valence, "22")} stroke={T.eo_valence} strokeWidth={1} />
          <text x={344} y={281} textAnchor="middle" fill={T.eo_valence} fontSize={12.5} fontWeight="500">VB</text>

          {/* Defect levels in mini diagram */}
          {selDefect === 0 && [142, 160, 178, 196].map((dy, i) => (
            <line key={i} x1={306} y1={dy} x2={382} y2={dy}
              stroke={T.eo_gap} strokeWidth={1.5} opacity={0.6} />
          ))}
          {selDefect === 1 && (
            <line x1={306} y1={84} x2={382} y2={84}
              stroke={T.eo_cond} strokeWidth={2} />
          )}
          {selDefect === 2 && (
            <line x1={306} y1={162} x2={382} y2={162}
              stroke={T.eo_photon} strokeWidth={2} />
          )}
          {selDefect === 3 && (
            <line x1={306} y1={118} x2={382} y2={118}
              stroke={T.eo_e} strokeWidth={2} />
          )}

          {/* Animated electron */}
          {(() => {
            const p = ((frame * 0.012) % 1);
            const ey = selDefect === 0
              ? (p < 0.5 ? lerp(262, 168, p / 0.5) : 168)
              : selDefect === 1
              ? (p < 0.5 ? lerp(262, 84, p / 0.5) : 84)
              : selDefect === 3
              ? (p < 0.5 ? lerp(262, 118, p / 0.5) : 118)
              : (p < 0.5 ? lerp(262, 162, p / 0.5) : 162);
            return <circle cx={344} cy={ey} r={4.5} fill={T.eo_e} opacity={0.9} />;
          })()}

          <text x={344} y={314} textAnchor="middle" fill={T.muted} fontSize={12}>e⁻ path</text>
        </svg>

        {/* Defect type selector */}
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          {defectTypes.map((d, i) => (
            <button key={i} onClick={() => setSelDefect(i)} style={{
              flex: 1, padding: "8px 6px", fontSize: 12.5, borderRadius: 7,
              background: selDefect === i ? tint(d.color, "22") : T.surface,
              border: `1px solid ${selDefect === i ? d.color : T.border}`,
              color: selDefect === i ? d.color : T.muted,
              cursor: "pointer", fontWeight: selDefect === i ? 500 : 400,
              fontFamily: "inherit"
            }}>{fx(d.label)}</button>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ padding: 14 }}>
          <div style={{ fontSize: 18, fontWeight: 500, color: dt.color, marginBottom: 8 }}>
            {fx(dt.label)}
          </div>
          <p style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, margin: 0 }}>
            {fx(dt.desc)}
          </p>
        </div>

        <div style={{ background: T.surface, borderRadius: 10, padding: 16, border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: T.muted, marginBottom: 10, letterSpacing: 0.8, textTransform: "none" }}>
            Where do the electrons go?
          </div>
          <p style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, margin: "0 0 10px" }}>
            {fx(dt.electronEffect)}
          </p>
          <div style={{ padding: "10px 12px", borderRadius: 8, background: tint(dt.color, "11"), border: `1px solid ${tint(dt.color, "33")}` }}>
            <div style={{ fontSize: 13, color: dt.color, fontWeight: 500, marginBottom: 4 }}>Band diagram:</div>
            <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>{fx(dt.bandNote)}</div>
          </div>
        </div>

        <div style={{ background: T.bg, borderRadius: 10, padding: 16, border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: T.muted, marginBottom: 10, letterSpacing: 0.8, textTransform: "none" }}>
            Defect type comparison
          </div>
          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              {["Type", "Extra atoms", "Missing atoms", "Effect"].map(h => (
                <th key={h} style={{ fontSize: 12.5, color: T.muted, textAlign: "left", padding: "6px 8px", borderBottom: `1px solid ${T.border}` }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {[
                { type: "V_Cd", extra: "0", missing: "1 (Cd)", effect: "Shallow acceptor, p-type", color: T.eo_gap },
                { type: "Cd_i", extra: "1 (Cd)", missing: "0", effect: "Shallow donor, n-type", color: T.eo_cond },
                { type: "Cd_Te", extra: "0", missing: "0", effect: "Deep mid-gap, SRH killer", color: T.eo_photon },
                { type: "Te_Cd", extra: "0", missing: "0", effect: "Deep donor, compensating", color: T.eo_e },
              ].map(({ type, extra, missing, effect, color }) => (
                <tr key={type}>
                  <td style={{ padding: "6px 8px", color, fontWeight: 500, fontSize: 13 }}>{fx(type)}</td>
                  <td style={{ padding: "6px 8px", color: T.muted, fontSize: 12.5 }}>{extra}</td>
                  <td style={{ padding: "6px 8px", color: T.muted, fontSize: 12.5 }}>{missing}</td>
                  <td style={{ padding: "6px 8px", color: T.muted, fontSize: 12.5 }}>{effect}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── SECTION 8: DEFECT ELECTRONS — How defects create electrons & holes ────
function DefectElectronsSection() {
  const [defect, setDefect] = useState(0); // 0=perfect, 1=V_Cd, 2=Cd_i, 3=Cd_Te
  const [nelDelta, setNelDelta] = useState(0); // NELECT offset from neutral
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 50);
    return () => clearInterval(id);
  }, []);

  const defs = [
    { label: "Perfect Crystal", short: "Perfect", color: T.eo_valence,
      atoms: 64, nelBase: 256, change: 0,
      vbFill: 256, defectE: 0, freeH: 0, freeE: 0,
      defectLevels: [],
      desc: "All 64 atoms on their lattice sites. 32 Cd each donate 2e, 32 Te each contribute 6e = 256 valence electrons. VB completely full, CB completely empty. No free carriers — perfect semiconductor at 0 K.",
      gridNote: "32 Cd (green) + 32 Te (orange) = 64 atoms",
      bandNote: "VB full (256 e⁻) | gap 1.44 eV | CB empty"
    },
    { label: "V_Cd (vacancy)", short: "V_Cd", color: T.eo_gap,
      atoms: 63, nelBase: 254, change: -2,
      vbFill: 249, defectE: 5, freeH: 2, freeE: 0,
      defectLevels: [
        { y: 150, label: "D1", fill: 2, color: T.eo_gap },
        { y: 174, label: "D2", fill: 2, color: T.eo_gap },
        { y: 198, label: "D3", fill: 1, color: T.eo_gap },
        { y: 222, label: "D4", fill: 0, color: T.eo_gap },
      ],
      desc: "Removing one Cd atom takes away 2 valence electrons. The 4 neighboring Te atoms each have a broken sp³ bond — these 'dangling bonds' create 4 new energy levels (D1–D4) inside the band gap.",
      gridNote: "63 atoms — one Cd missing, 4 Te neighbors have dangling bonds",
      bandNote: "NELECT = 254 | 2 holes created | p-type! Shallow acceptor."
    },
    { label: "Cd_i (interstitial)", short: "Cd_i", color: T.eo_cond,
      atoms: 65, nelBase: 258, change: +2,
      vbFill: 256, defectE: 2, freeH: 0, freeE: 2,
      defectLevels: [
        { y: 120, label: "donor", fill: 2, color: T.eo_cond },
      ],
      desc: "Squeezing an extra Cd atom into the lattice adds 2 extra valence electrons. These cannot fit in the already full valence band, so they sit in a shallow donor level just below the conduction band and easily thermalize to n-type.",
      gridNote: "65 atoms — 1 extra Cd squeezed between sites",
      bandNote: "NELECT = 258 | 2 extra e⁻ | n-type! Shallow donor."
    },
    { label: "Cd_Te (antisite)", short: "Cd_Te", color: T.eo_photon,
      atoms: 64, nelBase: 252, change: -4,
      vbFill: 248, defectE: 4, freeH: 4, freeE: 0,
      defectLevels: [
        { y: 158, label: "deep", fill: 2, color: T.eo_photon },
        { y: 194, label: "deep", fill: 2, color: T.eo_photon },
      ],
      desc: "A Cd atom sits on a Te site. The Te site expected 6 valence electrons but Cd only brings 2 → 4 electrons missing. Deep levels appear at mid-gap (VBM + 0.7 eV). These are the 'killer defects' — the most effective recombination centers in CdTe.",
      gridNote: "64 atoms — but Cd on a Te site (wrong atom, wrong electron count)",
      bandNote: "NELECT = 252 | 4 missing e⁻ | Deep mid-gap trap → SRH killer!"
    },
  ];

  const d = defs[defect];
  const baseNel = d.nelBase;
  const nel = baseNel + nelDelta;
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.08);

  // ── 8×8 grid atoms ──
  const gridSp = 44, gridOx = 40, gridOy = 30;
  const gridAtoms = [];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      gridAtoms.push({ r, c, x: gridOx + c * gridSp, y: gridOy + r * gridSp, isCd: (r + c) % 2 === 0 });

  const vacIdx = 27; // row=3, col=3, a Cd site
  const antiIdx = 28; // row=3, col=4, a Te site
  const interX = gridOx + 3.5 * gridSp, interY = gridOy + 3.5 * gridSp;

  // Neighbors of vacancy (Manhattan distance = 1)
  const vacAtom = gridAtoms[vacIdx];
  const isVacNeighbor = (a) => Math.abs(a.r - vacAtom.r) + Math.abs(a.c - vacAtom.c) === 1;

  // ── Band diagram dimensions ──
  const bW = 280, bH = 340;
  const cbY = 44, cbH = 36;
  const vbY = 264, vbH = 36;

  // Extra electrons/holes from NELECT slider
  const extraE = nelDelta > 0 ? nelDelta : 0;
  const extraH = nelDelta < 0 ? -nelDelta : 0;
  const totalFreeE = d.freeE + extraE;
  const totalFreeH = d.freeH + extraH;

  return (
    <div>
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center", alignItems: "flex-start" }}>
      {/* ═══ Left: 64-atom supercell grid ═══ */}
      <div style={{ flex: "0 1 440px", maxWidth: "100%" }}>
        <svg viewBox="20 10 348 390" style={{ display: "block", borderRadius: 10, border: `1px solid ${T.border}`, width: "100%", maxWidth: 440, margin: "0 auto" }}>
          <rect width={390} height={400} fill={T.bg} rx={10} />

          {/* Bond lines */}
          {gridAtoms.map((a, i) => {
            if (defect === 1 && i === vacIdx) return null;
            const bonds = [];
            if (a.c < 7) {
              const ri = i + 1;
              if (!(defect === 1 && ri === vacIdx))
                bonds.push(<line key={`h${i}`} x1={a.x} y1={a.y} x2={gridAtoms[ri].x} y2={gridAtoms[ri].y} stroke={T.dim} strokeWidth={0.7} opacity={0.35} />);
            }
            if (a.r < 7) {
              const bi = i + 8;
              if (!(defect === 1 && bi === vacIdx))
                bonds.push(<line key={`v${i}`} x1={a.x} y1={a.y} x2={gridAtoms[bi].x} y2={gridAtoms[bi].y} stroke={T.dim} strokeWidth={0.7} opacity={0.35} />);
            }
            return bonds;
          })}

          {/* Atoms */}
          {gridAtoms.map((a, i) => {
            const isVac = defect === 1 && i === vacIdx;
            const isAnti = defect === 3 && i === antiIdx;
            const isNbr = defect === 1 && isVacNeighbor(a);

            if (isVac) {
              return (
                <g key={i}>
                  <circle cx={a.x} cy={a.y} r={15} fill="none" stroke={T.eo_gap} strokeWidth={1.8} strokeDasharray="3 2" opacity={0.7 + 0.3 * pulse} />
                  <text x={a.x} y={a.y + 4} textAnchor="middle" fill={T.eo_gap} fontSize={12} fontWeight="500">V</text>
                </g>
              );
            }

            let col = a.isCd ? T.eo_valence : T.eo_hole;
            let sym = a.isCd ? "Cd" : "Te";

            if (isAnti) { col = T.eo_valence; sym = "Cd"; }

            return (
              <g key={i}>
                {isNbr && <circle cx={a.x} cy={a.y} r={18} fill={tint(T.eo_gap, "22")} stroke={T.eo_gap} strokeWidth={1} opacity={pulse} />}
                {isAnti && <circle cx={a.x} cy={a.y} r={18} fill="none" stroke={T.eo_photon} strokeWidth={1.8} strokeDasharray="3 2" opacity={0.8} />}
                <circle cx={a.x} cy={a.y} r={a.r >= 2 && a.r <= 4 && a.c >= 2 && a.c <= 5 ? 14 : 7.5}
                  fill={tint(col, "33")} stroke={col} strokeWidth={1.2} />
                {a.r >= 2 && a.r <= 4 && a.c >= 2 && a.c <= 5 && (
                  <text x={a.x} y={a.y + 4} textAnchor="middle" fill={col} fontSize={11.5} fontWeight="500">{sym}</text>
                )}
              </g>
            );
          })}

          {/* Interstitial extra atom */}
          {defect === 2 && (
            <g>
              <circle cx={interX} cy={interY} r={15} fill={tint(T.eo_cond, "22")} stroke={T.eo_cond} strokeWidth={2} opacity={0.3 + 0.7 * pulse} />
              <circle cx={interX} cy={interY} r={12.5} fill={tint(T.eo_cond, "44")} stroke={T.eo_cond} strokeWidth={1.5} />
              <text x={interX} y={interY + 4} textAnchor="middle" fill={T.eo_cond} fontSize={11.5} fontWeight="500">Cd<tspan baselineShift="sub" fontSize="0.72em">i</tspan></text>
            </g>
          )}

          {/* Antisite label */}
          {defect === 3 && (
            <g>
              <rect x={gridAtoms[antiIdx].x - 30} y={gridAtoms[antiIdx].y - 30} width={60} height={12} fill={T.bg} />
              <text x={gridAtoms[antiIdx].x} y={gridAtoms[antiIdx].y - 21} textAnchor="middle" fill={T.eo_photon} fontSize={11.5} fontWeight="500">Cd on Te!</text>
            </g>
          )}

          {/* Dangling bond arrows for vacancy */}
          {defect === 1 && gridAtoms.filter((a, i) => i !== vacIdx && isVacNeighbor(a)).map((a, i) => {
            const dx = vacAtom.x - a.x, dy = vacAtom.y - a.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const ux = dx / len, uy = dy / len;
            return (
              <line key={`db${i}`} x1={a.x + ux * 15} y1={a.y + uy * 15} x2={a.x + ux * 28} y2={a.y + uy * 28}
                stroke={T.eo_gap} strokeWidth={1.5} strokeDasharray="2 2" opacity={0.5 + 0.5 * pulse} />
            );
          })}

          {/* Electron count overlay */}
          <rect x={60} y={360} width={270} height={30} rx={6} fill={"color-mix(in srgb, var(--panel) 92%, transparent)"} stroke={T.border} strokeWidth={1} />
          <text x={195} y={380} textAnchor="middle" fill={d.color} fontSize={12.5} fontWeight="500">
            {d.atoms} atoms | NELECT = {nel}
          </text>

          {/* Hole indicators near vacancy */}
          {defect === 1 && totalFreeH > 0 && Array.from({ length: Math.min(totalFreeH, 4) }, (_, i) => {
            const angle = (i / Math.min(totalFreeH, 4)) * Math.PI * 2 + frame * 0.02;
            const hr = 22;
            return (
              <circle key={`hole${i}`} cx={vacAtom.x + hr * Math.cos(angle)} cy={vacAtom.y + hr * Math.sin(angle)}
                r={4} fill="none" stroke={T.eo_hole} strokeWidth={1.5} opacity={0.8} />
            );
          })}

          {/* Electron indicators near interstitial */}
          {defect === 2 && totalFreeE > 0 && Array.from({ length: Math.min(totalFreeE, 4) }, (_, i) => {
            const angle = (i / Math.min(totalFreeE, 4)) * Math.PI * 2 + frame * 0.025;
            const er = 22;
            return (
              <circle key={`elec${i}`} cx={interX + er * Math.cos(angle)} cy={interY + er * Math.sin(angle)}
                r={3.5} fill={T.eo_e} opacity={0.9} />
            );
          })}
        </svg>

        {/* Defect selector */}
        <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
          {defs.map((dd, i) => (
            <button key={i} onClick={() => { setDefect(i); setNelDelta(0); }} style={{
              flex: 1, padding: "7px 4px", fontSize: 12.5, borderRadius: 6,
              background: defect === i ? tint(dd.color, "22") : T.surface,
              border: `1.5px solid ${defect === i ? dd.color : T.border}`,
              color: defect === i ? dd.color : T.muted,
              cursor: "pointer", fontWeight: defect === i ? 500 : 400, fontFamily: "inherit"
            }}>{fx(dd.short)}</button>
          ))}
        </div>
      </div>

      {/* ═══ Middle: Band diagram ═══ */}
      <div style={{ flex: "0 1 410px", maxWidth: "100%" }}>
        <svg viewBox={`0 0 ${bW} ${bH}`} style={{ display: "block", borderRadius: 10, border: `1px solid ${T.border}`, width: "100%", maxWidth: 320, margin: "0 auto" }}>
          <rect width={bW} height={bH} fill={T.panel} rx={10} />

          {/* CB */}
          <rect x={20} y={cbY} width={bW - 58} height={cbH} rx={4} fill={tint(T.eo_cond, "15")} stroke={T.eo_cond} strokeWidth={1.5} />
          <text x={totalFreeE > 0 ? bW - 48 : (20 + bW - 38) / 2} y={cbY + 23} textAnchor={totalFreeE > 0 ? "end" : "middle"} fill={T.eo_cond} fontSize={12.5} fontWeight="500">{totalFreeE > 0 ? "CB" : "CB (empty)"}</text>

          {/* VB */}
          <rect x={20} y={vbY} width={bW - 58} height={vbH} rx={4}
            fill={totalFreeH > 0 ? tint(T.eo_valence, "22") : tint(T.eo_valence, "33")} stroke={T.eo_valence} strokeWidth={1.5} />
          <text x={totalFreeH > 0 ? bW - 48 : (20 + bW - 38) / 2} y={vbY + 23} textAnchor={totalFreeH > 0 ? "end" : "middle"} fill={T.eo_valence} fontSize={12.5} fontWeight="500">
            VB ({Math.max(0, d.vbFill - extraH)}e⁻)
          </text>

          {/* Gap label */}
          <text x={bW - 18} y={(cbY + cbH + vbY) / 2 + 4} textAnchor="middle" fill={T.muted} fontSize={11.5} transform={`rotate(-90 ${bW - 18} ${(cbY + cbH + vbY) / 2 + 4})`}>
            1.44 eV gap
          </text>

          {/* Defect levels */}
          {d.defectLevels.map((lv, i) => (
            <g key={i}>
              <line x1={58} y1={lv.y} x2={bW - 44} y2={lv.y} stroke={lv.color} strokeWidth={2} />
              <text x={52} y={lv.y + 4} textAnchor="end" fill={lv.color} fontSize={11.5} fontWeight="500">{lv.label}</text>
              {/* Electrons on level */}
              {Array.from({ length: lv.fill }, (_, j) => (
                <circle key={j} cx={88 + j * 24} cy={lv.y} r={5.5} fill={T.eo_e} opacity={0.9}>
                  <animate attributeName="cy" values={`${lv.y - 2};${lv.y + 2};${lv.y - 2}`} dur="2s" repeatCount="indefinite" />
                </circle>
              ))}
              {/* Empty slots */}
              {Array.from({ length: 2 - lv.fill }, (_, j) => (
                <circle key={`e${j}`} cx={88 + (lv.fill + j) * 24} cy={lv.y} r={5.5}
                  fill="none" stroke={T.eo_hole} strokeWidth={1.5} strokeDasharray="2 2" />
              ))}
            </g>
          ))}

          {/* Free electrons in CB */}
          {totalFreeE > 0 && Array.from({ length: Math.min(totalFreeE, 4) }, (_, i) => (
            <circle key={`fe${i}`} cx={44 + i * 26} cy={cbY + cbH / 2} r={5} fill={T.eo_e} opacity={0.9}>
              <animate attributeName="cx" values={`${39 + i * 26};${49 + i * 26};${39 + i * 26}`} dur="1.5s" repeatCount="indefinite" />
            </circle>
          ))}
          {totalFreeE > 0 && (
            <text x={(20 + bW - 38) / 2} y={cbY - 12} textAnchor="middle" fill={T.eo_e} fontSize={12} fontWeight="500">
              {totalFreeE} free e⁻ (n-type)
            </text>
          )}

          {/* Free holes in VB */}
          {totalFreeH > 0 && Array.from({ length: Math.min(totalFreeH, 4) }, (_, i) => (
            <circle key={`fh${i}`} cx={44 + i * 26} cy={vbY + vbH / 2} r={5}
              fill="none" stroke={T.eo_hole} strokeWidth={2}>
              <animate attributeName="cx" values={`${39 + i * 26};${49 + i * 26};${39 + i * 26}`} dur="1.8s" repeatCount="indefinite" />
            </circle>
          ))}
          {totalFreeH > 0 && (
            <text x={(20 + bW - 38) / 2} y={vbY + vbH + 22} textAnchor="middle" fill={T.eo_hole} fontSize={12} fontWeight="500">
              {totalFreeH} holes (p-type)
            </text>
          )}

          {/* Arrows showing electron flow */}
          {defect === 1 && (
            <g>
              <line x1={146} y1={vbY - 4} x2={146} y2={228} stroke={T.eo_e} strokeWidth={1.5} markerEnd="url(#earrow)" opacity={0.7} />
              <text x={232} y={248} textAnchor="end" fill={T.eo_e} fontSize={11.5}>e⁻ fills D</text>
            </g>
          )}
          {defect === 2 && (
            <g>
              <line x1={140} y1={112} x2={140} y2={cbY + cbH + 4} stroke={T.eo_e} strokeWidth={1.5} markerEnd="url(#earrow)" opacity={0.7} />
              <text x={152} y={102} fill={T.eo_e} fontSize={11.5}>e⁻ to CB</text>
            </g>
          )}
          {defect === 3 && (
            <g>
              <line x1={170} y1={cbY + cbH + 4} x2={170} y2={150} stroke={T.eo_e} strokeWidth={1.5} markerEnd="url(#earrow)" opacity={0.5} />
              <line x1={170} y1={202} x2={170} y2={vbY - 4} stroke={T.eo_e} strokeWidth={1.5} markerEnd="url(#earrow)" opacity={0.5} />
              <text x={156} y={126} textAnchor="end" fill={T.eo_photon} fontSize={11.5}>trap!</text>
            </g>
          )}
          <defs>
            <marker id="earrow" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
              <path d="M0,0 L0,6 L6,3z" fill={T.eo_e} />
            </marker>
          </defs>
        </svg>

        {/* NELECT slider */}
        <div style={{ marginTop: 8, padding: "10px 12px", background: T.surface, borderRadius: 8, border: `1px solid ${T.border}`, width: "100%", boxSizing: "border-box" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 }}>
            <span style={{ color: T.muted, fontWeight: 500, letterSpacing: 0.6, textTransform: "none" }}>NELECT control</span>
            <span style={{ color: d.color, fontWeight: 500, fontFamily: "monospace" }}>{nel}</span>
          </div>
          <input type="range" min={-4} max={4} step={1} value={nelDelta} onChange={e => setNelDelta(+e.target.value)}
            style={{ width: "100%", accentColor: d.color }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: T.muted }}>
            <span>−4 e⁻</span>
            <span style={{ color: d.color, fontWeight: 500 }}>{nelDelta === 0 ? "neutral" : nelDelta > 0 ? `+${nelDelta} e⁻` : `${nelDelta} e⁻`}</span>
            <span>+4 e⁻</span>
          </div>
          {nelDelta !== 0 && (
            <div style={{ marginTop: 6, fontSize: 12.5, color: T.ink, lineHeight: 1.7, padding: "8px 10px", background: tint(d.color, "08"), borderRadius: 6, border: `1px solid ${tint(d.color, "22")}`, textAlign: "left" }}>
              {nelDelta > 0
                ? <span><b>Adding {nelDelta} electrons</b> pushes extra e⁻ into CB (more n-type). Charge state q = {-nelDelta}. In VASP: set NELECT = {nel}.</span>
                : <span><b>Removing {-nelDelta} electrons</b> creates holes in VB (more p-type). Charge state q = {-nelDelta}. In VASP: set NELECT = {nel}.</span>
              }
            </div>
          )}
        </div>
      </div>
      </div>

      {/* ═══ Right: Info panel ═══ */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {/* Description */}
        <div style={{ padding: 14 }}>
          <div style={{ fontSize: 16, fontWeight: 500, color: d.color, marginBottom: 6 }}>{fx(d.label)}</div>
          <p style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, margin: 0 }}>{fx(d.desc)}</p>
        </div>

        {/* Electron accounting */}
        <div style={{ background: T.surface, borderRadius: 10, padding: 16, border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, color: T.muted, fontWeight: 500, letterSpacing: 0.8, textTransform: "none", marginBottom: 10 }}>
            Electron accounting
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "5px 14px", fontFamily: "monospace", fontSize: 13 }}>
            <span style={{ color: T.muted }}>Atoms in cell</span>
            <span style={{ color: T.ink, fontWeight: 500 }}>{d.atoms}</span>
            <span style={{ color: T.muted }}>NELECT (neutral)</span>
            <span style={{ color: d.color, fontWeight: 500 }}>{d.nelBase}</span>
            {d.change !== 0 && <>
              <span style={{ color: T.muted }}>vs. perfect (256)</span>
              <span style={{ color: d.change > 0 ? T.eo_cond : T.eo_gap, fontWeight: 500 }}>{d.change > 0 ? "+" : ""}{d.change} e⁻</span>
            </>}
            <span style={{ color: T.muted }}>NELECT (current)</span>
            <span style={{ color: d.color, fontWeight: 500, fontSize: 14.5 }}>{nel}</span>
            {nelDelta !== 0 && <>
              <span style={{ color: T.muted }}>Slider offset</span>
              <span style={{ color: nelDelta > 0 ? T.eo_e : T.eo_hole, fontWeight: 500 }}>{nelDelta > 0 ? "+" : ""}{nelDelta} e⁻</span>
            </>}
            <span style={{ color: T.muted }}>Charge state (q)</span>
            <span style={{ color: T.ink, fontWeight: 500 }}>{nelDelta === 0 ? "neutral" : (nelDelta > 0 ? `q = ${-nelDelta}` : `q = +${-nelDelta}`)}</span>
          </div>
        </div>

        {/* Carrier summary */}
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1, padding: "12px 12px", borderRadius: 8, background: `${tint(T.eo_e, "08")}`, border: `1.5px solid ${tint(T.eo_e, "33")}`, textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 500, color: T.eo_e, fontFamily: "monospace" }}>{totalFreeE}</div>
            <div style={{ fontSize: 12.5, color: T.eo_e, fontWeight: 500 }}>free electrons</div>
            <div style={{ fontSize: 12, color: T.muted }}>(in CB)</div>
          </div>
          <div style={{ flex: 1, padding: "12px 12px", borderRadius: 8, background: `${tint(T.eo_hole, "08")}`, border: `1.5px solid ${tint(T.eo_hole, "33")}`, textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 500, color: T.eo_hole, fontFamily: "monospace" }}>{totalFreeH}</div>
            <div style={{ fontSize: 12.5, color: T.eo_hole, fontWeight: 500 }}>holes</div>
            <div style={{ fontSize: 12, color: T.muted }}>(in VB)</div>
          </div>
          <div style={{ flex: 1, padding: "12px 12px", borderRadius: 8, background: `${tint(d.color, "08")}`, border: `1.5px solid ${tint(d.color, "33")}`, textAlign: "center" }}>
            <div style={{ fontSize: 15, fontWeight: 500, color: d.color, fontFamily: "monospace" }}>
              {totalFreeE > totalFreeH ? "n-type" : totalFreeH > totalFreeE ? "p-type" : "intrinsic"}
            </div>
            <div style={{ fontSize: 12.5, color: d.color, fontWeight: 500 }}>conductivity</div>
            <div style={{ fontSize: 12, color: T.muted }}>e⁻ − h = {totalFreeE - totalFreeH}</div>
          </div>
        </div>

        {/* What happens physically */}
        <div style={{ background: T.bg, borderRadius: 10, padding: 16, border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, color: T.muted, fontWeight: 500, letterSpacing: 0.8, textTransform: "none", marginBottom: 8 }}>
            What happens physically
          </div>
          {defect === 0 && (
            <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
              In a perfect 64-atom CdTe crystal, all 256 valence electrons fill the valence band completely. The conduction band is empty. No free carriers means <b>zero conductivity at 0 K</b>. The Fermi level sits at mid-gap.
            </div>
          )}
          {defect === 1 && (
            <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
              Removing one Cd atom takes away <b>2 electrons</b> (its 5s²). The 4 neighboring Te atoms now have broken bonds — their sp³ orbitals point into the empty site. These "dangling bonds" create D1-D4 levels in the gap. With only 254 electrons but states that could hold 256, <b>2 holes appear</b> in the valence band → <b>p-type</b>. This is why CdTe is naturally p-type!
            </div>
          )}
          {defect === 2 && (
            <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
              Squeezing an extra Cd into the lattice brings <b>2 extra electrons</b>. The valence band is already full (256 states), so these 2 electrons must go into higher energy states — a shallow donor level just below the CB. At room temperature (kT = 0.026 eV), they easily jump to the CB → <b>n-type</b> conductivity. Cd interstitials <b>compensate</b> the p-type V<sub>Cd</sub>.
            </div>
          )}
          {defect === 3 && (
            <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
              When Cd sits on a Te site, the site expected 6 electrons but only gets 2 → <b>4 electrons missing</b>. Deep levels appear at mid-gap (VBM + 0.7 eV). Electrons from the CB fall into these traps, then recombine with holes in the VB — this is <b>SRH (Shockley-Read-Hall) recombination</b>. The Cd<sub>Te</sub> antisite is the #1 efficiency killer in CdTe solar cells.
            </div>
          )}
        </div>

        {/* Comparison table */}
        <div style={{ background: T.surface, borderRadius: 10, padding: 14, border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, color: T.muted, fontWeight: 500, letterSpacing: 0.8, textTransform: "none", marginBottom: 8 }}>
            Defect comparison in 64-atom cell
          </div>
          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, fontFamily: "monospace" }}>
            <thead><tr>
              {["", "Perfect", "V_Cd", "Cd_i", "Cd_Te"].map((h, i) => (
                <th key={i} style={{ padding: "6px 8px", textAlign: i === 0 ? "left" : "center", color: defs[i]?.color || T.muted, borderBottom: `1px solid ${T.border}`, fontSize: 12.5 }}>{fx(h)}</th>
              ))}
            </tr></thead>
            <tbody>
              {[
                { label: "Atoms", vals: ["64", "63", "65", "64"] },
                { label: "NELECT", vals: ["256", "254", "258", "252"] },
                { label: "Δe⁻", vals: ["—", "−2", "+2", "−4"] },
                { label: "Free e⁻", vals: ["0", "0", "2", "0"] },
                { label: "Holes", vals: ["0", "2", "0", "4"] },
                { label: "Type", vals: ["intrinsic", "p-type", "n-type", "deep trap"] },
              ].map(({ label, vals }) => (
                <tr key={label}>
                  <td style={{ padding: "5px 8px", color: T.muted, fontWeight: 500 }}>{label}</td>
                  {vals.map((v, j) => (
                    <td key={j} style={{ padding: "5px 8px", textAlign: "center", color: j === 0 ? T.ink : defs[j].color, fontWeight: v.includes("type") || v.includes("trap") ? 500 : 400 }}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── SECTION 9: RECOMBINATION — CdTe ──────────────────────────────────────
function RecombinationSection() {
  const [mode, setMode] = useState(0);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 40);
    return () => clearInterval(id);
  }, []);

  const modes = [
    {
      id: "radiative", label: "Radiative", color: T.eo_photon,
      title: "Radiative Recombination",
      desc: "An electron in the conduction band falls directly to the valence band, recombining with a hole. The energy difference is released as a photon (light). This is the fundamental process behind LEDs and lasers.",
      details: [
        "Photon energy matches the band gap (Eg = 1.44 eV for CdTe, ~860 nm near-IR)",
        "In solar cells this represents the ideal energy conversion process",
        "Shockley-Queisser limit for CdTe at 1.44 eV: theoretical max ~32% efficiency",
        "Rate is proportional to n × p (electron and hole concentrations)",
      ]
    },
    {
      id: "nonradiative", label: "Non-Radiative", color: T.eo_gap,
      title: "Non-Radiative Recombination (via Defects)",
      desc: "An electron falls from the conduction band to a defect level in the gap, then from the defect level to the valence band. Energy is released as heat (phonons) instead of light — two small jumps instead of one big one.",
      details: [
        "Two small energy jumps instead of one large jump across the full gap",
        "Energy goes to lattice vibrations (phonons, i.e. heat), not photons",
        "Dominant in CdTe — V_Cd and Cd_Te defects provide the trap levels",
        "This is the primary efficiency loss mechanism in CdTe solar cells",
      ]
    },
    {
      id: "srh", label: "SRH Model", color: T.eo_hole,
      title: "Shockley-Read-Hall (SRH) Recombination",
      desc: "The quantitative model for defect-assisted recombination. Step 1: an electron from the CB is captured by the defect trap. Step 2: a hole from the VB is captured (equivalent to the trapped electron falling to VB). The rate depends on defect density, capture cross-section, and trap energy.",
      details: [
        "Carrier lifetime follows τ = 1 / (N_t × σ × v_th)",
        "Defect density N_t is typically ~10¹⁴ cm⁻³ in CdTe, with σ ≈ 10⁻¹⁵ cm² and v_th ≈ 10⁷ cm/s",
        "This gives τ ≈ 1/(10¹⁴ × 10⁻¹⁵ × 10⁷) ≈ 10⁻⁶ s (1 μs typical CdTe carrier lifetime)",
        "Cd_Te antisite (deep mid-gap at 0.7 eV) is the most effective SRH center",
        "Reducing Cd_Te antisite density is the #1 priority for CdTe solar cell improvement",
      ]
    },
  ];

  const m = modes[mode];
  const p = ((frame * 0.01) % 1);

  return (
    <div>
    <div style={{ display: "flex", gap: 20, flexDirection: "column" }}>
      <div style={{ flex: "0 0 auto" }}>
        <svg viewBox="0 0 400 355" style={{ display: "block", width: "100%", maxWidth: 480, margin: "0 auto" }}>
          <rect width={400} height={355} fill={T.bg} rx={10} />

          {/* Conduction band */}
          <rect x={20} y={24} width={286} height={44} rx={4}
            fill={tint(T.eo_cond, "11")} stroke={T.eo_cond} strokeWidth={1.5} />
          <text x={163} y={51} textAnchor="middle" fill={T.eo_cond} fontSize={13.5} fontWeight="500">Conduction Band</text>

          {/* Valence band */}
          <rect x={20} y={244} width={286} height={44} rx={4}
            fill={tint(T.eo_valence, "22")} stroke={T.eo_valence} strokeWidth={1.5} />
          <text x={163} y={278} textAnchor="middle" fill={T.eo_valence} fontSize={13.5} fontWeight="500">Valence Band</text>

          {/* Gap label */}
          <line x1={322} y1={70} x2={322} y2={242} stroke={T.muted} strokeWidth={1} />
          <line x1={318} y1={70} x2={326} y2={70} stroke={T.muted} strokeWidth={1} />
          <line x1={318} y1={242} x2={326} y2={242} stroke={T.muted} strokeWidth={1} />
          <text x={354} y={148} fill={T.muted} fontSize={13} textAnchor="middle">E<tspan baselineShift="sub" fontSize="0.72em">g</tspan></text>
          <text x={354} y={168} fill={T.muted} fontSize={12} textAnchor="middle">1.44 eV</text>

          {/* Mode 0: Radiative — electron falls CB→VB, photon emitted */}
          {mode === 0 && (() => {
            const ey = p < 0.6 ? lerp(52, 256, p / 0.6) : 256;
            const photonOn = p > 0.55;
            const photonOp = photonOn ? Math.min(1, (p - 0.55) * 4) : 0;
            return (
              <g>
                {/* Downward arrow path */}
                <line x1={156} y1={68} x2={156} y2={244} stroke={T.eo_photon} strokeWidth={1.2}
                  strokeDasharray="4 4" opacity={0.35} />
                {/* Electron */}
                <circle cx={156} cy={ey} r={6} fill={T.eo_e} />
                <text x={142} y={ey + 4} textAnchor="end" fill={T.eo_e} fontSize={12}>e⁻</text>
                {/* Hole at VB */}
                {p < 0.55 && (
                  <circle cx={156} cy={256} r={6} fill="none" stroke={T.eo_hole} strokeWidth={2} />
                )}
                {/* Photon emission */}
                <g opacity={photonOp}>
                  <path d="M 174,256 Q 190,246 206,256 Q 222,266 238,256" stroke={T.eo_photon} strokeWidth={2.5} fill="none" />
                  <text x={252} y={260} fill={T.eo_photon} fontSize={13} fontWeight="500">hν</text>
                  <circle cx={210} cy={256} r={16} fill={tint(T.eo_photon, "18")} />
                </g>
                <text x={238} y={158} textAnchor="middle" fill={T.eo_photon} fontSize={12.5} fontWeight="500">
                  E = hν = Eg
                </text>
              </g>
            );
          })()}

          {/* Mode 1: Non-radiative — two-step via defect */}
          {mode === 1 && (() => {
            const trapY = 154;
            const ey = p < 0.35
              ? lerp(52, trapY - 5, p / 0.35)
              : p < 0.5
              ? trapY - 5
              : p < 0.85
              ? lerp(trapY - 5, 256, (p - 0.5) / 0.35)
              : 256;
            const phonon1 = p > 0.3 && p < 0.55;
            const phonon2 = p > 0.8;
            return (
              <g>
                {/* Defect trap level */}
                <line x1={56} y1={trapY} x2={236} y2={trapY}
                  stroke={T.eo_gap} strokeWidth={2.5} />
                <text x={246} y={trapY + 4} fill={T.eo_gap} fontSize={12} fontWeight="500">trap</text>

                {/* Step arrows */}
                <line x1={130} y1={68} x2={130} y2={trapY} stroke={T.eo_gap} strokeWidth={1.2}
                  strokeDasharray="3 3" opacity={0.35} />
                <line x1={130} y1={trapY} x2={130} y2={244} stroke={T.eo_gap} strokeWidth={1.2}
                  strokeDasharray="3 3" opacity={0.35} />

                <text x={114} y={114} fill={T.muted} fontSize={12} textAnchor="end">step 1</text>
                <text x={114} y={204} fill={T.muted} fontSize={12} textAnchor="end">step 2</text>

                {/* Electron */}
                <circle cx={130} cy={ey} r={6} fill={T.eo_e} />

                {/* Phonon 1 */}
                {phonon1 && (
                  <g opacity={0.85}>
                    <path d={`M 148,${trapY - 12} Q 164,${trapY - 22} 180,${trapY - 12} Q 196,${trapY - 2} 212,${trapY - 12}`}
                      stroke={T.eo_hole} strokeWidth={1.8} fill="none" />
                    <text x={220} y={trapY - 14} fill={T.eo_hole} fontSize={11.5}>phonon</text>
                  </g>
                )}
                {/* Phonon 2 */}
                {phonon2 && (
                  <g opacity={0.85}>
                    <path d="M 148,256 Q 164,246 180,256 Q 196,266 212,256"
                      stroke={T.eo_hole} strokeWidth={1.8} fill="none" />
                    <text x={220} y={236} fill={T.eo_hole} fontSize={11.5}>phonon</text>
                  </g>
                )}

                {/* Labels */}
                <text x={168} y={114} fill={T.eo_gap} fontSize={12}>energy → heat</text>
                <text x={168} y={204} fill={T.eo_gap} fontSize={12}>energy → heat</text>
              </g>
            );
          })()}

          {/* Mode 2: SRH detail */}
          {mode === 2 && (() => {
            const trapY = 156;
            const p1 = ((frame * 0.008) % 1);
            const eCapY = p1 < 0.5 ? lerp(52, trapY, p1 / 0.5) : trapY;
            const hCapY = p1 > 0.5 ? lerp(trapY, 256, (p1 - 0.5) / 0.5) : trapY;
            return (
              <g>
                {/* Defect trap */}
                <line x1={40} y1={trapY} x2={286} y2={trapY}
                  stroke={T.eo_hole} strokeWidth={2.5} />
                <text x={163} y={trapY - 14} textAnchor="middle" fill={T.eo_hole} fontSize={12.5} fontWeight="500">
                  Defect Trap (E<tspan baselineShift="sub" fontSize="0.72em">t</tspan>)
                </text>

                {/* Left side: electron capture */}
                <g>
                  <text x={110} y={92} textAnchor="start" fill={T.eo_e} fontSize={12} fontWeight="500">
                    Step 1: e⁻ capture
                  </text>
                  <circle cx={102} cy={eCapY} r={5.5} fill={T.eo_e} />
                  <line x1={102} y1={68} x2={102} y2={trapY} stroke={T.eo_e} strokeWidth={1.2}
                    strokeDasharray="3 3" opacity={0.4} />
                </g>

                {/* Right side: hole capture (electron drops to VB) */}
                <g>
                  <text x={216} y={204} textAnchor="end" fill={T.eo_hole} fontSize={12} fontWeight="500">
                    Step 2: h⁺ capture
                  </text>
                  {p1 > 0.5 && (
                    <circle cx={226} cy={hCapY} r={5.5} fill={T.eo_e} opacity={0.85} />
                  )}
                  <line x1={226} y1={trapY} x2={226} y2={244} stroke={T.eo_hole} strokeWidth={1.2}
                    strokeDasharray="3 3" opacity={0.4} />
                  {p1 <= 0.5 && (
                    <circle cx={226} cy={256} r={5.5} fill="none" stroke={T.eo_hole} strokeWidth={2} />
                  )}
                </g>

                {/* SRH formula */}
                <rect x={33} y={302} width={260} height={36} rx={6} fill={T.surface} stroke={T.border} strokeWidth={1} />
                <text x={163} y={325} textAnchor="middle" fill={T.ink} fontSize={12.5} fontFamily="monospace">
                  τ = 1 / (N<tspan baselineShift="sub" fontSize="0.72em">t</tspan> · σ · v<tspan baselineShift="sub" fontSize="0.72em">th</tspan>)
                </text>
              </g>
            );
          })()}
        </svg>

        {/* Mode selector */}
        <div style={{ display: "flex", gap: 8, marginTop: 10, maxWidth: 440, marginLeft: "auto", marginRight: "auto" }}>
          {modes.map((md, i) => (
            <button key={i} onClick={() => setMode(i)} style={{
              flex: 1, padding: "8px 6px", fontSize: 12.5, borderRadius: 7,
              background: mode === i ? tint(md.color, "22") : T.surface,
              border: `1px solid ${mode === i ? md.color : T.border}`,
              color: mode === i ? md.color : T.muted,
              cursor: "pointer", fontWeight: mode === i ? 500 : 400,
              fontFamily: "inherit"
            }}>{md.label}</button>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ padding: 14 }}>
          <div style={{ fontSize: 18, fontWeight: 500, color: m.color, marginBottom: 8 }}>
            {m.title}
          </div>
          <p style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, margin: 0 }}>
            {m.desc}
          </p>
        </div>

        <div style={{ background: T.surface, borderRadius: 10, padding: 16, border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: T.muted, marginBottom: 10, letterSpacing: 0.8, textTransform: "none" }}>Key points</div>
          {m.details.map((d, i) => (
            <div key={i} style={{ fontSize: 14, color: T.ink, lineHeight: 1.75, marginBottom: 8, textAlign: d.includes("=") ? "left" : undefined }}>
              <strong style={{ color: m.color, fontWeight: 500, marginRight: 6 }}>{i + 1}.</strong>
              {fx(d)}
            </div>
          ))}
        </div>

        <div style={{ background: T.bg, borderRadius: 10, padding: 16, border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: T.muted, marginBottom: 10, letterSpacing: 0.8, textTransform: "none" }}>
            Radiative vs Non-radiative
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 8 }}>
            {[
              { label: "Radiative", output: "Photon (light)", note: "Desired for LEDs/lasers", color: T.eo_photon },
              { label: "Non-radiative", output: "Phonon (heat)", note: "Unwanted loss mechanism", color: T.eo_gap },
            ].map(({ label, output, note, color }) => (
              <div key={label} style={{
                padding: "10px 12px", borderRadius: 8,
                background: tint(color, "11"), border: `1px solid ${tint(color, "33")}`
              }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color, marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 13, color: T.muted }}>Output: {output}</div>
                <div style={{ fontSize: 12.5, color: T.muted, marginTop: 2 }}>{note}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── SECTION 9: DEFECT THERMODYNAMICS ──────────────────────────────────────
function DefectThermoSection() {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 50);
    return () => clearInterval(id);
  }, []);

  const [muCd, setMuCd] = useState(-0.5); // chemical potential offset
  const EfVCd = 1.5 + muCd; // V_Cd formation energy (Cd-poor = low, Cd-rich = high)
  const EfCdi = 2.0 - muCd;
  const EfCdTe = 3.5;
  const kB = 8.617e-5; // eV/K
  const Tgrowth = 600; // °C
  const TK = Tgrowth + 273;
  const Nsites = 32; // Cd sites in 64-atom cell
  const concVCd = Math.exp(-EfVCd / (kB * TK));
  const concCdi = Math.exp(-EfCdi / (kB * TK));

  return (
    <div>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <svg viewBox="11 22 386 214" style={{ display: "block", background: T.bg, borderRadius: 8, width: "100%", maxWidth: 520, margin: "0 auto" }}>
          <text x={210} y={44} textAnchor="middle" fill={T.ink} fontSize={14} fontWeight="500">Defect Formation — Thermal Activation</text>

          {/* Energy landscape curve (wells at x=84,134,184,234,284,334; peaks at x=59,109,159,209,259,309,359) */}
          {(() => {
            const wellY = 160;
            const barrierY = Math.max(58, wellY - Math.max(24, EfVCd * 54));
            return (
              <>
                <path d={`M 24,${wellY} ${Array.from({length: 7}, (_, i) => {
                  const x = 34 + i * 50;
                  return `Q ${x + 12},${wellY} ${x + 25},${barrierY} Q ${x + 38},${wellY} ${x + 50},${wellY}`;
                }).join(" ")}`} fill="none" stroke={T.eo_core} strokeWidth={2} />

                {/* Atoms sitting cleanly inside the 6 potential wells */}
                {Array.from({length: 6}, (_, i) => {
                  const x = 84 + i * 50;
                  const vibration = Math.sin(frame * 0.1 + i * 2) * 2.5;
                  const isEscaping = i === 2 && Math.sin(frame * 0.015) > 0.7;
                  const escapeY = isEscaping ? -Math.abs(Math.sin(frame * 0.015) - 0.7) * 56 : 0;
                  return (
                    <g key={i}>
                      <circle cx={x + vibration} cy={wellY - 18 + escapeY} r={12}
                        fill={isEscaping ? T.eo_gap : (i % 2 === 0 ? T.eo_valence : T.eo_cond)}
                        stroke={T.bg} strokeWidth={1.2} />
                      <text x={x + vibration} y={wellY - 14 + escapeY} textAnchor="middle" fill="var(--ch-on-accent)" fontSize={11.5} fontWeight="500">
                        {i === 2 ? (isEscaping ? "V" : "Cd") : (i % 2 === 0 ? "Cd" : "Te")}
                      </text>
                    </g>
                  );
                })}

                {/* E_f barrier height line at central peak x=209 (cleanly between well atoms at x=184 and x=234) */}
                <line x1={209} y1={wellY} x2={209} y2={barrierY + 3} stroke={T.eo_gap} strokeWidth={1.4} strokeDasharray="3,2" />
                <text x={209} y={barrierY - 12} textAnchor="middle" fill={T.eo_gap} fontSize={12.5} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">f</tspan> = {EfVCd.toFixed(2)} eV</text>
              </>
            );
          })()}

          {/* Temperature arrow */}
          <text x={210} y={198} textAnchor="middle" fill={T.eo_core} fontSize={12.5}>T = {Tgrowth}°C — kT = {(kB * TK).toFixed(3)} eV</text>
          <text x={210} y={222} textAnchor="middle" fill={T.muted} fontSize={12}>Higher T → more atoms escape → more defects</text>
        </svg>
      </div>
      <div>
        <div style={infoBox(T.eo_core)}>
          <div style={{ fontSize: 14.5, fontWeight: 500, color: T.eo_core, marginBottom: 6 }}>Defect Formation Energy</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
            Whether a defect forms depends on its <b>formation energy</b> E<sub>f</sub>. A lower E<sub>f</sub> produces more defects at thermal equilibrium.
            E<sub>f</sub> depends on <b>chemical potentials</b> (growth conditions) and the <b>Fermi level</b> (for charged defects).
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Chemical potential slider</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, color: T.eo_gap, fontWeight: 500 }}>Cd-poor</span>
            <input type="range" min={-1.0} max={0} step={0.05} value={muCd}
              onChange={e => setMuCd(+e.target.value)}
              style={{ flex: 1, accentColor: T.eo_core }} />
            <span style={{ fontSize: 12.5, color: T.eo_valence, fontWeight: 500 }}>Cd-rich</span>
          </div>
          <div style={{ textAlign: "center", fontFamily: "monospace", fontSize: 13, color: T.eo_core }}>
            Δμ<sub>Cd</sub> = {muCd.toFixed(2)} eV (from CdTe stability range)
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Formation energies (neutral, E<sub>F</sub> at mid-gap)</div>
          {[
            { name: "V_Cd", ef: EfVCd, color: T.eo_gap, note: "Lower in Cd-poor (Te-rich) conditions" },
            { name: "Cd_i", ef: EfCdi, color: T.eo_cond, note: "Lower in Cd-rich conditions" },
            { name: "Cd_Te", ef: EfCdTe, color: T.eo_photon, note: "High E_f → rare, but devastating when present" },
          ].map(d => (
            <div key={d.name} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <span style={{ width: 52, fontSize: 13, color: d.color, fontWeight: 500 }}>{fx(d.name)}</span>
                <div style={{ flex: 1, height: 14, background: T.bg, borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ width: `${Math.max(0, Math.min(100, d.ef / 4 * 100))}%`, height: "100%", background: tint(d.color, "66"), borderRadius: 4, transition: "width 0.3s" }} />
                </div>
                <span style={{ fontSize: 13, color: d.color, fontFamily: "monospace", width: 64 }}>{d.ef.toFixed(2)} eV</span>
              </div>
              <div style={{ fontSize: 12.5, color: T.muted, paddingLeft: 60 }}>{fx(d.note)}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div style={sectionPanel}>
          <div style={labelUpper}>Equilibrium concentration</div>
          <div style={monoStep}>
            <div>c = exp(−E<sub>f</sub> / k<sub>B</sub> T)</div>
            <div>T<sub>growth</sub> = {Tgrowth}°C = {TK} K</div>
            <div>k<sub>B</sub> T = {(kB * TK).toFixed(4)} eV</div>
            <div style={{ marginTop: 4 }}><span style={{ color: T.eo_gap }}>V<sub>Cd</sub>:</span> c = exp(−{EfVCd.toFixed(2)}/{(kB * TK).toFixed(4)}) = {concVCd.toExponential(2)}</div>
            <div><span style={{ color: T.eo_cond }}>Cd<sub>i</sub>:</span> c = exp(−{EfCdi.toFixed(2)}/{(kB * TK).toFixed(4)}) = {concCdi.toExponential(2)}</div>
            <div style={{ color: T.muted, marginTop: 4 }}>Per Cd site. In 64-atom cell ({Nsites} Cd sites):</div>
            <div><span style={{ color: T.eo_gap }}>Expected V<sub>Cd</sub>:</span> {(concVCd * Nsites).toExponential(2)} per cell</div>
          </div>
        </div>

        <div style={sectionPanel}>
          <div style={labelUpper}>Key insight: Growth conditions control defects</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
            <b>Cd-poor (Te-rich):</b> V<sub>Cd</sub> forms easily with a low E<sub>f</sub>, producing more p-type vacancies and acceptors, which is good for solar cells.
            <br /><b>Cd-rich:</b> Cd<sub>i</sub> forms easily, creating donors that compensate V<sub>Cd</sub> and degrade solar cell performance.
            <br /><b>Optimal:</b> Slightly Cd-poor growth maximizes V<sub>Cd</sub> (the desired acceptor) while minimizing Cd<sub>i</sub> (the unwanted donor).
          </div>
        </div>

        <div style={infoBox(T.eo_photon)}>
          <div style={{ fontSize: 13.5, color: T.eo_photon, fontWeight: 500, marginBottom: 6 }}>CdCl₂ activation treatment</div>
          <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.75 }}>
            Real CdTe solar cells undergo CdCl₂ treatment at ~400°C. Cl substitutes on Te sites (Cl<sub>Te</sub>),
            acting as a shallow donor. This modifies the Fermi level, which changes charged defect formation
            energies, and helps passivate grain boundary defects. Record cells achieve ~22% efficiency.
          </div>
        </div>
      </div>
    </div>

    </div>
  );
}

// ── I-V CURVE & SOLAR CELL PERFORMANCE ────────────────────────────────────
function IVCurveSection() {
  const [defects, setDefects] = useState(2);
  const [light, setLight]     = useState(1.0);

  const kT = 0.02585;
  const Jsc0 = 29.5;
  const Jsc  = Math.max(0.1, Jsc0 * light * (1 - defects * 0.015));
  const J0   = 1e-10 * Math.pow(10, defects * 0.35);
  const n    = 1.0 + defects * 0.06;
  const Voc  = n * kT * Math.log(Jsc / J0 + 1);
  const Jcurve = (V) => Math.max(0, Jsc - J0 * (Math.exp(V / (n * kT)) - 1));

  let Pmax = 0, Vmpp = 0, Jmpp = 0;
  for (let i = 0; i <= 1000; i++) {
    const V  = (i / 1000) * Voc;
    const Jv = Jcurve(V);
    const P  = V * Jv;
    if (P > Pmax) { Pmax = P; Vmpp = V; Jmpp = Jv; }
  }
  const FF  = Pmax / (Math.max(0.001, Voc * Jsc));
  const eta = (Pmax / 100) * 100;

  const W = 480, H = 320;
  const mL = 62, mR = 26, mT = 26, mB = 56;
  const pW = W - mL - mR, pH = H - mT - mB;
  const Vmax = 1.0, Jmax = Jsc > 31 ? Math.ceil((Jsc + 10) / 10) * 10 : 35;
  const xV = (v) => mL + (v / Vmax) * pW;
  const yJ = (j) => mT + pH * (1 - j / Jmax);

  let ivPath = "", pwPath = "";
  for (let i = 0; i <= 300; i++) {
    const V  = (i / 300) * Math.min(Voc * 1.02, Vmax);
    const Jv = Jcurve(V);
    const p  = mT + pH * (1 - (V * Jv) / (Jmax * Vmax));
    ivPath += (i === 0 ? "M" : "L") + xV(V).toFixed(1) + "," + yJ(Jv).toFixed(1);
    pwPath += (i === 0 ? "M" : "L") + xV(V).toFixed(1) + "," + Math.min(p, mT + pH).toFixed(1);
  }

  return (
    <div style={{ display: "flex", gap: 20, flexDirection: "column", color: T.ink }}>
      {/* Left: plot + controls */}
      <div style={{ flexShrink: 0 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ background: T.surface, borderRadius: 8, border: `1px solid ${T.border}`, display: "block", width: "100%", maxWidth: 580, margin: "0 auto" }}>
          {/* Jsc × Voc outer rectangle */}
          <rect x={xV(0)} y={yJ(Jsc)} width={xV(Voc) - xV(0)} height={yJ(0) - yJ(Jsc)} fill={T.eo_e} opacity={0.05} />
          {/* MPP rectangle */}
          <rect x={xV(0)} y={yJ(Jmpp)} width={xV(Vmpp) - xV(0)} height={yJ(0) - yJ(Jmpp)} fill={T.eo_e} opacity={0.14} />

          {/* Axes */}
          <line x1={mL} y1={mT}     x2={mL}     y2={H - mB} stroke={T.border} strokeWidth={1.5} />
          <line x1={mL} y1={H - mB} x2={W - mR} y2={H - mB} stroke={T.border} strokeWidth={1.5} />

          {/* Power curve */}
          <path d={pwPath} fill="none" stroke={T.eo_gap} strokeWidth={1.8} strokeDasharray="5,3" opacity={0.85} />
          {/* J-V curve */}
          <path d={ivPath} fill="none" stroke={T.eo_e}  strokeWidth={2.5} />

          {/* Voc line & label (placed to the right of Voc, completely clear of Vmpp dashed line) */}
          <line x1={xV(Voc)} y1={yJ(0)} x2={xV(Voc)} y2={H - mB - 38} stroke={T.eo_hole} strokeWidth={1.5} strokeDasharray="5,3" />
          <text x={Voc < 0.94 ? xV(Voc) + 8 : xV(Voc) - 8} y={H - mB - 26} textAnchor={Voc < 0.94 ? "start" : "end"} fontSize={12} fontWeight="500" fill={T.eo_hole}>Voc</text>
          <text x={Voc < 0.94 ? xV(Voc) + 8 : xV(Voc) - 8} y={H - mB - 10} textAnchor={Voc < 0.94 ? "start" : "end"} fontSize={11.5} fill={T.eo_hole}>{Voc.toFixed(3)} V</text>

          {/* Jsc line */}
          <line x1={mL} y1={yJ(Jsc)} x2={W - mR} y2={yJ(Jsc)} stroke={T.eo_cond} strokeWidth={1.5} strokeDasharray="5,3" />
          <text x={mL + 8} y={yJ(Jsc) - 7} textAnchor="start" fontSize={12} fontWeight="500" fill={T.eo_cond}>Jsc</text>

          {/* MPP dot + cross-hairs (label sits cleanly inside MPP box below-left of dot, clear of both lines) */}
          <line x1={xV(Vmpp)} y1={yJ(Jmpp)} x2={xV(Vmpp)} y2={H - mB} stroke={T.eo_photon} strokeWidth={1} strokeDasharray="3,3" opacity={0.6} />
          <line x1={mL}       y1={yJ(Jmpp)} x2={xV(Vmpp)} y2={yJ(Jmpp)} stroke={T.eo_photon} strokeWidth={1} strokeDasharray="3,3" opacity={0.6} />
          <circle cx={xV(Vmpp)} cy={yJ(Jmpp)} r={5.5} fill={T.eo_photon} />
          <text x={xV(Vmpp) - 10} y={yJ(Jmpp) + 20} textAnchor="end" fontSize={12} fill={T.eo_photon} fontWeight="500">MPP</text>

          {/* Tick labels */}
          {[0.2, 0.4, 0.6, 0.8, 1.0].map(v => (
            <g key={v}>
              <line x1={xV(v)} y1={H - mB} x2={xV(v)} y2={H - mB + 5} stroke={T.muted} strokeWidth={1} />
              <text x={xV(v)} y={H - mB + 20} textAnchor="middle" fontSize={12} fill={T.muted}>{v.toFixed(1)}</text>
            </g>
          ))}
          {[10, 20, 30, 40, 50, 60].filter(j => j < Jmax).map(j => (
            <g key={j}>
              <line x1={mL - 5} y1={yJ(j)} x2={mL} y2={yJ(j)} stroke={T.muted} strokeWidth={1} />
              <text x={mL - 10} y={yJ(j) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{j}</text>
            </g>
          ))}

          <text x={18} y={mT + pH / 2} textAnchor="middle" fontSize={12.5} fill={T.muted}
            transform={`rotate(-90,18,${mT + pH / 2})`}>J (mA/cm²)</text>
          <text x={mL + pW / 2} y={H - 10} textAnchor="middle" fontSize={12.5} fill={T.muted}>Voltage (V)</text>

          {/* Legend */}
          <line x1={mL + 8} y1={mT + 10} x2={mL + 28} y2={mT + 10} stroke={T.eo_e} strokeWidth={2.5} />
          <text x={mL + 34} y={mT + 14} fontSize={12} fill={T.muted}>J-V</text>
          <line x1={mL + 74} y1={mT + 10} x2={mL + 94} y2={mT + 10} stroke={T.eo_gap} strokeWidth={1.8} strokeDasharray="4,3" />
          <text x={mL + 100} y={mT + 14} fontSize={12} fill={T.muted}>Power</text>
        </svg>

        <div style={{ marginTop: 12, background: T.panel, border: `1px solid ${T.border}`, borderRadius: 8, padding: 14 }}>
          <div style={{ fontSize: 13, marginBottom: 6 }}>
            <b>Defects (V<sub>Cd</sub>):</b> <span style={{ color: T.eo_gap, fontFamily: "monospace" }}>{defects}</span>
          </div>
          <input type="range" min={0} max={10} step={1} value={defects}
            onChange={e => setDefects(+e.target.value)} style={{ width: "100%" }} />
          <div style={{ fontSize: 13, marginTop: 10, marginBottom: 6 }}>
            <b>Illumination:</b> <span style={{ color: T.eo_photon, fontFamily: "monospace" }}>{light.toFixed(1)} sun</span>
          </div>
          <input type="range" min={0.1} max={2.0} step={0.1} value={light}
            onChange={e => setLight(+e.target.value)} style={{ width: "100%" }} />
        </div>
      </div>

      {/* Right: metrics + explanation */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 10 }}>
          {[
            { label: "Voc",  value: `${Voc.toFixed(3)} V`,        desc: "Open-circuit voltage",       color: T.eo_hole,   tip: "When no current flows. Set by Fermi-level splitting under illumination. Reduced by recombination at defects (SRH)." },
            { label: "Jsc",  value: `${Jsc.toFixed(1)} mA/cm²`,   desc: "Short-circuit current",      color: T.eo_cond,   tip: "At zero voltage. One absorbed photon → one electron swept to contact. CdTe's direct gap gives Jsc ≈ 30 mA/cm² in just 2 µm." },
            { label: "FF",   value: `${(FF * 100).toFixed(1)}%`,   desc: "Fill Factor",                color: T.eo_e,      tip: "MPP rectangle ÷ (Jsc × Voc) rectangle. Defects and series resistance both reduce FF by rounding the knee of the curve." },
            { label: "η",    value: `${eta.toFixed(1)}%`,          desc: "Efficiency",                 color: T.eo_photon, tip: "η = FF × Voc × Jsc / Pin. Move the defect slider to watch all four metrics fall together as recombination worsens." },
          ].map(m => (
            <div key={m.label} style={{ background: T.panel, border: `1px solid ${T.border}`, borderRadius: 8, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
                <span style={{ fontSize: 13.5, fontWeight: 500, color: m.color }}>{m.label}</span>
                <span style={{ fontSize: 16, fontWeight: 500, color: m.color, fontFamily: "monospace" }}>{m.value}</span>
              </div>
              <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 4, fontWeight: 500 }}>{m.desc}</div>
              <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.65 }}>{m.tip}</div>
            </div>
          ))}
        </div>

        <div style={{ background: T.panel, border: `1px solid ${T.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ fontSize: 14.5, fontWeight: 500, color: T.eo_e, marginBottom: 12 }}>How to Read a J-V Curve</div>
          {[
            { label: "Left edge → Jsc",  color: T.eo_cond,   text: "The current at zero voltage. Every absorbed photon contributes. CdTe's direct 1.44 eV gap means 99% of above-gap photons are absorbed in ~2 µm — giving a high Jsc from a very thin film." },
            { label: "Right edge → Voc", color: T.eo_hole,   text: "The voltage at zero current, governed by the diode equation: Voc = nkT/q · ln(Jsc/J₀ + 1). Defects increase J₀ exponentially (SRH), collapsing Voc." },
            { label: "MPP dot",          color: T.eo_photon, text: "Maximum Power Point — where V × J is maximum. Your inverter tracks this point continuously. The shaded rectangle is the actual power delivered." },
            { label: "Fill Factor",      color: T.eo_e,      text: "How 'square' is the J-V curve? A perfect cell has FF ≈ 90%. Defects and contact resistance round the knee, reducing FF and wasting potential power." },
            { label: "Power curve",      color: T.eo_gap,    text: "Power is V × J (dashed). Its peak is the MPP. A sharp, tall peak means high FF. A broad, flat peak means resistive losses." },
          ].map((item, i) => (
            <div key={i} style={{ borderLeft: `3px solid ${item.color}`, paddingLeft: 12, marginBottom: 10, fontSize: 14, lineHeight: 1.75 }}>
              <span style={{ fontWeight: 500, color: item.color }}>{item.label}: </span>
              <span style={{ color: T.muted }}>{item.text}</span>
            </div>
          ))}
        </div>

        <div style={{ background: T.panel, border: `1px solid ${T.border}`, borderRadius: 8, padding: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 500, color: T.eo_photon, marginBottom: 6 }}>CdTe Record vs. Shockley–Queisser Limit</div>
          <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>
            SQ limit (1.44 eV): η ≈ 32%, Voc ≈ 1.17 V — if every recombination event radiated a photon back out.<br />
            First Solar record (2016): η = 22.1%, Voc = 0.887 V, Jsc = 30.25 mA/cm², FF = 79.4%<br />
            The ~10% gap is almost entirely non-radiative SRH recombination at V<sub>Cd</sub> and grain boundaries.
          </div>
        </div>
      </div>
    </div>
  );
}

// ── SECTION 10: MACRO PROPERTIES — CdTe ──────────────────────────────────
function MacroSection() {
  const [defects, setDefects] = useState(3);
  const totalAtoms = 64;
  const conc = defects / 32; // fraction of Cd sites

  const intrinsicLifetime = 1e-6;  // 1μs for CdTe
  const defectLifetime = intrinsicLifetime / Math.max(1, defects * 5);
  const efficiencyLoss = Math.min(17, defects * 2.5);

  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 50);
    return () => clearInterval(id);
  }, []);

  return (
    <div>
    <div style={{ display: "flex", gap: 20, flexDirection: "column" }}>
      <div style={{ flex: "0 0 300px" }}>
        <div style={sectionPanel}>
          <div style={labelUpper}>V<sub>Cd</sub> defects in 64-atom CdTe cell</div>
          <div style={{ fontSize: 36, fontWeight: 500, color: T.eo_gap, textAlign: "center", marginBottom: 8 }}>
            {defects}
          </div>
          <input type="range" min={0} max={10} step={1} value={defects}
            onChange={e => setDefects(+e.target.value)}
            style={{ width: "100%", accentColor: T.eo_gap }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: T.muted, marginTop: 4 }}>
            <span>0 (perfect)</span><span>10 V<sub>Cd</sub></span>
          </div>
          <div style={{ marginTop: 8, fontSize: 13, color: T.muted, textAlign: "center" }}>
            {defects}/32 Cd sites = {(conc * 100).toFixed(1)}%
            <br />({64 - defects} atoms, {256 - defects * 2} electrons)
          </div>
        </div>

        <svg viewBox="26 0 327 235" style={{ display: "block", width: "100%", maxWidth: 460, margin: "0 auto" }}>
          <rect width={380} height={235} fill={T.bg} rx={8} />
          {Array.from({ length: 64 }, (_, i) => {
            const row = Math.floor(i / 8);
            const col = i % 8;
            const isCd = (row + col) % 2 === 0;
            const isDefect = isCd && i < defects * 2;
            const x = 46 + col * 41;
            const y = 22 + row * 23;
            return (
              <g key={i}>
                {isDefect ? (
                  <circle cx={x} cy={y} r={7} fill="none" stroke={T.eo_gap} strokeWidth={1.8} strokeDasharray="3 2" />
                ) : (
                  <circle cx={x} cy={y} r={isCd ? 6 : 7} fill={isCd ? tint(T.eo_valence, "aa") : tint(T.eo_hole, "aa")} />
                )}
              </g>
            );
          })}
          <text x={190} y={218} textAnchor="middle" fill={T.muted} fontSize={12}>
            64-atom CdTe cell: dashed circles = V<tspan baselineShift="sub" fontSize="0.72em">Cd</tspan> vacancies
          </text>
        </svg>
        <svg viewBox="0 0 380 140" style={{ display: "block", marginTop: 10, width: "100%", maxWidth: 460, marginLeft: "auto", marginRight: "auto" }}>
          <rect width={380} height={140} fill={T.bg} rx={8} />
          <text x={190} y={22} textAnchor="middle" fill={T.muted} fontSize={13} fontWeight="500">Carrier flow through crystal</text>
          {/* Moving electrons in top & bottom lanes (clear of central trap row at y=74) */}
          {Array.from({length: 8}, (_, i) => {
            const speed = 0.8 + (i % 3) * 0.3;
            const x = ((frame * speed + i * 47) % 380);
            const y = i % 2 === 0 ? 44 : 102;
            const hitDefect = defects > 0 && i < defects && Math.sin(frame * 0.02 + i) > 0.8;
            return (
              <g key={i}>
                {!hitDefect && <circle cx={x} cy={y} r={4.5} fill={T.eo_e} opacity={0.8} />}
                {hitDefect && <circle cx={x} cy={y} r={6} fill={T.eo_hole} opacity={0.7} />}
              </g>
            );
          })}
          {/* Defect traps (opaque fill with var(--ch-on-accent) for high contrast in light & dark) */}
          {Array.from({length: Math.min(defects, 5)}, (_, i) => (
            <g key={`trap${i}`}>
              <circle cx={190 + (i - (Math.min(defects, 5) - 1) / 2) * 64} cy={74} r={12} fill={T.eo_gap} stroke={T.eo_gap} strokeWidth={1.6} />
              <text x={190 + (i - (Math.min(defects, 5) - 1) / 2) * 64} y={78} textAnchor="middle" fill="var(--ch-on-accent)" fontSize={12} fontWeight="500">V</text>
            </g>
          ))}
          <text x={190} y={128} textAnchor="middle" fill={T.muted} fontSize={12}>
            {defects === 0 ? "No traps — all carriers reach contacts" : `${defects} traps capturing carriers — reduced lifetime`}
          </text>
        </svg>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          {
            title: "Carrier Lifetime (τ)",
            icon: "⏱",
            value: defects === 0 ? "~1 μs" : `~${(defectLifetime * 1e9).toFixed(0)} ns`,
            detail: defects === 0
              ? "No traps. Maximum radiative lifetime (~1 μs for CdTe)."
              : `SRH recombination at ${defects} V_Cd traps cuts lifetime τ to ${(defectLifetime * 1e9).toFixed(0)} ns (reduced ${Math.round(intrinsicLifetime / defectLifetime)}×).`,
            color: T.eo_hole,
            change: defects === 0 ? "none" : "BAD"
          },
          {
            title: "Solar Cell Efficiency",
            value: defects === 0 ? "~32%" : `~${Math.max(8, 32 - efficiencyLoss).toFixed(0)}%`,
            detail: defects === 0
              ? "Shockley-Queisser limit for 1.44 eV. Record CdTe: 22.1% (First Solar)."
              : `−${efficiencyLoss.toFixed(0)}% points. Carriers recombine at traps before reaching contacts.`,
            color: T.eo_photon,
            change: defects === 0 ? "none" : "BAD"
          },
          {
            title: "Absorption Coefficient",
            value: "~10⁵ cm⁻¹",
            detail: "CdTe's direct gap means 99% absorption in ~2 μm. 100× thinner than Si (indirect gap, ~200 μm). Defects barely affect absorption.",
            color: T.eo_cond,
            change: "none"
          },
          {
            title: "p-type Doping (V_Cd)",
            value: defects === 0 ? "Intrinsic" : `${defects * 2} holes`,
            detail: defects === 0
              ? "No acceptors. Intrinsic carrier density ~ 10⁶ cm⁻³."
              : `Each V_Cd²⁻ vacancy contributes 2 holes, so ${defects} vacancies provide ${defects * 2} holes and p-type conductivity.`,
            color: T.eo_gap,
            change: defects === 0 ? "none" : "HUGE"
          },
          {
            title: "Lattice Constant",
            value: defects === 0 ? "a = 6.480 Å" : `a ≈ ${(6.48 - defects * 0.002).toFixed(3)} Å`,
            detail: defects === 0
              ? "Perfect CdTe zincblende with lattice constant 6.48 Å."
              : `Local relaxation near V_Cd: neighbors move inward ~0.05 Å. Average change in a: ${(defects * 0.002).toFixed(3)} Å (tiny).`,
            color: T.muted,
            change: defects > 3 ? "BAD" : "none"
          },
        ].map(({ title, icon, value, detail, color, change }) => (
          <div key={title} style={{
            padding: "12px 14px", borderRadius: 8,
            background: change !== "none" ? tint(color, "11") : T.surface,
            border: `1px solid ${change !== "none" ? tint(color, "44") : T.border}`
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <div style={{ fontSize: 14.5, fontWeight: 500, color: change !== "none" ? color : T.ink }}>{icon && <span style={{ marginRight: 6 }}>{icon}</span>}{fx(title)}</div>
              <div style={{ fontSize: 15, fontWeight: 500, color: change !== "none" ? color : T.muted, fontFamily: "monospace" }}>
                {value}
              </div>
            </div>
            <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>{fx(detail)}</div>
          </div>
        ))}

        <div style={{
          padding: "12px 16px", borderRadius: 8,
          background: tint(T.eo_gap, "11"), border: `1px solid ${tint(T.eo_gap, "44")}`
        }}>
          <div style={{ fontSize: 13.5, color: T.eo_gap, fontWeight: 500, marginBottom: 6 }}>CdTe solar cell: The defect balancing act</div>
          <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>
            V<sub>Cd</sub> is both helpful (p-type doping) and harmful (SRH recombination center).<br />
            Too few V<sub>Cd</sub> → not enough carriers → low current.<br />
            Too many V<sub>Cd</sub> → short lifetime → carriers die before reaching contacts → low voltage.<br />
            Optimal: moderate V<sub>Cd</sub> + CdCl₂ treatment to passivate grain boundaries.
          </div>
        </div>

      </div>
    </div>

        <div style={{
          background: `${tint(T.eo_hole, "11")}`, border: `1px solid ${tint(T.eo_hole, "44")}`,
          borderRadius: 8, padding: 16, fontSize: 14.5, lineHeight: 1.8, marginTop: 12
        }}>
          <div style={{ fontSize: 14.5, fontWeight: "500", color: T.eo_hole, marginBottom: 6 }}>Full Picture {"\u2192"}</div>
          <div style={{ color: T.ink, lineHeight: 1.8 }}>From individual Cd and Te atoms, through crystal bonding, band structure, and defect physics, to a working solar cell — every property traces back to the quantum mechanics of electrons. The challenge of CdTe photovoltaics is managing defects: enough V<sub>Cd</sub> for p-type doping, but not so many that recombination kills the device.</div>
        </div>
    </div>
  );
}

// ── SECTION 11: CdTe SOLAR CELL DEVICE ANIMATION ──────────────────────────
function SolarCellDeviceSection() {
  const [frame, setFrame] = useState(0);
  const [selectedLayer, setSelectedLayer] = useState(null);
  const [showPhotons, setShowPhotons] = useState(true);
  const [sunIntensity, setSunIntensity] = useState(1.0);

  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 40);
    return () => clearInterval(id);
  }, []);

  // Device layer stack (top to bottom as rendered — distinct theme-aware colors)
  const layers = [
    {
      id: "glass",
      name: "Glass Substrate",
      formula: "SiO\u2082 (soda-lime glass)",
      thickness: "~3 mm",
      color: "var(--ch-stone)",
      h: 34,
      role: "Structural support and environmental protection",
      detail: "Transparent soda-lime glass lets sunlight through while protecting the cell from moisture, oxygen, and mechanical damage. Must have low iron content to maximize transmission in the solar spectrum.",
      bandgap: "~9 eV (fully transparent)",
      iconColor: T.eo_cond
    },
    {
      id: "tco",
      name: "TCO (Front Contact)",
      formula: "SnO\u2082:F (FTO) or ITO",
      thickness: "~200-500 nm",
      color: "var(--ch-indigo)",
      h: 28,
      role: "Transparent conducting oxide \u2014 lets light in, collects electrons",
      detail: "Fluorine-doped tin oxide (FTO) or indium tin oxide (ITO). Must be simultaneously transparent (Eg > 3.5 eV) and conductive (\u03C1 ~ 10\u207B\u2074 \u03A9\u00B7cm). Acts as the n-side contact, collecting photogenerated electrons from the CdS window layer.",
      bandgap: "~3.6 eV",
      iconColor: T.eo_e
    },
    {
      id: "cds",
      name: "CdS Window Layer",
      formula: "CdS (n-type)",
      thickness: "~50-80 nm",
      color: "var(--ch-amber)",
      h: 26,
      role: "n-type partner for the p-n junction \u2014 forms the heterojunction with CdTe",
      detail: "Cadmium sulfide is an n-type semiconductor (with a 2.4 eV band gap). It forms the p-n heterojunction with CdTe. Must be thin enough to minimize parasitic absorption (photons absorbed here are lost). Deposited by chemical bath deposition (CBD). The CdS/CdTe interface is where the built-in electric field is strongest.",
      bandgap: "2.4 eV (absorbs blue/UV, transparent to red/IR)",
      iconColor: T.eo_photon
    },
    {
      id: "cdte",
      name: "CdTe Absorber",
      formula: "CdTe (p-type)",
      thickness: "~2-8 \u03BCm",
      color: "var(--ch-sage)",
      h: 88,
      role: "Absorbs sunlight and generates electron-hole pairs \u2014 the heart of the cell",
      detail: "The main absorber layer. CdTe has a direct bandgap of 1.44 eV \u2014 nearly optimal for solar energy conversion (Shockley-Queisser limit: 32.1%). Its enormous absorption coefficient (\u03B1 > 10\u2075 cm\u207B\u00B9) means 99% of above-gap photons are absorbed in just 2 \u03BCm. p-type doping comes from native V_Cd vacancies. After deposition, CdCl\u2082 treatment at ~400\u00B0C recrystallizes grains and passivates grain boundary defects.",
      bandgap: "1.44 eV (absorbs visible + near-IR)",
      iconColor: T.eo_valence
    },
    {
      id: "znte",
      name: "ZnTe Back Buffer",
      formula: "ZnTe:Cu (p\u207A-type)",
      thickness: "~50-100 nm",
      color: "var(--ch-plum)",
      h: 28,
      role: "Reduces back-contact barrier \u2014 prevents voltage loss at the rear",
      detail: "ZnTe (with a 2.26 eV band gap) doped with Cu creates a p\u207A layer that reduces the Schottky barrier between CdTe and the metal back contact. Without it, a blocking contact forms that opposes current flow (rollover in J-V curves). The Cu diffuses slightly into CdTe, creating beneficial Cu_Cd shallow acceptors near the back surface. Too much Cu causes deep traps \u2014 careful control is essential.",
      bandgap: "2.26 eV",
      iconColor: T.eo_core
    },
    {
      id: "metal",
      name: "Metal Back Contact",
      formula: "Mo, Ni, or Au",
      thickness: "~100-500 nm",
      color: "var(--ch-accent-2)",
      h: 30,
      role: "Collects holes and provides rear electrical contact",
      detail: "A metal film (typically Mo, Ni, or Au) sputtered onto the ZnTe layer. Collects holes from the CdTe absorber. Must form an ohmic (non-blocking) contact with low resistance. Molybdenum is common in production cells due to its work function match and stability. The entire device is typically deposited in superstrate configuration: light enters through the glass.",
      bandgap: "Metal (no gap)",
      iconColor: T.muted
    },
  ];

  const svgW = 680, svgH = 380;
  const stackX = 56, stackW = 244;
  let stackY = 38;

  // Pre-calculate layer positions
  const layerPositions = layers.map(l => {
    const y = stackY;
    stackY += l.h;
    return { ...l, y, yMid: y + l.h / 2 };
  });
  const totalH = stackY;

  // Photon paths (dedicated left illumination column, clear of right-aligned layer text)
  const photons = useMemo(() => {
    return Array.from({ length: 9 }, (_, i) => ({
      id: i,
      x: stackX + 12 + (i % 3) * 12,
      speed: 0.6 + (i % 3) * 0.25,
      delay: i * 18,
      absorbed: i < 7,
      absorbLayer: i < 1 ? 2 : 3,
      color: ["var(--ch-amber)", "var(--ch-accent)", "var(--ch-rust)"][i % 3]
    }));
  }, []);

  // Electron-hole pairs generated (kept in left illumination strip, clear of labels at stackX+56)
  const carriers = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => ({
      id: i,
      baseX: stackX + 16 + (i % 3) * 10
    }));
  }, []);

  const sel = selectedLayer !== null ? layerPositions.find(l => l.id === selectedLayer) : null;

  return (
    <div>
      <div style={{ display: "flex", gap: 20, flexDirection: "column" }}>
        {/* SVG Animation */}
        <div style={{ flex: "0 0 auto" }}>
          <svg viewBox={`0 0 ${svgW - 7} ${svgH - 48}`} style={{ display: "block", background: T.bg, borderRadius: 10, border: `1px solid ${T.border}`, width: "100%", maxWidth: 800, margin: "0 auto" }}>
            <defs>
              <linearGradient id="sunGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--panel)" />
                <stop offset="100%" stopColor={T.bg} />
              </linearGradient>
              <filter id="photonGlow">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              <marker id="arrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0,0 L10,5 L0,10 z" fill={T.eo_e} />
              </marker>
              <marker id="arrowBand" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0,0 L10,5 L0,10 z" fill={T.eo_e} />
              </marker>
            </defs>

            {/* Sun glow at top */}
            <rect x={stackX} y={0} width={stackW} height={34} fill="url(#sunGlow)" rx={4} />
            <text x={stackX + stackW / 2} y={22} textAnchor="middle" fontSize={13} fill="var(--ch-amber)" fontWeight={500}>
              {"\u2600\uFE0F"} Sunlight (AM1.5)
            </text>

            {/* Layer stack (opaque theme fills with var(--ch-on-accent) labels shifted right of photon column) */}
            {layerPositions.map((l, i) => {
              const isSelected = selectedLayer === l.id;
              const hoverScale = isSelected ? 2 : 0;
              return (
                <g key={l.id} onClick={() => setSelectedLayer(selectedLayer === l.id ? null : l.id)} style={{ cursor: "pointer" }}>
                  <rect x={stackX - hoverScale} y={l.y} width={stackW + hoverScale * 2} height={l.h}
                    fill={l.color} opacity={1}
                    stroke={isSelected ? T.ink : T.bg} strokeWidth={isSelected ? 2 : 0.8}
                    rx={i === 0 ? 6 : 0}
                  />
                  {/* Layer label inside (right of photon/carrier strip) */}
                  <text x={stackX + stackW / 2} y={l.yMid + (l.h > 40 ? -6 : 4)} textAnchor="middle"
                    fontSize={l.h > 40 ? 13.5 : 12} fontWeight={500} fill="var(--ch-on-accent)">
                    {l.name}
                  </text>
                  {l.h > 40 && (
                    <text x={stackX + stackW / 2} y={l.yMid + 14} textAnchor="middle"
                      fontSize={12} fill="var(--ch-on-accent)" opacity={0.9}>
                      {l.thickness}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Sun rays coming down (rendered over left illumination column, clear of labels at stackX+56) */}
            {showPhotons && photons.map(p => {
              const cycleLen = 120;
              const t = ((frame * p.speed + p.delay) % cycleLen) / cycleLen;
              const absY = layerPositions[p.absorbLayer].y + layerPositions[p.absorbLayer].h * 0.5;
              const startY = 36;
              const endY = p.absorbed ? absY : totalH + 6;
              const y = startY + t * (endY - startY);
              const opacity = sunIntensity * (p.absorbed && y > absY - 5 ? Math.max(0, 1 - (y - absY + 5) / 8) : 0.9);

              if (y > endY) return null;
              return (
                <g key={`ph${p.id}`} filter="url(#photonGlow)">
                  <line x1={p.x} y1={Math.max(startY, y - 9)} x2={p.x} y2={y} stroke="var(--ch-on-accent)" strokeWidth={2} opacity={opacity * 0.85} />
                  <circle cx={p.x} cy={y} r={2.8} fill="var(--ch-on-accent)" stroke={p.color} strokeWidth={0.8} opacity={opacity} />
                </g>
              );
            })}

            {/* Electron-hole pair generation in CdTe */}
            {showPhotons && carriers.map(c => {
              const cdteLayer = layerPositions[3]; // CdTe
              const cycleLen = 100;
              const t = ((frame * 0.5 + c.id * 25) % cycleLen) / cycleLen;

              // Electron moves UP (toward CdS/TCO)
              const eStartY = cdteLayer.y + cdteLayer.h * 0.4;
              const eEndY = layerPositions[1].yMid; // to TCO
              const eY = eStartY + t * (eEndY - eStartY);
              const eOpacity = t < 0.1 ? t / 0.1 : t > 0.85 ? (1 - t) / 0.15 : 0.8;

              // Hole moves DOWN (toward ZnTe/metal)
              const hStartY = cdteLayer.y + cdteLayer.h * 0.5;
              const hEndY = layerPositions[5].yMid; // to metal
              const hY = hStartY + t * (hEndY - hStartY);

              return (
                <g key={`carrier${c.id}`}>
                  {/* Electron (blue, moves up) */}
                  <circle cx={c.baseX - 6} cy={eY} r={3.5}
                    fill={T.eo_e} opacity={eOpacity * sunIntensity} />
                  {/* Hole (orange, moves down) */}
                  <circle cx={c.baseX + 6} cy={hY} r={3.5}
                    fill={T.eo_hole} opacity={eOpacity * sunIntensity} />
                </g>
              );
            })}

            {/* Current flow arrows on sides */}
            <g opacity={sunIntensity * 0.8}>
              {/* Electron current (up on left) */}
              <line x1={stackX - 18} y1={layerPositions[3].yMid} x2={stackX - 18} y2={layerPositions[1].y}
                stroke={T.eo_e} strokeWidth={2} markerEnd="url(#arrowBlue)" />
              <text x={24} y={layerPositions[2].yMid} fontSize={11.5} fill={T.eo_e} textAnchor="middle"
                transform={`rotate(-90,24,${layerPositions[2].yMid})`}>
                e{"\u207B"} current
              </text>

              {/* Hole current (down on right) */}
              <line x1={stackX + stackW + 18} y1={layerPositions[3].yMid} x2={stackX + stackW + 18} y2={layerPositions[5].y + layerPositions[5].h}
                stroke={T.eo_hole} strokeWidth={2} />
              <text x={stackX + stackW + 38} y={layerPositions[4].yMid} fontSize={11.5} fill={T.eo_hole} textAnchor="middle"
                transform={`rotate(90,${stackX + stackW + 38},${layerPositions[4].yMid})`}>
                h{"\u207A"} current
              </text>
            </g>

            {/* Band diagram on the right side */}
            {(() => {
              const bx = 370, bw = 290, bh = 224, by = 44;
              const bandLayers = [
                { name: "TCO", w: 44, ecTop: 0.15, evBot: 0.85, color: "var(--ch-indigo)" },
                { name: "CdS", w: 46, ecTop: 0.22, evBot: 0.70, color: "var(--ch-amber)" },
                { name: "CdTe", w: 108, ecTop: 0.35, evBot: 0.55, color: "var(--ch-sage)" },
                { name: "ZnTe", w: 46, ecTop: 0.25, evBot: 0.68, color: "var(--ch-plum)" },
                { name: "Metal", w: 46, ecTop: 0.45, evBot: 0.45, color: "var(--ch-accent-2)" },
              ];
              let bxOff = 0;
              return (
                <g>
                  <text x={bx + bw / 2} y={by - 12} textAnchor="middle" fontSize={13.5} fontWeight={500} fill={T.ink}>
                    Band Diagram
                  </text>
                  <rect x={bx} y={by} width={bw} height={bh} fill={T.surface} stroke={T.border} strokeWidth={1} rx={4} />

                  {bandLayers.map((bl, i) => {
                    const x0 = bx + bxOff;
                    bxOff += bl.w;
                    const ecY = by + bl.ecTop * bh;
                    const evY = by + bl.evBot * bh;
                    const nextBl = bandLayers[i + 1];
                    const nextX = x0 + bl.w;
                    return (
                      <g key={bl.name}>
                        {/* Conduction band */}
                        <line x1={x0} y1={ecY} x2={x0 + bl.w} y2={ecY}
                          stroke={T.eo_e} strokeWidth={2} />
                        {/* Valence band */}
                        <line x1={x0} y1={evY} x2={x0 + bl.w} y2={evY}
                          stroke={T.eo_hole} strokeWidth={2} />
                        {/* Band gap fill */}
                        <rect x={x0} y={ecY} width={bl.w} height={evY - ecY}
                          fill={bl.color} opacity={0.15} />
                        {/* Interface lines to next layer */}
                        {nextBl && (
                          <>
                            <line x1={nextX} y1={ecY} x2={nextX} y2={by + nextBl.ecTop * bh}
                              stroke={T.eo_e} strokeWidth={1} strokeDasharray="2,2" />
                            <line x1={nextX} y1={evY} x2={nextX} y2={by + nextBl.evBot * bh}
                              stroke={T.eo_hole} strokeWidth={1} strokeDasharray="2,2" />
                          </>
                        )}
                        {/* Label */}
                        <text x={x0 + bl.w / 2} y={by + bh + 20} textAnchor="middle"
                          fontSize={11.5} fill={T.muted} fontWeight={500}>{bl.name}</text>
                      </g>
                    );
                  })}

                  {/* E_c / E_v labels */}
                  <text x={bx + 8} y={by + 0.11 * bh} textAnchor="start" fontSize={12} fill={T.eo_e} fontWeight={500}>E<tspan baselineShift="sub" fontSize="0.72em">c</tspan></text>
                  <text x={bx + 8} y={by + 0.94 * bh} textAnchor="start" fontSize={12} fill={T.eo_hole} fontWeight={500}>E<tspan baselineShift="sub" fontSize="0.72em">v</tspan></text>

                  {/* Electron flow arrow in band diagram */}
                  <path d={`M${bx + 170},${by + 0.36 * bh} L${bx + 68},${by + 0.19 * bh}`}
                    stroke={T.eo_e} strokeWidth={1.8} fill="none" markerEnd="url(#arrowBand)" opacity={0.75} />
                  <text x={bx + 124} y={by + 0.21 * bh} fontSize={12} fill={T.eo_e} textAnchor="middle" fontWeight={500}>e{"\u207B"}</text>

                  <path d={`M${bx + 130},${by + 0.58 * bh} L${bx + 236},${by + 0.70 * bh}`}
                    stroke={T.eo_hole} strokeWidth={1.8} fill="none" opacity={0.75} />
                  <path d={`M${bx + 236},${by + 0.70 * bh} l-9.7,1.7 l1.96,-7.76 z`} fill={T.eo_hole} opacity={0.75} />
                  <text x={bx + 190} y={by + 0.74 * bh} fontSize={12} fill={T.eo_hole} textAnchor="middle" fontWeight={500}>h{"\u207A"}</text>

                  {/* Junction label */}
                  <line x1={bx + 90} y1={by + 6} x2={bx + 90} y2={by + bh - 24}
                    stroke={T.eo_gap} strokeWidth={1} strokeDasharray="3,3" opacity={0.55} />
                  <text x={bx + 90} y={by + bh - 8} textAnchor="middle" fontSize={11.5} fill={T.eo_gap} fontWeight={500}>p-n</text>
                </g>
              );
            })()}

            {/* External circuit (wires terminate cleanly at Load box edges) */}
            <g opacity={sunIntensity * 0.7}>
              <path d={`M${stackX - 18},${layerPositions[1].y} L${stackX - 18},${totalH + 35} L${stackX + stackW / 2 - 36},${totalH + 35}`}
                fill="none" stroke={T.muted} strokeWidth={1.5} strokeDasharray="4,3" />
              <path d={`M${stackX + stackW / 2 + 36},${totalH + 35} L${stackX + stackW + 18},${totalH + 35} L${stackX + stackW + 18},${layerPositions[5].y + layerPositions[5].h}`}
                fill="none" stroke={T.muted} strokeWidth={1.5} strokeDasharray="4,3" />
              <rect x={stackX + stackW / 2 - 36} y={totalH + 22} width={72} height={26} rx={5}
                fill={T.surface} stroke={T.muted} strokeWidth={1} />
              <text x={stackX + stackW / 2} y={totalH + 39} textAnchor="middle" fontSize={12} fill={T.muted} fontWeight={500}>
                Load
              </text>
            </g>
          </svg>

          {/* Controls */}
          <div style={{ display: "flex", gap: 12, marginTop: 10, alignItems: "center" }}>
            <label style={{ fontSize: 14, color: T.muted, display: "flex", alignItems: "center", gap: 6 }}>
              <input type="checkbox" checked={showPhotons} onChange={e => setShowPhotons(e.target.checked)} />
              Photons
            </label>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 3 }}>Sun intensity</div>
              <input type="range" min={0} max={1} step={0.05} value={sunIntensity}
                onChange={e => setSunIntensity(+e.target.value)}
                style={{ width: "100%", accentColor: "var(--ch-amber)" }} />
            </div>
          </div>
        </div>

        {/* Right panel: layer details */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={infoBox(T.eo_photon)}>
            <div style={{ fontSize: 14.5, fontWeight: 500, color: T.eo_photon, marginBottom: 6 }}>CdTe Thin-Film Solar Cell</div>
            <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.75 }}>
              Click any layer in the device stack to see its function. Photons enter from the top (glass side),
              get absorbed in CdTe, and generate electron-hole pairs separated by the built-in p-n junction field.
            </div>
          </div>

          {/* Layer cards */}
          {sel ? (
            <div style={{
              background: T.surface, borderRadius: 10, padding: 16,
              border: `2px solid ${tint(sel.iconColor, "44")}`
            }}>
              <button onClick={() => setSelectedLayer(null)} style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "6px 12px", borderRadius: 6, fontSize: 12.5,
                background: T.bg, border: `1px solid ${T.border}`,
                color: T.muted, cursor: "pointer", fontFamily: "inherit",
                marginBottom: 12
              }}>
                ← Back to all layers
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 6,
                  background: sel.color, opacity: 0.9,
                  border: `2px solid ${sel.iconColor}`
                }} />
                <div>
                  <div style={{ fontSize: 15.5, fontWeight: 500, color: sel.iconColor }}>{sel.name}</div>
                  <div style={{ fontSize: 13, color: T.muted }}>{sel.formula} | {sel.thickness}</div>
                </div>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: sel.iconColor,
                marginBottom: 6, padding: "4px 10px",
                display: "inline-block" }}>
                {sel.role}
              </div>
              <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.8, marginTop: 8 }}>
                {fx(sel.detail)}
              </div>
              <div style={{
                marginTop: 10, fontSize: 13, color: T.muted,
                fontFamily: "monospace", padding: "8px 12px",
                background: T.bg, borderRadius: 6, textAlign: "left"
              }}>
                Bandgap: {sel.bandgap}
              </div>
            </div>
          ) : (
            <div style={sectionPanel}>
              <div style={labelUpper}>Device Layer Stack (click to explore)</div>
              {layerPositions.map(l => (
                <div key={l.id} onClick={() => setSelectedLayer(l.id)} style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                  marginBottom: 6, borderRadius: 6, cursor: "pointer",
                  background: T.bg, border: `1px solid ${T.border}`,
                  transition: "all 0.15s"
                }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: 3,
                    background: l.color, opacity: 0.85, flexShrink: 0
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 500, color: T.ink }}>{l.name}</div>
                    <div style={{ fontSize: 12.5, color: T.muted }}>{l.formula} | {l.thickness}</div>
                  </div>
                  <div style={{ fontSize: 12, color: l.iconColor, fontWeight: 500, maxWidth: 440, textAlign: "right" }}>
                    {l.role.split("\u2014")[0]}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Key physics summary */}
          <div style={sectionPanel}>
            <div style={labelUpper}>How it works</div>
            <div style={{ fontSize: 13.5, color: T.ink, lineHeight: 1.75 }}>
              {[
                { step: "1", text: "Sunlight passes through glass and TCO into the cell", color: "var(--ch-accent-2)" },
                { step: "2", text: "CdS window: thin n-type layer forms the p-n junction with CdTe", color: T.eo_photon },
                { step: "3", text: "CdTe absorber: photons create electron-hole pairs (E_photon > 1.44 eV)", color: T.eo_valence },
                { step: "4", text: "Built-in field separates carriers: e\u207B \u2192 CdS/TCO, h\u207A \u2192 ZnTe/metal", color: T.eo_e },
                { step: "5", text: "ZnTe buffer prevents back-contact barrier (Schottky barrier)", color: T.eo_core },
                { step: "6", text: "External circuit: electrons flow through load, recombine with holes", color: T.muted },
              ].map(s => (
                <div key={s.step} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}>
                  <div style={{ width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 12, fontWeight: 500, color: s.color }}>{s.step}</div>
                  <div style={{ fontSize: 13.5, color: T.ink }}>{fx(s.text)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Record efficiency box */}
          <div style={{
            padding: "12px 16px", borderRadius: 8,
            background: tint(T.eo_photon, "11"), border: `1px solid ${tint(T.eo_photon, "44")}`
          }}>
            <div style={{ fontSize: 13.5, color: T.eo_photon, fontWeight: 500, marginBottom: 6 }}>Record Efficiency</div>
            <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}>
              <b style={{ color: T.eo_photon }}>22.1%</b> (First Solar, NREL certified) vs. Shockley-Queisser limit of 32.1% for 1.44 eV.<br />
              <b>Key loss:</b> V<sub>Cd</sub> recombination + CdS parasitic absorption + back-contact barrier.<br />
              <b>CdCl{"\u2082"} treatment</b> at ~400{"\u00B0"}C is the critical activation step {"\u2014"} recrystallizes CdTe grains, passivates grain boundaries, and enables {">"}20% efficiency.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── CdTe Example Module (wraps all CdTe-specific sections) ───────────────
const CDTE_SUBSECTIONS = [
  { id: "atom",    label: "Cd & Te Atoms",    color: T.eo_core,    Component: AtomSection },
  { id: "crystal", label: "Crystal & sp³",    color: T.eo_valence, Component: CrystalSection },
  { id: "bonds",   label: "Bond Nature",      color: T.eo_valence, Component: BondNatureSection },
  { id: "bands",   label: "Energy Bands",     color: T.eo_cond,    Component: BandSection },
  { id: "config",  label: "Defect Types",     color: T.eo_e,       Component: DefectConfigSection },
  { id: "defect",  label: "Defect States",    color: T.eo_gap,     Component: DefectSection },
  { id: "defect_e",label: "Defect Electrons", color: T.eo_cond,    Component: DefectElectronsSection },
  { id: "recomb",  label: "Recombination",    color: T.eo_photon,  Component: RecombinationSection },
  { id: "thermo",  label: "Defect Thermo",    color: T.eo_core,    Component: DefectThermoSection },
  { id: "macro",   label: "CdTe Solar Cell",  color: T.eo_hole,    Component: MacroSection },
  { id: "device",  label: "Device Animation", color: T.eo_photon,  Component: SolarCellDeviceSection },
];

function CdTeExampleModule() {
  const [active, setActive] = useState("atom");
  const sec = CDTE_SUBSECTIONS.find(s => s.id === active);
  const { Component } = sec;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Sub-navigation tabs */}
      <div style={{
        display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 16,
        padding: "8px 12px", background: T.panel, borderRadius: 10,
        border: `1px solid ${T.border}`
      }}>
        {CDTE_SUBSECTIONS.map((s, i) => (
          <button key={s.id} onClick={() => setActive(s.id)} style={{
            padding: "6px 12px", borderRadius: 6, fontSize: 12.5,
            border: `1px solid ${active === s.id ? s.color : T.border}`,
            background: active === s.id ? tint(s.color, "22") : T.bg,
            color: active === s.id ? s.color : T.muted,
            cursor: "pointer", fontFamily: "inherit", fontWeight: active === s.id ? 500 : 400,
            display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap"
          }}>
            {s.icon && <span style={{ fontSize: 12.5 }}>{s.icon}</span>}
            {s.label}
          </button>
        ))}
      </div>

      {/* Active sub-section */}
      <Component />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// FAQAccordion (local copy for this file)
// ═══════════════════════════════════════════════════════════════════════════
function FAQAccordion({ title, color, isOpen, onClick, children }) {
  return (
    <div style={{ borderRadius: 12, border: `1.5px solid ${isOpen ? color : T.border}`, overflow: "hidden", transition: "all 0.2s" }}>
      <button onClick={onClick} style={{ width: "100%", padding: "12px 16px", background: isOpen ? tint(color, "12") : T.surface, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ fontSize: 16, color: isOpen ? color : T.muted, fontWeight: 500, transition: "transform 0.2s", transform: isOpen ? "rotate(90deg)" : "rotate(0deg)" }}>▶</span>
        <span style={{ fontSize: 15, fontWeight: 500, color: isOpen ? color : T.ink, flex: 1 }}>{title}</span>
        {isOpen && <span style={{ fontSize: 12, color, fontWeight: 500, padding: "2px 9px", background: tint(color, "15"), borderRadius: 6 }}>Open</span>}
      </button>
      {isOpen && <div style={{ padding: "14px 18px", borderTop: `1px solid ${tint(color, "20")}`, background: T.surface }}>{children}</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CdTe SOLAR CELL MANUFACTURING — Step-by-step animated process
// ═══════════════════════════════════════════════════════════════════════════
function CdTeManufacturingSection() {
  const [openItem, setOpenItem] = useState("mfg_overview");
  const toggle = (id) => setOpenItem(openItem === id ? null : id);
  const [mfgStep, setMfgStep] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 100);
    return () => clearInterval(id);
  }, []);

  const mb = { fontFamily: "monospace", fontSize: 13, lineHeight: 1.85, background: T.surface, borderRadius: 10, padding: "14px 18px", border: `1px solid ${tint(T.border, "40")}`, marginBottom: 10, textAlign: "left" };

  const mfgSteps = [
    { title: "Step 1: Glass Substrate Preparation", color: T.eo_cond,
      analogy: "Like cleaning a window before painting — any dust particle on the glass creates a pinhole in the solar cell. Substrates are cleaned with detergent, DI water, and UV-ozone to remove organics. The glass must be optically transparent (soda-lime or aluminosilicate, 2-3 mm thick).",
      details: "Soda-lime glass is cheap but Na diffusion can dope CdTe. Aluminosilicate (more expensive) avoids this. Substrate size: 60×120 cm² for production, 2.5×2.5 cm² for lab. Cleaning: ultrasonic in acetone → IPA → DI water → UV-ozone 15 min.",
      params: "Glass thickness: 2-3 mm | Transmittance: >90% at 400-850 nm | Roughness: <1 nm RMS" },
    { title: "Step 2: TCO Deposition (Front Contact)", color: "var(--ch-accent-2)",
      analogy: "Like laying down a transparent electrical highway. The TCO (typically FTO or ITO) must be both electrically conductive and optically transparent — a rare combination. Light passes through, but electrons have a clear road to the external circuit.",
      details: "FTO (SnO₂:F) deposited by APCVD at 500°C from SnCl₄ + HF precursors. Sheet resistance ~8 Ω/□, transparency >80%. ITO (In₂O₃:Sn) is better optically but more expensive. The TCO surface roughness scatters light (light trapping).",
      params: "R_sheet: 8-15 Ω/□ | Thickness: 300-500 nm | Carrier density: ~10²⁰ cm⁻³" },
    { title: "Step 3: CdS Buffer Layer", color: T.eo_photon,
      analogy: "Like a diplomatic ambassador between two countries. CdS (with a 2.4 eV band gap) sits between the TCO and CdTe, forming the n-type partner of the p-n junction. It's thin enough (50-80 nm) that most light passes through to CdTe, but thick enough to prevent shunting.",
      details: "Deposited by Chemical Bath Deposition (CBD): CdSO₄ + thiourea in NH₄OH at 65°C for 12 min. Or by sputtering/CSS. CBD gives the best junction quality because it conformally coats the rough TCO. Too thick → absorbs blue light (parasitic). Too thin → pinholes → shunts.",
      params: "Thickness: 50-80 nm | E_g: 2.4 eV | Type: n-type (~10¹⁷ cm⁻³) | Method: CBD at 65°C" },
    { title: "Step 4: CdTe Absorber Deposition", color: T.eo_gap,
      analogy: "Like pouring the main ingredient into the cake pan. This is where the magic happens — the CdTe layer absorbs sunlight and generates electron-hole pairs. Close-Space Sublimation (CSS) heats CdTe powder to ~600°C in vacuum; atoms sublime and recrystallize on the substrate above.",
      details: "CSS: source at 600-640°C, substrate at 550-580°C, gap ~2 mm, N₂/O₂ ambient at 1-20 Torr. Deposition rate: 1-5 μm/min. Vapor Transport Deposition (VTD) used in production (First Solar). As-deposited grains are small (1-2 μm) with many grain boundaries — not yet good for solar cells.",
      params: "Thickness: 3-5 μm | E_g: 1.44 eV | Crystal: zinc-blende | Grain size: 1-2 μm (as-deposited)" },
    { title: "Step 5: CdCl₂ Activation Treatment", color: T.eo_hole,
      analogy: "Like annealing steel — heating with a catalyst that reorganizes the internal structure. CdCl₂ treatment is THE critical step. It recrystallizes CdTe grains from 1-2 μm to 5-10 μm, passivates grain boundaries with Cl, and activates p-type doping. Without this step, efficiency drops from ~18% to ~5%.",
      details: "Apply CdCl₂ solution (saturated in methanol) or evaporate CdCl₂ onto CdTe surface. Anneal at 380-420°C for 20-30 min in dry air. Cl diffuses along grain boundaries, promotes recrystallization via vapor-phase transport. CdCl₂ acts as a flux — lowers the activation energy for grain boundary motion. Rinse with DI water to remove excess CdCl₂.",
      params: "Temperature: 390-420°C | Time: 20-30 min | Ambient: dry air | Grain growth: 1→5-10 μm" },
    { title: "Step 6: Cu Doping & Back Contact", color: T.eo_core,
      analogy: "Like adding a pinch of spice to finish the dish. A tiny amount of Cu (~3 nm) is evaporated onto CdTe, then annealed at 200°C. Cu substitutes on Cd sites (Cu_Cd) creating a shallow acceptor that boosts p-type doping from ~10¹³ to ~10¹⁴-10¹⁵ cm⁻³. Too much Cu → deep traps → degradation.",
      details: "Evaporate 1-5 nm Cu, then 40 nm Au (or graphite/Mo). Anneal at 150-200°C for 20-45 min in N₂. Cu diffuses into CdTe — Cu_Cd is the primary acceptor. Back contact must be ohmic: CdTe has high electron affinity (4.3 eV) making ohmic contact difficult. ZnTe:Cu or Te-rich surface helps.",
      params: "Cu thickness: 1-5 nm | Anneal: 150-200°C, 20-45 min | Back metal: Au, Mo, or graphite" },
    { title: "Step 7: Characterization & Testing", color: T.eo_cond,
      analogy: "Like a doctor's checkup — measure everything to see if the patient (solar cell) is healthy. J-V curves measure efficiency, EQE shows which wavelengths are collected, DLTS finds deep traps, PL identifies defect levels, and C-V profiling maps the doping profile.",
      details: "J-V under AM1.5G (100 mW/cm²): gives Voc, Jsc, FF, η. EQE(λ): photon-to-electron conversion vs wavelength. Dark J-V: reveals diode ideality factor n and recombination mechanism. DLTS: trap depth and density. PL at 10K: defect identification. C-V: doping profile N_A(x).",
      params: "Best lab cell: Voc=0.887 V, Jsc=31.7 mA/cm², FF=79.4%, η=22.1% (First Solar, 2016)" },
    { title: "Step 8: Module Assembly & Encapsulation", color: "var(--ch-accent-2)",
      analogy: "Like framing a painting and sealing it behind glass. Individual cells are scribed into series-connected strings (P1-P2-P3 laser scribing), then encapsulated between glass sheets with EVA lamination. The module must survive 25+ years of sun, rain, hail, and temperature cycling.",
      details: "Monolithic integration: P1 scribe (laser, through TCO), P2 scribe (mechanical, through CdTe), P3 scribe (laser, through back contact). This creates series-connected cells without wires. Encapsulation: front glass / EVA / cell / EVA / back glass. Lamination at 150°C, 15 min. Edge seal prevents moisture ingress.",
      params: "Module efficiency: 18-19% | Size: 60×120 cm² | Lifetime: 25+ years | Degradation: <0.5%/year" },
  ];

  const step = mfgSteps[mfgStep];

  // Layer stack animation positions
  const layerStack = [
    { label: "Glass", y: 230, h: 36, color: "var(--ch-accent-2)", active: mfgStep >= 0 },
    { label: "TCO (FTO)", y: 204, h: 26, color: "color-mix(in srgb, var(--ch-accent) 50%, transparent)", active: mfgStep >= 1 },
    { label: "CdS (n)", y: 184, h: 20, color: tint(T.eo_photon, "90"), active: mfgStep >= 2 },
    { label: "CdTe (p)", y: 124, h: 60, color: tint(T.eo_gap, "80"), active: mfgStep >= 3 },
    { label: "Back Contact", y: 98, h: 26, color: tint(T.eo_core, "90"), active: mfgStep >= 5 },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <FAQAccordion title="Overview: How a CdTe Solar Cell is Made" color={T.eo_hole} isOpen={openItem === "mfg_overview"} onClick={() => toggle("mfg_overview")}>
        <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink, marginBottom: 12 }}>
          Building a CdTe solar cell is like making a layered cake — each layer has a specific purpose, and the order matters. Glass (foundation) → TCO (transparent conductor) → CdS (n-type partner) → CdTe (light absorber) → CdCl₂ treatment (the secret sauce) → Cu doping + back contact → testing → encapsulation. Every step involves precise control of temperature, time, and chemistry.
        </div>
        <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink }}>
          CdTe solar cells use the <strong>superstrate</strong> configuration: light enters through the glass. This is opposite to Si cells (substrate configuration). The manufacturing flow takes ~2 hours from glass to finished cell. First Solar produces ~3 GW/year using Vapor Transport Deposition (VTD) — the fastest thin-film deposition technology.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginTop: 12 }}>
          {[
            { label: "Record η", value: "22.1%", color: T.eo_gap },
            { label: "Band gap", value: "1.44 eV", color: T.eo_cond },
            { label: "Absorber", value: "3-5 μm", color: T.eo_core },
            { label: "Module life", value: "25+ yrs", color: "var(--ch-accent-2)" },
          ].map(item => (
            <div key={item.label} style={{ padding: "8px", textAlign: "center" }}>
              <div style={{ fontSize: 17, fontWeight: 500, color: item.color }}>{item.value}</div>
              <div style={{ fontSize: 12, color: T.muted }}>{item.label}</div>
            </div>
          ))}
        </div>
      </FAQAccordion>

      <FAQAccordion title="Interactive: Step-by-Step Manufacturing (click each step)" color={T.eo_cond} isOpen={openItem === "mfg_steps"} onClick={() => toggle("mfg_steps")}>
        {/* Step selector buttons */}
        <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
          {mfgSteps.map((s, i) => (
            <button key={i} onClick={() => setMfgStep(i)} style={{
              padding: "6px 12px", borderRadius: 8, border: `2px solid ${mfgStep === i ? s.color : T.border}`,
              background: mfgStep === i ? tint(s.color, "18") : T.bg, color: mfgStep === i ? s.color : T.muted,
              cursor: "pointer", fontSize: 12.5, fontFamily: "inherit", fontWeight: mfgStep === i ? 500 : 400, transition: "all 0.2s"
            }}>Step {i + 1}</button>
          ))}
        </div>

        {/* Analogy box */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 14.5, fontWeight: 500, color: step.color, marginBottom: 6 }}>{step.title}</div>
          <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink }}>{fx(step.analogy)}</div>
        </div>

        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {/* Animated layer stack */}
          <div style={{ flex: "0 0 280px" }}>
            <svg viewBox="0 0 337 315" style={{ background: T.bg, borderRadius: 10, border: `1px solid ${T.border}`, display: "block", width: "100%", maxWidth: 460, margin: "0 auto" }}>
              <text x={168} y={24} textAnchor="middle" fill={T.ink} fontSize={14} fontWeight={500}>CdTe Cell Cross-Section</text>

              {/* Sunlight arrows */}
              {mfgStep >= 3 && [56, 98, 140, 182, 224].map((x, i) => (
                <line key={i} x1={x} y1={36} x2={x} y2={56 + (tick * 2 + i * 10) % 15} stroke={T.eo_photon} strokeWidth={1.6} opacity={0.45 + 0.3 * Math.sin(tick * 0.1 + i)} strokeDasharray="4 3" />
              ))}
              {mfgStep >= 3 && <text x={254} y={56} fill={T.eo_photon} fontSize={12} fontWeight={500}>light</text>}

              {/* Layer stack */}
              {layerStack.map((layer, i) => layer.active && (
                <g key={i}>
                  <rect x={28} y={layer.y} width={214} height={layer.h} rx={3} fill={layer.color} stroke={"color-mix(in srgb, var(--ink) 19%, transparent)"} strokeWidth={0.6}>
                    {i === mfgStep && <animate attributeName="opacity" values="0.5;1;0.5" dur="1.5s" repeatCount="indefinite" />}
                  </rect>
                  <text x={254} y={layer.y + layer.h / 2 + 4} fill={T.ink} fontSize={12} fontWeight={i === mfgStep ? 500 : 400}>{layer.label}</text>
                </g>
              ))}

              {/* CdCl2 treatment visualization */}
              {mfgStep === 4 && <>
                <text x={135} y={84} textAnchor="middle" fill={T.eo_hole} fontSize={12} fontWeight={500}>CdCl₂ + 400°C</text>
                {[64, 108, 152, 196].map((x, i) => (
                  <circle key={i} cx={x} cy={135 + 5 * Math.sin(tick * 0.15 + i)} r={2.5} fill={T.eo_hole}>
                    <animate attributeName="cy" values={`${132};${174};${132}`} dur="2s" repeatCount="indefinite" begin={`${i * 0.3}s`} />
                  </circle>
                ))}
                <text x={135} y={294} textAnchor="middle" fill={T.muted} fontSize={12}>Cl diffuses → grains grow 1→10 μm</text>
              </>}

              {/* Cu diffusion */}
              {mfgStep === 5 && <>
                {[68, 112, 156, 200].map((x, i) => (
                  <circle key={i} cx={x} cy={126 + (tick * 1.5 + i * 8) % 52} r={2.5} fill={T.eo_core}>
                    <animate attributeName="opacity" values="1;0.3;1" dur="1.5s" repeatCount="indefinite" begin={`${i * 0.2}s`} />
                  </circle>
                ))}
                <text x={135} y={84} textAnchor="middle" fill={T.eo_core} fontSize={12} fontWeight={500}>Cu diffusing into CdTe</text>
              </>}

              {/* Characterization */}
              {mfgStep === 6 && <>
                <text x={135} y={84} textAnchor="middle" fill={T.eo_cond} fontSize={12.5} fontWeight={500}>Testing</text>
                <text x={135} y={294} textAnchor="middle" fill={T.muted} fontSize={12}>J-V, EQE, DLTS, PL, C-V</text>
              </>}

              {/* Encapsulation */}
              {mfgStep === 7 && <>
                <rect x={24} y={88} width={222} height={186} rx={6} fill="none" stroke="var(--ch-plum)" strokeWidth={3} strokeDasharray="6 3" />
                <text x={135} y={298} textAnchor="middle" fill="var(--ch-plum)" fontSize={12.5} fontWeight={500}>Encapsulated — 25+ year lifetime</text>
              </>}

              {/* e-h pair generation animation */}
              {mfgStep === 3 && <>
                <circle cx={96 + (tick * 3) % 90} cy={150} r={3.5} fill={T.eo_e}>
                  <animate attributeName="cy" values="150;134;150" dur="1s" repeatCount="indefinite" />
                </circle>
                <circle cx={128 + (tick * 2) % 70} cy={164} r={3.5} fill={T.eo_hole}>
                  <animate attributeName="cy" values="164;176;164" dur="1s" repeatCount="indefinite" />
                </circle>
                <text x={135} y={294} textAnchor="middle" fill={T.muted} fontSize={12}>e⁻/h⁺ pairs generated in CdTe</text>
              </>}
            </svg>
          </div>

          {/* Details panel */}
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ background: T.surface, borderRadius: 8, padding: 14, border: `1px solid ${T.border}`, marginBottom: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: step.color, marginBottom: 6 }}>Process Details</div>
              <div style={{ fontSize: 14.5, lineHeight: 1.75, color: T.ink }}>{fx(step.details)}</div>
            </div>
            <div style={{ background: tint(step.color, "08"), borderRadius: 8, padding: "10px 14px", border: `1px solid ${tint(step.color, "15")}` }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: step.color, marginBottom: 4 }}>Key Parameters</div>
              <div style={{ fontSize: 12.5, color: T.ink, fontFamily: "monospace", lineHeight: 1.8, textAlign: "left" }}>{fx(step.params)}</div>
            </div>
          </div>
        </div>
      </FAQAccordion>

      <FAQAccordion title="The CdCl₂ Treatment — Why It's the Most Important Step" color={T.eo_hole} isOpen={openItem === "mfg_cdcl2"} onClick={() => toggle("mfg_cdcl2")}>
        <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink, marginBottom: 12 }}>
          Without CdCl₂ treatment, CdTe solar cells are only ~5% efficient. With it, they reach 22%+. This single step is responsible for a 4× improvement. It{"'"}s the "secret sauce" of CdTe technology — and it took decades to fully understand why it works.
        </div>
        <div style={mb}>
          <span style={{ color: T.eo_hole, fontWeight: 500 }}>What CdCl₂ treatment does — 5 simultaneous effects:</span><br /><br />
          {"  1. GRAIN GROWTH: 1-2 μm → 5-10 μm (fewer grain boundaries)"}<br />
          {"     Mechanism: Cl lowers grain boundary energy → grains coalesce"}<br />
          {"     Analogy: like soap reducing surface tension → small bubbles merge"}<br /><br />
          {"  2. GRAIN BOUNDARY PASSIVATION: Cl segregates to GBs"}<br />
          {"     Cl atoms fill dangling bonds at GBs → removes mid-gap states"}<br />
          {"     Analogy: like caulking cracks in a wall"}<br /><br />
          {"  3. CdS INTERMIXING: CdS₁₋ₓTeₓ alloy at interface"}<br />
          {"     Reduces lattice mismatch (CdS: 5.83 Å, CdTe: 6.48 Å)"}<br />
          {"     Analogy: like blending two colors at the border for a smooth transition"}<br /><br />
          {"  4. p-TYPE ACTIVATION: Cd vacancies form, act as acceptors"}<br />
          {fx("     V_Cd concentration increases with Cl treatment")}<br />
          {"     Hole density: 10¹³ → 10¹⁴ cm⁻³"}<br /><br />
          {"  5. STACKING FAULT REMOVAL: Cl removes planar defects"}<br />
          {"     Twin boundaries and stacking faults annealed out"}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[
            { label: "Without CdCl₂", value: "~5%", sub: "Small grains, many GBs, unpassivated", color: T.eo_gap },
            { label: "With CdCl₂", value: "~20%+", sub: "Large grains, passivated GBs, activated", color: "var(--ch-accent-2)" },
          ].map(item => (
            <div key={item.label} style={{ padding: "12px", textAlign: "center" }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: item.color }}>{item.label}</div>
              <div style={{ fontSize: 22, fontWeight: 500, color: item.color, margin: "4px 0" }}>{item.value}</div>
              <div style={{ fontSize: 12.5, color: T.muted }}>{item.sub}</div>
            </div>
          ))}
        </div>
      </FAQAccordion>

      <FAQAccordion title="Numerical Example: Full Cell Fabrication Parameters" color={T.eo_cond} isOpen={openItem === "mfg_numerical"} onClick={() => toggle("mfg_numerical")}>
        <div style={mb}>
          <span style={{ color: T.eo_cond, fontWeight: 500, fontSize: 14 }}>Complete recipe for a 20%+ CdTe cell:</span><br /><br />

          <span style={{ color: T.eo_cond, fontWeight: 500 }}>Layer 1: FTO/glass</span><br />
          {fx("  SnO₂:F by APCVD at 500°C | 400 nm | R_sh = 8 Ω/□ | T = 82%")}<br /><br />

          <span style={{ color: T.eo_photon, fontWeight: 500 }}>Layer 2: CdS buffer</span><br />
          {"  CBD: 0.015M CdSO₄ + 0.15M thiourea + 1.5M NH₄OH"}<br />
          {"  T = 65°C, t = 12 min → 70 nm film"}<br />
          {"  Post-anneal: 400°C, 10 min, air (densifies film)"}<br /><br />

          <span style={{ color: T.eo_gap, fontWeight: 500 }}>Layer 3: CdTe absorber</span><br />
          {"  CSS: source 625°C, substrate 565°C, gap 2 mm"}<br />
          {"  Ambient: 2 Torr N₂ + 0.1 Torr O₂"}<br />
          {"  Rate: 3 μm/min → 4 μm in 80 s"}<br /><br />

          <span style={{ color: T.eo_hole, fontWeight: 500 }}>Step 4: CdCl₂ activation</span><br />
          {"  Saturated CdCl₂ in methanol, spin-coat or dip"}<br />
          {"  Anneal: 400°C, 25 min, dry air (20% O₂, 80% N₂)"}<br />
          {"  Grain growth: 1.5 μm → 8 μm average"}<br />
          {"  Rinse: DI water × 3, N₂ dry"}<br /><br />

          <span style={{ color: T.eo_core, fontWeight: 500 }}>Step 5: Back contact</span><br />
          {"  Etch: NP etch (HNO₃:H₃PO₄:H₂O = 1:88:40) for 30s → Te-rich surface"}<br />
          {"  Evaporate: 3 nm Cu / 40 nm Au at 10⁻⁶ Torr"}<br />
          {"  Anneal: 200°C, 30 min, N₂ → Cu diffuses ~200 nm into CdTe"}<br /><br />

          <span style={{ color: "var(--ch-accent-2)", fontWeight: 500 }}>Result:</span><br />
          {"  Voc = 0.86 V | Jsc = 29.5 mA/cm² | FF = 78% | η = 19.8%"}<br />
          {"  Diode: n = 1.6, J₀ = 2×10⁻¹⁰ A/cm²"}<br />
          {fx("  Doping: N_A ≈ 2×10¹⁴ cm⁻³ (from C-V)")}<br />
          {"  Lifetime: τ = 3 ns (from TRPL)"}
        </div>
      </FAQAccordion>

      <FAQAccordion title="Common Failure Modes & How to Fix Them" color={T.eo_gap} isOpen={openItem === "mfg_failures"} onClick={() => toggle("mfg_failures")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[
            { problem: "Low Voc (< 0.8 V)", cause: "Too many deep traps (V_Cd, Te_Cd). Insufficient CdCl₂ treatment or excess Cu.", fix: "Optimize CdCl₂ time/temp. Reduce Cu to 1-2 nm. Add MgZnO buffer instead of CdS.", color: T.eo_gap },
            { problem: "Low Jsc (< 25 mA/cm²)", cause: "CdS too thick (absorbs blue light). CdTe too thin. Poor light trapping.", fix: "Reduce CdS to 50 nm or use MgZnO. Increase CdTe to 4+ μm. Texture TCO surface.", color: T.eo_photon },
            { problem: "Low FF (< 70%)", cause: "High series resistance (bad back contact) or shunting (pinholes in CdS).", fix: "NP etch before back contact. Ensure CdS fully covers TCO. Check for scribing damage.", color: T.eo_cond },
            { problem: "Shunting (J_dark too high)", cause: "Pinholes in CdS expose TCO to CdTe, creating a direct metal-semiconductor contact.", fix: "Increase CdS thickness to 80+ nm. Or add high-resistivity buffer (MgZnO, ZnSnO).", color: T.eo_hole },
            { problem: "Degradation over time", cause: "Cu migration from back contact through CdTe creates deep donor Cu_i near the junction.", fix: "Use diffusion barrier (ZnTe) between Cu and CdTe. Limit Cu to 1-2 nm. Proper encapsulation.", icon: "⏰", color: T.eo_core },
            { problem: "Roll-over in J-V curve", cause: "Back contact barrier (Schottky barrier at CdTe/metal interface).", fix: "Te-rich surface etch + Cu/Au contact. Or use ZnTe:Cu intermediate layer.", color: "var(--ch-accent-2)" },
          ].map(item => (
            <div key={item.problem} style={{ background: tint(item.color, "06"), borderRadius: 10, padding: "12px 16px", border: `1px solid ${tint(item.color, "15")}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                {item.icon && <span style={{ fontSize: 14 }}>{item.icon}</span>}
                <span style={{ fontSize: 14, fontWeight: 500, color: item.color }}>{fx(item.problem)}</span>
              </div>
              <div style={{ fontSize: 14, color: T.ink, lineHeight: 1.75, marginBottom: 4 }}><strong>Cause:</strong> {fx(item.cause)}</div>
              <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.75 }}><strong>Fix:</strong> {fx(item.fix)}</div>
            </div>
          ))}
        </div>
      </FAQAccordion>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CHAPTER 2: CdTe SOLAR CELL MODULE (CdTe + N-type + P-type tabs)
// ═══════════════════════════════════════════════════════════════════════════
const CDTE_SOLAR_SECTIONS = [
  { id: "atom",    label: "Cd & Te Atoms",        color: T.eo_core,    Component: AtomSection,              nextReason: "Cd and Te atoms have defined electron configurations that dictate how they interact. The next step is to see how these atoms arrange into the zinc-blende crystal lattice — the structural foundation from which every other CdTe property is derived." },
  { id: "crystal", label: "Crystal & sp³",        color: T.eo_valence, Component: CrystalSection,           nextReason: "The sp³ tetrahedral arrangement is established. Now we ask: what holds these atoms in place? Understanding the mixed ionic-covalent bond character of CdTe explains its bandgap magnitude, mechanical stability, and why defects form as they do." },
  { id: "bonds",   label: "Bond Nature",          color: T.eo_valence, Component: BondNatureSection,        nextReason: "Atomic bonds, viewed quantum mechanically across the periodic crystal, smear into continuous energy bands via Bloch's theorem. The bonding orbitals form the valence band; antibonding orbitals form the conduction band — giving CdTe its 1.44 eV direct gap." },
  { id: "bands",   label: "Energy Bands",         color: T.eo_cond,    Component: BandSection,              nextReason: "Pure CdTe has a 1.44 eV gap but no free carriers. Controlled conductivity requires doping. The next section covers both n-type and p-type doping in CdTe — showing which dopants are used, how they shift the Fermi level, and how they set up the p-n junction." },
  { id: "doping",  label: "Doping (N & P type)",  color: "var(--ch-accent-2)",    Component: DopingModule, nextReason: "Dopants are atoms added on purpose. The crystal also has its own native defects, such as missing or extra Cd and Te atoms, which also act as donors and acceptors." },
  { id: "config",  label: "Defect Types",         color: T.eo_e,       Component: DefectConfigSection,      nextReason: "Each defect type leaves its own levels in the gap. The next topic takes the Cd vacancy and shows its four dangling-bond levels, how they fill with electrons, and its transition levels." },
  { id: "defect",  label: "Defect States",        color: T.eo_gap,     Component: DefectSection,            nextReason: "The vacancy levels hold a fixed number of electrons. The next topic counts the electrons for each defect, the NELECT value in VASP, and shows why the Cd vacancy makes CdTe p-type while the Cd interstitial makes it n-type." },
  { id: "defect_e",label: "Defect Electrons",     color: T.eo_cond,    Component: DefectElectronsSection,   nextReason: "Electron counting tells us what each defect does. How many of each defect form depends on the growth conditions, which set the formation energy." },
  { id: "thermo",  label: "Defect Thermo",        color: T.eo_core,    Component: DefectThermoSection,      nextReason: "Formation energies set how many Cd vacancies and Cd-on-Te antisites are present. Deep levels from these defects capture carriers, and the next topic shows how that recombination works." },
  { id: "recomb",  label: "Recombination",        color: T.eo_photon,  Component: RecombinationSection,     nextReason: "Recombination through defects shortens the carrier lifetime. The next topic follows that loss to the cell: how the number of Cd vacancies changes lifetime and efficiency." },
  { id: "macro",   label: "CdTe Solar Cell",      color: T.eo_hole,    Component: MacroSection,             nextReason: "With defect physics established, we can now plot the full J-V curve — showing exactly how Voc, Jsc, fill factor, and efficiency emerge from the atomic-scale physics we've been building up." },
  { id: "ivcurve", label: "J-V Curve & Efficiency", color: "var(--ch-accent-2)",    Component: IVCurveSection,           nextReason: "The J-V curve summarises all device physics in one plot. The Device Animation shows all of these microscopic processes — photon absorption, carrier generation, drift, and collection — happening simultaneously in real time." },
  { id: "device",  label: "Device Animation",     color: T.eo_photon,  Component: SolarCellDeviceSection,   nextReason: "The device animation shows how the layer stack works. Manufacturing shows how that stack is built, from the glass substrate through CdCl₂ activation and the Cu back contact to the finished module." },
  { id: "manufacturing", label: "Manufacturing", color: "var(--ch-accent-2)", Component: CdTeManufacturingSection, nextReason: "A finished module still changes in the field. The Degradation Movie shows CdTe cells aging under light, heat, moisture and mechanical stress." },
  { id: "degradation", label: "Degradation Movie", color: "var(--ch-accent-2)", Component: SolarCellDegradationMovie, nextReason: "Degradation is driven by defects that form and move. The DefectDB movie shows how DFT and machine-learned force fields are used to compute such defects at scale." },
  { id: "defectmovie", label: "Movie",  color: "var(--ch-accent-2)",    Component: DefectMovieModule,        nextReason: "The movie closes the chapter. The Force Fields chapter covers the interatomic potentials, classical and machine-learned, that make such large defect calculations possible." },
];

function CdTeSolarCellModule({ references = [] }) {
  const [active, setActive] = useState("atom");
  const sec = CDTE_SOLAR_SECTIONS.find(s => s.id === active);
  const { Component } = sec;
  const secIdx = CDTE_SOLAR_SECTIONS.findIndex(s => s.id === active);

  return (
    <ChapterShell
      blocks={[]}
      sections={CDTE_SOLAR_SECTIONS}
      active={active}
      onSelect={setActive}
      references={references}
    >
      <Component />
    </ChapterShell>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// DOPING MODULE — N-type, P-type, p-n Junction (CdTe examples)
// ═══════════════════════════════════════════════════════════════════════════
function DopingModule({ initialTab }) {
  const [tab, setTab] = useState(initialTab || "ntype");
  const [frame, setFrame] = useState(0);
  const [dopingLevel, setDopingLevel] = useState(3);
  const [selN, setSelN] = useState(0);
  const [selP, setSelP] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setFrame(f => f + 1), 40);
    return () => clearInterval(id);
  }, []);

  const CN = { main: "var(--ch-sage)", donor: "var(--ch-indigo)", e: "var(--ch-accent)", band: "var(--ch-amber)", fermi: "var(--ch-accent)" };
  const CP = { main: "var(--ch-indigo)", acceptor: "var(--ch-indigo)", hole: "var(--ch-sage)", band: "var(--ch-amber)", fermi: "var(--ch-accent)", e: "var(--ch-indigo)" };

  const nDopants = [
    { name: "Indium (In)", symbol: "In", valence: 3, site: "Cd site", Ea: "14 meV", detail: "In substituting on a Cd site (In_Cd) donates one extra electron to the CdTe conduction band. It is the most commonly studied n-type dopant in CdTe, with a very shallow ionization energy (~14 meV), making it fully ionized at room temperature. Used in research-grade n-type CdTe layers.", color: CN.donor },
    { name: "Arsenic (As)", symbol: "As", site: "Te site", valence: 5, Ea: "~50 meV", detail: "As on a Te site (As_Te) has 5 valence electrons vs Te's 6 — initially acts as an acceptor. However, As can be activated as a donor through complex defect chemistry or compensation. As is being actively studied as an n-type dopant in CdTe by First Solar for next-generation cells.", color: "var(--ch-accent-2)" },
    { name: "Chlorine (Cl)", symbol: "Cl", site: "Te site", valence: 7, Ea: "~12 meV", detail: "Cl on a Te site (Cl_Te) is a shallow donor with very low ionization energy (~12 meV). CdCl₂ treatment — the key activation step in CdTe processing — introduces Cl_Te donors and passivates grain boundaries simultaneously. Cl is the dominant unintentional n-type dopant from the CdCl₂ anneal.", color: "var(--ch-sage)" },
    { name: "Bismuth (Bi)", symbol: "Bi", site: "Te site", valence: 5, Ea: "~70 meV", detail: "Bi on a Te site (Bi_Te) acts as a donor, contributing extra electrons to the conduction band. Bi has a larger ionic radius than Te, introducing local lattice strain. Research has shown Bi doping can push Fermi level toward the CB, enabling CdTe to become n-type — relevant for all-CdTe p-n homojunction designs.", color: "var(--ch-accent)" },
  ];

  const pDopants = [
    { name: "Copper (Cu)", symbol: "Cu", site: "Cd site", valence: 1, Ea: "~220 meV", detail: "Cu substituting on a Cd site (Cu_Cd) is the dominant p-type dopant introduced during the Cu/ZnTe back contact deposition. Cu_Cd is an acceptor because Cu⁺ has one fewer valence electron than Cd²⁺. It diffuses into CdTe at moderate temperatures (~150–200 °C) and creates the p⁺ near-surface layer essential for ohmic contact formation.", color: CP.acceptor },
    { name: "Nitrogen (N)", symbol: "N", site: "Te site", valence: 5, Ea: "~56 meV", detail: "N on a Te site (N_Te) is a shallow acceptor in CdTe (Ea ≈ 56 meV) with one fewer valence electron than Te. N doping via plasma-assisted MBE or ion implantation can achieve p-type doping up to ~10¹⁷ cm⁻³. N_Te is promising for intentional p-type doping without the diffusion issues of Cu.", color: "var(--ch-sage)" },
    { name: "Phosphorus (P)", symbol: "P", site: "Te site", valence: 5, Ea: "~68 meV", detail: "P on a Te site (P_Te) acts as an acceptor in CdTe. P doping has been studied for p-type CdTe layers in tandem solar cells. The ionization energy (~68 meV) is slightly larger than N_Te, meaning partial ionization at room temperature. P is compatible with CdCl₂ processing and does not diffuse as aggressively as Cu.", color: "var(--ch-plum)" },
    { name: "Antimony (Sb)", symbol: "Sb", site: "Te site", valence: 5, Ea: "~115 meV", detail: "Sb on a Te site (Sb_Te) is a deeper acceptor in CdTe. Sb has been investigated as a p-type dopant in CdTe thin films. Its larger atomic radius compared to Te causes lattice strain but also reduces diffusivity — making it useful when sharp p-type profiles are needed. Sb doping combined with In doping enables p-n homojunctions entirely within CdTe.", color: "var(--ch-sage)" },
  ];

  const nd = [1e14, 1e15, 1e16, 1e17, 1e18][dopingLevel];
  const ndLabel = ["10¹⁴", "10¹⁵", "10¹⁶", "10¹⁷", "10¹⁸"][dopingLevel];
  const ni = 1.5e6; // CdTe intrinsic carrier density at 300K
  const n_e = nd;
  const n_h_n = (ni * ni) / n_e;
  const p_h = nd;
  const n_e_p = (ni * ni) / p_h;

  // ── Shared band diagram layout ──
  const svgW = 460, svgH = 285;
  const bX = 28, bW2 = 374, bH = 210, bY = 28;
  const Ec = bY, Ev = bY + bH, Eg = bH;

  const renderNBand = () => {
    const EfY = Ec + Eg * 0.26 + (1 - Math.min(Math.log10(nd / ni) / 18, 1)) * Eg * 0.22;
    const EdY = Ec + Eg * 0.14;
    const dop = nDopants[selN];
    const els = [];
    // CB
    els.push(
      <rect key="cbr" x={bX} y={Ec} width={bW2} height={Eg * 0.12} fill={tint(CN.e, "22")} />,
      <line key="cbl" x1={bX} y1={Ec} x2={bX + bW2} y2={Ec} stroke={CN.e} strokeWidth={2.5} />,
      <text key="cbt" x={bX + bW2 + 8} y={Ec + 5} fontSize={12.5} fill={CN.e} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">c</tspan></text>,
    );
    // VB
    els.push(
      <rect key="vbr" x={bX} y={Ev - Eg * 0.12} width={bW2} height={Eg * 0.12} fill={tint(CN.band, "22")} />,
      <line key="vbl" x1={bX} y1={Ev} x2={bX + bW2} y2={Ev} stroke={CN.band} strokeWidth={2.5} />,
      <text key="vbt" x={bX + bW2 + 8} y={Ev + 4} fontSize={12.5} fill={CN.band} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">v</tspan></text>,
    );
    // Gap
    els.push(
      <text key="gap" x={bX + bW2 / 2} y={(Ec + Ev) / 2 + 16} textAnchor="middle" fontSize={12.5} fill={T.muted}>1.44 eV gap</text>,
    );
    // Donor level (segmented strictly between ionized donor circles so dashed line never crosses '+')
    const nCount = Math.min(5, 2 + dopingLevel);
    const donorXs = Array.from({ length: nCount }, (_, i) => bX + 42 + i * ((bW2 - 84) / Math.max(1, nCount - 1)));
    const donorSegs = [];
    let segStart = bX + 20;
    for (const dx of donorXs) {
      if (dx - 11 > segStart) donorSegs.push([segStart, dx - 11]);
      segStart = dx + 11;
    }
    if (bX + bW2 - 20 > segStart) donorSegs.push([segStart, bX + bW2 - 20]);
    donorSegs.forEach(([sx1, sx2], si) => {
      els.push(
        <line key={`ed${si}`} x1={sx1} y1={EdY} x2={sx2} y2={EdY}
          stroke={dop.color} strokeWidth={1.5} strokeDasharray="6,4" />
      );
    });
    els.push(
      <text key="edt" x={bX + bW2 + 8} y={EdY + 4} fontSize={12} fill={dop.color} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">d</tspan></text>,
    );
    // Fermi level
    els.push(
      <line key="ef" x1={bX} y1={EfY} x2={bX + bW2} y2={EfY}
        stroke={CN.fermi} strokeWidth={1.5} strokeDasharray="3,3" />,
      <text key="eft" x={bX + bW2 + 8} y={EfY + 4} fontSize={12} fill={CN.fermi} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">F</tspan></text>,
    );
    // Animated electrons in CB (uniform drift speed so labels never collide)
    for (let i = 0; i < nCount; i++) {
      const cx = bX + 14 + ((i * ((bW2 - 28) / nCount) + frame * 0.7) % (bW2 - 28));
      const cy = Ec + 13 + Math.sin(frame * 0.08 + i * 1.2) * 2;
      els.push(
        <circle key={`e${i}`} cx={cx} cy={cy} r={9} fill={CN.e} opacity={0.95} />,
        <text key={`et${i}`} x={cx} y={cy + 4} textAnchor="middle" fontSize={11.5} fill="var(--ch-on-accent)" fontWeight="500">e⁻</text>,
      );
    }
    // Ionized donors (fixed)
    for (let i = 0; i < nCount; i++) {
      const x = donorXs[i];
      els.push(
        <circle key={`d${i}`} cx={x} cy={EdY} r={9} fill={tint(dop.color, "22")} stroke={dop.color} strokeWidth={1.5} />,
        <text key={`dt${i}`} x={x} y={EdY + 4} textAnchor="middle" fontSize={12} fill={dop.color} fontWeight="500">+</text>,
      );
    }
    els.push(
      <text key="info" x={bX + bW2 / 2} y={svgH - 12} textAnchor="middle" fontSize={12} fill={T.muted}>
        Donor⁺ fixed — free electrons drift →
      </text>
    );
    return els;
  };

  const renderPBand = () => {
    const EfY = Ec + Eg * (0.56 + Math.min(Math.log10(nd / ni) / 18, 1) * 0.18);
    const EaY = Ev - Eg * 0.14;
    const dop = pDopants[selP];
    const els = [];
    const pCount = Math.min(5, 2 + dopingLevel);
    const accXs = Array.from({ length: pCount }, (_, i) => bX + 42 + i * ((bW2 - 84) / Math.max(1, pCount - 1)));
    const accSegs = [];
    let aStart = bX + 20;
    for (const ax of accXs) {
      if (ax - 11 > aStart) accSegs.push([aStart, ax - 11]);
      aStart = ax + 11;
    }
    if (bX + bW2 - 20 > aStart) accSegs.push([aStart, bX + bW2 - 20]);
    els.push(
      <rect key="cbr" x={bX} y={Ec} width={bW2} height={Eg * 0.12} fill={tint(CP.e, "22")} />,
      <line key="cbl" x1={bX} y1={Ec} x2={bX + bW2} y2={Ec} stroke={CP.e} strokeWidth={2.5} />,
      <text key="cbt" x={bX + bW2 + 8} y={Ec + 5} fontSize={12.5} fill={CP.e} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">c</tspan></text>,
      <rect key="vbr" x={bX} y={Ev - Eg * 0.12} width={bW2} height={Eg * 0.12} fill={tint(CP.band, "22")} />,
      <line key="vbl" x1={bX} y1={Ev} x2={bX + bW2} y2={Ev} stroke={CP.band} strokeWidth={2.5} />,
      <text key="vbt" x={bX + bW2 + 8} y={Ev + 4} fontSize={12.5} fill={CP.band} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">v</tspan></text>,
      <text key="gap" x={bX + bW2 / 2} y={(Ec + Ev) / 2 - 14} textAnchor="middle" fontSize={12.5} fill={T.muted}>1.44 eV gap</text>,
      ...accSegs.map(([sx1, sx2], si) => (
        <line key={`ea${si}`} x1={sx1} y1={EaY} x2={sx2} y2={EaY}
          stroke={dop.color} strokeWidth={1.5} strokeDasharray="6,4" />
      )),
      <text key="eat" x={bX + bW2 + 8} y={EaY + 4} fontSize={12} fill={dop.color} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">a</tspan></text>,
      <line key="ef" x1={bX} y1={EfY} x2={bX + bW2} y2={EfY}
        stroke={CP.fermi} strokeWidth={1.5} strokeDasharray="3,3" />,
      <text key="eft" x={bX + bW2 + 8} y={EfY + 4} fontSize={12} fill={CP.fermi} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">F</tspan></text>,
    );
    // Animated holes in VB (uniform drift speed so labels never collide)
    for (let i = 0; i < pCount; i++) {
      const cx = bX + 14 + (((bW2 - 28) - i * ((bW2 - 28) / pCount) - frame * 0.6 + (bW2 - 28) * 10) % (bW2 - 28));
      const cy = Ev - 13 + Math.sin(frame * 0.07 + i * 1.4) * 2;
      els.push(
        <circle key={`h${i}`} cx={cx} cy={cy} r={9} fill="none" stroke={CP.hole} strokeWidth={2.2} />,
        <circle key={`hf${i}`} cx={cx} cy={cy} r={9} fill={tint(CP.hole, "20")} />,
        <text key={`ht${i}`} x={cx} y={cy + 4} textAnchor="middle" fontSize={12} fill={CP.hole} fontWeight="500">+</text>,
      );
    }
    // Ionized acceptors (fixed)
    for (let i = 0; i < pCount; i++) {
      const x = accXs[i];
      els.push(
        <circle key={`a${i}`} cx={x} cy={EaY} r={9} fill={tint(dop.color, "22")} stroke={dop.color} strokeWidth={1.5} />,
        <text key={`at${i}`} x={x} y={EaY + 4} textAnchor="middle" fontSize={12} fill={dop.color} fontWeight="500">−</text>,
      );
    }
    els.push(
      <text key="info" x={bX + bW2 / 2} y={svgH - 12} textAnchor="middle" fontSize={12} fill={T.muted}>
        Acceptor⁻ fixed — free holes drift ←
      </text>
    );
    return els;
  };

  // ── p-n Junction animation ──
  const jW = 640, jH = 340;
  const jMid = jW / 2;
  const renderJunction = () => {
    const depW = 84; // depletion width each side
    const pLeft = 0, pRight = jMid - depW;
    const nLeft = jMid + depW, nRight = jW;
    const bandYtop = 74, bandYbot = 248;
    const bending = 52; // band bending amount

    const els = [];

    // Region labels
    els.push(
      <text key="plbl" x={(pLeft + pRight) / 2} y={24} textAnchor="middle" fontSize={13.5} fontWeight="500" fill={CP.main}>p-type CdTe</text>,
      <text key="psub" x={(pLeft + pRight) / 2} y={42} textAnchor="middle" fontSize={11.5} fill={T.muted}>Cu<tspan baselineShift="sub" fontSize="0.72em">Cd</tspan> or N<tspan baselineShift="sub" fontSize="0.72em">Te</tspan> doped</text>,
      <text key="nlbl" x={(nLeft + nRight) / 2} y={24} textAnchor="middle" fontSize={13.5} fontWeight="500" fill={CN.main}>n-type CdTe (or CdS)</text>,
      <text key="nsub" x={(nLeft + nRight) / 2} y={42} textAnchor="middle" fontSize={11.5} fill={T.muted}>In<tspan baselineShift="sub" fontSize="0.72em">Cd</tspan> or Cl<tspan baselineShift="sub" fontSize="0.72em">Te</tspan> doped</text>,
      <text key="dlbl" x={jMid} y={24} textAnchor="middle" fontSize={13} fontWeight="500" fill={T.eo_gap}>Depletion</text>,
      <text key="dsub" x={jMid} y={42} textAnchor="middle" fontSize={11.5} fill={T.eo_gap}>region</text>,
    );

    // Depletion region background
    els.push(
      <rect key="dep" x={pRight} y={54} width={depW * 2} height={jH - 68}
        fill={tint(T.eo_gap, "0a")} stroke={T.eo_gap} strokeWidth={0.7} strokeDasharray="4,3" />
    );

    // Band bending — Ec
    const ecPath = `M ${pLeft + 12},${bandYtop} L ${pRight},${bandYtop} C ${jMid},${bandYtop} ${jMid},${bandYtop + bending} ${nLeft},${bandYtop + bending} L ${nRight - 12},${bandYtop + bending}`;
    const evPath = `M ${pLeft + 12},${bandYbot} L ${pRight},${bandYbot} C ${jMid},${bandYbot} ${jMid},${bandYbot + bending} ${nLeft},${bandYbot + bending} L ${nRight - 12},${bandYbot + bending}`;

    els.push(
      <path key="ec" d={ecPath} fill="none" stroke={CN.e} strokeWidth={2.5} />,
      <path key="ev" d={evPath} fill="none" stroke={CP.band} strokeWidth={2.5} />,
      <text key="eclbl" x={pLeft + 16} y={bandYtop - 8} fontSize={12} fill={CN.e} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">c</tspan></text>,
      <text key="evlbl" x={pLeft + 16} y={bandYbot + 18} fontSize={12} fill={CP.band} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">v</tspan></text>,
    );

    // Fermi level (flat at equilibrium)
    const efY = (bandYtop + bandYbot + bending) / 2;
    els.push(
      <line key="ef" x1={pLeft + 12} y1={efY} x2={nRight - 12} y2={efY}
        stroke={CP.fermi} strokeWidth={1.5} strokeDasharray="4,3" />,
      <text key="eflbl" x={nRight - 12} y={efY - 8} textAnchor="end" fontSize={12} fill={CP.fermi} fontWeight="500">E<tspan baselineShift="sub" fontSize="0.72em">F</tspan></text>,
    );

    // Built-in field arrow
    els.push(
      <text key="fieldt" x={jMid} y={efY - 26} textAnchor="middle"
        fontSize={12.5} fontWeight="500" fill={T.eo_gap}>← E<tspan baselineShift="sub" fontSize="0.72em">built-in</tspan></text>,
    );

    // Animated holes in p-region (uniform spacing & speed)
    for (let i = 0; i < 4; i++) {
      const span = pRight - 44;
      const hx = pLeft + 22 + ((i * (span / 4) + frame * 0.4) % span);
      const hy = bandYbot - 22 + Math.sin(frame * 0.05 + i) * 6;
      els.push(
        <circle key={`ph${i}`} cx={hx} cy={hy} r={8.5} fill="none" stroke={CP.hole} strokeWidth={2} />,
        <circle key={`phf${i}`} cx={hx} cy={hy} r={8.5} fill={tint(CP.hole, "20")} />,
        <text key={`pht${i}`} x={hx} y={hy + 4} textAnchor="middle" fontSize={12} fill={CP.hole} fontWeight="500">+</text>,
      );
    }

    // Animated electrons in n-region (uniform spacing & speed)
    for (let i = 0; i < 4; i++) {
      const span = (nRight - nLeft) - 44;
      const ex = nLeft + 22 + ((i * (span / 4) + frame * 0.45) % span);
      const ey = bandYtop + bending + 18 + Math.sin(frame * 0.06 + i * 1.1) * 5;
      els.push(
        <circle key={`ne${i}`} cx={ex} cy={ey} r={8.5} fill={CN.e} opacity={0.95} />,
        <text key={`net${i}`} x={ex} y={ey + 4} textAnchor="middle" fontSize={11.5} fill="var(--ch-on-accent)" fontWeight="500">e⁻</text>,
      );
    }

    // Fixed ions in depletion region (well below E_built-in label)
    const ionY = efY + 28;
    for (let i = 0; i < 4; i++) {
      const x = pRight + 14 + i * 19;
      els.push(
        <circle key={`ni${i}`} cx={x} cy={ionY} r={8} fill={tint(CP.hole, "22")} stroke={CP.hole} strokeWidth={1.5} />,
        <text key={`nit${i}`} x={x} y={ionY + 4} textAnchor="middle" fontSize={12} fill={CP.hole}>−</text>,
      );
    }
    for (let i = 0; i < 4; i++) {
      const x = jMid + 14 + i * 19;
      els.push(
        <circle key={`pi${i}`} cx={x} cy={ionY} r={8} fill={tint(CN.donor, "22")} stroke={CN.donor} strokeWidth={1.5} />,
        <text key={`pit${i}`} x={x} y={ionY + 4} textAnchor="middle" fontSize={12} fill={CN.donor}>+</text>,
      );
    }

    return els;
  };

  const dopant = tab === "ntype" ? nDopants[selN] : pDopants[selP];
  const C = tab === "ntype" ? CN : CP;

  return (
    <div style={{ padding: 0, color: T.ink, maxWidth: 980, margin: "0 auto" }}>
      {/* Tab switcher */}
      <div style={{ display: "flex", gap: 0, marginBottom: 20, borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}` }}>
        {[
          { id: "ntype",  label: "N-Type Semiconductor", color: CN.main },
          { id: "ptype",  label: "P-Type Semiconductor", color: CP.main },
          { id: "pnjunction", label: "p-n Junction",    color: T.eo_gap },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            flex: 1, padding: "11px 10px", border: "none",
            borderBottom: tab === t.id ? `3px solid ${t.color}` : "3px solid transparent",
            background: tab === t.id ? tint(t.color, "12") : T.surface,
            cursor: "pointer", fontFamily: "inherit", fontWeight: 500,
            fontSize: 13.5, color: tab === t.id ? t.color : T.muted,
            transition: "all 0.15s"
          }}>{t.label}</button>
        ))}
      </div>

      {/* N-Type tab */}
      {tab === "ntype" && (
        <div>
          <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 16, lineHeight: 1.8 }}>
            N-type doping in CdTe introduces donor atoms that contribute extra electrons to the conduction band. In CdTe, n-type behavior most commonly comes from Cl on Te sites (from CdCl₂ treatment) or In on Cd sites. Electrons are the <b>majority carriers</b>.
          </div>
          <div style={{ display: "flex", gap: 18, flexDirection: "column" }}>
            <div>
              <svg viewBox={`15 10 ${svgW - 40} ${svgH - 10}`} style={{ display: "block", background: T.surface, borderRadius: 10, border: `1px solid ${T.border}`, width: "100%", maxWidth: 550, margin: "0 auto" }}>
                {renderNBand()}
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ background: T.panel, borderRadius: 10, padding: 14, border: `1px solid ${T.border}` }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: T.muted, marginBottom: 8 }}>Select dopant in CdTe</div>
                {nDopants.map((d, i) => (
                  <button key={i} onClick={() => setSelN(i)} style={{
                    display: "block", width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 8,
                    marginBottom: 6, cursor: "pointer", background: selN === i ? tint(d.color, "15") : T.bg,
                    border: `1.5px solid ${selN === i ? d.color : T.border}`, fontFamily: "inherit", color: T.ink
                  }}>
                    <span style={{ fontWeight: 500, color: d.color, marginRight: 8, fontFamily: "monospace", fontSize: 13.5 }}>{d.symbol}</span>
                    <span style={{ fontSize: 13.5 }}>{d.name}</span>
                    <span style={{ fontSize: 12.5, color: T.muted, marginLeft: 6 }}>({d.site})</span>
                  </button>
                ))}
              </div>
              <div style={{ padding: 14, fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
                <b style={{ color: nDopants[selN].color }}>{nDopants[selN].name} ({nDopants[selN].site})</b><br />
                {fx(nDopants[selN].detail)}
                <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[["Ea", nDopants[selN].Ea], ["Valence e⁻", nDopants[selN].valence]].map(([k, v]) => (
                    <div key={k} style={{ background: T.surface, borderRadius: 6, padding: "4px 10px", fontSize: 12.5, border: `1px solid ${T.border}` }}>
                      <span style={{ color: T.muted }}>{k}: </span><b style={{ color: nDopants[selN].color, fontFamily: "monospace" }}>{v}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div style={{ marginTop: 16, display: "flex", gap: 14, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 280px", background: T.panel, borderRadius: 10, padding: 14, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: T.muted, marginBottom: 8 }}>Doping concentration N<sub>D</sub></div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <input type="range" min={0} max={4} step={1} value={dopingLevel}
                  onChange={e => setDopingLevel(+e.target.value)} style={{ flex: 1, accentColor: CN.main }} />
                <b style={{ color: CN.main, fontFamily: "monospace", minWidth: 68, fontSize: 14.5 }}>{ndLabel} cm⁻³</b>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[["Electrons n", ndLabel + " cm⁻³", CN.e, "majority"], ["Holes p", (n_h_n).toExponential(1) + " cm⁻³", "var(--ch-indigo)", "minority"], ["n/nᵢ", "×" + nd.toExponential(0) , CN.fermi, "enhancement"]].map(([l, v, c, s]) => (
                  <div key={l} style={{ flex: "1 1 110px", background: tint(c, "0d"), borderRadius: 8, padding: "8px 10px", border: `1px solid ${tint(c, "33")}` }}>
                    <div style={{ fontSize: 12, color: T.muted }}>{l}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 500, color: c, fontFamily: "monospace" }}>{v}</div>
                    <div style={{ fontSize: 12, color: T.muted }}>{s}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ flex: "1 1 280px", background: T.panel, borderRadius: 10, padding: 14, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: T.muted, marginBottom: 8 }}>Key physics</div>
              {[
                { eq: "N_D ≈ n  (complete ionization at RT)", color: CN.e },
                { eq: "np = nᵢ²  (mass action law)", color: "var(--ch-accent-2)" },
                { eq: "E_F shifts toward E_c", color: CN.fermi },
                { eq: "σ = nqμₑ,  μₑ ≈ 1050 cm²/V·s in CdTe", color: CN.band },
              ].map((item, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 8 }}>
                  <div style={{ width: 3, borderRadius: 2, background: item.color, alignSelf: "stretch", flexShrink: 0 }} />
                  <div style={{ fontSize: 13, fontFamily: "monospace", color: item.color, fontWeight: 500 }}>{fx(item.eq)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* P-Type tab */}
      {tab === "ptype" && (
        <div>
          <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 16, lineHeight: 1.8 }}>
            P-type doping in CdTe introduces acceptor atoms that create free holes in the valence band. In CdTe devices, p-type behavior comes primarily from Cu<sub>Cd</sub> (back contact diffusion) and native V<sub>Cd</sub> vacancies. Holes are the <b>majority carriers</b>.
          </div>
          <div style={{ display: "flex", gap: 18, flexDirection: "column" }}>
            <div>
              <svg viewBox={`15 10 ${svgW - 40} ${svgH - 10}`} style={{ display: "block", background: T.surface, borderRadius: 10, border: `1px solid ${T.border}`, width: "100%", maxWidth: 550, margin: "0 auto" }}>
                {renderPBand()}
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ background: T.panel, borderRadius: 10, padding: 14, border: `1px solid ${T.border}` }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: T.muted, marginBottom: 8 }}>Select dopant in CdTe</div>
                {pDopants.map((d, i) => (
                  <button key={i} onClick={() => setSelP(i)} style={{
                    display: "block", width: "100%", textAlign: "left", padding: "8px 12px", borderRadius: 8,
                    marginBottom: 6, cursor: "pointer", background: selP === i ? tint(d.color, "15") : T.bg,
                    border: `1.5px solid ${selP === i ? d.color : T.border}`, fontFamily: "inherit", color: T.ink
                  }}>
                    <span style={{ fontWeight: 500, color: d.color, marginRight: 8, fontFamily: "monospace", fontSize: 13.5 }}>{d.symbol}</span>
                    <span style={{ fontSize: 13.5 }}>{d.name}</span>
                    <span style={{ fontSize: 12.5, color: T.muted, marginLeft: 6 }}>({d.site})</span>
                  </button>
                ))}
              </div>
              <div style={{ padding: 14, fontSize: 14.5, color: T.ink, lineHeight: 1.8 }}>
                <b style={{ color: pDopants[selP].color }}>{pDopants[selP].name} ({pDopants[selP].site})</b><br />
                {fx(pDopants[selP].detail)}
                <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[["Ea", pDopants[selP].Ea], ["Valence e⁻", pDopants[selP].valence]].map(([k, v]) => (
                    <div key={k} style={{ background: T.surface, borderRadius: 6, padding: "4px 10px", fontSize: 12.5, border: `1px solid ${T.border}` }}>
                      <span style={{ color: T.muted }}>{k}: </span><b style={{ color: pDopants[selP].color, fontFamily: "monospace" }}>{v}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div style={{ marginTop: 16, display: "flex", gap: 14, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 280px", background: T.panel, borderRadius: 10, padding: 14, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: T.muted, marginBottom: 8 }}>Doping concentration N<sub>A</sub></div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <input type="range" min={0} max={4} step={1} value={dopingLevel}
                  onChange={e => setDopingLevel(+e.target.value)} style={{ flex: 1, accentColor: CP.main }} />
                <b style={{ color: CP.main, fontFamily: "monospace", minWidth: 68, fontSize: 14.5 }}>{ndLabel} cm⁻³</b>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[["Holes p", ndLabel + " cm⁻³", CP.hole, "majority"], ["Electrons n", (n_e_p).toExponential(1) + " cm⁻³", CP.e, "minority"], ["p/nᵢ", "×" + nd.toExponential(0), CP.fermi, "enhancement"]].map(([l, v, c, s]) => (
                  <div key={l} style={{ flex: "1 1 110px", background: tint(c, "0d"), borderRadius: 8, padding: "8px 10px", border: `1px solid ${tint(c, "33")}` }}>
                    <div style={{ fontSize: 12, color: T.muted }}>{l}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 500, color: c, fontFamily: "monospace" }}>{v}</div>
                    <div style={{ fontSize: 12, color: T.muted }}>{s}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ flex: "1 1 280px", background: T.panel, borderRadius: 10, padding: 14, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: T.muted, marginBottom: 8 }}>Key physics</div>
              {[
                { eq: "N_A ≈ p  (complete ionization at RT)", color: CP.hole },
                { eq: "np = nᵢ²  (mass action law)", color: CP.e },
                { eq: "E_F shifts toward E_v", color: CP.fermi },
                { eq: "σ = pqμₕ,  μₕ ≈ 100 cm²/V·s in CdTe", color: CP.band },
              ].map((item, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 8 }}>
                  <div style={{ width: 3, borderRadius: 2, background: item.color, alignSelf: "stretch", flexShrink: 0 }} />
                  <div style={{ fontSize: 13, fontFamily: "monospace", color: item.color, fontWeight: 500 }}>{fx(item.eq)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* p-n Junction tab */}
      {tab === "pnjunction" && (
        <div>
          <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 16, lineHeight: 1.8 }}>
            When p-type and n-type CdTe (or CdS/CdTe) are brought together, electrons diffuse from n→p and holes from p→n. This leaves behind fixed ionized charges forming a <b>depletion region</b> with a built-in electric field that drives carrier separation in the solar cell.
          </div>
          <svg viewBox={`0 0 ${jW} ${jH}`} style={{ background: T.surface, borderRadius: 12, border: `1px solid ${T.border}`, display: "block", width: "100%", maxWidth: 760, margin: "0 auto" }}>
            {renderJunction()}
          </svg>
          <div style={{ marginTop: 16, display: "flex", gap: 14, flexWrap: "wrap" }}>
            {[
              { title: "Diffusion (before equilibrium)", desc: "Electrons from n-side diffuse into p-side; holes from p-side diffuse into n-side. This charge transfer depletes the region near the junction of free carriers.", color: CN.e },
              { title: "Built-in electric field", desc: "Fixed donor⁺ ions on n-side and acceptor⁻ ions on p-side create an electric field pointing n→p. This field sweeps photogenerated carriers in opposite directions.", color: T.eo_gap },
              { title: "Band bending", desc: "The built-in field raises the energy bands on the p-side relative to the n-side. At equilibrium, the Fermi level is flat across the junction — the thermodynamic condition for zero net current.", color: CP.fermi },
              { title: "In CdTe solar cells", desc: "The p-n junction is formed between p-type CdTe (Cu/V_Cd doped) and n-type CdS window layer. The built-in voltage Vbi ≈ 0.9–1.1 V drives carrier separation under illumination.", color: T.eo_hole },
            ].map(item => (
              <div key={item.title} style={{ flex: "1 1 200px", background: T.panel, borderRadius: 8, padding: "12px 14px", border: `1px solid ${tint(item.color, "22")}`, textAlign: "left" }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: item.color, marginBottom: 4 }}>{item.title}</div>
                <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.65, textAlign: "left" }}>{fx(item.desc)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* References */}
      <div style={{ marginTop: 32, padding: "18px 20px", borderRadius: 12, background: T.panel, border: `1px solid ${T.border}` }}>
        <div style={{ fontSize: 14.5, fontWeight: 500, color: T.ink, marginBottom: 12, letterSpacing: 0.5 }}>References</div>
        {[
          "Metzger, W.K. et al. Exceeding 20% Efficiency with In Situ Group V Doping in Polycrystalline CdTe Solar Cells. Nat. Energy 4, 837 (2019)",
          "Green, M.A. et al. Solar Cell Efficiency Tables (Version 64). Prog. Photovolt. Res. Appl. 32, 425 (2024)",
          "Wei, S.-H. & Zhang, S.B. Chemical Trends of Defect Formation and Doping Limits in II-VI Semiconductors. Phys. Rev. B 66, 155211 (2002)",
          "Yang, J. et al. Review on First-Principles Study of Defect Properties of CdTe as a Solar Cell Absorber. Semicond. Sci. Technol. 31, 083002 (2016)",
          "Burst, J.M. et al. CdTe Solar Cells with Open-Circuit Voltage Breaking the 1 V Barrier. Nat. Energy 1, 16015 (2016)",
        ].map((ref, i) => (
          <div key={i} style={{ fontSize: 13, color: T.muted, lineHeight: 1.75, marginBottom: 6, paddingLeft: 16, textIndent: -16 }}>
            [{i + 1}] {ref}
          </div>
        ))}
      </div>
    </div>
  );
}

export default CdTeSolarCellModule;
