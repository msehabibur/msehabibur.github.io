import React, { useState, useEffect, useRef, useMemo } from "react";
import { tint } from "./blogPalette.js";
import fx from "./fx.jsx";

// ═══════════════════════════════════════════════════════════════════════════
// CdTe SOLAR CELL DEGRADATION — Interactive Module
// Light theme, inline styles, SVG visualizations, sliders & toggles
// ═══════════════════════════════════════════════════════════════════════════

const T = {
  bg:      "var(--paper)",
  panel:   "var(--panel)",
  surface: "var(--sunk)",
  border:  "var(--line)",
  ink:     "var(--ink)",
  muted:   "var(--muted)",
  dim:     "var(--line)"
};

const C = {
  glass:   "var(--ch-stone)",
  tco:     "var(--ch-indigo)",
  cds:     "var(--ch-amber)",
  cdte:    "var(--ch-sage)",
  buffer:  "var(--ch-plum)",
  contact: "var(--ch-stone)",
  cu:      "var(--ch-amber)",
  defect:  "var(--ch-rust)",
  electron:"var(--ch-accent)",
  hole:    "var(--ch-indigo)",
  moisture:"var(--ch-indigo)",
  crack:   "var(--ch-plum)",
  healthy: "var(--ch-sage)",
  degrad:  "var(--ch-rust)",
  accent:  "var(--ch-accent)",
  mitigation: "var(--ch-sage)"
};

function Card({ children, style }) {
  return (
    <div style={{
      background: T.panel, borderRadius: 12, border: `1px solid ${T.border}`,
      padding: "16px 18px", ...style
    }}>{children}</div>
  );
}

function SliderRow({ label, value, min, max, step, onChange, color, unit = "", format }) {
  const fmt = format || (v => v.toFixed(step < 1 ? (step < 0.1 ? 2 : 1) : 0));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
      <div style={{ fontSize: 12.5, color: T.ink, fontWeight: 500, minWidth: 135 }}>{label}</div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(+e.target.value)}
        style={{ flex: 1, accentColor: color, height: 4 }} />
      <div style={{ fontSize: 12.5, color, fontWeight: 500, minWidth: 68, textAlign: "right" }}>
        {fmt(value)}{unit}
      </div>
    </div>
  );
}

function EqnBlock({ equations, color }) {
  return (
    <div style={{ marginTop: 12, padding: "12px 16px", borderRadius: 8, background: tint((color || C.accent), "08"), border: `1px solid ${tint((color || C.accent), "22")}`, textAlign: "left" }}>
      <div style={{ fontSize: 12.5, fontWeight: 500, color: color || C.accent, marginBottom: 6, letterSpacing: 0.8 }}>Key Equations</div>
      {equations.map((eq, i) => (
        <div key={i} style={{ fontSize: 13.5, fontFamily: "'IBM Plex Mono', monospace", color: T.ink, lineHeight: 1.75, paddingLeft: 8, marginBottom: 4, textAlign: "left" }}>
          {fx(eq)}
        </div>
      ))}
    </div>
  );
}

// ── SECTION 1: HEALTHY DEVICE ──────────────────────────────────────────
function HealthyDeviceSection() {
  const [tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 60); return () => clearInterval(id); }, []);

  const W = 560, H = 390;
  const layers = [
    { y: 32,  h: 30, color: C.glass,   label: "Glass Superstrate", labelColor: "var(--ch-stone)" },
    { y: 68,  h: 26, color: C.tco,     label: "TCO (SnO₂:F)", labelColor: "var(--ch-indigo)" },
    { y: 100, h: 22, color: C.cds,     label: "CdS Window (~100 nm)", labelColor: "var(--ch-stone)" },
    { y: 128, h: 96, color: C.cdte,    label: "CdTe Absorber (3–5 µm)", labelColor: "var(--ch-accent-2)" },
    { y: 230, h: 26, color: C.buffer,  label: "Buffer / ZnTe", labelColor: "var(--ch-stone)" },
    { y: 262, h: 30, color: C.contact, label: "Back Contact (Cu/Au)", labelColor: "var(--ch-stone)" },
  ];

  // Photon rays (staggered horizontally from e-/h+ columns to prevent overlaps)
  const photons = Array.from({ length: 5 }, (_, i) => {
    const x = 46 + i * 56;
    const phase = (tick * 2 + i * 30) % 120;
    const y = 10 + phase * 1.6;
    const opacity = phase < 100 ? 0.85 : 0.85 - (phase - 100) * 0.04;
    return { x, y: Math.min(y, 112), opacity: Math.max(0, opacity) };
  });

  // Electron-hole pairs in CdTe
  const pairs = Array.from({ length: 5 }, (_, i) => {
    const cx = 74 + i * 56;
    const phase = (tick * 1.5 + i * 40) % 160;
    const ey = 160 - (phase > 80 ? (phase - 80) * 1.1 : 0); // electron goes up
    const hy = 192 + (phase > 80 ? (phase - 80) * 1.1 : 0); // hole goes down
    const vis = phase > 40 ? Math.min(1, (phase - 40) / 30) : 0;
    return { cx, ey: Math.max(81, ey), hy: Math.min(276, hy), vis };
  });

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        In a healthy CdTe solar cell, sunlight enters through the glass superstrate, generates electron-hole pairs in the CdTe absorber
        (E<sub>g</sub> = 1.44 eV), and the built-in junction field separates carriers for current extraction.
      </div>

      <Card>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: Math.round(W * 1.2), display: "block", margin: "0 auto", borderRadius: 8 }}>
          <rect width={W} height={H} fill={T.surface} rx={8} />

          <g transform="translate(24 0)">
          {/* Sun rays (stop cleanly above r=9 photon circle so dashed line never crosses γ) */}
          {photons.map((p, i) => (
            <g key={i} opacity={p.opacity}>
              {p.y > 11 && <line x1={p.x} y1={0} x2={p.x} y2={p.y - 10} stroke={C.cu} strokeWidth={2.5} strokeDasharray="6 4" />}
              <circle cx={p.x} cy={p.y} r={9} fill={C.cu} />
              <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11.5} fill="var(--ch-on-accent)" fontWeight={500}>γ</text>
            </g>
          ))}

          {/* Device layers */}
          {layers.map((l, i) => (
            <g key={i}>
              <rect x={22} y={l.y} width={310} height={l.h} rx={4} fill={l.color} opacity={0.45} stroke={l.color} strokeWidth={1} />
              <text x={344} y={l.y + l.h / 2 + 4} fontSize={12} fill={l.labelColor} fontWeight={500}>{l.label}</text>
            </g>
          ))}

          {/* Junction label */}
          <line x1={22} y1={125} x2={340} y2={125} stroke={C.degrad} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.65} />
          <text x={344} y={140} fontSize={11.5} fill={C.degrad} fontWeight={500}>p-n junction</text>

          {/* Electron-hole pairs */}
          {pairs.map((p, i) => p.vis > 0 && (
            <g key={i} opacity={p.vis}>
              <circle cx={p.cx} cy={p.ey} r={9.5} fill={C.electron} />
              <text x={p.cx} y={p.ey + 4} textAnchor="middle" fontSize={11.5} fill="var(--ch-on-accent)" fontWeight={500}>e⁻</text>
              <circle cx={p.cx} cy={p.hy} r={9.5} fill={C.hole} />
              <text x={p.cx} y={p.hy + 4} textAnchor="middle" fontSize={11.5} fill="var(--ch-on-accent)" fontWeight={500}>h⁺</text>
            </g>
          ))}
