import { useState, useEffect } from "react";
import { tint } from "./blogPalette.js";
import fx from "./fx.jsx";

// Shared pieces of the Phonons and Catalysis chapters: palette, unit helpers, cards, sliders and plot frames.

export const T = {
  bg: "var(--paper)", panel: "var(--panel)", surface: "var(--sunk)", border: "var(--line)",
  ink: "var(--ink)", muted: "var(--muted)", dim: "var(--line)"
};

// One colour per idea, kept the same in every figure of the chapter.
export const P = {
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
export const THZ_MEV = 4.13567;     // h × 1 THz
export const THZ_CM = 33.3564;      // 1 THz in cm⁻¹
export const KB_MEV = 0.0861733;    // k_B in meV/K
export const AMU = 1.66054e-27;     // kg
// sqrt(K/m)/2π in THz for a spring constant in N/m and a mass in amu
export const rootKm = (K, m) => Math.sqrt(K / (m * AMU)) / (2 * Math.PI) / 1e12;
// Bose-Einstein occupation of a mode at ν (THz) and T (K)
export const bose = (nu, temp) => {
  const x = (THZ_MEV * nu) / (KB_MEV * Math.max(temp, 1e-6));
  return x > 500 ? 0 : 1 / Math.expm1(x);
};

// Tick values on round steps (1, 2, 2.5 or 5 × 10^k) inside an axis range.
export function niceTicks(lo, hi, n = 4) {
  const p = Math.pow(10, Math.floor(Math.log10((hi - lo) / n)));
  const f = [1, 2, 2.5, 5, 10].find(m => (hi - lo) / (m * p) <= n + 0.5);
  const step = f * p, out = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { out, dec: Math.max(0, -Math.floor(Math.log10(step) + 1e-9) + (f === 2.5 ? 1 : 0)) };
}
export const niceMax = v => {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(m => m * p >= v) * p;
};

// "E_F", "c_eq", "T^3" inside <text>: real sub- and superscripts.
export function sv(s) {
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

export function useFrame(ms = 50) {
  const [frame, setFrame] = useState(0);
  useEffect(() => { const id = setInterval(() => setFrame(f => f + 1), ms); return () => clearInterval(id); }, [ms]);
  return frame;
}

/* ─── Shared pieces ─── */
export function Card({ title, color, formula, children }) {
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

export function Analogy({ children }) {
  return (
    <div style={{ background: "var(--paper-2)", border: "1px solid var(--rule)", borderRadius: 10, padding: "14px 16px", marginBottom: 14 }}>
      <div style={{ fontSize: 14.5, fontWeight: 500, color: P.op, marginBottom: 6 }}>Simple Analogy</div>
      <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink }}>{children}</div>
    </div>
  );
}

export function Prose({ children }) {
  return <div style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink, margin: "0 0 12px" }}>{children}</div>;
}

export function Note({ title = "Key insight.", children }) {
  return (
    <div style={{ marginTop: 12, fontSize: 14.5, color: T.muted, lineHeight: 1.8, background: T.surface, padding: "12px 14px", borderRadius: 8, border: `1px solid ${T.border}` }}>
      <strong style={{ color: T.ink }}>{title}</strong> {children}
    </div>
  );
}

export function SliderRow({ label, value, min, max, step, onChange, color, unit, format }) {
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

export function CalcRow({ eq, result, color }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "6px 0", borderBottom: `1px solid ${T.border}`, fontSize: 14, textAlign: "left" }}>
      <span style={{ color: T.ink, fontFamily: "monospace" }}>{fx(eq)}</span>
      <span style={{ color: color || P.main, fontWeight: 500, fontFamily: "monospace", whiteSpace: "nowrap" }}>{fx(result)}</span>
    </div>
  );
}

export function ResultBox({ label, value, color, sub }) {
  return (
    <div style={{ background: tint(color || P.main, "0a"), border: `1px solid ${tint(color || P.main, "22")}`, borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
      <div style={{ fontSize: 13.5, color: T.muted, marginBottom: 3, textAlign: "center" }}>{fx(label)}</div>
      <div style={{ fontSize: 18, fontWeight: 500, color: color || P.main, fontFamily: "monospace", textAlign: "center" }}>{value}</div>
      {sub && <div style={{ fontSize: 13.5, color: T.muted, marginTop: 3, textAlign: "center" }}>{fx(sub)}</div>}
    </div>
  );
}

export function InfoRow({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 16, fontSize: 14, padding: "7px 0", borderBottom: `1px solid ${tint(T.border, "66")}`, textAlign: "left" }}>
      <span style={{ color: T.muted, flex: "0 0 34%" }}>{fx(label)}</span>
      <span style={{ color: T.ink, fontWeight: 500, flex: 1, textAlign: "right" }}>{fx(value)}</span>
    </div>
  );
}

export function Chips({ options, value, onChange, color }) {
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

export function Accordion({ title, color, isOpen, onClick, children }) {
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

export const figStyle = (W, extra) => ({ display: "block", width: "100%", maxWidth: Math.round(W * 1.3), margin: "0 auto 10px", background: T.surface, borderRadius: 8, border: `1px solid ${T.border}`, ...extra });
export const mono = { fontFamily: "monospace", fontSize: 14.5, lineHeight: 1.9, textAlign: "left", background: T.surface, borderRadius: 10, padding: "14px 18px", border: `1px solid ${tint(T.border, "66")}`, marginBottom: 12, overflowX: "auto", color: T.ink };
export const two = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14, marginTop: 12 };
export const boxes = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginTop: 12 };

/* Plot frame shared by the x-y figures: axes, round ticks, centred axis titles. */
export function Axes({ W, H, pad, x0, x1, y0, y1, xLabel, yLabel, xTicks, xFmt, yTicksN = 4, children }) {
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
export const minus = s => String(s).replace("-", "−");
export const path = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");


export function Arrow({ x1, y1, x2, y2, color, width = 2.2, dash }) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const bx = x2 - ux * 9, by = y2 - uy * 9;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dash} />
      <path d={`M ${x2} ${y2} L ${bx - uy * 4.5} ${by + ux * 4.5} L ${bx + uy * 4.5} ${by - ux * 4.5} Z`} fill={color} />
    </g>
  );
}


export function LogAxes({ W, H, pad, x0, x1, y0, y1, xLabel, yLabel, children }) {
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
