import { useState, useEffect, useMemo } from "react";
import { tint } from "./blogPalette.js";
import ChapterShell from "./chapter_shell.jsx";
import fx from "./fx.jsx";
import PhononMovieModule from "./phonon_movie.jsx";

const T = {
  bg: "var(--paper)", panel: "var(--panel)", surface: "var(--sunk)", border: "var(--line)",
  ink: "var(--ink)", muted: "var(--muted)", dim: "var(--line)"
};

// One colour per idea, kept the same in every figure of the chapter.
const P = {
  main: "var(--ch-accent-2)",
  ac: "var(--ch-indigo)",    // acoustic branches
  op: "var(--ch-accent)",    // optical branches
  heat: "var(--ch-amber)",   // temperature, heat flow
  ok: "var(--ch-sage)",
  plum: "var(--ch-plum)",
  stone: "var(--ch-stone)",
  warn: "var(--ch-rust)"
};

// Unit conversions used throughout: frequency in THz, energy in meV, temperature in K.
const THZ_MEV = 4.13567;     // h × 1 THz
const THZ_CM = 33.3564;      // 1 THz in cm⁻¹
const KB_MEV = 0.0861733;    // k_B in meV/K
const AMU = 1.66054e-27;     // kg
// sqrt(K/m)/2π in THz for a spring constant in N/m and a mass in amu
const rootKm = (K, m) => Math.sqrt(K / (m * AMU)) / (2 * Math.PI) / 1e12;
// Bose-Einstein occupation of a mode at ν (THz) and T (K)
const bose = (nu, temp) => {
  const x = (THZ_MEV * nu) / (KB_MEV * Math.max(temp, 1e-6));
  return x > 500 ? 0 : 1 / Math.expm1(x);
};

// Tick values on round steps (1, 2, 2.5 or 5 × 10^k) inside an axis range.
function niceTicks(lo, hi, n = 4) {
  const p = Math.pow(10, Math.floor(Math.log10((hi - lo) / n)));
  const f = [1, 2, 2.5, 5, 10].find(m => (hi - lo) / (m * p) <= n + 0.5);
  const step = f * p, out = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { out, dec: Math.max(0, -Math.floor(Math.log10(step) + 1e-9) + (f === 2.5 ? 1 : 0)) };
}
const niceMax = v => {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(m => m * p >= v) * p;
};

// "E_F", "c_eq", "T^3" inside <text>: real sub- and superscripts.
function sv(s) {
  if (typeof s !== "string" || !/[_^]/.test(s)) return s;
  const pat = /([_^])(\{[^}]{1,20}\}|[A-Za-z0-9+\-−]+)/g;
  const out = [];
  let last = 0, m, k = 0;
  while ((m = pat.exec(s)) !== null) {
    out.push(s.slice(last, m.index));
    out.push(<tspan key={k++} baselineShift={m[1] === "_" ? "sub" : "super"} fontSize="0.72em">{m[2].replace(/^\{|\}$/g, "")}</tspan>);
    last = m.index + m[0].length;
  }
  out.push(s.slice(last));
  return out;
}

function useFrame(ms = 50) {
  const [frame, setFrame] = useState(0);
  useEffect(() => { const id = setInterval(() => setFrame(f => f + 1), ms); return () => clearInterval(id); }, [ms]);
  return frame;
}

/* ─── Shared pieces ─── */
function Card({ title, color, formula, children }) {
  return (
    <div style={{ background: T.panel, border: `1.5px solid ${tint(color || T.border, "44")}`, borderRadius: 10, padding: "18px 22px", marginBottom: 10 }}>
      {(title || formula) && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
          {title && <div style={{ fontSize: 16.5, letterSpacing: 0.4, color: color || P.ac, fontWeight: 500 }}>{fx(title)}</div>}
          {formula && <div style={{ fontFamily: "'IBM Plex Mono', ui-monospace, monospace", fontSize: 14.5, color: T.ink, background: tint(color || P.ac, "11"), padding: "5px 12px", borderRadius: 4, border: `1px solid ${tint(color || P.ac, "25")}` }}>{fx(formula)}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

function Analogy({ children }) {
  return (
    <div style={{ background: "var(--paper-2)", border: "1px solid var(--rule)", borderRadius: 10, padding: "14px 16px", marginBottom: 14 }}>
      <div style={{ fontSize: 14.5, fontWeight: 500, color: P.op, marginBottom: 6 }}>Simple Analogy</div>
      <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink }}>{children}</div>
    </div>
  );
}

function Prose({ children }) {
  return <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink, margin: "0 0 12px" }}>{children}</div>;
}

function Note({ title = "Key insight.", children }) {
  return (
    <div style={{ marginTop: 12, fontSize: 14.5, color: T.muted, lineHeight: 1.8, background: T.surface, padding: "12px 14px", borderRadius: 8, border: `1px solid ${T.border}` }}>
      <strong style={{ color: T.ink }}>{title}</strong> {children}
    </div>
  );
}

function SliderRow({ label, value, min, max, step, onChange, color, unit, format }) {
  const fmt = format || (v => v.toFixed(2));
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontSize: 14, color: T.muted }}>{fx(label)}</span>
        <span style={{ fontSize: 14.5, fontWeight: 500, color, fontFamily: "monospace" }}>{fmt(value)}{unit || ""}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} style={{ width: "100%", accentColor: color, cursor: "pointer" }} />
    </div>
  );
}

function CalcRow({ eq, result, color }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "6px 0", borderBottom: `1px solid ${T.border}`, fontSize: 14, textAlign: "left" }}>
      <span style={{ color: T.ink, fontFamily: "monospace" }}>{fx(eq)}</span>
      <span style={{ color: color || P.main, fontWeight: 500, fontFamily: "monospace", whiteSpace: "nowrap" }}>{fx(result)}</span>
    </div>
  );
}

function ResultBox({ label, value, color, sub }) {
  return (
    <div style={{ background: tint(color || P.main, "0a"), border: `1px solid ${tint(color || P.main, "22")}`, borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
      <div style={{ fontSize: 13.5, color: T.muted, marginBottom: 3, textAlign: "center" }}>{fx(label)}</div>
      <div style={{ fontSize: 18, fontWeight: 500, color: color || P.main, fontFamily: "monospace", textAlign: "center" }}>{value}</div>
      {sub && <div style={{ fontSize: 13.5, color: T.muted, marginTop: 3, textAlign: "center" }}>{fx(sub)}</div>}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 16, fontSize: 14, padding: "7px 0", borderBottom: `1px solid ${tint(T.border, "66")}`, textAlign: "left" }}>
      <span style={{ color: T.muted, flex: "0 0 34%" }}>{fx(label)}</span>
      <span style={{ color: T.ink, fontWeight: 500, flex: 1, textAlign: "right" }}>{fx(value)}</span>
    </div>
  );
}

function Chips({ options, value, onChange, color }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center", margin: "10px 0" }}>
      {options.map(o => {
        const on = o.id === value;
        return (
          <button key={o.id} onClick={() => onChange(o.id)} style={{
            padding: "7px 14px", borderRadius: 6, border: `1.5px solid ${on ? (color || P.main) : T.border}`,
            background: on ? tint(color || P.main, "18") : T.bg, color: on ? (color || P.main) : T.muted,
            cursor: "pointer", fontSize: 14, fontFamily: "inherit", fontWeight: on ? 500 : 400, textAlign: "center"
          }}>{fx(o.label)}</button>
        );
      })}
    </div>
  );
}

function Accordion({ title, color, isOpen, onClick, children }) {
  return (
    <div style={{ borderRadius: 12, border: `1.5px solid ${isOpen ? color : T.border}`, overflow: "hidden" }}>
      <button onClick={onClick} style={{ width: "100%", padding: "12px 16px", background: isOpen ? tint(color, "12") : T.surface, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ fontSize: 16, color: isOpen ? color : T.muted, fontWeight: 500 }}>{isOpen ? "▼" : "▶"}</span>
        <span style={{ fontSize: 16, fontWeight: 500, color: isOpen ? color : T.ink, flex: 1, textAlign: "left" }}>{fx(title)}</span>
      </button>
      {isOpen && <div style={{ padding: "16px 20px", borderTop: `1px solid ${tint(color, "20")}`, background: T.surface }}>{children}</div>}
    </div>
  );
}

const figStyle = (W, extra) => ({ display: "block", width: "100%", maxWidth: Math.round(W * 1.3), margin: "0 auto 10px", background: T.surface, borderRadius: 8, border: `1px solid ${T.border}`, ...extra });
const mono = { fontFamily: "monospace", fontSize: 14.5, lineHeight: 1.9, textAlign: "left", background: T.surface, borderRadius: 10, padding: "14px 18px", border: `1px solid ${tint(T.border, "66")}`, marginBottom: 12, overflowX: "auto", color: T.ink };
const two = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14, marginTop: 12 };
const boxes = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginTop: 12 };