</g>
          
          {/* Band gap label */}
          <rect x={28} y={306} width={504} height={36} rx={6} fill={tint(C.healthy, "15")} stroke={C.healthy} strokeWidth={1} />
          <text x={280} y={329} textAnchor="middle" fontSize={12.5} fill={C.healthy} fontWeight={500}>
            PCE ≈ 22% · Eg = 1.44 eV · α {">"} 10⁴ cm⁻¹ · ~3 µm thick
          </text>

          {/* Bottom caption */}
          <text x={W / 2} y={370} textAnchor="middle" fontSize={12} fill={T.muted}>
            Photon absorption → e⁻/h⁺ generation → drift separation → current
          </text>
        </svg>
      </Card>

      <EqnBlock equations={[
        "PCE = (Voc × Jsc × FF) / Pin",
        "Eg(CdTe) = 1.44 eV — near-ideal for single-junction",
        "α(CdTe) > 10⁴ cm⁻¹ — strong optical absorption",
        "Jsc,max ≈ 30.5 mA/cm² (Shockley-Queisser limit at 1.44 eV)",
      ]} color={C.healthy} />
    </div>
  );
}

// ── SECTION 2: Cu MIGRATION ────────────────────────────────────────────
function CuMigrationSection() {
  const [years, setYears] = useState(0);
  const [temp, setTemp] = useState(60);
  const [tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 80); return () => clearInterval(id); }, []);

  const W = 540, H = 330;
  const D0 = 3.7e-4; // cm²/s
  const Ea = 0.67; // eV
  const kB = 8.617e-5; // eV/K
  const Tk = temp + 273.15;
  const D = D0 * Math.exp(-Ea / (kB * Tk));
  const diffLength = Math.sqrt(D * years * 365.25 * 24 * 3600) * 1e4; // µm

  // Cu atoms migrating from back contact (positioned right of left-side labels)
  const nCu = years === 0 ? 4 : Math.min(8, Math.floor(years * 0.5 + 4));
  const cuAtoms = Array.from({ length: nCu }, (_, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const progress = Math.min(1, (years / 15) * (1 + 0.18 * Math.sin(i * 1.7)));
    const x = 230 + col * 68 + Math.sin(tick * 0.03 + i) * 4;
    const yStart = 219;
    const yEnd = 68 + row * 48 + (col % 2) * 14;
    const y = row === 0 ? yStart - progress * (yStart - yEnd) : yStart - Math.max(0, progress - 0.35) * (yStart - yEnd);
    return { x, y, opacity: Math.min(1, years * 0.4 + 0.45) };
  });

  const vocLoss = Math.min(0.25, years * 0.01 * (1 + (temp - 25) * 0.02));

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        Prolonged illumination activates <strong>Cu migration</strong> from the back contact into the CdTe absorber.
        Cu⁺ ions drift under the built-in field, creating donor-acceptor recombination centers and metastable defect complexes.
      </div>

      <SliderRow label="Operating years" value={years} min={0} max={25} step={1} onChange={setYears} color={C.cu} unit=" yr" />
      <SliderRow label="Temperature" value={temp} min={25} max={100} step={5} onChange={setTemp} color={C.degrad} unit="°C" />

      <Card style={{ marginTop: 8 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: Math.round(W * 1.2), display: "block", margin: "0 auto", borderRadius: 8 }}>
          <rect width={W} height={H} fill={T.surface} rx={8} />

          {/* CdTe absorber */}
          <rect x={36} y={26} width={468} height={154} rx={6} fill={C.cdte} opacity={0.28} stroke={C.cdte} strokeWidth={1} />
          <text x={50} y={50} fontSize={13} fill="var(--ch-accent-2)" fontWeight={500}>CdTe Absorber</text>

          {/* Back contact */}
          <rect x={36} y={192} width={468} height={52} rx={6} fill={C.contact} opacity={0.35} stroke={C.contact} strokeWidth={1} />
          <text x={50} y={223} fontSize={12.5} fill="var(--ch-stone)" fontWeight={500}>Back Contact (Cu/Au)</text>

          {/* Cu atoms migrating */}
          {cuAtoms.map((a, i) => (
            <g key={i} opacity={a.opacity}>
              <circle cx={a.x} cy={a.y} r={11} fill={C.cu} stroke="var(--ch-accent)" strokeWidth={1} />
              <text x={a.x} y={a.y + 4} textAnchor="middle" fontSize={11.5} fill="var(--ch-on-accent)" fontWeight={500}>Cu</text>
            </g>
          ))}

          {/* Arrows showing drift direction (centered cleanly between Cu columns) */}
          {years > 0 && (
            <g opacity={0.7}>
              <defs><marker id="arrowCu" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill={C.cu} /></marker></defs>
              {[264, 332, 400].map(x => (
                <line key={x} x1={x} y1={188} x2={x} y2={92} stroke={C.cu} strokeWidth={1.5} markerEnd="url(#arrowCu)" strokeDasharray="4 3" />
              ))}
              <text x={122} y={128} textAnchor="middle" fontSize={12} fill={C.cu} fontWeight={500}>Cu⁺ drift under E-field</text>
            </g>
          )}

          {/* Metrics */}
          <rect x={36} y={262} width={224} height={42} rx={6} fill={tint(C.cu, "15")} stroke={C.cu} strokeWidth={1} />
          <text x={148} y={288} textAnchor="middle" fontSize={12.5} fill={C.cu} fontWeight={500}>
            D(Cu) = {D.toExponential(1)} cm²/s
          </text>

          <rect x={280} y={262} width={224} height={42} rx={6} fill={tint(C.degrad, "15")} stroke={C.degrad} strokeWidth={1} />
          <text x={392} y={288} textAnchor="middle" fontSize={12.5} fill={C.degrad} fontWeight={500}>
            Voc loss ≈ {(vocLoss * 1000).toFixed(0)} mV
          </text>
        </svg>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
        <Card style={{ padding: "12px 16px" }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: C.cu, marginBottom: 4 }}>Cu Diffusion Length</div>
          <div style={{ fontSize: 20, fontWeight: 500, color: T.ink }}>{diffLength.toFixed(2)} µm</div>
          <div style={{ fontSize: 12.5, color: T.muted, fontFamily: "var(--sans)", marginTop: 2 }}>{diffLength > 3 ? "Exceeds absorber thickness!" : "Within absorber"}</div>
        </Card>
        <Card style={{ padding: "12px 16px" }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: C.degrad, marginBottom: 4 }}>Degradation Mechanism</div>
          <div style={{ fontSize: 13.5, color: T.ink, lineHeight: 1.65, fontFamily: "var(--sans)", textAlign: "left" }}>
            Cu⁺ creates donor levels → compensates p-type doping → kills Voc
          </div>
        </Card>
      </div>

      <EqnBlock equations={[
        "D(Cu) = D₀·exp(−Ea/kT),  D₀ = 3.7×10⁻⁴ cm²/s,  Ea = 0.67 eV",
        "Diffusion length: L = √(D·t)",
        "Cu⁺ interstitial → fast donor → compensates VCd acceptors",
        "ΔVoc ≈ (nkT/q)·ln(J₀,new / J₀,initial)",
      ]} color={C.cu} />
    </div>
  );
}