/* Plot frame shared by the x-y figures: axes, round ticks, centred axis titles. */
function Axes({ W, H, pad, x0, x1, y0, y1, xLabel, yLabel, xTicks, xFmt, yTicksN = 4, children }) {
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  const X = v => pad.l + ((v - x0) / (x1 - x0)) * pw;
  const Y = v => pad.t + ph - ((v - y0) / (y1 - y0)) * ph;
  const xt = xTicks || niceTicks(x0, x1, 5).out.map(v => ({ v, label: null }));
  const xd = niceTicks(x0, x1, 5).dec;
  const yt = niceTicks(y0, y1, yTicksN);
  return (
    <>
      <line x1={pad.l} y1={pad.t} x2={pad.l} y2={pad.t + ph} stroke={T.ink} strokeWidth={1} />
      <line x1={pad.l} y1={pad.t + ph} x2={pad.l + pw} y2={pad.t + ph} stroke={T.ink} strokeWidth={1} />
      {xt.map((t, i) => (
        <g key={`x${i}`}>
          <line x1={X(t.v)} y1={pad.t + ph} x2={X(t.v)} y2={pad.t + ph + 4} stroke={T.ink} strokeWidth={1} />
          <text x={X(t.v)} y={pad.t + ph + 18} textAnchor="middle" fontSize={12} fill={T.muted}>{t.label != null ? t.label : (xFmt ? xFmt(t.v) : minus(t.v.toFixed(xd)))}</text>
        </g>
      ))}
      {yt.out.map((v, i) => (
        <g key={`y${i}`}>
          <line x1={pad.l - 4} y1={Y(v)} x2={pad.l} y2={Y(v)} stroke={T.ink} strokeWidth={1} />
          <text x={pad.l - 7} y={Y(v) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{minus(v.toFixed(yt.dec))}</text>
        </g>
      ))}
      {xLabel && <text x={pad.l + pw / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>{sv(xLabel)}</text>}
      {yLabel && <text x={15} y={pad.t + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 15, ${pad.t + ph / 2})`}>{sv(yLabel)}</text>}
      {children({ X, Y, pw, ph })}
    </>
  );
}
const minus = s => String(s).replace("-", "−");
const path = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/* ════════════════════════════════════════════════════════════════
   1 — What is a phonon?
   ════════════════════════════════════════════════════════════════ */
function WhatIsPhononSection() {
  const frame = useFrame();
  const [pol, setPol] = useState("L");
  const [lam, setLam] = useState(8);
  const [nu, setNu] = useState(10);

  const W = 560, H = 190, N = 17, sp = 30, xStart = 40, yMid = 112;
  const k = (2 * Math.PI) / lam;
  const ph = frame * 0.14;
  const atoms = Array.from({ length: N }, (_, n) => {
    const u = Math.cos(k * n - ph);
    return pol === "L" ? { x: xStart + n * sp + 9 * u, y: yMid } : { x: xStart + n * sp, y: yMid - 24 * u };
  });
  const lamPx = lam * sp, bx0 = W / 2 - lamPx / 2;

  const eMeV = THZ_MEV * nu;
  const LW = 560, LH = 268, lx0 = 150, lx1 = 410, lyBot = 216, lyStep = 34;

  return (
    <div>
      <Card color={P.main} title="A phonon is one quantum of lattice vibration" formula="E_n = (n + 1/2) ħω">
        <Analogy>
          Picture the atoms of a crystal as balls joined by springs. Push one ball and the push travels down the row as a wave, because every ball pulls on its neighbours. A crystal is never still: at any temperature the atoms move around their sites in waves like this. A phonon is the smallest possible amount of energy that one of these waves can gain or lose, in the same way that a photon is the smallest amount of energy in a light wave.
        </Analogy>

        <Prose>
          The figure shows a row of atoms carrying one vibration wave. In a longitudinal wave the atoms move along the direction the wave travels, as in sound in air. In a transverse wave they move across it, as on a guitar string. Change the wavelength and watch how many atoms fit inside one period.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={24} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>{pol === "L" ? "Longitudinal wave" : "Transverse wave"} on a chain of atoms</text>
          <line x1={bx0} y1={50} x2={bx0 + lamPx} y2={50} stroke={P.heat} strokeWidth={1.4} />
          <line x1={bx0} y1={45} x2={bx0} y2={55} stroke={P.heat} strokeWidth={1.4} />
          <line x1={bx0 + lamPx} y1={45} x2={bx0 + lamPx} y2={55} stroke={P.heat} strokeWidth={1.4} />
          <text x={W / 2} y={43} textAnchor="middle" fontSize={12.5} fill={P.heat} fontWeight={500}>λ = {lam}a</text>
          {Array.from({ length: N }, (_, n) => <line key={`e${n}`} x1={xStart + n * sp} y1={yMid + 36} x2={xStart + n * sp} y2={yMid + 42} stroke={T.muted} strokeWidth={1} />)}
          {atoms.slice(0, -1).map((a, n) => <line key={`s${n}`} x1={a.x} y1={a.y} x2={atoms[n + 1].x} y2={atoms[n + 1].y} stroke={T.muted} strokeWidth={1.2} />)}
          {atoms.map((a, n) => <circle key={n} cx={a.x} cy={a.y} r={7} fill={P.ac} />)}
          <text x={W / 2} y={H - 12} textAnchor="middle" fontSize={12} fill={T.muted}>ticks mark the rest positions, spacing a · the wave moves to the right</text>
        </svg>

        <Chips color={P.ac} value={pol} onChange={setPol} options={[{ id: "L", label: "Longitudinal" }, { id: "T", label: "Transverse" }]} />
        <SliderRow label="Wavelength λ (in lattice spacings a)" value={lam} min={2} max={16} step={1} onChange={setLam} color={P.heat} unit=" a" format={v => v.toFixed(0)} />
        <Note>
          The shortest wave a chain can carry has λ = 2a, where neighbouring atoms move in opposite directions. A shorter wave would describe the same atomic motion as a longer one, because there are no atoms between the lattice sites to tell the two apart. This limit on the wavelength is the origin of the Brillouin zone met later in the chapter.
        </Note>
      </Card>

      <Card color={P.op} title="From a wave to a particle">
        <Prose>
          Each vibration wave of frequency ν behaves as a quantum harmonic oscillator. Its energy cannot take any value. It sits on a ladder of equally spaced levels, and climbing one step means adding one phonon of energy ħω = hν. The lowest level is not zero: even at absolute zero the mode keeps the zero-point energy ħω/2. Set a frequency to see the size of the step and how it compares with the thermal energy at room temperature.
        </Prose>

        <svg viewBox={`0 0 ${LW} ${LH}`} style={figStyle(LW)}>
          <text x={LW / 2} y={24} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Energy levels of one vibration mode</text>
          <path d={path(Array.from({ length: 41 }, (_, i) => { const s = (i - 20) / 20; return [LW / 2 + s * 150, lyBot + 17 - s * s * 190]; }))} fill="none" stroke={T.muted} strokeWidth={1.2} strokeDasharray="4 3" />
          {[0, 1, 2, 3, 4].map(n => {
            const y = lyBot - n * lyStep;
            const half = 150 * Math.sqrt((17 + n * lyStep) / 190);
            return (
              <g key={n}>
                <line x1={LW / 2 - half} y1={y} x2={LW / 2 + half} y2={y} stroke={P.op} strokeWidth={2} />
                <text x={lx0 - 34} y={y + 4} textAnchor="end" fontSize={12.5} fill={T.ink}>n = {n}</text>
              </g>
            );
          })}
          <line x1={lx1 + 14} y1={lyBot - lyStep} x2={lx1 + 14} y2={lyBot - 2 * lyStep} stroke={P.heat} strokeWidth={1.4} />
          <line x1={lx1 + 9} y1={lyBot - lyStep} x2={lx1 + 19} y2={lyBot - lyStep} stroke={P.heat} strokeWidth={1.4} />
          <line x1={lx1 + 9} y1={lyBot - 2 * lyStep} x2={lx1 + 19} y2={lyBot - 2 * lyStep} stroke={P.heat} strokeWidth={1.4} />
          <text x={lx1 + 26} y={lyBot - 1.5 * lyStep - 3} fontSize={12.5} fill={P.heat} fontWeight={500}>one phonon</text>
          <text x={lx1 + 26} y={lyBot - 1.5 * lyStep + 13} fontSize={12.5} fill={P.heat}>ħω = {eMeV.toFixed(1)} meV</text>
          <text x={LW / 2} y={lyBot + 40} textAnchor="middle" fontSize={12} fill={T.muted}>zero-point level n = 0, ħω/2 = {(eMeV / 2).toFixed(1)} meV above the bottom of the well</text>
        </svg>

        <SliderRow label="Mode frequency ν" value={nu} min={0.5} max={40} step={0.5} onChange={setNu} color={P.op} unit=" THz" format={v => v.toFixed(1)} />
        <div style={boxes}>
          <ResultBox label="Phonon energy ħω" value={`${eMeV.toFixed(1)} meV`} color={P.op} />
          <ResultBox label="Wavenumber" value={`${(nu * THZ_CM).toFixed(0)} cm⁻¹`} color={P.ac} sub="as quoted in Raman spectra" />
          <ResultBox label="Equivalent temperature" value={`${(eMeV / KB_MEV).toFixed(0)} K`} color={P.heat} sub="ħω / k_B" />
          <ResultBox label="ħω / k_B T at 300 K" value={(eMeV / (KB_MEV * 300)).toFixed(2)} color={P.plum} sub="k_B T = 25.9 meV" />
        </div>
        <Note>
          The optical phonon of silicon at the zone centre is at 15.5 THz, which is 64 meV or 517 cm⁻¹. That is about 2.5 times k<sub>B</sub>T at room temperature, so this mode is only weakly excited at 300 K. Low-frequency acoustic modes of a few THz are fully excited. Which modes are active at a given temperature decides the heat capacity and the thermal conductivity.
        </Note>
      </Card>

      <Card color={P.ac} title="What phonons decide in a material">
        <InfoRow label="Heat capacity" value="Energy stored in the vibration modes as the crystal warms up" />
        <InfoRow label="Thermal conductivity" value="In semiconductors and insulators heat is carried by phonons" />
        <InfoRow label="Thermal expansion" value="Mode frequencies change with volume, so a warm crystal expands" />
        <InfoRow label="Carrier mobility" value="Electrons and holes scatter from lattice vibrations" />
        <InfoRow label="Raman and infrared spectra" value="Light exchanges energy with optical phonons" />
        <InfoRow label="Phase stability" value="Vibrational free energy shifts which phase is stable at high temperature" />
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   2 — Monatomic chain
   ════════════════════════════════════════════════════════════════ */
const A_CHAIN = 2.5; // Å, lattice spacing used for the sound speed

function MonatomicChainSection() {
  const frame = useFrame();
  const [K, setK] = useState(50);
  const [m, setM] = useState(28);
  const [kq, setKq] = useState(0.5);

  const r = rootKm(K, m);
  const nuMax = 2 * r;
  const nuK = nuMax * Math.sin((kq * Math.PI) / 2);
  const vs = A_CHAIN * 1e-10 * 2 * Math.PI * r * 1e12;
  const vg = vs * Math.cos((kq * Math.PI) / 2);

  const W = 560, H = 310, pad = { l: 62, r: 22, t: 44, b: 46 };
  const yTop = niceMax(nuMax * 1.08);
  const pts = Array.from({ length: 121 }, (_, i) => { const q = -1 + i / 60; return [q, nuMax * Math.abs(Math.sin((q * Math.PI) / 2))]; });

  const CW = 560, CH = 118, N = 15, sp = 34, x0 = 42;
  const phase = frame * 0.1 * (0.25 + nuK / nuMax);
  const chain = Array.from({ length: N }, (_, n) => x0 + n * sp + 10 * Math.cos(kq * Math.PI * n - phase));

  return (
    <div>
      <Card color={P.ac} title="The simplest crystal: identical atoms on a line" formula="ω(k) = 2 √(K/m) |sin(ka/2)|">
        <Analogy>
          Think of a line of identical carts joined by identical springs. A slow, long push moves many carts together and the springs barely stretch, so the motion is slow. A short, sharp wiggle stretches every spring hard and the motion is fast. The relation between how short the wave is and how fast it oscillates is called the dispersion relation.
        </Analogy>

        <Prose>
          Each atom of mass m feels the springs to its two neighbours, with spring constant K. Newton's law for atom n, and a trial solution in the form of a wave, give the dispersion relation directly.
        </Prose>
        <div style={mono}>
          {fx("m d²u_n/dt² = K (u_{n+1} + u_{n−1} − 2u_n)")}<br />
          {fx("try  u_n = A cos(k n a − ωt)")}<br />
          {fx("→  ω² = (4K/m) sin²(ka/2)")}
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={151} y1={21} x2={177} y2={21} stroke={P.ac} strokeWidth={2.4} />
          <text x={183} y={25} fontSize={12.5} fill={T.ink}>chain</text>
          <line x1={237} y1={21} x2={263} y2={21} stroke={T.muted} strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={269} y={25} fontSize={12.5} fill={T.ink}>{sv("sound line, ν = v_s k / 2π")}</text>
          <Axes W={W} H={H} pad={pad} x0={-1} x1={1} y0={0} y1={yTop} xLabel="wavevector k" yLabel="frequency ν (THz)"
            xTicks={[{ v: -1, label: "−π/a" }, { v: -0.5, label: "−π/2a" }, { v: 0, label: "0" }, { v: 0.5, label: "π/2a" }, { v: 1, label: "π/a" }]}>
            {({ X, Y }) => (
              <>
                <clipPath id="mono-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <g clipPath="url(#mono-clip)">
                  <path d={path([[X(-1), Y(nuMax * Math.PI / 2)], [X(0), Y(0)], [X(1), Y(nuMax * Math.PI / 2)]])} fill="none" stroke={T.muted} strokeWidth={1.4} strokeDasharray="5 3" />
                </g>
                <path d={path(pts.map(([q, v]) => [X(q), Y(v)]))} fill="none" stroke={P.ac} strokeWidth={2.4} />
                <line x1={X(kq)} y1={Y(0)} x2={X(kq)} y2={Y(nuK)} stroke={P.heat} strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={X(kq)} cy={Y(nuK)} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <svg viewBox={`0 0 ${CW} ${CH}`} style={figStyle(CW, { marginTop: 8 })}>
          <text x={CW / 2} y={24} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>Atomic motion at k = {kq.toFixed(2)} π/a, wavelength {(2 / kq).toFixed(1)} a</text>
          {chain.slice(0, -1).map((x, n) => <line key={`s${n}`} x1={x} y1={62} x2={chain[n + 1]} y2={62} stroke={T.muted} strokeWidth={1.2} />)}
          {chain.map((x, n) => <circle key={n} cx={x} cy={62} r={8} fill={P.ac} />)}
          {Array.from({ length: N }, (_, n) => <line key={`t${n}`} x1={x0 + n * sp} y1={82} x2={x0 + n * sp} y2={88} stroke={T.muted} strokeWidth={1} />)}
          <text x={CW / 2} y={108} textAnchor="middle" fontSize={12} fill={T.muted}>{kq > 0.97 ? "zone boundary: neighbours move in opposite directions and the wave stands still" : "the pattern moves to the right at the phase velocity"}</text>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Spring constant K" value={K} min={10} max={120} step={1} onChange={setK} color={P.ac} unit=" N/m" format={v => v.toFixed(0)} />
            <SliderRow label="Atomic mass m" value={m} min={7} max={210} step={1} onChange={setM} color={P.op} unit=" amu" format={v => v.toFixed(0)} />
            <SliderRow label="Wavevector k" value={kq} min={0.05} max={1} step={0.01} onChange={setKq} color={P.heat} unit=" π/a" />
          </div>
          <div>
            <CalcRow eq="ν_max = (1/π) √(K/m)" result={`${nuMax.toFixed(2)} THz`} color={P.ac} />
            <CalcRow eq="ν(k) = ν_max sin(ka/2)" result={`${nuK.toFixed(2)} THz`} color={P.heat} />
            <CalcRow eq="v_s = a √(K/m), a = 2.5 Å" result={`${vs.toFixed(0)} m/s`} color={P.ac} />
            <CalcRow eq="v_g = dω/dk = v_s cos(ka/2)" result={`${vg.toFixed(0)} m/s`} color={P.plum} />
          </div>
        </div>
        <Note>
          Near k = 0 the curve is a straight line and the wave is ordinary sound with speed v<sub>s</sub>. Stiffer springs or lighter atoms raise every frequency, which is why diamond vibrates much faster than lead. Toward the zone boundary the curve flattens, the group velocity falls to zero, and the wave can no longer carry energy.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   3 — Diatomic chain
   ════════════════════════════════════════════════════════════════ */
function diatomic(K, m1, m2, kq) {
  // angular frequency squared in units of (N/m)/amu; kq in units of π/a (a = cell length)
  const s = 1 / m1 + 1 / m2;
  const root = Math.sqrt(Math.max(0, s * s - (4 * Math.sin((kq * Math.PI) / 2) ** 2) / (m1 * m2)));
  return { ac: K * (s - root), op: K * (s + root) };
}
const toTHz = w2 => Math.sqrt(Math.max(0, w2) / AMU) / (2 * Math.PI) / 1e12;

function DiatomicChainSection() {
  const frame = useFrame();
  const [m1, setM1] = useState(69.7);
  const [m2, setM2] = useState(74.9);
  const [K, setK] = useState(50);
  const [kq, setKq] = useState(0.15);
  const [branch, setBranch] = useState("op");

  const at = q => { const d = diatomic(K, m1, m2, q); return { ac: toTHz(d.ac), op: toTHz(d.op) }; };
  const g0 = at(0), gB = at(1), here = at(kq);
  const nuSel = here[branch];
  const w2 = diatomic(K, m1, m2, kq)[branch];
  // amplitudes of the two atoms in the cell
  const c = 2 * K * Math.cos((kq * Math.PI) / 2), d1 = 2 * K - m1 * w2, d2 = 2 * K - m2 * w2;
  let A1, A2;
  if (Math.abs(d1) >= Math.abs(d2)) { A2 = 1; A1 = c / d1; } else { A1 = 1; A2 = c / d2; }
  if (!Number.isFinite(A1) || !Number.isFinite(A2)) { A1 = 1; A2 = branch === "op" ? -1 : 1; }
  const nrm = Math.max(Math.abs(A1), Math.abs(A2)); A1 /= nrm; A2 /= nrm;

  const W = 560, H = 330, pad = { l: 62, r: 22, t: 26, b: 46 };
  const yTop = niceMax(g0.op * 1.16);
  const qs = Array.from({ length: 121 }, (_, i) => -1 + i / 60);
  const gap = gB.op - gB.ac;

  const CW = 560, CH = 126, cells = 8, cell = 62, x0 = 46;
  const phase = frame * 0.1 * (0.3 + nuSel / g0.op);
  const r1 = 5 + 1.15 * Math.cbrt(m1), r2 = 5 + 1.15 * Math.cbrt(m2);
  const chain = [];
  for (let n = 0; n < cells; n++) {
    chain.push({ x: x0 + n * cell + 9 * A1 * Math.cos(kq * Math.PI * n - phase), r: r1, col: P.ac });
    chain.push({ x: x0 + n * cell + cell / 2 + 9 * A2 * Math.cos(kq * Math.PI * (n + 0.5) - phase), r: r2, col: P.op });
  }
  const presets = [
    { id: "eq", label: "Equal masses", m1: 28.1, m2: 28.1 },
    { id: "gaas", label: "Ga and As", m1: 69.7, m2: 74.9 },
    { id: "cdte", label: "Cd and Te", m1: 112.4, m2: 127.6 },
    { id: "lif", label: "Li and F", m1: 6.9, m2: 19.0 }
  ];
  const cur = presets.find(p => Math.abs(p.m1 - m1) < 0.05 && Math.abs(p.m2 - m2) < 0.05);

  return (
    <div>
      <Card color={P.op} title="Two atoms per cell give two kinds of vibration" formula="one acoustic and one optical branch">
        <Analogy>
          Two dancers holding hands can move across the floor together, or they can stay in place and swing toward and away from each other. A crystal with two atoms in its unit cell has the same two options. Moving together is an acoustic mode. Moving against each other is an optical mode.
        </Analogy>

        <Prose>
          With two different masses in the cell, the equation of motion has two solutions for every wavevector. The minus sign gives the acoustic branch, which starts at zero frequency like the monatomic chain. The plus sign gives the optical branch, which keeps a high frequency even at k = 0. Between them there can be a range of frequencies where no vibration exists at all.
        </Prose>
        <div style={mono}>
          {fx("ω² = K (1/m_1 + 1/m_2) ± K √[ (1/m_1 + 1/m_2)² − 4 sin²(ka/2) / (m_1 m_2) ]")}
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={-1} x1={1} y0={0} y1={yTop} xLabel="wavevector k" yLabel="frequency ν (THz)"
            xTicks={[{ v: -1, label: "−π/a" }, { v: -0.5, label: "−π/2a" }, { v: 0, label: "0" }, { v: 0.5, label: "π/2a" }, { v: 1, label: "π/a" }]}>
            {({ X, Y }) => (
              <>
                {gap > 1e-6 && <rect x={X(-1)} y={Y(gB.op)} width={X(1) - X(-1)} height={Y(gB.ac) - Y(gB.op)} fill={tint(P.heat, "14")} />}
                <path d={path(qs.map(q => [X(q), Y(at(q).ac)]))} fill="none" stroke={P.ac} strokeWidth={2.4} />
                <path d={path(qs.map(q => [X(q), Y(at(q).op)]))} fill="none" stroke={P.op} strokeWidth={2.4} />
                <text x={X(0)} y={Y(g0.op) - 14} textAnchor="middle" fontSize={12.5} fill={P.op} fontWeight={500}>optical branch</text>
                {Y(gB.ac) - Y(gB.op) > 20 && <text x={X(0)} y={(Y(gB.ac) + Y(gB.op)) / 2 + 4} textAnchor="middle" fontSize={12.5} fill={P.heat} fontWeight={500}>gap: no modes</text>}
                <text x={X(0)} y={Y(gB.ac * 0.5) + 4} textAnchor="middle" fontSize={12.5} fill={P.ac} fontWeight={500}>acoustic branch</text>
                <path d={`M ${X(kq)} ${Y(0) + 1} l -5 7 h 10 Z`} fill={P.heat} />
                <circle cx={X(kq)} cy={Y(nuSel)} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <svg viewBox={`0 0 ${CW} ${CH}`} style={figStyle(CW, { marginTop: 8 })}>
          <text x={CW / 2} y={24} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>{branch === "op" ? "Optical" : "Acoustic"} mode at k = {kq.toFixed(2)} π/a</text>
          {chain.slice(0, -1).map((p, n) => <line key={`s${n}`} x1={p.x} y1={66} x2={chain[n + 1].x} y2={66} stroke={T.muted} strokeWidth={1.2} />)}
          {chain.map((p, n) => <circle key={n} cx={p.x} cy={66} r={p.r} fill={p.col} />)}
          <text x={CW / 2} y={114} textAnchor="middle" fontSize={12} fill={T.muted}>
            {branch === "op" ? "neighbours move against each other, the centre of each cell stays nearly still" : "neighbours move together, like a sound wave"}
          </text>
        </svg>

        <Chips color={P.heat} value={branch} onChange={setBranch} options={[{ id: "ac", label: "Show acoustic mode" }, { id: "op", label: "Show optical mode" }]} />
        <Chips color={P.plum} value={cur ? cur.id : ""} onChange={id => { const p = presets.find(x => x.id === id); setM1(p.m1); setM2(p.m2); }} options={presets} />

        <div style={two}>
          <div>
            <SliderRow label="Mass of atom 1, m_1" value={m1} min={5} max={210} step={0.1} onChange={setM1} color={P.ac} unit=" amu" format={v => v.toFixed(1)} />
            <SliderRow label="Mass of atom 2, m_2" value={m2} min={5} max={210} step={0.1} onChange={setM2} color={P.op} unit=" amu" format={v => v.toFixed(1)} />
            <SliderRow label="Spring constant K" value={K} min={10} max={120} step={1} onChange={setK} color={P.stone} unit=" N/m" format={v => v.toFixed(0)} />
            <SliderRow label="Wavevector k" value={kq} min={0.02} max={1} step={0.01} onChange={setKq} color={P.heat} unit=" π/a" />
          </div>
          <div>
            <CalcRow eq="optical at k = 0" result={`${g0.op.toFixed(2)} THz`} color={P.op} />
            <CalcRow eq="optical at π/a = (1/2π)√(2K/m_light)" result={`${gB.op.toFixed(2)} THz`} color={P.op} />
            <CalcRow eq="acoustic at π/a = (1/2π)√(2K/m_heavy)" result={`${gB.ac.toFixed(2)} THz`} color={P.ac} />
            <CalcRow eq="gap at the zone boundary" result={`${gap.toFixed(2)} THz`} color={P.heat} />
            <CalcRow eq="amplitude ratio u_1 / u_2 at this k" result={Math.abs(A2) < 1e-6 ? "atom 2 at rest" : minus((A1 / A2).toFixed(2))} color={P.plum} />
          </div>
        </div>
        <Note>
          At k = 0 the optical mode has u<sub>1</sub>/u<sub>2</sub> = −m<sub>2</sub>/m<sub>1</sub>: the two atoms move against each other and the centre of mass does not move. A large mass difference opens a wide gap, as for Li and F. With equal masses the gap closes, because the chain is then a monatomic chain described with a cell twice as long as it needs to be.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   4 — Brillouin zone and group velocity
   ════════════════════════════════════════════════════════════════ */
function BrillouinSection() {
  const [kq, setKq] = useState(1.6);
  const fold = q => ((((q + 1) % 2) + 2) % 2) - 1;
  const kr = fold(kq);
  const nG = Math.round((kq - kr) / 2);

  const W = 560, H = 230, N = 12, sp = 42, x0 = 49, yMid = 128, amp = 46;
  const wave = q => path(Array.from({ length: 241 }, (_, i) => { const x = (i / 240) * (N - 1); return [x0 + x * sp, yMid - amp * Math.sin(q * Math.PI * x)]; }));

  const PW = 560, PH = 300, pad = { l: 62, r: 22, t: 40, b: 46 };
  const disp = q => Math.abs(Math.sin((q * Math.PI) / 2));
  const qs = Array.from({ length: 241 }, (_, i) => -3 + i / 40);
  const vg = Math.cos((kr * Math.PI) / 2) * Math.sign(kr || 1);

  return (
    <div>
      <Card color={P.ac} title="Only wavevectors inside one zone are different" formula="k and k + 2π/a describe the same motion">
        <Analogy>
          A film of a spinning wheel can show the wheel turning slowly backwards, because the camera only looks at fixed instants. The atoms of a crystal sample a wave only at the lattice sites. A very short wave and a longer one can pass through exactly the same atomic positions, and then nothing in the crystal can tell them apart.
        </Analogy>

        <Prose>
          The solid curve is a wave with the wavevector you choose. The dashed curve is the wave with the wavevector shifted back by a multiple of 2π/a into the range from −π/a to π/a. Both curves pass through every atom. That range is the first Brillouin zone, and every vibration of the crystal can be labelled with a wavevector inside it.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={110} y1={22} x2={136} y2={22} stroke={P.heat} strokeWidth={2} />
          <text x={142} y={26} fontSize={12.5} fill={T.ink}>k = {kq.toFixed(2)} π/a</text>
          <line x1={274} y1={22} x2={300} y2={22} stroke={P.ac} strokeWidth={2} strokeDasharray="6 4" />
          <text x={306} y={26} fontSize={12.5} fill={T.ink}>reduced k = {minus(kr.toFixed(2))} π/a</text>
          <line x1={x0} y1={yMid} x2={x0 + (N - 1) * sp} y2={yMid} stroke={T.muted} strokeWidth={0.8} />
          <path d={wave(kq)} fill="none" stroke={P.heat} strokeWidth={1.8} />
          <path d={wave(kr)} fill="none" stroke={P.ac} strokeWidth={1.8} strokeDasharray="6 4" />
          {Array.from({ length: N }, (_, n) => <circle key={n} cx={x0 + n * sp} cy={yMid - amp * Math.sin(kq * Math.PI * n)} r={6.5} fill={T.ink} />)}
          <text x={W / 2} y={H - 14} textAnchor="middle" fontSize={12} fill={T.muted}>
            {nG === 0 ? "this wavevector is already inside the first zone" : `the two waves differ by ${Math.abs(nG)} × 2π/a and move the atoms in the same way`}
          </text>
        </svg>
        <SliderRow label="Wavevector k" value={kq} min={0.1} max={3} step={0.01} onChange={setKq} color={P.heat} unit=" π/a" />
      </Card>

      <Card color={P.plum} title="Group velocity: how fast a phonon carries energy" formula="v_g = dω/dk">
        <Prose>
          The dispersion curve repeats with period 2π/a, so only the shaded first zone is needed. The slope of the curve is the group velocity, the speed at which a wave packet and its energy travel. It equals the sound speed near k = 0 and drops to zero at the zone boundary, where the wave is reflected by the lattice and becomes a standing wave.
        </Prose>

        <svg viewBox={`0 0 ${PW} ${PH}`} style={figStyle(PW)}>
          <Axes W={PW} H={PH} pad={pad} x0={-3} x1={3} y0={0} y1={1.25} xLabel="wavevector k" yLabel="ν / ν_max" yTicksN={5}
            xTicks={[-3, -2, -1, 0, 1, 2, 3].map(v => ({ v, label: v === 0 ? "0" : `${v === 1 ? "" : v === -1 ? "−" : String(v).replace("-", "−")}π/a` }))}>
            {({ X, Y }) => (
              <>
                <rect x={X(-1)} y={pad.t} width={X(1) - X(-1)} height={Y(0) - pad.t} fill={tint(P.ac, "12")} />
                <text x={X(0)} y={pad.t - 10} textAnchor="middle" fontSize={12.5} fill={P.ac} fontWeight={500}>first Brillouin zone</text>
                <path d={path(qs.map(q => [X(q), Y(disp(q))]))} fill="none" stroke={P.ac} strokeWidth={2.2} />
                {Math.abs(kq - kr) > 1e-6 && <line x1={X(kq)} y1={Y(disp(kq))} x2={X(kr)} y2={Y(disp(kr))} stroke={P.heat} strokeWidth={1.2} strokeDasharray="4 3" />}
                <circle cx={X(kq)} cy={Y(disp(kq))} r={5} fill={T.panel} stroke={P.heat} strokeWidth={2} />
                <circle cx={X(kr)} cy={Y(disp(kr))} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={boxes}>
          <ResultBox label="Reduced wavevector" value={`${minus(kr.toFixed(2))} π/a`} color={P.ac} />
          <ResultBox label="Wavelength 2π/|k|" value={`${(2 / Math.abs(kr || 1e-9)).toFixed(1)} a`} color={P.heat} sub="of the reduced wave" />
          <ResultBox label="Group velocity" value={<>{minus(vg.toFixed(2))} v<sub>s</sub></>} color={P.plum} sub={vg < 0 ? "energy moves to the left" : "energy moves to the right"} />
          <ResultBox label="Frequency" value={<>{disp(kr).toFixed(2)} ν<sub>max</sub></>} color={P.op} />
        </div>
        <Note>
          In three dimensions the first Brillouin zone is a polyhedron, and its special points have names. For the face-centred cubic lattice of silicon, GaAs and CdTe, Γ is the zone centre, X is the centre of a square face and L is the centre of a hexagonal face. Dispersion curves are drawn along lines that join these points.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   5 — Dispersion in three dimensions
   ════════════════════════════════════════════════════════════════ */
// Measured phonon frequencies (THz) at Γ, X and L, sound speeds (km/s) along [100] and [111], and lattice
// constants (Å), all as tabulated in the Ioffe NSM archive.
const DISP_MATS = {
  Si:      { name: "Silicon", a: 5.431,   G: { LO: 15.5, TO: 15.5 }, X: { TA: 4.5, LA: 12.3, LO: 12.3, TO: 13.9 }, L: { TA: 3.45, LA: 11.3, LO: 12.6, TO: 14.7 }, v100: { L: 8.43, T: 5.84 }, v111: { L: 9.36, T: 5.10 } },
  Ge:      { name: "Germanium", a: 5.658, G: { LO: 9.02, TO: 9.02 }, X: { TA: 2.385, LA: 7.14, LO: 7.14, TO: 8.17 }, L: { TA: 1.87, LA: 6.63, LO: 7.27, TO: 8.55 }, v100: { L: 4.87, T: 3.57 }, v111: { L: 5.51, T: 3.06 } },
  GaAs:    { name: "GaAs", a: 5.65325,    G: { LO: 8.55, TO: 8.02 }, X: { TA: 2.36, LA: 6.80, LO: 7.22, TO: 7.56 }, L: { TA: 1.86, LA: 6.26, LO: 7.15, TO: 7.84 }, v100: { L: 4.73, T: 3.35 }, v111: { L: 5.4, T: 2.8 } },
  Diamond: { name: "Diamond", a: 3.567,   G: { LO: 39.9, TO: 39.9 }, X: { TA: 24.2, LA: 35.5, LO: 35.5, TO: 32.1 }, L: { TA: 16.9, LA: 30.2, LO: 37.6, TO: 36.2 }, v100: { L: 17.52, T: 12.82 }, v111: { L: 18.58, T: 12.06 } }
};
const BRANCHES = [
  { id: "TA", label: "TA (two branches)", color: P.ac, pol: "T", w: 2.2 },
  { id: "LA", label: "LA", color: P.ok, pol: "L", w: 2.2 },
  { id: "TO", label: "TO (two branches)", color: P.op, pol: "T", w: 2.2 },
  { id: "LO", label: "LO", color: P.heat, pol: "L", w: 2.2 }
];

function Dispersion3DSection() {
  const [mat, setMat] = useState("Si");
  const [nAt, setNAt] = useState(2);
  const M = DISP_MATS[mat];

  // x in [0, 1] from Γ to the zone boundary B; acoustic branches start with the measured sound speed
  const acoustic = (x, nuB, slope) => nuB * (1 - Math.pow(1 - x, Math.max(1, slope / nuB)));
  const optical = (x, nuG, nuB) => nuG + (nuB - nuG) * Math.sin((x * Math.PI) / 2) ** 2;
  const sX = v => (v * 10) / M.a;                         // Γ–X, |q_X| = 2π/a
  const sL = v => (v * 10 * Math.sqrt(3)) / (2 * M.a);    // Γ–L, |q_L| = √3 π/a
  const nu = (b, q) => {                                   // q in [−1, 0] is L → Γ, q in [0, 1] is Γ → X
    const x = Math.abs(q), B = q < 0 ? M.L : M.X, s = q < 0 ? sL(M.v111[b.pol]) : sX(M.v100[b.pol]);
    return b.id === "TA" || b.id === "LA" ? acoustic(x, B[b.id], s) : optical(x, M.G[b.id], B[b.id]);
  };

  const W = 560, H = 360, pad = { l: 62, r: 22, t: 50, b: 44 };
  const top = Math.max(M.G.LO, M.L.LO, M.L.TO);
  const yTop = niceMax(top * 1.06);
  const qs = Array.from({ length: 161 }, (_, i) => -1 + i / 80);
  const legendX = [71, 229, 289, 447];

  return (
    <div>
      <Card color={P.main} title="Real crystals: three directions of motion for every atom" formula="3N branches = 3 acoustic + (3N − 3) optical">
        <Analogy>
          A guitar string can be plucked up and down or side to side, and it can also be stretched along its length. Atoms in a solid have the same three choices at every wavevector. One choice is motion along the wave, called longitudinal. The other two are motions across it, called transverse.
        </Analogy>

        <Prose>
          A crystal with N atoms in its primitive cell has 3N branches. Three are acoustic: one longitudinal (LA) and two transverse (TA). The remaining 3N − 3 are optical. Silicon, germanium, diamond and GaAs all have two atoms in the cell, so each has six branches. Along the symmetric directions drawn here the two transverse branches have the same frequency and appear as one line.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={20} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Phonon dispersion of {M.name}</text>
          {BRANCHES.map((b, i) => (
            <g key={b.id}>
              <line x1={legendX[i]} y1={36} x2={legendX[i] + 22} y2={36} stroke={b.color} strokeWidth={2.4} />
              <text x={legendX[i] + 28} y={40} fontSize={12} fill={T.ink}>{b.label}</text>
            </g>
          ))}
          <Axes W={W} H={H} pad={pad} x0={-1} x1={1} y0={0} y1={yTop} xLabel="wavevector along L – Γ – X" yLabel="frequency ν (THz)"
            xTicks={[{ v: -1, label: "L" }, { v: 0, label: "Γ" }, { v: 1, label: "X" }]}>
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={pad.t} x2={X(0)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                {BRANCHES.map(b => <path key={b.id} d={path(qs.map(q => [X(q), Y(nu(b, q))]))} fill="none" stroke={b.color} strokeWidth={b.w} />)}
                {BRANCHES.map(b => (
                  <g key={`d${b.id}`}>
                    <circle cx={X(-1)} cy={Y(M.L[b.id])} r={4} fill={T.panel} stroke={b.color} strokeWidth={1.8} />
                    <circle cx={X(1)} cy={Y(M.X[b.id])} r={4} fill={T.panel} stroke={b.color} strokeWidth={1.8} />
                    {(b.id === "TO" || b.id === "LO") && <circle cx={X(0)} cy={Y(M.G[b.id])} r={4} fill={T.panel} stroke={b.color} strokeWidth={1.8} />}
                  </g>
                ))}
              </>
            )}
          </Axes>
        </svg>
        <Chips color={P.main} value={mat} onChange={setMat} options={Object.keys(DISP_MATS).map(id => ({ id, label: DISP_MATS[id].name }))} />
        <Prose>
          The circles are frequencies measured at Γ, X and L, mostly by neutron scattering, and the slopes at Γ are the measured sound speeds, all taken from the Ioffe NSM archive. The lines between them are smooth interpolations, drawn to show the shape of each branch.
        </Prose>

        <div style={boxes}>
          <ResultBox label="Highest frequency" value={`${top.toFixed(1)} THz`} color={P.op} sub={`${(top * THZ_MEV).toFixed(0)} meV, ${(top * THZ_CM).toFixed(0)} cm⁻¹`} />
          <ResultBox label="LA sound speed, [100]" value={`${M.v100.L.toFixed(2)} km/s`} color={P.ok} />
          <ResultBox label="TA sound speed, [100]" value={`${M.v100.T.toFixed(2)} km/s`} color={P.ac} />
          <ResultBox label="LO − TO at Γ" value={`${(M.G.LO - M.G.TO).toFixed(2)} THz`} color={P.heat} sub={M.G.LO - M.G.TO > 0.01 ? "polar crystal" : "non-polar crystal"} />
        </div>
        <Note>
          Compare diamond with germanium. Both have the same crystal structure, but carbon atoms are six times lighter and the C–C bond is much stiffer, so every frequency in diamond is more than four times higher. In GaAs the LO and TO branches no longer meet at Γ. That splitting comes from the electric charge on the Ga and As ions and is explained two topics ahead.
        </Note>
      </Card>

      <Card color={P.ac} title="Counting the branches of any crystal">
        <SliderRow label="Atoms in the primitive cell, N" value={nAt} min={1} max={20} step={1} onChange={setNAt} color={P.ac} format={v => v.toFixed(0)} />
        <div style={boxes}>
          <ResultBox label="Acoustic branches" value="3" color={P.ac} sub="1 LA + 2 TA" />
          <ResultBox label="Optical branches" value={`${3 * nAt - 3}`} color={P.op} sub="3N − 3" />
          <ResultBox label="Total" value={`${3 * nAt}`} color={P.main} sub="3N" />
        </div>
        <div style={{ marginTop: 12 }}>
          <InfoRow label="Cu, Al (fcc metal)" value="1 atom: 3 branches, no optical modes" />
          <InfoRow label="Si, GaAs, CdTe" value="2 atoms: 6 branches" />
          <InfoRow label="MoS₂ monolayer" value="3 atoms: 9 branches" />
          <InfoRow label="GaN, ZnO (wurtzite)" value="4 atoms: 12 branches" />
          <InfoRow label="SrTiO₃ (cubic perovskite)" value="5 atoms: 15 branches" />
        </div>
        <Note>
          The three acoustic branches always go to zero frequency at Γ. At k = 0 an acoustic mode moves every atom by the same amount, which is a rigid shift of the whole crystal and costs no energy. A calculation that returns three zero frequencies at Γ has passed this test, called the acoustic sum rule.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   6 — Phonon density of states
   ════════════════════════════════════════════════════════════════ */
function PhononDOSSection() {
  const [m1, setM1] = useState(69.7);
  const [m2, setM2] = useState(120);
  const K = 50;

  const at = q => { const d = diatomic(K, m1, m2, q); return { ac: toTHz(d.ac), op: toTHz(d.op) }; };
  const nuTop = at(0).op;
  const yTop = niceMax(nuTop * 1.08);
  const NB = 56;
  const hist = useMemo(() => {
    const ac = new Array(NB).fill(0), op = new Array(NB).fill(0), n = 6000;
    for (let i = 0; i < n; i++) {
      const v = at((i + 0.5) / n);
      ac[Math.min(NB - 1, Math.floor((v.ac / yTop) * NB))]++;
      op[Math.min(NB - 1, Math.floor((v.op / yTop) * NB))]++;
    }
    const all = ac.map((v, i) => v + op[i]).filter(v => v > 0).sort((a, b) => a - b);
    return { ac, op, cap: all[Math.floor(all.length * 0.86)] * 1.5 };
  }, [m1, m2, yTop]);

  const W = 560, H = 340, pt = 44, pb = 44, ph = H - pt - pb;
  const dL = 62, dR = 296, gL = 328, gR = 538;
  const Y = v => pt + ph - (v / yTop) * ph;
  const X = q => dL + q * (dR - dL);
  const qs = Array.from({ length: 81 }, (_, i) => i / 80);
  const yt = niceTicks(0, yTop, 4);
  const bh = ph / NB;

  // scalar simple-cubic model: ν² ∝ sin²x + sin²y + sin²z, compared with the Debye form that has the same sound speed
  const cubic = useMemo(() => {
    const nb = 60, h = new Array(nb).fill(0), n = 44;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) {
      const s = Math.sin(((i + 0.5) / n) * Math.PI / 2) ** 2 + Math.sin(((j + 0.5) / n) * Math.PI / 2) ** 2 + Math.sin(((l + 0.5) / n) * Math.PI / 2) ** 2;
      h[Math.min(nb - 1, Math.floor(Math.sqrt(s / 3) * nb))]++;
    }
    const norm = n * n * n / nb;   // histogram value for g = 1 on the ν/ν_max axis
    return h.map(v => v / norm);
  }, []);
  const nuD = Math.cbrt(6 * Math.PI * Math.PI) / Math.sqrt(12);   // Debye cut-off in units of ν_max
  const debye = x => (x <= nuD ? (3 * x * x) / (nuD * nuD * nuD) : 0);
  const CW = 560, CH = 310, cpad = { l: 62, r: 22, t: 44, b: 46 };

  return (
    <div>
      <Card color={P.main} title="How many modes at each frequency" formula="g(ν) dν = number of modes between ν and ν + dν">
        <Analogy>
          A dispersion curve is like a list of every person in a city with their exact address. The density of states is the census: it only reports how many people live at each height above sea level. It throws away the wavevector and keeps the count, and the count is all that is needed to work out the heat capacity and the vibrational free energy.
        </Analogy>

        <Prose>
          On the left is the dispersion of the diatomic chain. On the right the same modes are counted in narrow frequency bins. Where a branch is flat, many wavevectors share nearly the same frequency and the count is high. These peaks at the flat edges of a branch are called van Hove singularities. In the gap there are no modes and the count is zero.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={(dL + dR) / 2} y={26} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>Dispersion</text>
          <text x={(gL + gR) / 2} y={26} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>Density of states</text>
          <line x1={dL} y1={pt} x2={dL} y2={pt + ph} stroke={T.ink} strokeWidth={1} />
          <line x1={dL} y1={pt + ph} x2={dR} y2={pt + ph} stroke={T.ink} strokeWidth={1} />
          <line x1={gL} y1={pt} x2={gL} y2={pt + ph} stroke={T.ink} strokeWidth={1} />
          <line x1={gL} y1={pt + ph} x2={gR} y2={pt + ph} stroke={T.ink} strokeWidth={1} />
          {yt.out.map((v, i) => (
            <g key={i}>
              <line x1={dL - 4} y1={Y(v)} x2={dL} y2={Y(v)} stroke={T.ink} strokeWidth={1} />
              <text x={dL - 7} y={Y(v) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{v.toFixed(yt.dec)}</text>
              <line x1={gL - 4} y1={Y(v)} x2={gL} y2={Y(v)} stroke={T.ink} strokeWidth={1} />
            </g>
          ))}
          <text x={dL} y={pt + ph + 18} textAnchor="middle" fontSize={12} fill={T.muted}>0</text>
          <text x={dR} y={pt + ph + 18} textAnchor="middle" fontSize={12} fill={T.muted}>π/a</text>
          <text x={(dL + dR) / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>wavevector k</text>
          <text x={(gL + gR) / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>number of modes per bin</text>
          <text x={15} y={pt + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 15, ${pt + ph / 2})`}>frequency ν (THz)</text>
          <path d={path(qs.map(q => [X(q), Y(at(q).ac)]))} fill="none" stroke={P.ac} strokeWidth={2.4} />
          <path d={path(qs.map(q => [X(q), Y(at(q).op)]))} fill="none" stroke={P.op} strokeWidth={2.4} />
          {hist.ac.map((v, i) => v > 0 && <rect key={`a${i}`} x={gL + 1} y={pt + ph - (i + 1) * bh + 0.4} width={Math.min(1, v / hist.cap) * (gR - gL - 4)} height={bh - 0.8} fill={P.ac} />)}
          {hist.op.map((v, i) => v > 0 && <rect key={`o${i}`} x={gL + 1} y={pt + ph - (i + 1) * bh + 0.4} width={Math.min(1, v / hist.cap) * (gR - gL - 4)} height={bh - 0.8} fill={P.op} />)}
        </svg>

        <div style={two}>
          <SliderRow label="Mass of atom 1, m_1" value={m1} min={10} max={210} step={0.1} onChange={setM1} color={P.ac} unit=" amu" format={v => v.toFixed(1)} />
          <SliderRow label="Mass of atom 2, m_2" value={m2} min={10} max={210} step={0.1} onChange={setM2} color={P.op} unit=" amu" format={v => v.toFixed(1)} />
        </div>
        <Note>
          The longest bars are cut off at the right edge of the panel. In one dimension the count grows without limit at the flat end of each branch, because g(ν) is proportional to 1/|dν/dk|. In three dimensions these features are weaker: the curve stays finite and only shows kinks.
        </Note>
      </Card>

      <Card color={P.ac} title="Three dimensions: the Debye model and where it stops working" formula="g(ν) ∝ ν² at low frequency">
        <Prose>
          In a three-dimensional crystal the number of long-wavelength acoustic modes grows as the square of the frequency. Debye used this ν² law for all modes and cut it off at a frequency ν<sub>D</sub> chosen so that the total number of modes is correct. The figure compares that approximation with the exact count for a simple cubic lattice of atoms joined by nearest-neighbour springs.
        </Prose>

        <svg viewBox={`0 0 ${CW} ${CH}`} style={figStyle(CW)}>
          <rect x={162} y={15} width={14} height={11} fill={tint(P.ac, "66")} />
          <text x={182} y={25} fontSize={12.5} fill={T.ink}>cubic lattice model</text>
          <line x1={330} y1={21} x2={356} y2={21} stroke={P.op} strokeWidth={2.2} />
          <text x={362} y={25} fontSize={12.5} fill={T.ink}>Debye model</text>
          <Axes W={CW} H={CH} pad={cpad} x0={0} x1={1.2} y0={0} y1={3} xLabel="frequency ν / ν_max" yLabel="g(ν), area = 1" yTicksN={3}>
            {({ X: cx, Y: cy }) => (
              <>
                {cubic.map((v, i) => <rect key={i} x={cx(i / 60)} y={cy(Math.min(3, v))} width={cx(1 / 60) - cx(0) + 0.3} height={cy(0) - cy(Math.min(3, v))} fill={tint(P.ac, "66")} />)}
                <path d={path(Array.from({ length: 121 }, (_, i) => { const x = (i / 120) * nuD; return [cx(x), cy(debye(x))]; }).concat([[cx(nuD), cy(0)]]))} fill="none" stroke={P.op} strokeWidth={2.2} />
                <text x={cx(nuD)} y={cy(debye(nuD)) - 8} textAnchor="middle" fontSize={12.5} fill={P.op} fontWeight={500}>{sv("ν_D")}</text>
              </>
            )}
          </Axes>
        </svg>
        <Note>
          Below about a third of the maximum frequency the two agree, and that is the range that matters at low temperature. At higher frequency the real lattice has structure that the Debye parabola misses. Real materials add optical branches on top, which the Einstein model treats as one sharp frequency. For accurate thermodynamics the density of states is computed from the full dispersion and integrated numerically.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   7 — LO–TO splitting
   ════════════════════════════════════════════════════════════════ */
// Static and high-frequency dielectric constants and long-wavelength optical phonon energies at 300 K
// (meV), Ioffe NSM archive.
const POLAR_MATS = {
  GaAs: { name: "GaAs", e0: 12.9, einf: 10.89, to: 33.2, lo: 36.1 },
  InP:  { name: "InP", e0: 12.5, einf: 9.61, to: 38.1, lo: 42.6 },
  Si:   { name: "Si (non-polar)", e0: 11.7, einf: 11.7, to: 64.1, lo: 64.1 }
};

function LOTOSection() {
  const frame = useFrame();
  const [mat, setMat] = useState("GaAs");
  const [e0, setE0] = useState(POLAR_MATS.GaAs.e0);
  const [einf, setEinf] = useState(POLAR_MATS.GaAs.einf);
  const [to, setTo] = useState(POLAR_MATS.GaAs.to);
  const pick = id => { const m = POLAR_MATS[id]; setMat(id); setE0(m.e0); setEinf(m.einf); setTo(m.to); };
  const M = POLAR_MATS[mat];
  const same = Math.abs(e0 - M.e0) < 1e-6 && Math.abs(einf - M.einf) < 1e-6 && Math.abs(to - M.to) < 1e-6;
  const ratio = Math.sqrt(Math.max(e0, einf) / einf);
  const lo = to * ratio;

  const W = 560, H = 250, osc = Math.sin(frame * 0.12);
  const ions = (cx, dir) => Array.from({ length: 8 }, (_, i) => {
    const plus = i % 2 === 0, s = plus ? 1 : -1;
    return { x: cx - 105 + i * 30 + (dir === "L" ? s * 4 * osc : 0), y: 118 + (dir === "T" ? -s * 7 * osc : 0), plus };
  });
  const panel = (cx, dir, title) => (
    <g>
      <rect x={cx - 128} y={40} width={256} height={158} rx={6} fill={T.panel} stroke={T.border} strokeWidth={1} />
      <text x={cx} y={62} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>{title}</text>
      {ions(cx, dir).map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={10} fill={p.plus ? P.op : P.ac} />
          <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={13} fill="var(--ch-on-accent)" fontWeight={500}>{p.plus ? "+" : "−"}</text>
        </g>
      ))}
      {dir === "L"
        ? <>
            <line x1={cx - 70} y1={164} x2={cx - 14} y2={164} stroke={P.heat} strokeWidth={2} />
            <path d={`M ${cx - 14} ${164} l -8 -4 v 8 Z`} fill={P.heat} />
            <text x={cx - 42} y={186} textAnchor="middle" fontSize={12.5} fill={P.heat} fontWeight={500}>P</text>
            <line x1={cx + 70} y1={164} x2={cx + 14} y2={164} stroke={P.warn} strokeWidth={2} />
            <path d={`M ${cx + 14} ${164} l 8 -4 v 8 Z`} fill={P.warn} />
            <text x={cx + 42} y={186} textAnchor="middle" fontSize={12.5} fill={P.warn} fontWeight={500}>E</text>
          </>
        : <>
            <line x1={cx - 42} y1={186} x2={cx - 42} y2={160} stroke={P.heat} strokeWidth={2} />
            <path d={`M ${cx - 42} ${160} l -4 8 h 8 Z`} fill={P.heat} />
            <text x={cx - 26} y={178} fontSize={12.5} fill={P.heat} fontWeight={500}>P</text>
            <text x={cx + 42} y={178} textAnchor="middle" fontSize={12.5} fill={P.warn} fontWeight={500}>E = 0</text>
          </>}
    </g>
  );

  const BW = 560, BH = 214, bx0 = 76, bx1 = 336;
  const eMax = niceMax(Math.max(lo, to, same ? M.lo : 0) * 1.02);
  const BX = v => bx0 + (v / eMax) * (bx1 - bx0);

  return (
    <div>
      <Card color={P.heat} title="Polar crystals: the LO mode feels an electric field" formula="ω_LO² / ω_TO² = ε_0 / ε_{∞}">
        <Analogy>
          Two crowds stand in alternating rows, one in red shirts and one in blue. If every red row steps sideways and every blue row steps the other way, the colours stay evenly mixed along the street. If instead red steps forward and blue steps back, red piles up in some places and blue in others. In an ionic crystal that pile-up is electric charge, and the charge pushes the ions back harder than the springs alone.
        </Analogy>

        <Prose>
          In a crystal such as GaAs the two atoms in the cell carry opposite effective charges. An optical vibration moves them against each other and creates a polarization P. For a transverse wave the polarization is perpendicular to the wavevector k and no net charge builds up. For a longitudinal wave the polarization points along k, bound charge appears, and with it a macroscopic electric field E that opposes the displacement. The extra restoring force raises the LO frequency above the TO frequency at long wavelength.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={24} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Optical vibration with the wavevector k pointing to the right</text>
          {panel(144, "T", "Transverse (TO)")}
          {panel(416, "L", "Longitudinal (LO)")}
          <text x={W / 2} y={H - 16} textAnchor="middle" fontSize={12} fill={T.muted}>P is the polarization made by the moving ions, E the field it creates</text>
        </svg>
      </Card>

      <Card color={P.plum} title="The Lyddane–Sachs–Teller relation" formula="ω_LO = ω_TO √(ε_0 / ε_{∞})">
        <Prose>
          The size of the splitting follows from two dielectric constants. The static constant ε<sub>0</sub> includes the response of both the electrons and the ions. The high-frequency constant ε<sub>∞</sub> is measured above the phonon frequencies, where the ions are too slow to follow, and contains only the electrons. Their ratio fixes the ratio of the LO and TO frequencies. Choose a material, or move the sliders to see how the ionic part of the screening sets the splitting.
        </Prose>

        <Chips color={P.plum} value={same ? mat : ""} onChange={pick} options={Object.keys(POLAR_MATS).map(id => ({ id, label: POLAR_MATS[id].name }))} />
        <svg viewBox={`0 0 ${BW} ${BH}`} style={figStyle(BW)}>
          <text x={BW / 2} y={24} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Optical phonon energies at Γ</text>
          {[
            { y: 56, label: "TO", v: to, col: P.op, note: "input" },
            { y: 96, label: "LO", v: lo, col: P.heat, note: "from the relation" },
            ...(same ? [{ y: 136, label: "LO", v: M.lo, col: P.stone, note: "measured" }] : [])
          ].map((b, i) => (
            <g key={i}>
              <text x={bx0 - 10} y={b.y + 16} textAnchor="end" fontSize={12.5} fill={T.ink} fontWeight={500}>{b.label}</text>
              <rect x={bx0} y={b.y} width={BX(b.v) - bx0} height={24} rx={3} fill={tint(b.col, "55")} stroke={b.col} strokeWidth={1.2} />
              <text x={BX(b.v) + 10} y={b.y + 16.5} fontSize={12.5} fill={T.ink} fontWeight={500}>{b.v.toFixed(1)} meV, {b.note}</text>
            </g>
          ))}
          <line x1={bx0} y1={172} x2={bx1} y2={172} stroke={T.ink} strokeWidth={1} />
          {niceTicks(0, eMax, 4).out.map((v, i) => (
            <g key={i}>
              <line x1={BX(v)} y1={172} x2={BX(v)} y2={176} stroke={T.ink} strokeWidth={1} />
              <text x={BX(v)} y={190} textAnchor="middle" fontSize={12} fill={T.muted}>{v.toFixed(0)}</text>
            </g>
          ))}
          <text x={(bx0 + bx1) / 2} y={207} textAnchor="middle" fontSize={12.5} fill={T.muted}>phonon energy (meV)</text>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Static dielectric constant ε_0" value={e0} min={2} max={30} step={0.01} onChange={v => setE0(Math.max(v, einf))} color={P.plum} />
            <SliderRow label="High-frequency dielectric constant ε_{∞}" value={einf} min={2} max={30} step={0.01} onChange={v => setEinf(Math.min(v, e0))} color={P.ac} />
            <SliderRow label="TO phonon energy" value={to} min={5} max={100} step={0.1} onChange={setTo} color={P.op} unit=" meV" format={v => v.toFixed(1)} />
          </div>
          <div>
            <CalcRow eq="√(ε_0 / ε_{∞})" result={ratio.toFixed(4)} color={P.plum} />
            <CalcRow eq="LO = TO × √(ε_0 / ε_{∞})" result={`${lo.toFixed(1)} meV`} color={P.heat} />
            <CalcRow eq="LO − TO" result={`${(lo - to).toFixed(1)} meV`} color={P.heat} />
            <CalcRow eq="LO in THz" result={`${(lo / THZ_MEV).toFixed(2)} THz`} color={P.stone} />
            {same && <CalcRow eq="measured LO (300 K)" result={`${M.lo.toFixed(1)} meV`} color={P.stone} />}
          </div>
        </div>
        <Note>
          For GaAs the relation gives 36.1 meV, the measured value. For InP it gives 43.5 meV against 42.6 meV measured, a difference of 2%. In silicon both atoms are identical and carry no charge, the two dielectric constants are equal, and LO and TO meet at Γ. In a phonon calculation the splitting only appears when the Born effective charges and ε<sub>∞</sub> are included as a correction at long wavelength.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   8 — Bose–Einstein occupation
   ════════════════════════════════════════════════════════════════ */
function BoseSection() {
  const [temp, setTemp] = useState(300);
  const [nu, setNu] = useState(15.5);

  const n = bose(nu, temp);
  const e = THZ_MEV * nu, kT = KB_MEV * temp;
  const nuT = kT / THZ_MEV;

  const W = 560, H = 310, pad = { l: 62, r: 22, t: 44, b: 46 };
  const nus = Array.from({ length: 160 }, (_, i) => 0.25 + i * 0.25);
  const EW = 560, EH = 310;
  const eTop = niceMax(Math.max(KB_MEV * 1500 * 1.05, e * 1.2));
  const temps = Array.from({ length: 151 }, (_, i) => i * 10);

  return (
    <div>
      <Card color={P.heat} title="How many phonons are in a mode" formula="n = 1 / [exp(hν / k_B T) − 1]">
        <Analogy>
          Think of a staircase where each step costs the same energy, and a ball that is kicked around by heat. If the steps are low compared with the kicks, the ball is found many steps up. If the steps are high, the ball almost never leaves the ground. The height of a phonon step is hν, and the size of a thermal kick is k<sub>B</sub>T.
        </Analogy>

        <Prose>
          Phonons are bosons and their number is not fixed, so the average number in a mode follows the Bose–Einstein formula with no chemical potential. A mode with hν much smaller than k<sub>B</sub>T holds many phonons and behaves classically. A mode with hν much larger than k<sub>B</sub>T is almost empty, and is said to be frozen out.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={150} y1={21} x2={176} y2={21} stroke={P.heat} strokeWidth={2.4} />
          <text x={182} y={25} fontSize={12.5} fill={T.ink}>Bose–Einstein</text>
          <line x1={290} y1={21} x2={316} y2={21} stroke={T.muted} strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={322} y={25} fontSize={12.5} fill={T.ink}>{sv("classical, k_B T / hν")}</text>
          <Axes W={W} H={H} pad={pad} x0={0} x1={40} y0={0} y1={4} xLabel="mode frequency ν (THz)" yLabel="phonons in the mode, n">
            {({ X, Y }) => (
              <>
                <clipPath id="be-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                {nuT < 40 && <rect x={X(nuT)} y={pad.t} width={X(40) - X(nuT)} height={Y(0) - pad.t} fill={tint(P.ac, "10")} />}
                {nuT < 34 && <text x={(X(nuT) + X(40)) / 2} y={pad.t + 20} textAnchor="middle" fontSize={12.5} fill={P.ac} fontWeight={500}>{sv("hν > k_B T: freezing out")}</text>}
                <g clipPath="url(#be-clip)">
                  <path d={path(nus.map(v => [X(v), Y(kT / (THZ_MEV * v))]))} fill="none" stroke={T.muted} strokeWidth={1.4} strokeDasharray="5 3" />
                  <path d={path(nus.map(v => [X(v), Y(bose(v, temp))]))} fill="none" stroke={P.heat} strokeWidth={2.4} />
                </g>
                <circle cx={X(nu)} cy={Y(Math.min(4, n))} r={5.5} fill={P.op} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <SliderRow label="Temperature T" value={temp} min={5} max={1500} step={5} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          <SliderRow label="Mode frequency ν" value={nu} min={0.5} max={40} step={0.5} onChange={setNu} color={P.op} unit=" THz" format={v => v.toFixed(1)} />
        </div>
        <div style={boxes}>
          <ResultBox label="Phonons in the mode" value={n < 0.01 ? n.toExponential(1) : n.toFixed(2)} color={P.op} />
          <ResultBox label="hν / k_B T" value={(e / kT).toFixed(2)} color={P.plum} />
          <ResultBox label="Silicon TA mode at X, 4.5 THz" value={bose(4.5, temp).toFixed(2)} color={P.ac} sub="phonons" />
          <ResultBox label="Silicon optical mode, 15.5 THz" value={bose(15.5, temp) < 0.01 ? bose(15.5, temp).toExponential(1) : bose(15.5, temp).toFixed(2)} color={P.heat} sub="phonons" />
        </div>
      </Card>

      <Card color={P.plum} title="Energy stored in one mode" formula="E = hν (n + 1/2)">
        <Prose>
          The energy of a mode is the zero-point energy plus hν for every phonon. At high temperature it approaches the classical value k<sub>B</sub>T, the same for every mode whatever its frequency. At low temperature it flattens out at the zero-point energy, and heating the crystal no longer adds energy to that mode.
        </Prose>

        <svg viewBox={`0 0 ${EW} ${EH}`} style={figStyle(EW)}>
          <line x1={118} y1={21} x2={144} y2={21} stroke={P.plum} strokeWidth={2.4} />
          <text x={150} y={25} fontSize={12.5} fill={T.ink}>quantum mode</text>
          <line x1={258} y1={21} x2={284} y2={21} stroke={T.muted} strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={290} y={25} fontSize={12.5} fill={T.ink}>{sv("classical, k_B T")}</text>
          <line x1={398} y1={21} x2={424} y2={21} stroke={P.ac} strokeWidth={1.4} strokeDasharray="2 3" />
          <text x={430} y={25} fontSize={12.5} fill={T.ink}>zero point</text>
          <Axes W={EW} H={EH} pad={pad} x0={0} x1={1500} y0={0} y1={eTop} xLabel="temperature T (K)" yLabel="energy of the mode (meV)">
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(e / 2)} x2={X(1500)} y2={Y(e / 2)} stroke={P.ac} strokeWidth={1.4} strokeDasharray="2 3" />
                <path d={path(temps.map(t => [X(t), Y(KB_MEV * t)]))} fill="none" stroke={T.muted} strokeWidth={1.4} strokeDasharray="5 3" />
                <path d={path(temps.map(t => [X(t), Y(e * (bose(nu, t) + 0.5))]))} fill="none" stroke={P.plum} strokeWidth={2.4} />
                <circle cx={X(temp)} cy={Y(e * (n + 0.5))} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>
        <div style={boxes}>
          <ResultBox label="Zero-point energy" value={`${(e / 2).toFixed(1)} meV`} color={P.ac} />
          <ResultBox label="Thermal part, hν × n" value={`${(e * n).toFixed(1)} meV`} color={P.plum} />
          <ResultBox label="Classical value k_B T" value={`${kT.toFixed(1)} meV`} color={P.stone} />
        </div>
        <Note>
          The slope of the solid curve is the heat capacity of the mode. A stiff, high-frequency mode has a flat curve at room temperature and stores almost no heat. This is why diamond, with its very high frequencies, has a much smaller heat capacity per atom at 300 K than germanium.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   9 — Heat capacity
   ════════════════════════════════════════════════════════════════ */
// C_V / 3Nk_B in the Debye and Einstein models
function debyeCv(t) {            // t = T / Θ_D
  if (t <= 0) return 0;
  const xm = 1 / t, n = 400, h = xm / n;
  const f = x => (x < 1e-6 ? x * x : (x ** 4 * Math.exp(x)) / Math.expm1(x) ** 2);
  let s = f(0) + f(xm);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h);
  return 3 * t ** 3 * (s * h) / 3;
}
function einsteinCv(t) {          // t = T / Θ_E
  if (t <= 0) return 0;
  const x = 1 / t;
  return x > 300 ? 0 : (x * x * Math.exp(x)) / Math.expm1(x) ** 2;
}
const R3 = 24.943;   // 3R in J/(mol K)
// Debye temperature (K), specific heat (J/(g K)) and mass per mole of atoms (g), Ioffe NSM archive
const CV_MATS = [
  { id: "InSb", theta: 160, cp: 0.2, mass: 118.29 },
  { id: "GaAs", theta: 360, cp: 0.33, mass: 72.32 },
  { id: "Ge", theta: 374, cp: 0.31, mass: 72.63 },
  { id: "Si", theta: 640, cp: 0.7, mass: 28.086 },
  { id: "Diamond", theta: 1860, cp: 0.52, mass: 12.011 }
];

function HeatCapacitySection() {
  const [theta, setTheta] = useState(640);
  const [temp, setTemp] = useState(300);

  const thetaE = Math.sqrt(3 / 5) * theta;
  const cD = debyeCv(temp / theta), cE = einsteinCv(temp / thetaE);
  const t3 = ((4 * Math.PI ** 4) / 5) * (temp / theta) ** 3;   // C_V / 3R in the T³ law
  const W = 560, H = 330, pad = { l: 62, r: 22, t: 46, b: 46 };
  const temps = Array.from({ length: 151 }, (_, i) => i * 10);
  const cur = CV_MATS.find(m => m.theta === theta);

  return (
    <div>
      <Card color={P.heat} title="Heat capacity of a solid" formula="C_V = dU/dT, summed over all modes">
        <Analogy>
          Heating a solid is like filling many buckets with water. A classical bucket accepts water at any temperature. A quantum bucket has a lid that opens only when the temperature is high enough for its frequency. At low temperature most lids are shut and the solid takes up little heat. At high temperature all lids are open and every solid stores the same amount per atom.
        </Analogy>

        <Prose>
          Einstein gave every atom the same vibration frequency. His model explains why the heat capacity falls at low temperature, but it falls too fast. Debye used the ν² density of states of sound waves with a cut-off, described by one number, the Debye temperature Θ<sub>D</sub>. The Debye curve has the correct T³ behaviour at low temperature. Both approach the classical Dulong–Petit value of 3R per mole of atoms.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={178} y1={21} x2={204} y2={21} stroke={P.heat} strokeWidth={2.4} />
          <text x={210} y={25} fontSize={12.5} fill={T.ink}>Debye</text>
          <line x1={280} y1={21} x2={306} y2={21} stroke={P.ac} strokeWidth={1.8} strokeDasharray="6 3" />
          <text x={312} y={25} fontSize={12.5} fill={T.ink}>Einstein</text>
          <Axes W={W} H={H} pad={pad} x0={0} x1={1500} y0={0} y1={1.2} xLabel="temperature T (K)" yLabel="C_V / 3R" yTicksN={6}>
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(1)} x2={X(1500)} y2={Y(1)} stroke={T.muted} strokeWidth={1.2} strokeDasharray="3 3" />
                <text x={(X(0) + X(1500)) / 2} y={Y(1) - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>Dulong–Petit limit, 3R = 24.9 J/(mol K)</text>
                <path d={path(temps.map(t => [X(t), Y(einsteinCv(t / thetaE))]))} fill="none" stroke={P.ac} strokeWidth={1.8} strokeDasharray="6 3" />
                <path d={path(temps.map(t => [X(t), Y(debyeCv(t / theta))]))} fill="none" stroke={P.heat} strokeWidth={2.4} />
                <line x1={X(temp)} y1={Y(0)} x2={X(temp)} y2={Y(cD)} stroke={P.op} strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={X(temp)} cy={Y(cD)} r={5.5} fill={P.op} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <Chips color={P.heat} value={cur ? cur.id : ""} onChange={id => setTheta(CV_MATS.find(m => m.id === id).theta)} options={CV_MATS.map(m => ({ id: m.id, label: `${m.id}, ${m.theta} K` }))} />
        <div style={two}>
          <div>
            <SliderRow label="Debye temperature Θ_D" value={theta} min={50} max={2300} step={5} onChange={setTheta} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
            <SliderRow label="Temperature T" value={temp} min={5} max={1500} step={5} onChange={setTemp} color={P.op} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="T / Θ_D" result={(temp / theta).toFixed(3)} color={P.stone} />
            <CalcRow eq="Debye C_V" result={`${(cD * R3).toFixed(2)} J/(mol K)`} color={P.heat} />
            <CalcRow eq="Einstein C_V, Θ_E = 0.775 Θ_D" result={`${(cE * R3).toFixed(2)} J/(mol K)`} color={P.ac} />
            <CalcRow eq="T³ law, valid for T < Θ_D/10" result={`${(t3 * R3).toFixed(2)} J/(mol K)`} color={P.plum} />
          </div>
        </div>
        <Note>
          The Einstein temperature is set to √(3/5) Θ<sub>D</sub>, the value at which both models leave the classical limit in the same way. The T³ law matches the Debye curve only below about Θ<sub>D</sub>/10. Lower the temperature slider to see the three numbers come together.
        </Note>
      </Card>

      <Card color={P.ac} title="Check against measured values at 300 K">
        <Prose>
          With one parameter per crystal, the Debye model comes within 4% of the measured specific heat for all five. Diamond at room temperature reaches only a quarter of the classical value. The measured numbers are specific heats per gram from the Ioffe NSM archive, converted to one mole of atoms.
        </Prose>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${tint(P.ac, "40")}` }}>
                {["Crystal", "Θ_D (K)", "Measured, J/(g K)", "Measured, J/(mol K)", "Debye model, J/(mol K)", "Fraction of 3R"].map(h => (
                  <th key={h} style={{ padding: "8px 10px", textAlign: "left", color: P.ac, fontWeight: 500, fontSize: 14 }}>{fx(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CV_MATS.map((m, i) => {
                const d = debyeCv(300 / m.theta);
                return (
                  <tr key={m.id} style={{ background: i % 2 === 0 ? tint(P.ac, "06") : "transparent", borderBottom: `1px solid ${tint(T.border, "66")}` }}>
                    <td style={{ padding: "8px 10px", fontWeight: 500, color: T.ink }}>{m.id}</td>
                    <td style={{ padding: "8px 10px", color: T.muted }}>{m.theta}</td>
                    <td style={{ padding: "8px 10px", color: T.muted }}>{m.cp}</td>
                    <td style={{ padding: "8px 10px", color: T.ink }}>{(m.cp * m.mass).toFixed(1)}</td>
                    <td style={{ padding: "8px 10px", color: P.heat, fontWeight: 500 }}>{(d * R3).toFixed(1)}</td>
                    <td style={{ padding: "8px 10px", color: T.muted }}>{d.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   10 — Free energy and thermal expansion
   ════════════════════════════════════════════════════════════════ */
function FreeEnergySection() {
  const [nu, setNu] = useState(5);
  const [temp, setTemp] = useState(600);
  const [lvl, setLvl] = useState(0.35);
  const [gam, setGam] = useState(0.47);

  const e = THZ_MEV * nu;
  const F = t => (t < 1 ? e / 2 : e / 2 + KB_MEV * t * Math.log(-Math.expm1(-e / (KB_MEV * t))));
  const U = t => e * (bose(nu, t) + 0.5);
  const temps = Array.from({ length: 151 }, (_, i) => i * 10);
  const W = 560, H = 320, pad = { l: 62, r: 22, t: 46, b: 46 };
  const yLo = -niceMax(Math.max(20, -F(1500) * 1.05)), yHi = niceMax(Math.max(U(1500), e) * 1.05);

  // Morse well and the parabola with the same curvature, energy in units of the well depth, x in units of 1/α
  const morse = x => (1 - Math.exp(-x)) ** 2, harm = x => x * x;
  const xm = -Math.log(1 + Math.sqrt(lvl)), xp = -Math.log(1 - Math.sqrt(lvl));
  const mid = (xm + xp) / 2;
  const MW = 560, MH = 320, mpad = { l: 40, r: 22, t: 46, b: 46 };
  const MX = x => mpad.l + ((x + 1.2) / 4.2) * (MW - mpad.l - mpad.r);
  const MY = v => MH - mpad.b - (v / 1.1) * (MH - mpad.t - mpad.b);
  const xsM = Array.from({ length: 211 }, (_, i) => -1.2 + i * 0.02);

  // α_L = γ C_V / (3 B V), silicon values from the Ioffe NSM archive
  const B = 98e9, Cv = 0.7 * 28.086, Vm = 28.086 / 2.329 * 1e-6;
  const alphaL = (gam * Cv) / (3 * B * Vm);

  return (
    <div>
      <Card color={P.plum} title="Vibrations lower the free energy as temperature rises" formula="F = hν/2 + k_B T ln[1 − exp(−hν / k_B T)]">
        <Analogy>
          A crowded room at a party is more disordered than an empty one. Soft, low-frequency vibrations are easy to excite, so they hold many phonons and a lot of disorder. Nature favours disorder at high temperature. A crystal structure with softer vibrations therefore becomes more stable as it gets hotter.
        </Analogy>

        <Prose>
          Each mode adds an internal energy U and an entropy S, and its free energy is F = U − TS. The figure shows all three for one mode. The free energy starts at the zero-point energy and then falls, faster for a low frequency than for a high one. Summing F over all modes gives the vibrational free energy that is added to the DFT energy when comparing phases or defects at finite temperature.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={120} y1={21} x2={146} y2={21} stroke={P.op} strokeWidth={1.8} strokeDasharray="6 3" />
          <text x={152} y={25} fontSize={12.5} fill={T.ink}>internal energy U</text>
          <line x1={288} y1={21} x2={314} y2={21} stroke={P.plum} strokeWidth={2.4} />
          <text x={320} y={25} fontSize={12.5} fill={T.ink}>free energy F = U − TS</text>
          <Axes W={W} H={H} pad={pad} x0={0} x1={1500} y0={yLo} y1={yHi} xLabel="temperature T (K)" yLabel="energy of the mode (meV)">
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(0)} x2={X(1500)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                <path d={path(temps.map(t => [X(t), Y(U(t))]))} fill="none" stroke={P.op} strokeWidth={1.8} strokeDasharray="6 3" />
                <path d={path(temps.map(t => [X(t), Y(F(t))]))} fill="none" stroke={P.plum} strokeWidth={2.4} />
                <line x1={X(temp)} y1={Y(U(temp))} x2={X(temp)} y2={Y(F(temp))} stroke={P.heat} strokeWidth={1.4} />
                <circle cx={X(temp)} cy={Y(U(temp))} r={4.5} fill={P.op} stroke={T.panel} strokeWidth={1.5} />
                <circle cx={X(temp)} cy={Y(F(temp))} r={5.5} fill={P.plum} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <SliderRow label="Mode frequency ν" value={nu} min={1} max={40} step={0.5} onChange={setNu} color={P.plum} unit=" THz" format={v => v.toFixed(1)} />
          <SliderRow label="Temperature T" value={temp} min={10} max={1500} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
        </div>
        <div style={boxes}>
          <ResultBox label="Internal energy U" value={`${U(temp).toFixed(1)} meV`} color={P.op} />
          <ResultBox label="Entropy term TS" value={`${(U(temp) - F(temp)).toFixed(1)} meV`} color={P.heat} sub="length of the vertical bar" />
          <ResultBox label="Free energy F" value={`${minus(F(temp).toFixed(1))} meV`} color={P.plum} />
        </div>
        <Note>
          The Phase Diagram chapter uses this term to move the convex hull with temperature, and the Defects chapter uses it for the vibrational entropy of a defect. A vacancy that softens the bonds around it gains vibrational entropy, and its concentration rises faster with temperature than the formation energy alone would predict.
        </Note>
      </Card>

      <Card color={P.ok} title="Why crystals expand when heated">
        <Prose>
          In a perfectly harmonic crystal the potential energy of a bond is a parabola. An atom then spends equal time on both sides of its rest position at any energy, and the average bond length never changes. Real bonds are easier to stretch than to compress. The well is lopsided, and the more energy the vibration has, the further its midpoint moves outward. Raise the vibrational energy to watch the two midpoints separate.
        </Prose>

        <svg viewBox={`0 0 ${MW} ${MH}`} style={figStyle(MW)}>
          <line x1={132} y1={21} x2={158} y2={21} stroke={T.muted} strokeWidth={1.6} strokeDasharray="6 3" />
          <text x={164} y={25} fontSize={12.5} fill={T.ink}>harmonic well</text>
          <line x1={282} y1={21} x2={308} y2={21} stroke={P.ok} strokeWidth={2.4} />
          <text x={314} y={25} fontSize={12.5} fill={T.ink}>real (anharmonic) well</text>
          <clipPath id="morse-clip"><rect x={mpad.l} y={mpad.t} width={MW - mpad.l - mpad.r} height={MH - mpad.t - mpad.b} /></clipPath>
          <line x1={mpad.l} y1={MY(0)} x2={MW - mpad.r} y2={MY(0)} stroke={T.ink} strokeWidth={1} />
          <g clipPath="url(#morse-clip)">
            <path d={path(xsM.map(x => [MX(x), MY(harm(x))]))} fill="none" stroke={T.muted} strokeWidth={1.6} strokeDasharray="6 3" />
            <path d={path(xsM.map(x => [MX(x), MY(morse(x))]))} fill="none" stroke={P.ok} strokeWidth={2.4} />
          </g>
          <line x1={MX(xm)} y1={MY(lvl)} x2={MX(xp)} y2={MY(lvl)} stroke={P.heat} strokeWidth={2} />
          <line x1={MX(0)} y1={MY(0)} x2={MX(0)} y2={MY(lvl)} stroke={T.muted} strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={MX(0)} cy={MY(lvl)} r={5} fill={T.panel} stroke={T.muted} strokeWidth={2} />
          <circle cx={MX(mid)} cy={MY(lvl)} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
          <text x={mpad.l + (MW - mpad.l - mpad.r) / 2} y={MH - 10} textAnchor="middle" fontSize={12.5} fill={T.muted}>bond stretch, in units of the well width · rest length at the dashed line</text>
        </svg>
        <SliderRow label="Vibrational energy, as a fraction of the bond energy" value={lvl} min={0.02} max={0.8} step={0.01} onChange={setLvl} color={P.heat} />
        <div style={boxes}>
          <ResultBox label="Harmonic well, midpoint" value="0" color={P.stone} sub="open circle" />
          <ResultBox label="Real well, midpoint" value={`+${mid.toFixed(2)}`} color={P.heat} sub="filled circle" />
          <ResultBox label="Turning points" value={`${minus(xm.toFixed(2))}, +${xp.toFixed(2)}`} color={P.ok} sub="in units of the well width" />
        </div>
      </Card>

      <Card color={P.ac} title="The Grüneisen parameter" formula="γ = − d ln ω / d ln V">
        <Prose>
          The quasi-harmonic approximation keeps harmonic phonons but lets their frequencies depend on the volume. Most modes soften when the crystal is stretched. The Grüneisen parameter γ measures how strongly: γ = 1 means a 1% increase in volume lowers the frequency by 1%. A softer mode has lower free energy, so at high temperature the crystal gains by expanding. Averaged over all modes, γ links the expansion coefficient to the heat capacity C<sub>V</sub>, the bulk modulus B and the molar volume V.
        </Prose>
        <div style={mono}>
          {fx("α_V = γ C_V / (B V)")}<br />
          {fx("α_L = α_V / 3   for a cubic crystal")}
        </div>
        <SliderRow label="Average Grüneisen parameter γ" value={gam} min={0.1} max={3} step={0.01} onChange={setGam} color={P.ac} />
        <div>
          <div>
            <CalcRow eq="B (silicon)" result="98 GPa" color={P.stone} />
            <CalcRow eq="C_V ≈ 0.7 J/(g K) × 28.09 g/mol" result={`${Cv.toFixed(1)} J/(mol K)`} color={P.stone} />
            <CalcRow eq="V = 28.09 / 2.329 cm³/mol" result={`${(Vm * 1e6).toFixed(2)} cm³/mol`} color={P.stone} />
            <CalcRow eq="α_L = γ C_V / (3 B V)" result={`${(alphaL * 1e6).toFixed(2)} × 10⁻⁶ K⁻¹`} color={P.ac} />
          </div>
        </div>
        <Note>
          With the tabulated bulk modulus, specific heat and density of silicon, γ = 0.47 reproduces the measured linear expansion coefficient of 2.6 × 10⁻⁶ K⁻¹ at room temperature. The same anharmonicity that makes γ different from zero also lets phonons scatter from each other, which is the subject of the next topics.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   11 — Phonon–phonon scattering
   ════════════════════════════════════════════════════════════════ */
function Arrow({ x1, y1, x2, y2, color, width = 2.2, dash }) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const bx = x2 - ux * 9, by = y2 - uy * 9;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dash} />
      <path d={`M ${x2} ${y2} L ${bx - uy * 4.5} ${by + ux * 4.5} L ${bx + uy * 4.5} ${by - ux * 4.5} Z`} fill={color} />
    </g>
  );
}

function ScatteringSection() {
  const [k1, setK1] = useState(0.55);
  const [k2, setK2] = useState(0.3);
  const [tr, setTr] = useState(0.3);

  const k1v = [k1, 0.2], k2v = [k2, 0.3];
  const sum = [k1v[0] + k2v[0], k1v[1] + k2v[1]];
  const umk = sum[0] > 1;
  const k3 = umk ? [sum[0] - 2, sum[1]] : sum;

  const W = 560, H = 262, cx = 150, cy = 136, half = 84;
  const px = v => [cx + v[0] * half, cy - v[1] * half];
  const O = px([0, 0]), A = px(k1v), S = px(sum), K3 = px(k3);
  const lx = 342;

  // fraction of phonons above half the Debye frequency, Debye density of states
  const frac = t => {
    const xD = 1 / t, f = x => (x < 1e-6 ? x : (x * x) / Math.expm1(x));
    const integ = (a, b) => { const n = 200, h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };
    return integ(xD / 2, xD) / integ(0, xD);
  };
  const FW = 560, FH = 300, pad = { l: 62, r: 22, t: 30, b: 46 };
  const ts = Array.from({ length: 150 }, (_, i) => 0.01 + i * 0.01);

  return (
    <div>
      <Card color={P.warn} title="Without anharmonicity phonons would never scatter" formula="k_1 + k_2 = k_3 + G,   ν_1 + ν_2 = ν_3">
        <Analogy>
          Waves on a perfectly linear string pass through each other and come out unchanged. If the string gets stiffer when it is stretched far, two waves that meet distort each other and can merge into a third. In a crystal the third-order term of the bond energy plays this role: two phonons can join into one, or one can split into two.
        </Analogy>

        <Prose>
          In these three-phonon events energy is conserved, and the wavevector is conserved up to a reciprocal lattice vector G. If the sum k<sub>1</sub> + k<sub>2</sub> stays inside the first Brillouin zone, G is zero and the event is called a normal process. The total momentum of the phonons is unchanged, so the heat current is not reduced. If the sum leaves the zone it is brought back by G. The new phonon then travels in a different direction, often backward. This is an Umklapp process, and it is what gives a perfect crystal a finite thermal conductivity.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={cx} y={cy - half - 14} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>First Brillouin zone</text>
          <rect x={cx - half} y={cy - half} width={2 * half} height={2 * half} fill={tint(P.ac, "0d")} stroke={P.ac} strokeWidth={1.4} />
          <line x1={cx - half - 22} y1={cy} x2={cx + half * 1.9} y2={cy} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
          <line x1={cx} y1={cy - half} x2={cx} y2={cy + half} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
          <text x={cx - half} y={cy + half + 18} textAnchor="middle" fontSize={12} fill={T.muted}>−π/a</text>
          <text x={cx} y={cy + half + 18} textAnchor="middle" fontSize={12} fill={T.muted}>0</text>
          <text x={cx + half} y={cy + half + 18} textAnchor="middle" fontSize={12} fill={T.muted}>π/a</text>
          <Arrow x1={O[0]} y1={O[1]} x2={A[0]} y2={A[1]} color={P.ac} />
          <Arrow x1={A[0]} y1={A[1]} x2={S[0]} y2={S[1]} color={P.ok} />
          {umk && <Arrow x1={S[0]} y1={S[1]} x2={K3[0]} y2={K3[1]} color={P.warn} width={1.6} dash="5 3" />}
          <Arrow x1={O[0]} y1={O[1]} x2={K3[0]} y2={K3[1]} color={P.heat} width={2.8} />
          <circle cx={O[0]} cy={O[1]} r={3.5} fill={T.ink} />

          {[
            { col: P.ac, label: sv("k_1, first phonon") },
            { col: P.ok, label: sv("k_2, second phonon") },
            { col: P.warn, label: "G, brings the sum back", dash: "5 3", hide: !umk },
            { col: P.heat, label: sv("k_3, phonon that is created") }
          ].filter(r => !r.hide).map((r, i) => (
            <g key={i}>
              <line x1={lx} y1={62 + i * 26} x2={lx + 24} y2={62 + i * 26} stroke={r.col} strokeWidth={2.4} strokeDasharray={r.dash} />
              <text x={lx + 31} y={66 + i * 26} fontSize={12} fill={T.ink}>{r.label}</text>
            </g>
          ))}
          <rect x={lx} y={170} width={196} height={62} rx={6} fill={tint(umk ? P.warn : P.ok, "14")} stroke={umk ? P.warn : P.ok} strokeWidth={1.2} />
          <text x={lx + 98} y={195} textAnchor="middle" fontSize={13} fill={umk ? P.warn : P.ok} fontWeight={500}>{umk ? "Umklapp process" : "Normal process"}</text>
          <text x={lx + 98} y={216} textAnchor="middle" fontSize={12} fill={T.ink}>{umk ? "heat flow is resisted" : "heat flow is not resisted"}</text>
        </svg>

        <div style={two}>
          <SliderRow label="First phonon, k_1 along x" value={k1} min={0.1} max={0.9} step={0.01} onChange={setK1} color={P.ac} unit=" π/a" />
          <SliderRow label="Second phonon, k_2 along x" value={k2} min={0.1} max={0.9} step={0.01} onChange={setK2} color={P.ok} unit=" π/a" />
        </div>
        <Note>
          An Umklapp event needs k<sub>1</sub> + k<sub>2</sub> to reach past the zone boundary, so at least one of the two phonons must have a wavevector of about half the zone size or more. Such phonons have high energy and are rare at low temperature.
        </Note>
      </Card>

      <Card color={P.heat} title="Umklapp scattering freezes out at low temperature">
        <Prose>
          The curve shows the fraction of all phonons that have a frequency above half the Debye frequency, calculated with the Debye density of states. These are the phonons able to take part in Umklapp events. Below about a tenth of the Debye temperature almost none are left, phonon–phonon resistance disappears, and the thermal conductivity of a pure crystal rises steeply on cooling.
        </Prose>
        <svg viewBox={`0 0 ${FW} ${FH}`} style={figStyle(FW)}>
          <Axes W={FW} H={FH} pad={pad} x0={0} x1={1.5} y0={0} y1={0.8} xLabel="temperature T / Θ_D" yLabel="fraction above ν_D / 2">
            {({ X, Y }) => (
              <>
                <path d={path(ts.map(t => [X(t), Y(frac(t))]))} fill="none" stroke={P.heat} strokeWidth={2.4} />
                <line x1={X(tr)} y1={Y(0)} x2={X(tr)} y2={Y(frac(tr))} stroke={P.op} strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={X(tr)} cy={Y(frac(tr))} r={5.5} fill={P.op} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>
        <SliderRow label="Temperature T / Θ_D" value={tr} min={0.02} max={1.5} step={0.01} onChange={setTr} color={P.op} />
        <div style={boxes}>
          <ResultBox label="Phonons able to cause Umklapp" value={frac(tr) < 0.001 ? frac(tr).toExponential(1) : `${(frac(tr) * 100).toFixed(1)}%`} color={P.heat} />
          <ResultBox label="For silicon, Θ_D = 640 K" value={`${(tr * 640).toFixed(0)} K`} color={P.stone} sub="this temperature" />
          <ResultBox label="For diamond, Θ_D = 1860 K" value={`${(tr * 1860).toFixed(0)} K`} color={P.stone} sub="this temperature" />
        </div>
        <Note>
          Room temperature is only 0.16 Θ<sub>D</sub> for diamond but 0.47 Θ<sub>D</sub> for silicon. Diamond at 300 K has far fewer phonons able to cause Umklapp scattering, which is one reason it conducts heat so well.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   12 — Lifetime and mean free path
   ════════════════════════════════════════════════════════════════ */
// Scattering rates in reduced form, x = ν/ν_D, t = T/Θ_D. Unit: the Umklapp rate of a mode at ν_D when T = Θ_D e^{1/3}.
const rateU = (x, t) => x * x * t * Math.exp(-1 / (3 * t));
const rateI = (x, s) => s * x ** 4;
const SIZE0 = 3e-3;   // boundary rate for the reference crystal size

function LogAxes({ W, H, pad, x0, x1, y0, y1, xLabel, yLabel, children }) {
  // x0..y1 are exponents of ten
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  const X = v => pad.l + ((Math.log10(v) - x0) / (x1 - x0)) * pw;
  const Y = v => pad.t + ph - ((Math.log10(Math.max(v, 1e-300)) - y0) / (y1 - y0)) * ph;
  const dec = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const lab = e => (e === 0 ? "1" : e === 1 ? "10" : <>10<tspan baselineShift="super" fontSize="0.72em">{String(e).replace("-", "−")}</tspan></>);
  return (
    <>
      <line x1={pad.l} y1={pad.t} x2={pad.l} y2={pad.t + ph} stroke={T.ink} strokeWidth={1} />
      <line x1={pad.l} y1={pad.t + ph} x2={pad.l + pw} y2={pad.t + ph} stroke={T.ink} strokeWidth={1} />
      {dec(Math.ceil(x0), Math.floor(x1)).map(e => (
        <g key={`x${e}`}>
          <line x1={X(10 ** e)} y1={pad.t + ph} x2={X(10 ** e)} y2={pad.t + ph + 4} stroke={T.ink} strokeWidth={1} />
          <text x={X(10 ** e)} y={pad.t + ph + 19} textAnchor="middle" fontSize={12} fill={T.muted}>{lab(e)}</text>
        </g>
      ))}
      {dec(Math.ceil(y0), Math.floor(y1)).map(e => (
        <g key={`y${e}`}>
          <line x1={pad.l - 4} y1={Y(10 ** e)} x2={pad.l} y2={Y(10 ** e)} stroke={T.ink} strokeWidth={1} />
          <line x1={pad.l} y1={Y(10 ** e)} x2={pad.l + pw} y2={Y(10 ** e)} stroke={T.muted} strokeWidth={0.5} strokeDasharray="2 5" />
          <text x={pad.l - 7} y={Y(10 ** e) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{lab(e)}</text>
        </g>
      ))}
      <text x={pad.l + pw / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>{sv(xLabel)}</text>
      <text x={15} y={pad.t + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 15, ${pad.t + ph / 2})`}>{sv(yLabel)}</text>
      {children({ X, Y, pw, ph })}
    </>
  );
}

function LifetimeSection() {
  const [t, setT] = useState(0.47);
  const [size, setSize] = useState(0);      // log10 of the crystal size relative to the reference
  const [iso, setIso] = useState(1);
  const [xm, setXm] = useState(0.3);

  const b = SIZE0 / 10 ** size;
  const xs = Array.from({ length: 101 }, (_, i) => 10 ** (-2 + i * 0.02));
  const at = x => ({ B: b, I: rateI(x, iso), U: rateU(x, t) });
  const here = at(xm), tot = here.B + here.I + here.U;
  const lead = here.U >= here.I && here.U >= here.B ? "Umklapp" : here.I >= here.B ? "Mass disorder" : "Boundary";
  const W = 560, H = 350, pad = { l: 62, r: 22, t: 50, b: 46 };
  const legend = [
    { col: P.stone, label: "boundary", x: 85 },
    { col: P.ac, label: "mass disorder", x: 195 },
    { col: P.warn, label: "Umklapp", x: 343 },
    { col: T.ink, label: "total", x: 455, w: 2.8 }
  ];

  return (
    <div>
      <Card color={P.plum} title="How long a phonon lives and how far it travels" formula="Λ = v_g τ,   1/τ = 1/τ_U + 1/τ_I + 1/τ_B">
        <Analogy>
          A runner crossing a busy square is slowed by other runners, by posts fixed in the ground and by the walls of the square. Each obstacle on its own would allow a certain free run. With all three present the chances of being stopped add up, and the shortest free run decides how far the runner gets.
        </Analogy>

        <Prose>
          The lifetime τ of a phonon is the average time before it is scattered. Multiplied by the group velocity it gives the mean free path Λ. Independent scattering mechanisms add their rates, a rule named after Matthiessen. Three mechanisms matter most in a semiconductor crystal, and each depends on frequency and temperature in its own way.
        </Prose>
        <InfoRow label="Umklapp (phonon–phonon)" value="rate ∝ ν² T exp(−Θ_D / 3T): grows with temperature, strongest for high frequencies" />
        <InfoRow label="Mass disorder (isotopes, impurities, alloying)" value="rate ∝ ν⁴: like Rayleigh scattering of light, independent of temperature" />
        <InfoRow label="Boundaries (surfaces, grain boundaries)" value="rate = v / L: the same for all frequencies, set by the crystal size L" />

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W, { marginTop: 14 })}>
          <text x={W / 2} y={20} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Scattering rate of each mechanism against phonon frequency</text>
          {legend.map((l, i) => (
            <g key={i}>
              <line x1={l.x} y1={36} x2={l.x + 24} y2={36} stroke={l.col || T.ink} strokeWidth={l.w || 2} />
              <text x={l.x + 30} y={40} fontSize={12} fill={T.ink}>{l.label}</text>
            </g>
          ))}
          <LogAxes W={W} H={H} pad={pad} x0={-2} x1={0} y0={-7} y1={1} xLabel="phonon frequency ν / ν_D" yLabel="scattering rate (relative)">
            {({ X, Y }) => (
              <>
                <clipPath id="rate-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <g clipPath="url(#rate-clip)">
                  <path d={path(xs.map(x => [X(x), Y(b)]))} fill="none" stroke={P.stone} strokeWidth={2} />
                  {iso > 0 && <path d={path(xs.map(x => [X(x), Y(rateI(x, iso))]))} fill="none" stroke={P.ac} strokeWidth={2} />}
                  <path d={path(xs.map(x => [X(x), Y(rateU(x, t))]))} fill="none" stroke={P.warn} strokeWidth={2} />
                  <path d={path(xs.map(x => { const r = at(x); return [X(x), Y(r.B + r.I + r.U)]; }))} fill="none" stroke={T.ink} strokeWidth={2.8} />
                </g>
                <line x1={X(xm)} y1={Y(1e-7)} x2={X(xm)} y2={Y(tot)} stroke={P.heat} strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={X(xm)} cy={Y(tot)} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </LogAxes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Temperature T / Θ_D" value={t} min={0.02} max={2} step={0.01} onChange={setT} color={P.warn} />
            <SliderRow label="Crystal size (1 = reference)" value={size} min={-2} max={2} step={0.05} onChange={setSize} color={P.stone} format={v => (10 ** v).toPrecision(2)} unit=" ×" />
          </div>
          <div>
            <SliderRow label="Mass disorder strength" value={iso} min={0} max={10} step={0.1} onChange={setIso} color={P.ac} format={v => v.toFixed(1)} />
            <SliderRow label="Phonon frequency ν / ν_D" value={xm} min={0.01} max={1} step={0.01} onChange={setXm} color={P.heat} />
          </div>
        </div>
        <div style={boxes}>
          <ResultBox label="Strongest mechanism here" value={lead} color={lead === "Umklapp" ? P.warn : lead === "Boundary" ? P.stone : P.ac} />
          <ResultBox label="Share of Umklapp" value={`${((here.U / tot) * 100).toFixed(0)}%`} color={P.warn} />
          <ResultBox label="Share of mass disorder" value={`${((here.I / tot) * 100).toFixed(0)}%`} color={P.ac} />
          <ResultBox label="Share of boundaries" value={`${((here.B / tot) * 100).toFixed(0)}%`} color={P.stone} />
        </div>
        <Note>
          Low-frequency phonons are scattered weakly by both Umklapp events and mass disorder, so they live long and travel far, until they reach a surface or a grain boundary. High-frequency phonons are scattered quickly and have short mean free paths. The rates are drawn in relative units with the frequency and temperature laws used in the Callaway model. Real materials need the constants in front of each law, which today are computed from first principles.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   13 — Lattice thermal conductivity
   ════════════════════════════════════════════════════════════════ */
// Callaway-type integral in reduced units: κ ∝ t³ ∫ τ x⁴ eˣ/(eˣ−1)² dx, x = hν/k_B T, ν/ν_D = x t
function kappaModel(t, b, iso) {
  const xmax = Math.min(1 / t, 40), n = 240, h = xmax / n;
  const f = x => {
    if (x < 1e-9) return 0;
    const y = x * t, rate = b + rateI(y, iso) + rateU(y, t);
    const w = x > 200 ? 0 : (x ** 4 * Math.exp(x)) / Math.expm1(x) ** 2;
    return w / rate;
  };
  let s = f(0) + f(xmax);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h);
  return t ** 3 * (s * h) / 3;
}

function ConductivitySection() {
  const [cv, setCv] = useState(1.63);
  const [vel, setVel] = useState(6.35);
  const [mfp, setMfp] = useState(38);
  const [size, setSize] = useState(0);
  const [iso, setIso] = useState(1);
  const [tm, setTm] = useState(0.47);

  const kappa = (cv * 1e6 * vel * 1e3 * mfp * 1e-9) / 3;

  const b = SIZE0 / 10 ** size;
  const ts = useMemo(() => Array.from({ length: 111 }, (_, i) => 10 ** (-2.4 + i * 0.025)), []);
  const ref = useMemo(() => Math.max(...ts.map(t => kappaModel(t, SIZE0, 1))), [ts]);
  const curve = useMemo(() => ts.map(t => [t, kappaModel(t, b, iso) / ref]), [ts, b, iso, ref]);
  const peak = curve.reduce((m, p) => (p[1] > m[1] ? p : m), curve[0]);
  const here = kappaModel(tm, b, iso) / ref;
  const slope = Math.log(kappaModel(tm * 1.05, b, iso) / kappaModel(tm / 1.05, b, iso)) / Math.log(1.05 * 1.05);
  const W = 560, H = 360, pad = { l: 62, r: 22, t: 50, b: 46 };
  const guideLo = t => (curve[0][1] * (t / ts[0]) ** 3);
  const last = curve[curve.length - 1];
  const guideHi = t => last[1] * (last[0] / t);

  return (
    <div>
      <Card color={P.heat} title="Heat carried by a gas of phonons" formula="κ = (1/3) C v Λ">
        <Analogy>
          Picture a bucket brigade passing water from a hot end to a cold end. The flow depends on how much each bucket holds, how fast the carriers walk, and how far a carrier gets before handing the bucket over. For phonons these are the heat capacity C, the sound speed v and the mean free path Λ.
        </Analogy>

        <Prose>
          The kinetic formula treats phonons as particles of a gas. It is the quickest way to estimate a mean free path from a measured conductivity. The sliders start at values for silicon at room temperature from the Ioffe NSM archive: a heat capacity of 1.63 MJ/(m³ K), which is 0.7 J/(g K) times the density of 2.329 g/cm³, and a sound speed of 6.35 km/s, the Debye average of the longitudinal and transverse speeds along [100]. A mean free path of 38 nm then reproduces the tabulated conductivity of 130 W/(m K).
        </Prose>
        <div style={two}>
          <div>
            <SliderRow label="Heat capacity C" value={cv} min={0.2} max={4} step={0.01} onChange={setCv} color={P.heat} unit=" MJ/(m³ K)" />
            <SliderRow label="Sound speed v" value={vel} min={1} max={18} step={0.05} onChange={setVel} color={P.ac} unit=" km/s" />
            <SliderRow label="Mean free path Λ" value={mfp} min={1} max={2000} step={1} onChange={setMfp} color={P.plum} unit=" nm" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="C" result={`${(cv * 1e6).toExponential(2)} J/(m³ K)`} color={P.heat} />
            <CalcRow eq="v" result={`${(vel * 1e3).toFixed(0)} m/s`} color={P.ac} />
            <CalcRow eq="Λ" result={`${mfp.toFixed(0)} nm`} color={P.plum} />
            <CalcRow eq="κ = C v Λ / 3" result={`${kappa.toFixed(0)} W/(m K)`} color={P.op} />
          </div>
        </div>
        <Note>
          One mean free path for all phonons is a rough average. In a real crystal each mode has its own heat capacity, velocity and lifetime, and the conductivity is the sum over all modes, κ = (1/3V) Σ C<sub>λ</sub> v<sub>λ</sub>² τ<sub>λ</sub>. Low-frequency acoustic modes with long mean free paths carry a large part of the heat, which is why thin films and nanowires conduct heat less well than the bulk crystal.
        </Note>
      </Card>

      <Card color={P.op} title="Thermal conductivity against temperature">
        <Prose>
          The curve is the conductivity of the Callaway model with the three scattering rates of the previous topic. At low temperature only the boundaries scatter, and κ follows the T³ law of the heat capacity. As Umklapp scattering switches on, the mean free path shrinks faster than the heat capacity grows, and κ passes through a peak. At high temperature the heat capacity is constant and κ falls roughly as 1/T. Measurements on pure silicon and germanium from 3 K to the melting point show this shape.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={20} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Model conductivity of a crystal</text>
          <line x1={130} y1={36} x2={156} y2={36} stroke={P.op} strokeWidth={2.6} />
          <text x={162} y={40} fontSize={12} fill={T.ink}>model</text>
          <line x1={226} y1={36} x2={252} y2={36} stroke={P.ac} strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={258} y={40} fontSize={12} fill={T.ink}>{sv("T^3 guide")}</text>
          <line x1={340} y1={36} x2={366} y2={36} stroke={P.warn} strokeWidth={1.4} strokeDasharray="2 3" />
          <text x={372} y={40} fontSize={12} fill={T.ink}>1/T guide</text>
          <LogAxes W={W} H={H} pad={pad} x0={-2.4} x1={0.35} y0={-4} y1={2} xLabel="temperature T / Θ_D" yLabel="thermal conductivity (relative)">
            {({ X, Y }) => (
              <>
                <clipPath id="kap-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <g clipPath="url(#kap-clip)">
                  <path d={path(ts.map(t => [X(t), Y(guideLo(t))]))} fill="none" stroke={P.ac} strokeWidth={1.4} strokeDasharray="5 3" />
                  <path d={path(ts.map(t => [X(t), Y(guideHi(t))]))} fill="none" stroke={P.warn} strokeWidth={1.4} strokeDasharray="2 3" />
                  <path d={path(curve.map(([t, k]) => [X(t), Y(k)]))} fill="none" stroke={P.op} strokeWidth={2.6} />
                </g>
                <circle cx={X(tm)} cy={Y(here)} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </LogAxes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Crystal size (1 = reference)" value={size} min={-2} max={2} step={0.05} onChange={setSize} color={P.stone} format={v => (10 ** v).toPrecision(2)} unit=" ×" />
            <SliderRow label="Mass disorder strength" value={iso} min={0} max={10} step={0.1} onChange={setIso} color={P.ac} format={v => v.toFixed(1)} />
            <SliderRow label="Temperature T / Θ_D" value={tm} min={0.005} max={2} step={0.005} onChange={setTm} color={P.heat} format={v => v.toFixed(3)} />
          </div>
          <div>
            <CalcRow eq="peak position, T / Θ_D" result={peak[0].toFixed(3)} color={P.op} />
            <CalcRow eq="peak height (reference crystal = 1)" result={peak[1].toPrecision(3)} color={P.op} />
            <CalcRow eq="κ at the chosen temperature" result={here.toPrecision(3)} color={P.heat} />
            <CalcRow eq="local power law, κ ∝ T^n" result={`n = ${minus(slope.toFixed(2))}`} color={P.plum} />
          </div>
        </div>
        <Note>
          A smaller crystal lowers the left side of the curve and the peak, and leaves the high-temperature side almost untouched. Mass disorder cuts the peak down from the top. At high temperature the curve belongs to the material itself, because Umklapp scattering dominates. This is why isotope-enriched crystals and large single crystals show their advantage mostly at low temperature.
        </Note>
      </Card>

      <Card color={P.ac} title="How the conductivity is computed today">
        <InfoRow label="1. Harmonic force constants" value="frequencies, group velocities and heat capacity of every mode" />
        <InfoRow label="2. Third-order force constants" value="strength of every three-phonon event" />
        <InfoRow label="3. Lifetimes" value="Fermi's golden rule over all events that conserve energy and wavevector" />
        <InfoRow label="4. Boltzmann transport equation" value="solved in the relaxation-time approximation or in full, then summed over modes" />
        <Note>
          Codes such as phono3py, ShengBTE and ALAMODE follow these steps with forces from DFT and no fitted parameters. For stiff materials such as diamond, normal processes are strong and the full solution of the Boltzmann equation is needed. For some materials four-phonon scattering lowers the result further.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   14 — High and low thermal conductivity
   ════════════════════════════════════════════════════════════════ */
// Room-temperature thermal conductivity (W/(m K)), Debye temperature (K) and cubic lattice constant (Å)
// from the Ioffe NSM archive; mass is the average atomic mass (amu).
const KAPPA_MATS = [
  { id: "InSb", k: 18, theta: 160, a: 6.479, mass: 118.29 },
  { id: "InAs", k: 27, theta: 280, a: 6.0583, mass: 94.87 },
  { id: "GaSb", k: 32, theta: 266, a: 6.09593, mass: 95.74 },
  { id: "GaAs", k: 55, theta: 360, a: 5.65325, mass: 72.32 },
  { id: "Ge", k: 58, theta: 374, a: 5.658, mass: 72.63 },
  { id: "InP", k: 68, theta: 425, a: 5.8687, mass: 72.9 },
  { id: "GaP", k: 110, theta: 445, a: 5.4505, mass: 50.35 },
  { id: "Si", k: 130, theta: 640, a: 5.431, mass: 28.086 },
  { id: "3C-SiC", k: 360, theta: 1200, a: 4.3596, mass: 20.05 }
];
// Slack scaling at fixed Grüneisen parameter and temperature: κ ∝ M̄ δ Θ_D³, δ³ = volume per atom
const slackRel = m => m.mass * m.a * m.theta ** 3;

function KappaMaterialsSection() {
  const [mass, setMass] = useState(28.1);
  const [theta, setTheta] = useState(640);
  const [gam, setGam] = useState(1);
  const [temp, setTemp] = useState(300);

  const si = KAPPA_MATS.find(m => m.id === "Si");
  const rel = (mass / si.mass) * (theta / si.theta) ** 3 / (gam * gam) * (300 / temp);

  const W = 560, rowH = 26, top = 62, H = top + KAPPA_MATS.length * rowH + 50;
  const x0 = 96, x1 = 520;
  const LX = v => x0 + ((Math.log10(v) - 1) / 2) * (x1 - x0);   // 10 to 1000 W/(m K)

  return (
    <div>
      <Card color={P.main} title="What makes a crystal a good or poor conductor of heat" formula="κ ∝ M̄ δ Θ_D³ / (γ² T)">
        <Analogy>
          A message passes quickly down a line of people standing close together and holding hands tightly. It passes slowly down a line of heavy people joined by loose elastic. Light atoms with stiff bonds pass vibrations on quickly and with little loss.
        </Analogy>

        <Prose>
          Slack collected the trends into four rules for a non-metallic crystal with high thermal conductivity: light atoms, strong bonds, a simple crystal structure with few atoms in the cell, and low anharmonicity. The first two give a high Debye temperature Θ<sub>D</sub>. In his formula, written here for crystals with the same number of atoms in the cell, M̄ is the average atomic mass, δ³ the volume per atom and γ the Grüneisen parameter.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={20} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Thermal conductivity at room temperature</text>
          <rect x={150} y={31} width={22} height={10} rx={2} fill={tint(P.heat, "66")} stroke={P.heat} strokeWidth={1} />
          <text x={178} y={41} fontSize={12} fill={T.ink}>measured</text>
          <line x1={262} y1={30} x2={262} y2={42} stroke={P.ac} strokeWidth={3} />
          <text x={272} y={41} fontSize={12} fill={T.ink}>Slack scaling from silicon</text>
          {KAPPA_MATS.map((m, i) => {
            const y = top + i * rowH, est = (si.k * slackRel(m)) / slackRel(si);
            return (
              <g key={m.id}>
                <text x={x0 - 10} y={y + 15} textAnchor="end" fontSize={12.5} fill={T.ink} fontWeight={500}>{m.id}</text>
                <rect x={x0} y={y + 3} width={LX(m.k) - x0} height={rowH - 8} rx={2} fill={tint(P.heat, "66")} stroke={P.heat} strokeWidth={1} />
                <line x1={LX(est)} y1={y + 1} x2={LX(est)} y2={y + rowH - 3} stroke={P.ac} strokeWidth={3} />
              </g>
            );
          })}
          <line x1={x0} y1={top + KAPPA_MATS.length * rowH + 4} x2={x1} y2={top + KAPPA_MATS.length * rowH + 4} stroke={T.ink} strokeWidth={1} />
          {[10, 20, 50, 100, 200, 500, 1000].map(v => (
            <g key={v}>
              <line x1={LX(v)} y1={top + KAPPA_MATS.length * rowH + 4} x2={LX(v)} y2={top + KAPPA_MATS.length * rowH + 8} stroke={T.ink} strokeWidth={1} />
              <text x={LX(v)} y={top + KAPPA_MATS.length * rowH + 22} textAnchor="middle" fontSize={12} fill={T.muted}>{v}</text>
            </g>
          ))}
          <text x={(x0 + x1) / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>thermal conductivity, W/(m K), logarithmic scale</text>
        </svg>
        <Prose>
          The bars are measured values from the Ioffe NSM archive. The vertical marks are what Slack's formula predicts when silicon is taken as the reference and only the mass, the atomic volume and the Debye temperature are changed, with γ kept the same for all. The marks stay within a factor of two of the bars while the conductivity changes by a factor of twenty from InSb to cubic SiC, and nothing was fitted. For diamond the same scaling gives about 900 W/(m K), inside the measured range of 600 to 2000 W/(m K), which depends on the purity of the crystal.
        </Prose>
      </Card>

      <Card color={P.ac} title="Try the scaling yourself">
        <div style={two}>
          <div>
            <SliderRow label="Average atomic mass M̄" value={mass} min={7} max={210} step={0.1} onChange={setMass} color={P.ac} unit=" amu" format={v => v.toFixed(1)} />
            <SliderRow label="Debye temperature Θ_D" value={theta} min={100} max={2000} step={5} onChange={setTheta} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
            <SliderRow label="Grüneisen parameter, relative to silicon" value={gam} min={0.5} max={3} step={0.01} onChange={setGam} color={P.warn} unit=" ×" />
            <SliderRow label="Temperature T" value={temp} min={100} max={1000} step={10} onChange={setTemp} color={P.op} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="mass factor, M̄ / 28.09" result={(mass / si.mass).toFixed(2)} color={P.ac} />
            <CalcRow eq="stiffness factor, (Θ_D / 640)³" result={((theta / si.theta) ** 3).toPrecision(3)} color={P.heat} />
            <CalcRow eq="anharmonicity factor, 1 / γ²" result={(1 / (gam * gam)).toFixed(2)} color={P.warn} />
            <CalcRow eq="temperature factor, 300 / T" result={(300 / temp).toFixed(2)} color={P.op} />
            <CalcRow eq="κ relative to silicon at 300 K" result={`${rel.toPrecision(3)} ×`} color={P.main} />
          </div>
        </div>
        <Note>
          The Debye temperature enters as the third power, so it outweighs everything else. A heavier atom raises the mass factor but lowers Θ<sub>D</sub> much more, because the frequencies scale as the inverse square root of the mass. The atomic volume is kept at the silicon value in this panel. Doubling γ cuts the conductivity by four, which is why strongly anharmonic materials such as PbTe and SnSe conduct heat so poorly.
        </Note>
      </Card>

      <Card color={P.ok} title="Raising or lowering the conductivity on purpose">
        <InfoRow label="Isotope enrichment" value="removes mass disorder; helps most at low temperature" />
        <InfoRow label="Gap between acoustic and optical branches" value="fewer three-phonon events are allowed; the reason BAs conducts so well" />
        <InfoRow label="Alloying" value="mass disorder scatters high-frequency phonons; used in SiGe and Bi₂Te₃ alloys" />
        <InfoRow label="Nanostructuring and small grains" value="boundaries stop the long mean free path phonons" />
        <InfoRow label="Complex unit cells, heavy rattling atoms" value="many flat optical branches with low group velocity" />
        <Note>
          Boron arsenide was predicted from first principles in 2013 to have a conductivity comparable to diamond. Its heavy As and light B atoms open a wide gap between acoustic and optical branches, which removes most of the scattering events that two acoustic phonons can use to form an optical one. Crystals grown by three groups in 2018 were measured at around 1000 W/(m K). At the other extreme, the conductivity of a strongly disordered solid cannot fall below the value reached when every vibration is scattered within about half a period, known as the minimum thermal conductivity. In metals such as copper most of the heat is carried by electrons, not by phonons.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   15 — Phonons from DFT
   ════════════════════════════════════════════════════════════════ */
const WORKFLOW = [
  { id: "relax", label: "1. Relax", title: "Relax the structure", text: "Phonons are an expansion around a minimum of the energy, so the forces and the stress must be very close to zero before anything else. Leftover forces show up later as wrong or imaginary frequencies.", rows: [["Target", "forces and stress converged much more tightly than for an ordinary relaxation"], ["Keep fixed afterwards", "functional, cutoff and k-point density, for every later step"]] },
  { id: "disp", label: "2. Displace", title: "Build a supercell and displace atoms", text: "A supercell is needed because moving one atom changes the forces on neighbours several bonds away. Symmetry reduces the work: in silicon a single displacement is enough.", rows: [["Displacement", "about 0.01 Å, small enough to stay in the harmonic regime"], ["Supercell", "enlarged until the dispersion no longer changes"]] },
  { id: "force", label: "3. Forces", title: "Compute the forces with DFT", text: "One static calculation per displaced supercell gives the force on every atom. This is the expensive step, and it is where a machine-learned force field can replace DFT when many materials have to be screened.", rows: [["Output", "forces on all atoms for each displacement"], ["Cost", "one self-consistent calculation of the supercell per displacement"]] },
  { id: "fc", label: "4. Force constants", title: "Extract the force constants", text: "Dividing each force by the displacement that caused it gives the second derivatives of the energy. Symmetry and the acoustic sum rule are imposed so that a rigid shift of the crystal costs no energy.", rows: [["Definition", "Φ = ∂²E / ∂u ∂u′ = −(force on atom) / (displacement of the other atom)"], ["Check", "three zero frequencies at Γ"]] },
  { id: "dyn", label: "5. Dynamical matrix", title: "Build and diagonalise the dynamical matrix", text: "For any wavevector q the force constants are summed with a phase factor and divided by the square roots of the masses. The eigenvalues of this 3N × 3N matrix are the squared frequencies, and the eigenvectors are the patterns of atomic motion.", rows: [["Matrix", "D(q) = Σ Φ(0, R) exp(iq·R) / √(m m′)"], ["Polar crystals", "add Born effective charges and ε_{∞} for the LO–TO splitting"]] },
  { id: "out", label: "6. Properties", title: "Dispersion, density of states and thermodynamics", text: "Frequencies along a path give the dispersion. Frequencies on a dense grid give the density of states, and from it the heat capacity, entropy and free energy at any temperature.", rows: [["Harmonic", "heat capacity, vibrational entropy and free energy"], ["Quasi-harmonic", "repeat at several volumes for thermal expansion"]] },
  { id: "kappa", label: "7. Conductivity", title: "Third-order force constants and thermal conductivity", text: "Displacing two atoms at a time gives the third derivatives of the energy. They set the three-phonon scattering rates, and with them the Boltzmann transport equation gives the lattice thermal conductivity.", rows: [["Extra cost", "many more supercell calculations than the harmonic step"], ["Output", "lifetimes, mean free paths and κ against temperature"]] }
];

function PhononsFromDFTSection() {
  const [K, setK] = useState(50);
  const [u, setU] = useState(0.01);
  const [step, setStep] = useState("relax");
  const S = WORKFLOW.find(s => s.id === step);

  const W = 560, H = 178, N = 9, sp = 56, x0 = 56, y = 100;
  const f0 = -2 * K * u * 1e-10 * 6.2415e8, f1 = K * u * 1e-10 * 6.2415e8;   // N → eV/Å
  const aLen = v => Math.sign(v) * (14 + 26 * Math.min(1, Math.abs(v) / 0.4));
  const atoms = Array.from({ length: N }, (_, i) => ({ i, x: x0 + i * sp + (i === 4 ? 9 : 0) }));

  return (
    <div>
      <Card color={P.main} title="Phonons from the second derivatives of the energy" formula="E = E_0 + (1/2) Σ Φ u u′ + …">
        <Analogy>
          To find how stiff a mattress is, you press it down at one point and watch how the surface responds around your hand. A phonon calculation does the same to a crystal. One atom is pushed a little, and the forces that appear on all the other atoms tell how the atoms are coupled to each other.
        </Analogy>

        <Prose>
          The energy of a crystal is expanded in the displacements u of the atoms from their rest positions. The first-order term is zero at equilibrium. The second-order coefficients Φ are the interatomic force constants, the three-dimensional version of the spring constant K of the chain. Everything in the harmonic part of this chapter follows from them. There are two ways to obtain them from DFT.
        </Prose>
        <InfoRow label="Finite displacement (frozen phonon)" value="move atoms in a supercell and take differences of the DFT forces; works with any code and any functional" />
        <InfoRow label="Density functional perturbation theory" value="compute the response of the electrons to a displacement directly, at any wavevector, in the primitive cell" />
      </Card>

      <Card color={P.ac} title="Finite displacement on the chain">
        <Prose>
          The middle atom of the chain is moved by u to the right. It feels a restoring force from both springs, and each neighbour is pulled toward it. Dividing the forces by the displacement returns the spring constant that was put in. With DFT forces on a real supercell the same division gives the full set of force constants.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={24} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Forces after moving one atom by u = {u.toFixed(3)} Å</text>
          {atoms.slice(0, -1).map(a => <line key={`s${a.i}`} x1={a.x} y1={y} x2={atoms[a.i + 1].x} y2={y} stroke={T.muted} strokeWidth={1.2} />)}
          {atoms.map(a => <circle key={a.i} cx={a.x} cy={y} r={10} fill={a.i === 4 ? P.heat : P.ac} />)}
          <Arrow x1={atoms[4].x} y1={y - 20} x2={atoms[4].x + aLen(f0)} y2={y - 20} color={P.warn} />
          <Arrow x1={atoms[3].x} y1={y - 20} x2={atoms[3].x + aLen(f1)} y2={y - 20} color={P.ok} />
          <Arrow x1={atoms[5].x} y1={y - 20} x2={atoms[5].x - aLen(f1)} y2={y - 20} color={P.ok} />
          <text x={atoms[4].x} y={y - 46} textAnchor="middle" fontSize={12.5} fill={P.warn} fontWeight={500}>−2Ku</text>
          <text x={atoms[3].x - 4} y={y - 46} textAnchor="middle" fontSize={12.5} fill={P.ok} fontWeight={500}>+Ku</text>
          <text x={atoms[5].x + 12} y={y - 46} textAnchor="middle" fontSize={12.5} fill={P.ok} fontWeight={500}>−Ku</text>
          <text x={atoms[4].x} y={y + 30} textAnchor="middle" fontSize={12} fill={P.heat}>moved</text>
          {[0, 1, 2, 6, 7, 8].map(i => <text key={i} x={atoms[i].x} y={y + 30} textAnchor="middle" fontSize={12} fill={T.muted}>0</text>)}
          <text x={W / 2} y={H - 14} textAnchor="middle" fontSize={12} fill={T.muted}>numbers under the atoms: force on atoms beyond the nearest neighbours, zero in this model</text>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Spring constant K" value={K} min={10} max={120} step={1} onChange={setK} color={P.ac} unit=" N/m" format={v => v.toFixed(0)} />
            <SliderRow label="Displacement u" value={u} min={0.005} max={0.05} step={0.001} onChange={setU} color={P.heat} unit=" Å" format={v => v.toFixed(3)} />
          </div>
          <div>
            <CalcRow eq="force on the moved atom" result={`${minus(f0.toFixed(4))} eV/Å`} color={P.warn} />
            <CalcRow eq="force on each neighbour" result={`${f1.toFixed(4)} eV/Å`} color={P.ok} />
            <CalcRow eq="Φ(0, 0) = −F_0 / u" result={`${(-f0 / u).toFixed(2)} eV/Å²`} color={P.plum} />
            <CalcRow eq="Φ(0, ±1) = −F_{±1} / u" result={`${minus((-f1 / u).toFixed(2))} eV/Å²`} color={P.plum} />
            <CalcRow eq="sum over the row (sum rule)" result={`${Math.abs(-f0 / u - 2 * f1 / u).toFixed(2)} eV/Å²`} color={P.stone} />
          </div>
        </div>
        <Note>
          The row of force constants adds up to zero. This is the acoustic sum rule: moving every atom by the same amount must produce no force. A spring constant of 50 N/m is 3.12 eV/Å².
        </Note>
      </Card>

      <Card color={P.plum} title="The workflow, step by step">
        <Chips color={P.plum} value={step} onChange={setStep} options={WORKFLOW.map(s => ({ id: s.id, label: s.label }))} />
        <div style={{ fontSize: 15.5, fontWeight: 500, color: P.plum, margin: "6px 0" }}>{S.title}</div>
        <Prose>{S.text}</Prose>
        {S.rows.map(([a, b]) => <InfoRow key={a} label={a} value={b} />)}
        <Note title="Tools.">
          Phonopy and phono3py prepare the displaced supercells and turn forces from VASP, Quantum ESPRESSO and other codes into force constants. Quantum ESPRESSO and ABINIT also provide density functional perturbation theory. The Force Fields and MLFF Pipeline chapters cover the interatomic potentials that can stand in for DFT in step 3.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   16 — Imaginary modes
   ════════════════════════════════════════════════════════════════ */
function ImaginaryModesSection() {
  const frame = useFrame();
  const [a, setA] = useState(-0.5);

  const E = q => a * q * q + q * q * q * q;
  const qmin = a < 0 ? Math.sqrt(-a / 2) : 0;
  const W = 560, H = 330, pt = 46, pb = 46, ph = H - pt - pb;
  const eL = 46, eR = 264, dL = 330, dR = 538;
  const EX = q => eL + ((q + 1.3) / 2.6) * (eR - eL);
  const EY = v => pt + ph - ((v + 0.45) / 1.6) * ph;
  const qsE = Array.from({ length: 131 }, (_, i) => -1.3 + i * 0.02);
  // soft branch: ν² = a + 1.2 sin²(πq/2), plotted as signed frequency
  const nu = q => { const w2 = a + 1.2 * Math.sin((q * Math.PI) / 2) ** 2; return Math.sign(w2) * Math.sqrt(Math.abs(w2)); };
  const hard = q => Math.sqrt(1.9 - 0.5 * Math.sin((q * Math.PI) / 2) ** 2);
  const DX = q => dL + q * (dR - dL);
  const DY = v => pt + ph - ((v + 1.1) / 2.6) * ph;
  const qsD = Array.from({ length: 81 }, (_, i) => i / 80);
  const ball = a < 0 ? qmin * Math.tanh(Math.sin(frame * 0.05) * 3) : 0.25 * Math.sin(frame * 0.12);

  return (
    <div>
      <Card color={P.warn} title="When a frequency comes out imaginary" formula="ω² < 0">
        <Analogy>
          A marble at the bottom of a bowl rolls back when pushed, and it oscillates. A marble balanced on top of a hill rolls away. For some patterns of atomic motion a crystal structure can be the top of a hill, not the bottom of a bowl. The restoring force is then negative, the squared frequency is negative, and the frequency is an imaginary number.
        </Analogy>

        <Prose>
          The left panel shows the energy of the crystal as the atoms are moved along one vibration pattern with amplitude Q. The curvature at Q = 0 is the squared frequency. Make it negative and the structure at Q = 0 becomes a maximum between two lower minima. The right panel shows the same mode in the dispersion, where an imaginary frequency is drawn below zero by convention. A dip below zero says the structure wants to distort along that pattern, and its wavevector tells the size of the new unit cell.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={(eL + eR) / 2} y={26} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>Energy along the mode</text>
          <text x={(dL + dR) / 2} y={26} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>Dispersion</text>
          <line x1={eL} y1={pt + ph} x2={eR} y2={pt + ph} stroke={T.ink} strokeWidth={1} />
          <line x1={EX(0)} y1={pt} x2={EX(0)} y2={pt + ph} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
          <clipPath id="im-clip"><rect x={eL} y={pt} width={eR - eL} height={ph} /></clipPath>
          <g clipPath="url(#im-clip)">
            <path d={path(qsE.map(q => [EX(q), EY(E(q))]))} fill="none" stroke={a < 0 ? P.warn : P.ok} strokeWidth={2.4} />
          </g>
          <circle cx={EX(ball)} cy={EY(E(ball)) - 8} r={7} fill={P.heat} />
          <text x={(eL + eR) / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>mode amplitude Q</text>
          <text x={16} y={pt + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 16, ${pt + ph / 2})`}>energy</text>

          <line x1={dL} y1={pt} x2={dL} y2={pt + ph} stroke={T.ink} strokeWidth={1} />
          <line x1={dL} y1={DY(0)} x2={dR} y2={DY(0)} stroke={T.ink} strokeWidth={1} />
          <rect x={dL} y={DY(0)} width={dR - dL} height={pt + ph - DY(0)} fill={tint(P.warn, "10")} />
          <path d={path(qsD.map(q => [DX(q), DY(hard(q))]))} fill="none" stroke={P.ac} strokeWidth={2} />
          <path d={path(qsD.map(q => [DX(q), DY(nu(q))]))} fill="none" stroke={a < 0 ? P.warn : P.ok} strokeWidth={2.4} />
          <text x={(dL + dR) / 2} y={pt + ph - 8} textAnchor="middle" fontSize={12.5} fill={P.warn} fontWeight={500}>imaginary frequencies</text>
          <text x={dL} y={pt + ph + 18} textAnchor="middle" fontSize={12} fill={T.muted}>Γ</text>
          <text x={dR} y={pt + ph + 18} textAnchor="end" fontSize={12} fill={T.muted}>zone boundary</text>
          <text x={(dL + dR) / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>wavevector</text>
          <text x={dL - 14} y={pt + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, ${dL - 14}, ${pt + ph / 2})`}>frequency</text>
        </svg>

        <SliderRow label="Curvature of the energy at Q = 0 (squared frequency of the mode at Γ)" value={a} min={-1} max={1} step={0.01} onChange={setA} color={a < 0 ? P.warn : P.ok} />
        <div style={boxes}>
          <ResultBox label="Mode at Γ" value={a < 0 ? "imaginary" : "real"} color={a < 0 ? P.warn : P.ok} sub={a < 0 ? "structure is dynamically unstable" : "structure is dynamically stable"} />
          <ResultBox label="Lowest energy at Q =" value={a < 0 ? `± ${qmin.toFixed(2)}` : "0"} color={P.heat} />
          <ResultBox label="Energy gained by distorting" value={a < 0 ? (a * a / 4).toFixed(3) : "0"} color={P.plum} sub="depth of the double well" />
        </div>
        <Note>
          Dynamical stability is a different test from the energy above the convex hull in the Phase Diagram chapter. A structure can lie on the hull among the structures that were tried and still have an imaginary mode, which means a lower-energy distorted structure exists and was not in the list. The reverse also happens: a metastable phase above the hull can have all frequencies real.
        </Note>
      </Card>

      <Card color={P.ac} title="Real instability or numerical noise?">
        <InfoRow label="Structure not fully relaxed" value="residual forces or stress give small imaginary modes; relax more tightly" />
        <InfoRow label="Supercell too small" value="force constants are cut off too early; check with a larger supercell" />
        <InfoRow label="Loose convergence" value="cutoff, k-points or the electronic threshold add noise to the forces" />
        <InfoRow label="Small negative pocket next to Γ" value="usually a sum-rule or interpolation artefact in an acoustic branch" />
        <InfoRow label="Imaginary mode that survives all checks" value="a real instability: displace the atoms along the eigenvector and relax" />
        <Note>
          Many high-symmetry structures are unstable at zero temperature in a harmonic calculation and stable at high temperature, where anharmonic vibrations average over the double well. Cubic perovskites are the usual example. Describing them needs effective force constants fitted at finite temperature, as in the temperature-dependent effective potential method.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   17 — Measuring phonons
   ════════════════════════════════════════════════════════════════ */
function MeasuringSection() {
  const [temp, setTemp] = useState(300);
  const [shift, setShift] = useState(517);

  const ratio = Math.exp(-(shift / THZ_CM) * THZ_MEV / (KB_MEV * temp));
  const W = 560, H = 300, pad = { l: 40, r: 22, t: 46, b: 46 };
  const X = v => pad.l + ((v + 800) / 1600) * (W - pad.l - pad.r);
  const Y = v => H - pad.b - v * (H - pad.t - pad.b - 14);
  const peak = (c, h) => path(Array.from({ length: 81 }, (_, i) => { const v = c - 60 + i * 1.5; return [X(v), Y(h / (1 + ((v - c) / 9) ** 2))]; }));

  return (
    <div>
      <Card color={P.main} title="How phonons are measured">
        <Analogy>
          To learn the notes of a bell you can strike it and listen, or you can throw small balls at it and see how much energy each ball gains or loses. Experiments on phonons work the second way. A neutron or a photon is sent into the crystal, and the change in its energy and direction gives the energy and wavevector of the phonon it created or absorbed.
        </Analogy>
        <InfoRow label="Inelastic neutron scattering" value="full dispersion across the Brillouin zone; the method behind most measured dispersion curves" />
        <InfoRow label="Inelastic X-ray scattering" value="full dispersion on small crystals and under pressure" />
        <InfoRow label="Raman spectroscopy" value="optical phonons at the zone centre that change the polarizability" />
        <InfoRow label="Infrared spectroscopy" value="polar TO modes at the zone centre, and the LO–TO splitting from reflectivity" />
        <InfoRow label="Calorimetry" value="heat capacity, an integral over the density of states" />
        <InfoRow label="Laser flash, 3ω and time-domain thermoreflectance" value="thermal diffusivity and conductivity of bulk samples and thin films" />
        <Note>
          Light carries almost no momentum on the scale of the Brillouin zone, so Raman and infrared experiments see only phonons very close to Γ. Neutrons have wavelengths comparable to the lattice spacing and can reach any wavevector. The Characterization chapter describes Raman spectroscopy in more detail.
        </Note>
      </Card>

      <Card color={P.plum} title="Raman scattering counts phonons" formula="I_{anti-Stokes} / I_{Stokes} ≈ exp(−hν / k_B T)">
        <Prose>
          In Stokes scattering the photon creates a phonon and loses energy. This is possible at any temperature. In anti-Stokes scattering the photon absorbs a phonon that is already present, so its strength follows the Bose–Einstein occupation of the mode. The ratio of the two peaks is a thermometer. The figure leaves out a correction of a few tens of percent from the dependence of the scattering strength on the photon frequency.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={24} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Raman spectrum of one phonon mode</text>
          <line x1={pad.l} y1={Y(0)} x2={W - pad.r} y2={Y(0)} stroke={T.ink} strokeWidth={1} />
          {[-800, -400, 0, 400, 800].map(v => (
            <g key={v}>
              <line x1={X(v)} y1={Y(0)} x2={X(v)} y2={Y(0) + 4} stroke={T.ink} strokeWidth={1} />
              <text x={X(v)} y={Y(0) + 18} textAnchor="middle" fontSize={12} fill={T.muted}>{String(v).replace("-", "−")}</text>
            </g>
          ))}
          <text x={pad.l + (W - pad.l - pad.r) / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>Raman shift (cm⁻¹), energy lost by the photon</text>
          <line x1={X(0)} y1={Y(0)} x2={X(0)} y2={pad.t + 8} stroke={T.muted} strokeWidth={3} />
          <text x={X(0)} y={pad.t + 2} textAnchor="middle" fontSize={12} fill={T.muted}>laser line</text>
          <path d={peak(shift, 0.8)} fill="none" stroke={P.op} strokeWidth={2.4} />
          <path d={peak(-shift, 0.8 * ratio)} fill="none" stroke={P.ac} strokeWidth={2.4} />
          <text x={X(shift)} y={Y(0.8) - 10} textAnchor="middle" fontSize={12.5} fill={P.op} fontWeight={500}>Stokes</text>
          <text x={X(-shift)} y={Y(0.8 * ratio) - 10} textAnchor="middle" fontSize={12.5} fill={P.ac} fontWeight={500}>anti-Stokes</text>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Temperature T" value={temp} min={50} max={1200} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
            <SliderRow label="Phonon wavenumber" value={shift} min={100} max={700} step={1} onChange={setShift} color={P.op} unit=" cm⁻¹" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="phonon energy hν" result={`${((shift / THZ_CM) * THZ_MEV).toFixed(1)} meV`} color={P.op} />
            <CalcRow eq="k_B T" result={`${(KB_MEV * temp).toFixed(1)} meV`} color={P.heat} />
            <CalcRow eq="anti-Stokes / Stokes ≈ exp(−hν / k_B T)" result={ratio < 0.001 ? ratio.toExponential(1) : ratio.toFixed(3)} color={P.ac} />
          </div>
        </div>
        <Note>
          The slider starts at 517 cm⁻¹, the zone-centre optical phonon of silicon. At room temperature the anti-Stokes peak is about twelve times weaker than the Stokes peak, the same factor by which this mode is underpopulated.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   Phonon movie
   ════════════════════════════════════════════════════════════════ */
function PhononMovieSection() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Prose>
        The movie replays the chapter in nine short scenes: atoms on springs, the dispersion relation, acoustic and optical modes, the density of states, heat capacity, phonon scattering and thermal conductivity. Press play, or pick a scene from the list under the player.
      </Prose>
      <div style={{ maxWidth: 980, margin: "0 auto", width: "100%", borderRadius: 14, overflow: "hidden", border: `2px solid ${tint(P.ac, "50")}`, boxShadow: `0 4px 24px ${tint(P.ac, "20")}` }}>
        <PhononMovieModule />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   18 — Big questions
   ════════════════════════════════════════════════════════════════ */
const PHONON_FAQ = [
  { q: "PQ1. Is a phonon a real particle?", a: [
    "A phonon is a quasiparticle. It is a quantum of a collective motion of all the atoms, and it cannot exist outside the crystal the way a photon can travel through vacuum.",
    "Inside the crystal it behaves like a particle in every way that matters: it has an energy hν, a crystal momentum ħk, a velocity, a lifetime, and it is created and absorbed one at a time in scattering experiments." ] },
  { q: "PQ2. Why are there exactly three acoustic branches?", a: [
    "A crystal can be shifted as a whole along x, y or z without any cost in energy. These three rigid shifts are vibrations of infinite wavelength and zero frequency.",
    "Each of them is the k = 0 end of one acoustic branch. All other patterns of motion at k = 0 change the distance between atoms inside the cell, cost energy, and belong to optical branches." ] },
  { q: "PQ3. Why does diamond conduct heat better than copper?", a: [
    "Copper carries heat with its conduction electrons. Diamond has no free electrons and carries heat with phonons only.",
    "Carbon is light and the C–C bond is very stiff, so the sound speed is about 18 km/s and the Debye temperature is 1860 K. Room temperature is far below it, few phonons can take part in Umklapp events, and the mean free paths are long." ] },
  { q: "PQ4. Why does the thermal conductivity fall at high temperature?", a: [
    "Above the Debye temperature the heat capacity and the velocities stop changing. The number of phonons keeps growing in proportion to T.",
    "More phonons means more collisions, so the lifetime falls as 1/T and the conductivity with it. At very high temperature four-phonon events make it fall even faster." ] },
  { q: "PQ5. What is the difference between harmonic, quasi-harmonic and anharmonic?", a: [
    "Harmonic: the energy is quadratic in the displacements. Phonons have fixed frequencies and infinite lifetimes. There is no thermal expansion and no thermal resistance.",
    "Quasi-harmonic: the phonons are still harmonic, but the frequencies are recomputed at each volume. This gives thermal expansion and the difference between C_P and C_V.",
    "Anharmonic: third- and higher-order terms are kept. Phonons scatter, have finite lifetimes, and their frequencies shift with temperature even at fixed volume." ] },
  { q: "PQ6. How do phonons limit the mobility of electrons and holes?", a: [
    "A vibration changes the positions of the atoms and with them the potential seen by a carrier. The carrier can absorb or emit a phonon and change its momentum.",
    "In polar semiconductors such as GaAs and CdTe the electric field of the LO phonon is the strongest scatterer near room temperature. Mobility falls as the temperature rises because more phonons are present." ] },
  { q: "PQ7. What do phonons have to do with defects?", a: [
    "A defect changes the masses and the force constants around it. That scatters phonons and lowers the thermal conductivity, and it changes the vibrational entropy, which enters the defect concentration at growth temperature.",
    "Phonons also control how a deep defect captures carriers. The electron gives its energy to the lattice by emitting many phonons at once, and the rate of this multiphonon capture sets the non-radiative lifetime in a solar cell absorber." ] },
  { q: "PQ8. When does the phonon picture stop working?", a: [
    "The picture of phonons as a gas of particles needs a mean free path longer than the wavelength. In glasses and strongly disordered crystals many vibrations do not travel that far.",
    "Heat is then carried by vibrations passing energy to their neighbours, which gives a conductivity close to the minimum thermal conductivity. A unified transport theory covers both the particle-like and this wave-like contribution." ] }
];

function PhononFAQSection() {
  const [open, setOpen] = useState("PQ1");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {PHONON_FAQ.map((item, i) => {
        const id = item.q.split(".")[0];
        const color = [P.main, P.ac, P.heat, P.op, P.plum, P.ok, P.warn, P.stone][i % 8];
        return (
          <Accordion key={id} title={item.q} color={color} isOpen={open === id} onClick={() => setOpen(open === id ? null : id)}>
            {item.a.map((p, k) => <div key={k} style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink, margin: k ? "10px 0 0" : 0 }}>{fx(p)}</div>)}
          </Accordion>
        );
      })}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   Sections and module
   ════════════════════════════════════════════════════════════════ */
const PH_BLOCKS = [
  { id: "vibrations", label: "Lattice Vibrations", color: P.ac },
  { id: "crystals", label: "Phonons in Crystals", color: P.main },
  { id: "thermal", label: "Thermal Properties", color: P.heat },
  { id: "transport", label: "Heat Transport", color: P.warn },
  { id: "practice", label: "Calculation & Experiment", color: P.plum },
  { id: "bigq", label: "Big Questions", color: P.stone }
];

const PH_SECTIONS = [
  { id: "what", block: "vibrations", label: "What Is a Phonon?", Component: WhatIsPhononSection,
    nextReason: "A phonon is a quantum of a vibration wave. The next topic works out the frequency of such a wave for the simplest crystal, a chain of identical atoms." },
  { id: "mono", block: "vibrations", label: "Monatomic Chain", Component: MonatomicChainSection,
    nextReason: "One atom per cell gives one branch that starts at zero frequency. Most crystals have more than one atom in the cell, and a second kind of vibration appears." },
  { id: "diatomic", block: "vibrations", label: "Diatomic Chain", Component: DiatomicChainSection,
    nextReason: "Both chains were drawn only for wavevectors between −π/a and π/a. The next topic shows why that range is enough, and what the slope of the dispersion curve means." },
  { id: "bz", block: "vibrations", label: "Brillouin Zone & Group Velocity", Component: BrillouinSection,
    nextReason: "The chains moved along one line. In a real crystal every atom can move in three directions, which triples the number of branches." },
  { id: "disp3d", block: "crystals", label: "Dispersion in 3D", Component: Dispersion3DSection,
    nextReason: "A dispersion plot shows the frequencies along a few lines. Thermal properties need the number of modes at each frequency over the whole zone, the density of states." },
  { id: "dos", block: "crystals", label: "Phonon Density of States", Component: PhononDOSSection,
    nextReason: "One feature of the GaAs dispersion is still unexplained: its LO and TO branches do not meet at Γ. The cause is the charge on the ions." },
  { id: "loto", block: "crystals", label: "LO–TO Splitting", Component: LOTOSection,
    nextReason: "The frequencies of all modes are now known. How much each mode contributes to the properties of a crystal depends on how many phonons it holds at a given temperature." },
  { id: "bose", block: "thermal", label: "Bose–Einstein Occupation", Component: BoseSection,
    nextReason: "Each mode stores hν for every phonon it holds. Adding up this energy over all modes and taking the derivative with temperature gives the heat capacity." },
  { id: "cv", block: "thermal", label: "Heat Capacity", Component: HeatCapacitySection,
    nextReason: "The heat capacity comes from the internal energy of the phonons. Their entropy gives the free energy, which decides phase stability at high temperature and leads to thermal expansion." },
  { id: "free", block: "thermal", label: "Free Energy & Thermal Expansion", Component: FreeEnergySection,
    nextReason: "Thermal expansion needed the bond energy to be anharmonic. The same anharmonic terms let phonons collide with each other, which is the start of heat transport." },
  { id: "scatter", block: "transport", label: "Phonon–Phonon Scattering", Component: ScatteringSection,
    nextReason: "Umklapp events are one of several ways a phonon can be scattered. The next topic adds the others and turns scattering rates into lifetimes and mean free paths." },
  { id: "life", block: "transport", label: "Lifetime & Mean Free Path", Component: LifetimeSection,
    nextReason: "With the heat capacity, the group velocity and the mean free path of the phonons in hand, the thermal conductivity can be put together." },
  { id: "kappa", block: "transport", label: "Thermal Conductivity", Component: ConductivitySection,
    nextReason: "The model explains how the conductivity of one crystal changes with temperature. The next topic compares different materials and asks what makes the conductivity high or low." },
  { id: "kmat", block: "transport", label: "High & Low κ Materials", Component: KappaMaterialsSection,
    nextReason: "Every quantity in this chapter so far came from spring constants. The next topic shows how the real force constants of a material are obtained from DFT." },
  { id: "dft", block: "practice", label: "Phonons from DFT", Component: PhononsFromDFTSection,
    nextReason: "A phonon calculation sometimes returns frequencies that are imaginary. The next topic explains what they mean and how to tell a real instability from numerical noise." },
  { id: "imag", block: "practice", label: "Imaginary Modes", Component: ImaginaryModesSection,
    nextReason: "Calculated frequencies have to be checked against experiment. The next topic lists the measurements that give phonon frequencies and thermal conductivities." },
  { id: "measure", block: "practice", label: "Measuring Phonons", Component: MeasuringSection,
    nextReason: "The movie that follows replays the main ideas of the chapter in nine short scenes." },
  { id: "movie", block: "practice", label: "Phonon Movie", Component: PhononMovieSection,
    nextReason: "The last topic collects questions that come up often about phonons and answers them briefly." },
  { id: "faq", block: "bigq", label: "Big Questions", Component: PhononFAQSection }
];

export default function PhononsModule({ references = [] }) {
  const [active, setActive] = useState(PH_SECTIONS[0].id);
  const sec = PH_SECTIONS.find(s => s.id === active) || PH_SECTIONS[0];
  const { Component } = sec;

  return (
    <ChapterShell blocks={PH_BLOCKS} sections={PH_SECTIONS} active={active} onSelect={setActive} references={references}>
      <Component />
    </ChapterShell>
  );
}