// ── SECTION 3: THERMAL STRESS ──────────────────────────────────────────
function ThermalStressSection() {
  const [temp, setTemp] = useState(60);
  const [years, setYears] = useState(10);

  const Tk = temp + 273.15;
  const kB = 8.617e-5;
  // Interdiffusion at CdS/CdTe interface
  const Dinter = 1e-14 * Math.exp(-0.9 / (kB * Tk)); // approximate
  const interLength = Math.sqrt(Dinter * years * 365.25 * 24 * 3600) * 1e7; // nm
  // Thermal stress
  const dalpha = 2.5e-6; // CTE mismatch /K
  const stress = (70e9 * dalpha * (temp - 25)) / 1e6; // MPa approximate

  // Grain boundary diffusion enhancement
  const gbEnhance = 100;

  const W = 540, H = 250;
  const barMax = 180;
  const tempBarWidth = Math.min(barMax, ((temp - 25) / 75) * barMax);

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        Elevated temperatures accelerate <strong>interdiffusion</strong> at the CdS/CdTe interface, Cu migration through the absorber,
        and Te out-diffusion. Grain boundary diffusion is ~100× faster than bulk.
      </div>

      <SliderRow label="Temperature" value={temp} min={25} max={100} step={5} onChange={setTemp} color={C.degrad} unit="°C" />
      <SliderRow label="Years" value={years} min={1} max={30} step={1} onChange={setYears} color={C.cu} unit=" yr" />

      <Card style={{ marginTop: 8 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: Math.round(W * 1.2), display: "block", margin: "0 auto", borderRadius: 8 }}>
          <rect width={W} height={H} fill={T.surface} rx={8} />

          {/* Temperature title */}
          <text x={24} y={30} fontSize={14} fill={T.ink} fontWeight={500}>Temperature Effects at {temp}°C</text>

          {/* CdS/CdTe interface mixing */}
          <rect x={24} y={48} width={236} height={66} rx={6} fill={C.cds} opacity={0.28} />
          <rect x={260} y={48} width={256} height={66} rx={6} fill={C.cdte} opacity={0.28} />
          {/* Mixing zone */}
          {(() => {
            const mixW = Math.min(110, interLength * 2);
            return <rect x={260 - mixW / 2} y={48} width={mixW} height={66} rx={4} fill="var(--ch-amber)" opacity={0.3} />;
          })()}
          <text x={260} y={70} textAnchor="middle" fontSize={12.5} fill={C.cu} fontWeight={500}>CdS₁₋ₓTeₓ mixing zone</text>
          <text x={120} y={100} textAnchor="middle" fontSize={12.5} fill="var(--ch-stone)" fontWeight={500}>CdS</text>
          <text x={400} y={100} textAnchor="middle" fontSize={12.5} fill="var(--ch-accent-2)" fontWeight={500}>CdTe</text>

          {/* Stress bar */}
          <text x={24} y={146} fontSize={12.5} fill={T.ink} fontWeight={500}>Thermal Stress</text>
          <rect x={188} y={133} width={barMax} height={16} rx={4} fill={T.border} />
          <rect x={188} y={133} width={tempBarWidth} height={16} rx={4} fill={stress > 50 ? C.degrad : C.cu} />
          <text x={380} y={146} fontSize={12.5} fill={T.ink}>{stress.toFixed(1)} MPa</text>

          {/* GB diffusion */}
          <text x={24} y={184} fontSize={12.5} fill={T.ink} fontWeight={500}>GB vs Bulk Diffusion</text>
          <rect x={188} y={171} width={barMax} height={16} rx={4} fill={tint(C.electron, "33")} />
          <rect x={188} y={171} width={Math.min(barMax, barMax * 0.02)} height={16} rx={4} fill={C.electron} />
          <text x={380} y={184} fontSize={12.5} fill={C.electron}>Bulk</text>

          <rect x={188} y={201} width={barMax} height={16} rx={4} fill={tint(C.degrad, "33")} />
          <rect x={188} y={201} width={barMax} height={16} rx={4} fill={C.degrad} opacity={0.6} />
          <text x={380} y={214} fontSize={12.5} fill={C.degrad}>GB (100× faster)</text>
        </svg>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 10 }}>
        <Card style={{ padding: "12px 14px" }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: C.cu, marginBottom: 4 }}>Intermixing</div>
          <div style={{ fontSize: 18, fontWeight: 500, color: T.ink }}>{interLength.toFixed(1)} nm</div>
        </Card>
        <Card style={{ padding: "12px 14px" }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: C.degrad, marginBottom: 4 }}>Thermal Stress</div>
          <div style={{ fontSize: 18, fontWeight: 500, color: T.ink }}>{stress.toFixed(0)} MPa</div>
        </Card>
        <Card style={{ padding: "12px 14px" }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: C.accent, marginBottom: 4 }}>Rs Increase</div>
          <div style={{ fontSize: 18, fontWeight: 500, color: T.ink }}>{(years * temp * 0.001).toFixed(1)} Ω·cm²</div>
        </Card>
      </div>

      <EqnBlock equations={[
        "D_inter = D₀·exp(−Ea/kT),  Ea ≈ 0.9 eV for CdS-CdTe",
        "σ_thermal = E × Δα × ΔT  (biaxial thermal stress)",
        "D_GB ≈ 100 × D_bulk  (grain boundary fast path)",
        "CdS₁₋ₓTeₓ intermixing changes local bandgap profile",
      ]} color={C.degrad} />
    </div>
  );
}

// ── SECTION 4: MOISTURE & OXIDATION ────────────────────────────────────
function MoistureSection() {
  const [humidity, setHumidity] = useState(50);
  const [showReactions, setShowReactions] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 100); return () => clearInterval(id); }, []);

  const W = 540, H = 310;
  const nDrops = Math.min(8, Math.floor(humidity / 10));

  const reactions = [
    { reactants: "CdTe + H₂O", products: "CdO + TeO₂ + H₂↑", color: C.moisture, desc: "Surface oxidation destroys absorber" },
    { reactants: "Cu + O₂ + H₂O", products: "Cu(OH)₂ / CuOₓ", color: C.cu, desc: "Back contact corrosion" },
    { reactants: "TeO₂ layer", products: "Insulating barrier", color: C.degrad, desc: "Increases series resistance" },
    { reactants: "H₂O at grain boundaries", products: "Shunt paths", color: C.crack, desc: "Leakage current → hot spots" },
  ];

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        Moisture penetrates through the back contact or edge seals, <strong>oxidizing the Te-rich surface</strong>,
        corroding metal contacts, and creating shunt paths through the absorber.
      </div>

      <SliderRow label="Relative Humidity" value={humidity} min={10} max={95} step={5} onChange={setHumidity} color={C.moisture} unit="%" />

      <Card style={{ marginTop: 8 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: Math.round(W * 1.2), display: "block", margin: "0 auto", borderRadius: 8 }}>
          <rect width={W} height={H} fill={T.surface} rx={8} />

          {/* Device cross-section */}
          <rect x={36} y={24} width={468} height={74} rx={4} fill={C.cdte} opacity={0.28} stroke={C.cdte} strokeWidth={1} />
          <text x={270} y={54} textAnchor="middle" fontSize={13} fill="var(--ch-accent-2)" fontWeight={500}>CdTe Absorber</text>
          <rect x={36} y={104} width={468} height={38} rx={4} fill={C.contact} opacity={0.3} stroke={C.contact} strokeWidth={1} />
          <text x={270} y={128} textAnchor="middle" fontSize={13} fill="var(--ch-stone)" fontWeight={500}>Back Contact</text>

          {/* Water droplets falling */}
          {Array.from({ length: nDrops }, (_, i) => {
            const x = 74 + i * 56;
            const phase = (tick * 3 + i * 25) % 180;
            const y = 162 + phase * 0.48;
            return (
              <g key={i} opacity={phase < 145 ? 0.8 : 0.8 - (phase - 145) * 0.02}>
                <ellipse cx={x} cy={Math.min(y, 240)} rx={17} ry={11} fill={C.moisture} opacity={0.9} />
                <text x={x} y={Math.min(y, 240) + 4} textAnchor="middle" fontSize={11.5} fill="var(--ch-on-accent)" fontWeight={500}>H₂O</text>
              </g>
            );
          })}

          {/* Corrosion spots */}
          {humidity > 40 && Array.from({ length: Math.floor((humidity - 40) / 10) }, (_, i) => (
            <circle key={i} cx={100 + i * 80} cy={104} r={8 + Math.sin(tick * 0.05 + i) * 2}
              fill={C.degrad} opacity={0.3} />
          ))}

          {/* Shunt paths */}
          {humidity > 60 && (
            <g opacity={0.65}>
              {[165, 375].map(x => (
                <line key={x} x1={x} y1={24} x2={x + 10} y2={142} stroke={C.crack} strokeWidth={2} strokeDasharray="3 2" />
              ))}
              <text x={270} y={84} textAnchor="middle" fontSize={12} fill={C.crack} fontWeight={500}>Shunt paths along GBs</text>
            </g>
          )}

          {/* WVTR target */}
          <rect x={28} y={264} width={484} height={32} rx={6} fill={humidity > 70 ? tint(C.degrad, "15") : tint(C.healthy, "15")} stroke={humidity > 70 ? C.degrad : C.healthy} strokeWidth={1} />
          <text x={270} y={285} textAnchor="middle" fontSize={12} fill={humidity > 70 ? C.degrad : C.healthy} fontWeight={500}>
            WVTR {"<"} 10⁻⁴ g/m²/day (25-yr life) | RH = {humidity}%
          </text>
        </svg>
      </Card>

      {/* Reaction cards */}
      <div style={{ fontSize: 14.5, fontWeight: 500, color: T.ink, marginTop: 16, marginBottom: 8, fontFamily: "var(--sans)" }}>Chemical reactions</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {reactions.map((r, i) => (
          <Card key={i} style={{ padding: "12px 14px", textAlign: "left" }}>
            <div style={{ fontSize: 13, fontFamily: "'IBM Plex Mono', monospace", color: r.color, fontWeight: 500, marginBottom: 4, textAlign: "left" }}>
              {r.reactants} → {r.products}
            </div>
            <div style={{ fontSize: 13, color: T.muted, fontFamily: "var(--sans)", textAlign: "left" }}>{r.desc}</div>
          </Card>
        ))}
      </div>

      <EqnBlock equations={[
        "CdTe + H₂O → CdO + TeO₂ + H₂↑",
        "Jshunt = V / Rsh — shunt current increases as Rsh drops",
        "WVTR < 10⁻⁴ g/m²/day required for 25-year lifetime",
      ]} color={C.moisture} />
    </div>
  );
}

// ── SECTION 5: DEFECT EVOLUTION ────────────────────────────────────────
function DefectEvolutionSection() {
  const [Ef, setEf] = useState(0.5);
  const [years, setYears] = useState(0);

  const Eg = 1.44;
  const W = 540, H = 290;
  const pad = { l: 64, r: 78, t: 32, b: 48 };
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

  const defects = [
    { label: "VCd²⁻", E0: 2.1, q: -2, color: "var(--ch-accent)", type: "acceptor", desc: "Dominant p-type dopant" },
    { label: "VCd⁻", E0: 1.8, q: -1, color: "var(--ch-accent-2)", type: "acceptor", desc: "Shallow acceptor" },
    { label: "TeCd²⁺", E0: 1.4, q: 2, color: "var(--ch-sage)", type: "deep", desc: "Deep trap at Ev+0.6 eV" },
    { label: "Cui⁺", E0: 0.8, q: 1, color: C.cu, type: "donor", desc: "Fast-diffusing donor (harmful)" },
    { label: "CuCd⁰", E0: 1.0, q: 0, color: "var(--ch-accent-2)", type: "shallow", desc: "Shallow acceptor (beneficial)" },
    { label: "ClTe⁺", E0: 1.5, q: 1, color: "var(--ch-accent-2)", type: "donor", desc: "Shallow donor from CdCl₂ treatment" },
  ];

  const toX = ef => pad.l + (ef / Eg) * pw;
  const toY = e => pad.t + (1 - e / 3.5) * ph;

  // Aging shifts some defect formation energies
  const ageFactor = years / 25;

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        CdTe's native defect landscape evolves under operation. <strong>V<sub>Cd</sub></strong> is the dominant p-type dopant but also a recombination center.
        Cu interstitials are fast-diffusing donors that compensate p-type doping over time.
      </div>

      <SliderRow label="Fermi Level" value={Ef} min={0} max={Eg} step={0.02} onChange={setEf} color={C.accent} unit=" eV" />
      <SliderRow label="Operating Years" value={years} min={0} max={25} step={1} onChange={setYears} color={C.cu} unit=" yr" />

      <Card style={{ marginTop: 8 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: Math.round(W * 1.2), display: "block", margin: "0 auto", borderRadius: 8 }}>
          <rect width={W} height={H} fill={T.surface} rx={8} />

          {/* Axes */}
          <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} stroke={T.border} strokeWidth={1.5} />
          <line x1={pad.l} y1={H - pad.b} x2={W - pad.r} y2={H - pad.b} stroke={T.border} strokeWidth={1.5} />
          <text x={20} y={pad.t + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 20, ${pad.t + ph / 2})`}>ΔE<tspan baselineShift="sub" fontSize="0.72em">f</tspan> (eV)</text>
          <text x={pad.l + pw / 2} y={H - 10} textAnchor="middle" fontSize={12.5} fill={T.muted}>Fermi Level (eV)</text>

          {/* Y ticks */}
          {[0, 1, 2, 3].map(e => (
            <g key={e}>
              <line x1={pad.l - 4} y1={toY(e)} x2={pad.l} y2={toY(e)} stroke={T.border} />
              <text x={pad.l - 8} y={toY(e) + 4} textAnchor="end" fontSize={11.5} fill={T.muted}>{e}</text>
            </g>
          ))}

          {/* VBM and CBM labels */}
          <text x={pad.l} y={H - pad.b + 18} fontSize={11.5} fill={T.muted} textAnchor="middle">VBM</text>
          <text x={W - pad.r} y={H - pad.b + 18} fontSize={11.5} fill={T.muted} textAnchor="middle">CBM</text>

          {/* Defect lines (clipped cleanly to energy bounds [0, 3.5]) */}
          {defects.map((d, i) => {
            const ageShift = d.type === "donor" ? -ageFactor * 0.3 : ageFactor * 0.1;
            const eStart = d.E0 + ageShift;
            const eEnd = eStart + d.q * Eg;
            let ef1 = 0, yE1 = eStart, ef2 = Eg, yE2 = eEnd;
            if (d.q !== 0) {
              if (yE2 > 3.5) { ef2 = Math.max(0, Math.min(Eg, (3.5 - eStart) / d.q)); yE2 = 3.5; }
              if (yE2 < 0)   { ef2 = Math.max(0, Math.min(Eg, (0 - eStart) / d.q));   yE2 = 0; }
            }
            const x1 = toX(ef1), y1 = toY(yE1), x2 = toX(ef2), y2 = toY(yE2);
            const atTop = yE2 >= 3.49 && ef2 < Eg - 0.02;
            const atBot = yE2 <= 0.01 && ef2 < Eg - 0.02;
            const lx = atTop ? x2 + 8 : atBot ? x2 + 8 : toX(Eg) + 8;
            const ly = atTop ? pad.t + 14 : atBot ? H - pad.b - 6 : y2 + 4;
            return (
              <g key={i}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={d.color} strokeWidth={2} opacity={0.78} />
                <text x={lx} y={ly} fontSize={11.5} fill={d.color} fontWeight={500}>{(() => { const m = d.label.match(/^(V|Te|Cu|Cl)(Cd|Te|i)(.*)$/); return m ? <>{m[1]}<tspan baselineShift="sub" fontSize="0.72em">{m[2]}</tspan>{m[3]}</> : d.label; })()}</text>
              </g>
            );
          })}

          {/* Fermi level marker */}
          <line x1={toX(Ef)} y1={pad.t} x2={toX(Ef)} y2={H - pad.b} stroke={C.accent} strokeWidth={1.5} strokeDasharray="4 3" />
          <text x={Math.max(pad.l + 48, Math.min(W - pad.r - 48, toX(Ef)))} y={pad.t - 10} textAnchor="middle" fontSize={12} fill={C.accent} fontWeight={500}>E<tspan baselineShift="sub" fontSize="0.72em">F</tspan> = {Ef.toFixed(2)} eV</text>
        </svg>
      </Card>

      {/* Defect legend */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginTop: 10 }}>
        {defects.map((d, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px", borderRadius: 8, background: tint(d.color, "0a"), border: `1px solid ${tint(d.color, "22")}`, textAlign: "left" }}>
            <div style={{ width: 8, height: 8, borderRadius: 4, background: d.color, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 500, color: d.color }}>{d.label}</div>
              <div style={{ fontSize: 12, color: T.muted, fontFamily: "var(--sans)", lineHeight: 1.4 }}>{d.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <EqnBlock equations={[
        "Ef(q) = Ef⁰ + q·(εF + ΔV) + Δµ",
        "τ = 1 / (σ·vth·Nt) — carrier lifetime vs trap density",
        "SRH: R = σ·vth·Nt·(np − ni²) / (n + p + 2ni·cosh(ΔE/kT))",
      ]} color={C.accent} />
    </div>
  );
}

// ── SECTION 6: J-V CURVE DEGRADATION ───────────────────────────────────
function JVDegradationSection() {
  const [years, setYears] = useState(0);
  const [showIdeal, setShowIdeal] = useState(true);

  const W = 520, H = 310;
  const pad = { l: 64, r: 24, t: 28, b: 52 };
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

  // Solar cell parameters degrade over time
  const rate = 0.006; // 0.6%/year
  const factor = Math.pow(1 - rate, years);
  const J0_ratio = Math.exp(years * 0.08);
  const Jsc0 = 30.5, Voc0 = 0.88, n = 1.5, Rs0 = 1.0, Rsh0 = 1000;
  const Jsc = Jsc0 * (1 - years * 0.002);
  const Voc = Voc0 - 0.026 * n * Math.log(J0_ratio);
  const Rs = Rs0 * (1 + years * 0.05);
  const Rsh = Rsh0 / (1 + years * 0.03);

  // J-V curve points
  const jvPoints = (jsc, voc, rs, rsh, isIdeal) => {
    const pts = [];
    for (let v = 0; v <= voc * 1.05; v += 0.01) {
      const jph = jsc;
      const j0 = jsc / (Math.exp(voc / (0.026 * n)) - 1);
      // Simplified single-diode: solve iteratively
      let j = jph;
      for (let iter = 0; iter < 5; iter++) {
        const vd = v + j * rs * 0.001; // rs in Ω·cm²
        j = jph - j0 * (Math.exp(vd / (0.026 * n)) - 1) - vd / rsh;
      }
      if (j < -2) break;
      pts.push({ v, j: Math.max(-1, j) });
    }
    return pts;
  };

  const idealPts = jvPoints(Jsc0, Voc0, Rs0, Rsh0, true);
  const degradPts = jvPoints(Jsc, Math.max(0.4, Voc), Rs, Rsh, false);

  const toX = v => pad.l + (v / 1.0) * pw;
  const toY = j => pad.t + (1 - j / 35) * ph;

  const ptsToPath = pts => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p.v).toFixed(1)},${toY(p.j).toFixed(1)}`).join(' ');

  // Calculate FF and PCE
  const calcPmax = (pts) => {
    let pmax = 0;
    pts.forEach(p => { const pw = p.v * p.j; if (pw > pmax) pmax = pw; });
    return pmax;
  };
  const pce0 = (calcPmax(idealPts) / 100 * 100).toFixed(1);
  const pceNow = (calcPmax(degradPts) / 100 * 100).toFixed(1);
  const ff0 = (calcPmax(idealPts) / (Jsc0 * Voc0) * 100).toFixed(1);
  const ffNow = degradPts.length > 0 ? (calcPmax(degradPts) / (Jsc * Math.max(0.4, Voc)) * 100).toFixed(1) : "0";

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        All degradation pathways compound: Cu migration lowers V<sub>oc</sub>, moisture reduces R<sub>sh</sub>,
        thermal stress increases R<sub>s</sub>, and defects kill carrier lifetime. Watch the <strong>J-V curve degrade</strong> over time.
      </div>

      <SliderRow label="Operating Years" value={years} min={0} max={25} step={1} onChange={setYears} color={C.degrad} unit=" yr" />

      <Card style={{ marginTop: 8 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: Math.round(W * 1.2), display: "block", margin: "0 auto", borderRadius: 8 }}>
          <rect width={W} height={H} fill={T.surface} rx={8} />

          {/* Grid */}
          {[0, 10, 20, 30].map(j => (
            <g key={j}>
              <line x1={pad.l} y1={toY(j)} x2={W - pad.r} y2={toY(j)} stroke={T.border} strokeWidth={0.5} />
              <text x={pad.l - 10} y={toY(j) + 4} textAnchor="end" fontSize={11.5} fill={T.muted}>{j}</text>
            </g>
          ))}
          {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map(v => (
            <g key={v}>
              <line x1={toX(v)} y1={pad.t} x2={toX(v)} y2={H - pad.b} stroke={T.border} strokeWidth={0.5} />
              <text x={toX(v)} y={H - pad.b + 18} textAnchor="middle" fontSize={11.5} fill={T.muted}>{v.toFixed(1)}</text>
            </g>
          ))}

          {/* Axes labels */}
          <text x={18} y={pad.t + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.ink} fontWeight={500} transform={`rotate(-90, 18, ${pad.t + ph / 2})`}>J (mA/cm²)</text>
          <text x={pad.l + pw / 2} y={H - 10} textAnchor="middle" fontSize={12.5} fill={T.ink} fontWeight={500}>Voltage (V)</text>

          {/* Ideal J-V (year 0) */}
          {showIdeal && idealPts.length > 1 && (
            <path d={ptsToPath(idealPts)} fill="none" stroke={C.healthy} strokeWidth={2.5} strokeDasharray="6 4" opacity={0.6} />
          )}

          {/* Degraded J-V */}
          {degradPts.length > 1 && (
            <path d={ptsToPath(degradPts)} fill="none" stroke={years > 0 ? C.degrad : C.healthy} strokeWidth={2.5} />
          )}

          {/* Legend */}
          {showIdeal && (
            <g>
              <line x1={pad.l + 8} y1={210} x2={pad.l + 28} y2={210} stroke={C.healthy} strokeWidth={2} strokeDasharray="4 3" />
              <text x={pad.l + 34} y={214} fontSize={12} fill={C.healthy}>Year 0</text>
            </g>
          )}
          <line x1={pad.l + 8} y1={232} x2={pad.l + 28} y2={232} stroke={years > 0 ? C.degrad : C.healthy} strokeWidth={2} />
          <text x={pad.l + 34} y={236} fontSize={12} fill={years > 0 ? C.degrad : C.healthy}>Year {years}</text>
        </svg>
      </Card>

      <div style={{ display: "flex", gap: 4, marginTop: 8, marginBottom: 8 }}>
        <button onClick={() => setShowIdeal(!showIdeal)} style={{
          padding: "6px 14px", borderRadius: 6, fontSize: 12.5, cursor: "pointer",
          background: showIdeal ? tint(C.healthy, "22") : T.bg, border: `1px solid ${showIdeal ? C.healthy : T.border}`,
          color: showIdeal ? C.healthy : T.muted, fontWeight: 500, fontFamily: "inherit"
        }}>Show Year 0 Reference</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6, marginTop: 6 }}>
        {[
          { label: "Jsc", val: `${Jsc.toFixed(1)}`, unit: "mA/cm²", color: C.electron, init: Jsc0.toFixed(1) },
          { label: "Voc", val: `${Math.max(0.4, Voc).toFixed(3)}`, unit: "V", color: C.accent, init: Voc0.toFixed(3) },
          { label: "FF", val: `${ffNow}`, unit: "%", color: C.cu, init: ff0 },
          { label: "PCE", val: `${pceNow}`, unit: "%", color: years > 10 ? C.degrad : C.healthy, init: pce0 },
        ].map((m, i) => (
          <Card key={i} style={{ padding: "10px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 12.5, fontWeight: 500, color: m.color }}>{m.label}</div>
            <div style={{ fontSize: 18, fontWeight: 500, color: T.ink }}>{m.val}</div>
            <div style={{ fontSize: 13.5, color: T.muted, fontFamily: "var(--sans)" }}>{m.unit} (was {m.init})</div>
          </Card>
        ))}
      </div>

      <EqnBlock equations={[
        "J = Jph − J₀[exp(q(V+J·Rs)/nkT) − 1] − (V+J·Rs)/Rsh",
        "PCE(t) = PCE₀ × (1 − r)ᵗ,  r ≈ 0.5–0.8%/year",
        "FF = (Vmp·Jmp) / (Voc·Jsc)",
        "Annual degradation: First Solar warranty ≤0.5%/year for 25 yr",
      ]} color={C.degrad} />
    </div>
  );
}

// ── SECTION 7: MECHANICAL DAMAGE ───────────────────────────────────────
function MechanicalSection() {
  const [stress, setStress] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 80); return () => clearInterval(id); }, []);

  const W = 540, H = 280;
  const Kic = 0.5; // MPa√m
  const crackLength = stress > 20 ? (stress - 20) * 0.15 : 0;

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        CdTe is brittle (fracture toughness K<sub>IC</sub> ≈ 0.5 MPa√m). Thermal cycling, hail impact, and mounting stress can
        <strong> crack the absorber</strong> and delaminate the back contact, creating electrically dead zones.
      </div>

      <SliderRow label="Applied Stress" value={stress} min={0} max={80} step={2} onChange={setStress} color={C.crack} unit=" MPa" />

      <Card style={{ marginTop: 8 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: Math.round(W * 1.2), display: "block", margin: "0 auto", borderRadius: 8 }}>
          <rect width={W} height={H} fill={T.surface} rx={8} />

          {/* CdTe absorber */}
          <rect x={36} y={36} width={468} height={134} rx={6} fill={C.cdte} opacity={0.28} stroke={C.cdte} strokeWidth={1} />
          <text x={50} y={58} fontSize={13} fill="var(--ch-accent-2)" fontWeight={500}>CdTe Absorber</text>

          {/* Grain boundaries */}
          {[150, 240, 330, 420].map(x => (
            <line key={x} x1={x} y1={38} x2={x + 6} y2={168} stroke={C.cdte} strokeWidth={1} strokeDasharray="3 4" opacity={0.5} />
          ))}

          {/* Cracks appear under stress */}
          {stress > 20 && (
            <g>
              <line x1={195} y1={36} x2={200 + crackLength * 2} y2={36 + crackLength * 8}
                stroke={C.crack} strokeWidth={2.5} opacity={Math.min(1, (stress - 20) / 30)} />
              <line x1={350} y1={170} x2={345 - crackLength * 1.5} y2={170 - crackLength * 7}
                stroke={C.crack} strokeWidth={2.5} opacity={Math.min(1, (stress - 20) / 30)} />
            </g>
          )}

          {/* Hot spot at crack */}
          {stress > 40 && (
            <g>
              <circle cx={200 + crackLength * 2} cy={36 + crackLength * 8} r={10 + Math.sin(tick * 0.1) * 3}
                fill={C.degrad} opacity={0.3} />
              <text x={200 + crackLength * 2 + 16} y={36 + crackLength * 8 + 4} fontSize={12} fill={C.degrad} fontWeight={500}>Hot spot</text>
            </g>
          )}

          {/* Delamination at high stress */}
          {stress > 50 && (
            <g opacity={0.75}>
              <rect x={110} y={168} width={160} height={6} rx={3} fill={C.cu} opacity={0.55} />
              <text x={190} y={196} textAnchor="middle" fontSize={12} fill={C.cu} fontWeight={500}>Delamination gap</text>
            </g>
          )}

          {/* Stress intensity factor */}
          <rect x={28} y={222} width={484} height={36} rx={6}
            fill={stress > 30 ? tint(C.degrad, "15") : tint(C.healthy, "15")}
            stroke={stress > 30 ? C.degrad : C.healthy} strokeWidth={1} />
          <text x={270} y={245} textAnchor="middle" fontSize={12}
            fill={stress > 30 ? C.degrad : C.healthy} fontWeight={500}>
            K<tspan baselineShift="sub" fontSize="0.72em">I</tspan> = σ√(πa) = {(stress * Math.sqrt(Math.PI * crackLength * 1e-6) * 1e3).toFixed(2)} MPa√m
            {stress > 30 ? " — approaching K" : " — below K"}<tspan baselineShift="sub" fontSize="0.72em">IC</tspan>{stress > 30 ? " (0.5)" : ""}
          </text>
        </svg>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 10 }}>
        {[
          { label: "Fracture Toughness", val: "0.5 MPa√m", desc: "CdTe is brittle", color: C.crack },
          { label: "Crack Length", val: `${crackLength.toFixed(1)} µm`, desc: stress > 20 ? "Growing!" : "No cracks", color: stress > 20 ? C.degrad : C.healthy },
          { label: "Area Loss", val: `${Math.min(30, crackLength * 2).toFixed(0)}%`, desc: "Electrically dead zones", color: C.accent },
        ].map((m, i) => (
          <Card key={i} style={{ padding: "12px 14px", textAlign: "left" }}>
            <div style={{ fontSize: 12.5, fontWeight: 500, color: m.color, marginBottom: 4 }}>{m.label}</div>
            <div style={{ fontSize: 18, fontWeight: 500, color: T.ink }}>{m.val}</div>
            <div style={{ fontSize: 12, color: T.muted, fontFamily: "var(--sans)", marginTop: 2 }}>{m.desc}</div>
          </Card>
        ))}
      </div>

      <EqnBlock equations={[
        "KI = σ√(πa) — stress intensity factor",
        "Fracture when KI ≥ KIC ≈ 0.5 MPa√m (CdTe)",
        "Jsc ∝ A_active — active area loss reduces current",
        "P_hot = I²·Rs(local) — current crowding at cracks",
      ]} color={C.crack} />
    </div>
  );
}

// ── SECTION 8: MITIGATION STRATEGIES ───────────────────────────────────
function MitigationSection() {
  const [cuFree, setCuFree] = useState(false);
  const [seAlloy, setSeAlloy] = useState(false);
  const [groupV, setGroupV] = useState(false);
  const [glassGlass, setGlassGlass] = useState(false);
  const [mgzno, setMgzno] = useState(false);

  const toggleBtn = (label, value, setter, color, desc) => (
    <button onClick={() => setter(!value)} style={{
      padding: "10px 14px", borderRadius: 10, cursor: "pointer", textAlign: "left", width: "100%",
      background: value ? tint(color, "15") : T.bg, border: `1.5px solid ${value ? color : T.border}`,
      fontFamily: "inherit", transition: "all 0.15s"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 22, height: 22, borderRadius: 6, background: value ? color : T.dim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: "var(--ch-on-accent)", fontWeight: 500, flexShrink: 0 }}>
          {value ? "✓" : ""}
        </div>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 500, color: value ? color : T.ink, fontFamily: "var(--sans)" }}>{label}</div>
          <div style={{ fontSize: 12.5, color: T.muted, fontFamily: "var(--sans)", marginTop: 2 }}>{desc}</div>
        </div>
      </div>
    </button>
  );

  const score = [cuFree, seAlloy, groupV, glassGlass, mgzno].filter(Boolean).length;
  const degradRate = Math.max(0.1, 0.8 - score * 0.13);
  const lifetime = Math.round(25 + score * 5);

  return (
    <div>
      <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.8, fontFamily: "var(--sans)" }}>
        Modern CdTe technology has solved most historical stability issues. Toggle each mitigation strategy
        to see its impact on device lifetime and degradation rate.
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
        {toggleBtn("Cu-Free Back Contact", cuFree, setCuFree, C.mitigation, "ZnTe or MoOₓ replaces Cu/Au")}
        {toggleBtn("CdSeTe Graded Absorber", seAlloy, setSeAlloy, "var(--ch-indigo)", "Lower Voc deficit, better stability")}
        {toggleBtn("Group V Doping (As/P)", groupV, setGroupV, C.accent, "Stable p-type without Cu")}
        {toggleBtn("Glass-Glass Encapsulation", glassGlass, setGlassGlass, C.moisture, "Superior moisture barrier")}
        {toggleBtn("MgZnO Window Layer", mgzno, setMgzno, C.cu, "Replaces CdS — wider gap, no intermixing")}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        <Card style={{ padding: "12px 14px", textAlign: "center", borderColor: score >= 3 ? C.mitigation : T.border }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: C.mitigation, marginBottom: 4 }}>Degradation Rate</div>
          <div style={{ fontSize: 22, fontWeight: 500, color: degradRate < 0.3 ? C.mitigation : degradRate < 0.5 ? C.cu : C.degrad }}>
            {degradRate.toFixed(2)}%/yr
          </div>
          <div style={{ fontSize: 12, color: T.muted, fontFamily: "var(--sans)", marginTop: 2 }}>Industry target: {"<"}0.3%/yr</div>
        </Card>
        <Card style={{ padding: "12px 14px", textAlign: "center", borderColor: score >= 3 ? C.mitigation : T.border }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: C.accent, marginBottom: 4 }}>Expected Lifetime</div>
          <div style={{ fontSize: 22, fontWeight: 500, color: T.ink }}>{lifetime} yr</div>
          <div style={{ fontSize: 12, color: T.muted, fontFamily: "var(--sans)", marginTop: 2 }}>With {score}/5 strategies</div>
        </Card>
        <Card style={{ padding: "12px 14px", textAlign: "center", borderColor: score >= 3 ? C.mitigation : T.border }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: C.electron, marginBottom: 4 }}>Total Power Loss</div>
          <div style={{ fontSize: 22, fontWeight: 500, color: T.ink }}>
            {(degradRate * lifetime).toFixed(0)}%
          </div>
          <div style={{ fontSize: 12, color: T.muted, fontFamily: "var(--sans)", marginTop: 2 }}>Over {lifetime}-year life</div>
        </Card>
      </div>

      <EqnBlock equations={[
        "CdSe₁₋ₓTeₓ: Eg = 1.44 − 0.74x + 0.28x² eV (bowing)",
        "Target: d(PCE)/dt < 0.3%/year for 30+ year life",
        "WVTR < 10⁻⁴ g/m²/day with glass-glass design",
        "First Solar Series 7: 0.2%/year demonstrated",
      ]} color={C.mitigation} />
    </div>
  );
}

// ── SECTION DEFINITIONS ────────────────────────────────────────────────
const DEGRAD_SECTIONS = [
  { id: "healthy",     label: "Healthy Device",        color: C.healthy,    Component: HealthyDeviceSection },
  { id: "cu",          label: "Cu Migration",           color: C.cu,         Component: CuMigrationSection },
  { id: "thermal",     label: "Thermal Stress",         color: C.degrad,     Component: ThermalStressSection },
  { id: "moisture",    label: "Moisture & Oxidation",   color: C.moisture,   Component: MoistureSection },
  { id: "defects",     label: "Defect Evolution",       color: C.accent,     Component: DefectEvolutionSection },
  { id: "jv",          label: "J-V Degradation",        color: C.degrad,     Component: JVDegradationSection },
  { id: "mechanical",  label: "Mechanical Damage",      color: C.crack,      Component: MechanicalSection },
  { id: "mitigation",  label: "Mitigation Strategies",  color: C.mitigation, Component: MitigationSection },
];

// ── MAIN EXPORT ────────────────────────────────────────────────────────
export default function SolarCellDegradationMovie() {
  const [active, setActive] = useState("healthy");
  const sec = DEGRAD_SECTIONS.find(s => s.id === active) || DEGRAD_SECTIONS[0];
  const { Component } = sec;
  const secIdx = DEGRAD_SECTIONS.findIndex(s => s.id === active);

  return (
    <div style={{
      maxWidth: "none",
      margin: "0 auto",
      fontFamily: "var(--sans)",
      color: T.ink
    }}>
      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12.5, letterSpacing: 1.5, color: C.degrad, fontWeight: 500, textTransform: "none" }}>
          Interactive module
        </div>
        <div style={{ fontSize: 18, fontWeight: 500, color: T.ink, fontFamily: "var(--sans)" }}>
          CdTe Solar Cell Degradation
        </div>
        <div style={{ fontSize: 14, color: T.muted, marginTop: 4, lineHeight: 1.75, fontFamily: "var(--sans)" }}>
          Explore how CdTe thin-film cells age under light, heat, moisture, defect migration, and mechanical stress.
        </div>
      </div>

      {/* Section tabs */}
      <div style={{
        display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16,
        padding: "8px 0", borderBottom: `1px solid ${T.border}`
      }}>
        {DEGRAD_SECTIONS.map((s, i) => (
          <button key={s.id} onClick={() => setActive(s.id)} style={{
            padding: "6px 12px", borderRadius: 8, fontSize: 12.5,
            border: `1px solid ${active === s.id ? s.color : T.border}`,
            background: active === s.id ? tint(s.color, "18") : T.bg,
            color: active === s.id ? s.color : T.muted,
            cursor: "pointer", fontFamily: "inherit", fontWeight: active === s.id ? 500 : 400,
            display: "flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
            transition: "all 0.15s"
          }}>
            <span style={{ fontSize: 13.5, color: active === s.id ? s.color : T.muted }}>{i + 1}.</span>
            {s.label}
          </button>
        ))}
      </div>

      {/* Active section content */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <div style={{ width: 4, height: 22, borderRadius: 2, background: sec.color }} />
          <div style={{ fontSize: 15.5, fontWeight: 500, color: sec.color, letterSpacing: 0.5, fontFamily: "var(--sans)" }}>{sec.label}</div>
        </div>
        <Component />
      </div>

      {/* Bottom nav */}
      <div style={{
        marginTop: 20, paddingTop: 12, borderTop: `1px solid ${T.border}`,
        display: "flex", justifyContent: "space-between", alignItems: "center"
      }}>
        <button onClick={() => { if (secIdx > 0) setActive(DEGRAD_SECTIONS[secIdx - 1].id); }}
          disabled={secIdx === 0} style={{
          padding: "7px 16px", borderRadius: 8, fontSize: 13,
          background: secIdx === 0 ? T.surface : tint(sec.color, "18"),
          border: `1px solid ${secIdx === 0 ? T.border : sec.color}`,
          color: secIdx === 0 ? T.muted : sec.color,
          cursor: secIdx === 0 ? "default" : "pointer", fontFamily: "inherit", fontWeight: 500
        }}>{"\u2190"} Previous</button>

        <div style={{ display: "flex", gap: 4 }}>
          {DEGRAD_SECTIONS.map((s, i) => (
            <div key={s.id} onClick={() => setActive(s.id)} style={{
              width: 7, height: 7, borderRadius: 4,
              background: active === s.id ? s.color : T.dim,
              cursor: "pointer", transition: "all 0.2s"
            }} />
          ))}
        </div>

        <button onClick={() => { if (secIdx < DEGRAD_SECTIONS.length - 1) setActive(DEGRAD_SECTIONS[secIdx + 1].id); }}
          disabled={secIdx === DEGRAD_SECTIONS.length - 1} style={{
          padding: "7px 16px", borderRadius: 8, fontSize: 13,
          background: secIdx === DEGRAD_SECTIONS.length - 1 ? T.surface : tint(sec.color, "18"),
          border: `1px solid ${secIdx === DEGRAD_SECTIONS.length - 1 ? T.border : sec.color}`,
          color: secIdx === DEGRAD_SECTIONS.length - 1 ? T.muted : sec.color,
          cursor: secIdx === DEGRAD_SECTIONS.length - 1 ? "default" : "pointer", fontFamily: "inherit", fontWeight: 500
        }}>Next {"\u2192"}</button>
      </div>
    </div>
  );
}
