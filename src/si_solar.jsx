import { useState, useMemo } from "react";
import { tint } from "./blogPalette.js";
import ChapterShell from "./chapter_shell.jsx";
import fx from "./fx.jsx";
import SiMovieModule from "./si_movie.jsx";
import {
  T, P, niceTicks, sv, useFrame, Card, Analogy, Prose, Note, SliderRow, CalcRow, ResultBox, InfoRow, Chips, Accordion,
  figStyle, two, boxes, Axes, minus, path, Arrow
} from "./chapter_kit.jsx";

import {
  SI_WL, SI_ALPHA, SI_N, AM15_J, Q, KB_EV, VT, VT25, EPS0, EPS_SI, NI, NC, NV, EG, VTH_N, VTH_P, D_N, HC,
  alphaAt, J_ALL, jAbs, reflect, weightedR, tauRad, tauAug, tauSRH, tauSurf, steady, cellCurve, sqAt, junction
} from "./si_model.js";

/* ─── Formatting and plot helpers ─── */
const sci = (v, d = 1) => {
  if (!Number.isFinite(v) || v === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(v)) + 1e-9);
  if (e >= -2 && e <= 3) return String(Number(v.toPrecision(d + 2)));
  const m = v / 10 ** e;
  return <>{m.toFixed(d) === (1).toFixed(d) && d === 0 ? "" : `${m.toFixed(d)} × `}10<sup>{minus(e)}</sup></>;
};
const pow10 = e => <>10<sup>{minus(e.toFixed(Number.isInteger(e) ? 0 : 1))}</sup></>;
const len = cm => {     // a length given in cm, in everyday units
  const m = cm / 100;
  if (m < 1e-6) return `${Number((m * 1e9).toPrecision(2))} nm`;
  if (m < 1e-3) return `${Number((m * 1e6).toPrecision(2))} μm`;
  if (m < 1) return `${Number((m * 1e3).toPrecision(2))} mm`;
  if (m < 1000) return `${Number(m.toPrecision(2))} m`;
  return `${Number((m / 1000).toPrecision(2))} km`;
};
const time = s => {
  if (s < 1e-6) return `${Number((s * 1e9).toPrecision(2))} ns`;
  if (s < 1e-3) return `${Number((s * 1e6).toPrecision(2))} μs`;
  if (s < 1) return `${Number((s * 1e3).toPrecision(2))} ms`;
  return `${Number(s.toPrecision(2))} s`;
};
const lg = Math.log10;

// Axes with either axis linear or logarithmic. On a log axis the limits are powers of ten (exponents).
function MAxes({ W, H, pad, x0, x1, y0, y1, xlog, ylog, xLabel, yLabel, xEvery = 1, yEvery = 1, xTicks, yTicksN = 4, children }) {
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  const tx = v => (xlog ? lg(Math.max(v, 1e-300)) : v), ty = v => (ylog ? lg(Math.max(v, 1e-300)) : v);
  const X = v => pad.l + ((tx(v) - x0) / (x1 - x0)) * pw;
  const Y = v => pad.t + ph - ((ty(v) - y0) / (y1 - y0)) * ph;
  const lab = e => (e === 0 ? "1" : e === 1 ? "10" : <>10<tspan baselineShift="super" fontSize="0.72em">{minus(String(e))}</tspan></>);
  const decs = (a, b, every) => {
    const out = [];
    for (let e = Math.ceil(a); e <= Math.floor(b); e++) if (e % every === 0) out.push(e);
    return out;
  };
  const xt = xTicks || (xlog ? decs(x0, x1, xEvery).map(e => ({ v: 10 ** e, label: lab(e) }))
    : (() => { const t = niceTicks(x0, x1, 5); return t.out.map(v => ({ v, label: minus(v.toFixed(t.dec)) })); })());
  const yt = ylog ? decs(y0, y1, yEvery).map(e => ({ v: 10 ** e, label: lab(e) }))
    : (() => { const t = niceTicks(y0, y1, yTicksN); return t.out.map(v => ({ v, label: minus(v.toFixed(t.dec)) })); })();
  return (
    <>
      <line x1={pad.l} y1={pad.t} x2={pad.l} y2={pad.t + ph} stroke={T.ink} strokeWidth={1} />
      <line x1={pad.l} y1={pad.t + ph} x2={pad.l + pw} y2={pad.t + ph} stroke={T.ink} strokeWidth={1} />
      {xt.map((t, i) => (
        <g key={`x${i}`}>
          <line x1={X(t.v)} y1={pad.t + ph} x2={X(t.v)} y2={pad.t + ph + 4} stroke={T.ink} strokeWidth={1} />
          <text x={X(t.v)} y={pad.t + ph + 19} textAnchor="middle" fontSize={12} fill={T.muted}>{t.label}</text>
        </g>
      ))}
      {yt.map((t, i) => (
        <g key={`y${i}`}>
          <line x1={pad.l - 4} y1={Y(t.v)} x2={pad.l} y2={Y(t.v)} stroke={T.ink} strokeWidth={1} />
          {ylog && <line x1={pad.l} y1={Y(t.v)} x2={pad.l + pw} y2={Y(t.v)} stroke={T.muted} strokeWidth={0.5} strokeDasharray="2 5" />}
          <text x={pad.l - 7} y={Y(t.v) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{t.label}</text>
        </g>
      ))}
      {xLabel && <text x={pad.l + pw / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>{sv(xLabel)}</text>}
      {yLabel && <text x={15} y={pad.t + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 15, ${pad.t + ph / 2})`}>{sv(yLabel)}</text>}
      {children({ X, Y, pw, ph })}
    </>
  );
}

// One row of legend entries, centred over the plot
function Legend({ items, x, y, W }) {
  const widths = items.map(it => 34 + it.label.length * 6.6);
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 14;
  let cx = x != null ? x : (W - total) / 2;
  return (
    <g>
      {items.map((it, i) => {
        const x0 = cx; cx += widths[i] + 14;
        return (
          <g key={i}>
            <line x1={x0} y1={y} x2={x0 + 24} y2={y} stroke={it.color} strokeWidth={it.width || 2.4} strokeDasharray={it.dash} />
            <text x={x0 + 30} y={y + 4} fontSize={12.5} fill={T.ink}>{sv(it.label)}</text>
          </g>
        );
      })}
    </g>
  );
}

// Visible colour of a wavelength (nm), for the strip under the spectra
function wlColor(wl) {
  if (wl < 380 || wl > 750) return null;
  const stops = [[380, 120, 60, 160], [440, 70, 80, 220], [490, 40, 170, 200], [530, 80, 180, 80], [580, 230, 210, 50], [620, 240, 130, 40], [700, 200, 40, 40], [750, 150, 30, 30]];
  let i = 0; while (i < stops.length - 2 && wl > stops[i + 1][0]) i++;
  const [a, r1, g1, b1] = stops[i], [b, r2, g2, b2] = stops[i + 1], f = (wl - a) / (b - a);
  return `rgb(${Math.round(r1 + f * (r2 - r1))},${Math.round(g1 + f * (g2 - g1))},${Math.round(b1 + f * (b2 - b1))})`;
}

// Charge carriers: an electron (filled) or a hole (open), drawn the same way in every figure
const Carrier = ({ x, y, kind, r = 7 }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={kind === "e" ? P.ac : T.panel} stroke={kind === "e" ? P.ac : P.warn} strokeWidth={2} />
    <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill={kind === "e" ? T.panel : P.warn} fontWeight={600}>{kind === "e" ? "−" : "+"}</text>
  </g>
);

/* ════════════════════════════════════════════════════════════════
   1 — Why silicon?
   ════════════════════════════════════════════════════════════════ */
const CELL_LAYERS = [
  { id: "finger", label: "Silver finger", color: P.stone,
    text: "Thin silver lines printed on the front collect the electrons. They are typically 100 to 200 μm wide and about 3 mm apart, so they shade only a small part of the cell." },
  { id: "arc", label: "SiNₓ on textured front", color: P.ac,
    text: "The front is etched into small pyramids and covered with silicon nitride about 75 nm thick. Together they cut the reflection of bare silicon, which is over 30%, to a small fraction of that, and give the cell its dark blue colour. The hydrogen in the nitride also passivates the surface." },
  { id: "emitter", label: "n⁺ emitter", color: P.ok,
    text: "A thin layer, well under a micrometre, heavily doped with phosphorus. It forms the p–n junction with the base and carries the electrons sideways to the fingers." },
  { id: "base", label: "p-type base", color: P.warn,
    text: "The wafer itself, boron-doped crystalline silicon, in production as thin as 150 μm. Almost all of the light is absorbed here, and the electrons it frees must diffuse to the junction before they recombine." },
  { id: "rear", label: "Rear passivation", color: P.plum,
    text: "A stack of aluminium oxide and silicon nitride covers the back. It removes most of the surface recombination and reflects light back into the wafer. Small openings let the aluminium reach the silicon." },
  { id: "al", label: "Aluminium rear contact", color: P.heat,
    text: "Aluminium printed over the whole back. Where it touches the silicon through the openings it alloys during firing and forms a heavily doped p⁺ region that collects the holes." }
];

function CellCrossSection({ active, onPick, frame = 0 }) {
  const W = 560, H = 330, x0 = 40, x1 = 360;
  const yTop = 92, yArc = 100, yEm = 112, yBase0 = 122, yBase1 = 238, yRear = 250, yAl = 266;
  const teeth = 8, tw = (x1 - x0) / teeth;
  const zig = (y, amp) => Array.from({ length: teeth * 2 + 1 }, (_, i) => [x0 + (i * tw) / 2, y + (i % 2 ? -amp : 0)]);
  const on = id => active === id;
  const op = id => (active && !on(id) ? 0.45 : 1);
  const t = (frame % 120) / 120;
  const gx = 200, gy = 190;
  const layerY = { finger: 72, arc: 98, emitter: 116, base: 180, rear: 244, al: 270 };
  const pick = id => () => onPick(on(id) ? null : id);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      {/* sunlight */}
      {[90, 170, 250, 330].map((x, i) => (
        <g key={i} opacity={0.9}>
          <path d={`M ${x - 14} 12 q 4 6 0 12 q -4 6 0 12 q 4 6 0 12 q -4 6 0 12`} fill="none" stroke={P.heat} strokeWidth={2} transform={`rotate(-12, ${x - 14}, 30)`} />
        </g>
      ))}
      <text x={200} y={20} textAnchor="middle" fontSize={12.5} fill={P.heat}>sunlight</text>
      {/* base */}
      <g onClick={pick("base")} style={{ cursor: "pointer" }} opacity={op("base")}>
        <rect x={x0} y={yBase0} width={x1 - x0} height={yBase1 - yBase0} fill={tint(P.warn, on("base") ? "30" : "18")} stroke={on("base") ? P.warn : "none"} strokeWidth={2} />
      </g>
      {/* emitter, following the texture */}
      <g onClick={pick("emitter")} style={{ cursor: "pointer" }} opacity={op("emitter")}>
        <path d={`${path(zig(yEm, 14))} L ${x1} ${yBase0} L ${x0} ${yBase0} Z`} fill={tint(P.ok, on("emitter") ? "55" : "35")} stroke={on("emitter") ? P.ok : "none"} strokeWidth={2} />
      </g>
      {/* SiNx on the pyramids */}
      <g onClick={pick("arc")} style={{ cursor: "pointer" }} opacity={op("arc")}>
        <path d={`${path(zig(yArc, 14))} ${zig(yEm, 14).reverse().map(([x, y]) => `L${x},${y}`).join(" ")} Z`} fill={tint(P.ac, on("arc") ? "90" : "70")} stroke={on("arc") ? P.ac : "none"} strokeWidth={2} />
      </g>
      {/* fingers */}
      <g onClick={pick("finger")} style={{ cursor: "pointer" }} opacity={op("finger")}>
        {[x0 + tw * 1.5, x0 + tw * 5.5].map((x, i) => (
          <path key={i} d={`M ${x - 12} ${yArc - 14} Q ${x - 12} ${yTop - 34} ${x} ${yTop - 36} Q ${x + 12} ${yTop - 34} ${x + 12} ${yArc - 14} Z`} fill={tint(P.stone, "aa")} stroke={on("finger") ? T.ink : P.stone} strokeWidth={on("finger") ? 2 : 1} />
        ))}
      </g>
      {/* rear passivation with openings */}
      <g onClick={pick("rear")} style={{ cursor: "pointer" }} opacity={op("rear")}>
        {[[x0, 95], [x0 + 110, 205], [x0 + 220, x1]].map(([a, b], i) => (
          <rect key={i} x={a} y={yBase1} width={b - a} height={yRear - yBase1} fill={tint(P.plum, on("rear") ? "90" : "60")} stroke={on("rear") ? P.plum : "none"} strokeWidth={2} />
        ))}
      </g>
      {/* aluminium and local p+ under the openings */}
      <g onClick={pick("al")} style={{ cursor: "pointer" }} opacity={op("al")}>
        <rect x={x0} y={yRear} width={x1 - x0} height={yAl - yRear + 10} fill={tint(P.heat, on("al") ? "70" : "45")} stroke={on("al") ? P.heat : "none"} strokeWidth={2} />
        {[[x0 + 95, x0 + 110], [x0 + 205, x0 + 220]].map(([a, b], i) => (
          <g key={i}>
            <rect x={a} y={yBase1} width={b - a} height={yRear - yBase1} fill={tint(P.heat, "60")} />
            <ellipse cx={(a + b) / 2} cy={yBase1} rx={18} ry={7} fill={tint(P.heat, "40")} />
          </g>
        ))}
      </g>
      {/* an electron–hole pair made by the light, moving apart */}
      <g pointerEvents="none">
        <circle cx={gx} cy={gy} r={3} fill={P.heat} />
        <Carrier x={gx - 9 - 30 * t} y={gy - 70 * t} kind="e" />
        <Carrier x={gx + 9 + 20 * t} y={gy + 40 * t} kind="h" />
      </g>
      {/* labels */}
      {CELL_LAYERS.map(l => (
        <g key={l.id} onClick={pick(l.id)} style={{ cursor: "pointer" }}>
          <line x1={l.id === "finger" ? x0 + tw * 5.5 + 14 : x1 + 2} y1={layerY[l.id]} x2={384} y2={layerY[l.id]} stroke={l.color} strokeWidth={1} strokeDasharray="2 3" />
          <text x={390} y={layerY[l.id] + 4} fontSize={12.5} fill={on(l.id) ? l.color : T.ink} fontWeight={on(l.id) ? 600 : 400}>{l.label}</text>
        </g>
      ))}
      <text x={200} y={318} textAnchor="middle" fontSize={12} fill={T.muted}>not to scale: the base is hundreds of times thicker than the emitter</text>
    </svg>
  );
}

function WhySiliconSection() {
  const [layer, setLayer] = useState("base");
  const frame = useFrame(40);
  const L = CELL_LAYERS.find(l => l.id === layer);
  return (
    <div>
      <Card color={P.main} title="A thin slice of silicon that turns light into current" formula="P = J × V">
        <Analogy>
          Picture a crowded hall with two exits. One door lets out only people in red shirts, the other only people in blue. Light hands out shirts in pairs, one red and one blue. If each person reaches the right door before giving the shirt back, a steady stream leaves through each door. A solar cell is that hall: light makes pairs of electrons and holes, and the cell is built so that electrons leave through one contact and holes through the other.
        </Analogy>
        <Prose>
          The figure shows the cross-section of a passivated emitter and rear cell (PERC), a common industrial design. Light enters through the textured front, most of it is absorbed in the p-type wafer, and each absorbed photon frees an electron and leaves a hole behind. The p–n junction near the front sorts them: electrons cross to the n⁺ emitter and flow to the silver fingers, holes go to the aluminium at the back. Click a layer, or its name, to see what it does.
        </Prose>
        <CellCrossSection active={layer} onPick={setLayer} frame={frame} />
        <Chips options={CELL_LAYERS.map(l => ({ id: l.id, label: l.label }))} value={layer} onChange={setLayer} color={L ? L.color : P.main} />
        {L && <Note title={`${L.label}.`}>{L.text}</Note>}
      </Card>

      <Card color={P.ac} title="Silicon in numbers">
        <InfoRow label="First practical cell" value="1954, about 6% (Chapin, Fuller & Pearson)" />
        <InfoRow label="Share of the market" value="more than 90% of solar cells are crystalline silicon (Andreani et al. 2019)" />
        <InfoRow label="Raw material" value="silica, SiO₂, the most abundant mineral in the Earth's crust" />
        <InfoRow label="Band gap" value="1.12 eV at 300 K, close to the 1.34 eV best gap for a single junction" />
        <InfoRow label="Best laboratory cells" value="26.81% for a heterojunction cell of 274 cm² (Lin et al. 2023)" />
        <InfoRow label="Limit for silicon" value="29.4% (Niewelt et al. 2022), set mainly by Auger recombination" />
        <Note>
          Silicon is not the best absorber of light. Its band gap is indirect, so it needs a wafer tens of times thicker than a direct-gap absorber such as CdTe. It wins because it is abundant, stable for decades, and backed by the processing knowledge of the electronics industry. The rest of the chapter follows a photon through the cell: how it is absorbed, how the junction separates the charges, what makes them recombine, and how a cell is built and how it ages.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   2 — Crystal and band gap
   ════════════════════════════════════════════════════════════════ */
function BondLattice({ broken, frame }) {
  const W = 560, H = 330, nx = 5, ny = 3, sx = 96, sy = 86, ox = 88, oy = 96;
  const at = (i, j) => [ox + i * sx, oy + j * sy];
  const bonds = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (i < nx - 1) bonds.push([i, j, i + 1, j]);
    if (j < ny - 1) bonds.push([i, j, i, j + 1]);
  }
  const bi = bonds.findIndex(b => b[0] === 2 && b[1] === 1 && b[2] === 3);
  const t = ((frame % 160) / 160);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      {bonds.map((b, k) => {
        const [x1, y1] = at(b[0], b[1]), [x2, y2] = at(b[2], b[3]);
        const horiz = y1 === y2, off = 5;
        const dots = [0.4, 0.6].map(f => [x1 + f * (x2 - x1), y1 + f * (y2 - y1)]);
        const isBroken = broken && k === bi;
        return (
          <g key={k}>
            <line x1={x1 + (horiz ? 0 : -off)} y1={y1 + (horiz ? -off : 0)} x2={x2 + (horiz ? 0 : -off)} y2={y2 + (horiz ? -off : 0)} stroke={T.muted} strokeWidth={1.4} />
            <line x1={x1 + (horiz ? 0 : off)} y1={y1 + (horiz ? off : 0)} x2={x2 + (horiz ? 0 : off)} y2={y2 + (horiz ? off : 0)} stroke={T.muted} strokeWidth={1.4} />
            {dots.map(([x, y], d) => (isBroken && d === 1 ? null : <circle key={d} cx={x} cy={y} r={3.6} fill={P.ac} />))}
          </g>
        );
      })}
      {Array.from({ length: nx * ny }, (_, k) => {
        const [x, y] = at(k % nx, Math.floor(k / nx));
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={19} fill={T.panel} stroke={P.stone} strokeWidth={2} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fill={T.ink}>Si</text>
          </g>
        );
      })}
      {broken && (() => {
        const [x1, y1] = at(2, 1), [x2] = at(3, 1);
        const hx = x1 + 0.6 * (x2 - x1);
        const ex = hx - 8, ey = y1 - 26 - 34 * t;
        return (
          <g>
            <circle cx={hx} cy={y1} r={8} fill="none" stroke={P.warn} strokeWidth={2} strokeDasharray="3 2" />
            <text x={hx} y={y1 + 30} textAnchor="middle" fontSize={12.5} fill={P.warn}>hole</text>
            <line x1={hx + 34} y1={46} x2={ex + 5} y2={ey - 6} stroke={P.ac} strokeWidth={1} strokeDasharray="2 3" />
            <Carrier x={ex} y={ey} kind="e" />
            <text x={hx + 36} y={42} fontSize={12.5} fill={P.ac}>free electron</text>
            <path d={`M ${hx - 52} 20 q 5 7 0 14 q -5 7 0 14 q 5 7 0 14`} fill="none" stroke={P.heat} strokeWidth={2} transform={`rotate(-35, ${hx - 52}, 20)`} />
            <text x={hx - 60} y={30} textAnchor="end" fontSize={12.5} fill={P.heat}>photon</text>
          </g>
        );
      })()}
      <text x={W / 2} y={H - 10} textAnchor="middle" fontSize={12} fill={T.muted}>every atom has four bonds, and each bond holds two shared electrons (dots)</text>
    </svg>
  );
}

function EKDiagram() {
  const W = 560, H = 320, pad = { l: 70, r: 40, t: 34, b: 40 };
  const kx0 = pad.l, kx1 = W - pad.r, ky = v => pad.t + (1 - (v + 1.2) / 5.2) * (H - pad.t - pad.b);
  const K = f => kx0 + 36 + f * (kx1 - kx0 - 36);   // f from 0 (Γ) to 1 (X)
  const vb = Array.from({ length: 45 }, (_, i) => { const f = -0.08 + 1.08 * i / 44; return [K(f), ky(-1.1 * f * f)]; });
  const cbX = Array.from({ length: 41 }, (_, i) => { const f = 0.58 + 0.42 * i / 40; return [K(f), ky(1.12 + 2.6 * (f - 0.85) ** 2)]; });
  const cbG = Array.from({ length: 31 }, (_, i) => { const f = -0.08 + 0.38 * i / 30; return [K(f), ky(3.4 + 4 * f * f)]; });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      <line x1={kx0} y1={pad.t} x2={kx0} y2={H - pad.b} stroke={T.ink} strokeWidth={1} />
      <line x1={kx0} y1={H - pad.b} x2={kx1} y2={H - pad.b} stroke={T.ink} strokeWidth={1} />
      <text x={K(0)} y={H - pad.b + 18} textAnchor="middle" fontSize={12.5} fill={T.muted}>Γ</text>
      <text x={K(0.85)} y={H - pad.b + 18} textAnchor="middle" fontSize={12.5} fill={T.muted}>near X</text>
      <text x={(kx0 + kx1) / 2} y={H - 6} textAnchor="middle" fontSize={12.5} fill={T.muted}>crystal momentum k</text>
      <text x={18} y={(pad.t + H - pad.b) / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 18, ${(pad.t + H - pad.b) / 2})`}>electron energy (eV)</text>
      {[0, 1.12, 3.4].map(v => (
        <g key={v}>
          <line x1={kx0 - 4} y1={ky(v)} x2={kx0} y2={ky(v)} stroke={T.ink} />
          <text x={kx0 - 7} y={ky(v) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{v.toFixed(v ? 2 : 0)}</text>
        </g>
      ))}
      <line x1={kx0} y1={ky(1.12)} x2={K(0.85)} y2={ky(1.12)} stroke={T.muted} strokeDasharray="3 3" strokeWidth={0.8} />
      <path d={path(vb)} fill="none" stroke={P.warn} strokeWidth={2.6} />
      <path d={path(cbX)} fill="none" stroke={P.ac} strokeWidth={2.6} />
      <path d={path(cbG)} fill="none" stroke={P.ac} strokeWidth={2.6} />
      <text x={K(0.62)} y={ky(-0.42) + 22} textAnchor="middle" fontSize={12.5} fill={P.warn}>valence band</text>
      <text x={K(0.85)} y={ky(1.12) + 22} textAnchor="middle" fontSize={12.5} fill={P.ac}>conduction band minimum</text>
      {/* direct transition at Γ */}
      <Arrow x1={K(0) - 7} y1={ky(0)} x2={K(0) - 7} y2={ky(3.4) + 2} color={P.plum} width={2} />
      <text x={K(0) + 14} y={ky(2.5)} fontSize={12.5} fill={P.plum}>direct jump at Γ: 3.4 eV, photon alone</text>
      {/* indirect: photon up, then phonon across */}
      <Arrow x1={K(0) + 7} y1={ky(0)} x2={K(0) + 7} y2={ky(1.12) + 6} color={P.heat} width={2} dash="5 3" />
      <text x={K(0) + 14} y={ky(0.5)} fontSize={12.5} fill={P.heat}>photon</text>
      <Arrow x1={K(0) + 10} y1={ky(1.12)} x2={K(0.85) - 6} y2={ky(1.12)} color={P.ok} width={2.2} />
      <text x={K(0.3)} y={ky(1.12) - 10} textAnchor="middle" fontSize={12.5} fill={P.ok}>a phonon supplies the momentum</text>
      <circle cx={K(0)} cy={ky(0)} r={4.5} fill={P.warn} />
      <circle cx={K(0.85)} cy={ky(1.12)} r={4.5} fill={P.ac} />
    </svg>
  );
}

function CrystalBandSection() {
  const [broken, setBroken] = useState(true);
  const [temp, setTemp] = useState(300);
  const frame = useFrame(40);
  const egT = 1.17 - (4.73e-4 * temp * temp) / (temp + 636);
  const niT = tk => {
    const e = 1.17 - (4.73e-4 * tk * tk) / (tk + 636);
    return Math.sqrt(6.2e15 * 3.5e15) * tk ** 1.5 * Math.exp(-e / (2 * KB_EV * tk));
  };
  const W = 560, H = 320, pad = { l: 66, r: 30, t: 30, b: 46 };
  const curve = Array.from({ length: 81 }, (_, i) => 200 + 5 * i);
  return (
    <div>
      <Card color={P.main} title="Every atom has four neighbours" formula="a = 5.431 Å,  bond = (√3/4) a = 2.35 Å">
        <Analogy>
          Think of a dance floor where every dancer holds hands with exactly four others. Nobody has a free hand, so nobody can wander off. To let one dancer move, someone has to put in enough energy to break a hold. Then two things can move: the dancer who let go, and the empty hand left behind, which the neighbours can pass along.
        </Analogy>
        <Prose>
          Silicon crystallises in the diamond structure. Each atom shares one electron with each of its four neighbours, so all four outer electrons are tied up in bonds and pure silicon conducts poorly. A photon with enough energy breaks a bond. The electron becomes free to move through the crystal, and the missing electron, the hole, also moves as neighbouring electrons hop into it. A hole behaves like a positive charge.
        </Prose>
        <BondLattice broken={broken} frame={frame} />
        <Chips options={[{ id: "intact", label: "all bonds intact" }, { id: "broken", label: "one bond broken by light" }]} value={broken ? "broken" : "intact"} onChange={id => setBroken(id === "broken")} color={P.ac} />
        <div style={boxes}>
          <ResultBox label="Atoms per cm³" value={<>5 × 10<sup>22</sup></>} color={P.stone} sub="8 per cubic cell" />
          <ResultBox label="Density" value="2.329 g/cm³" color={P.stone} />
          <ResultBox label="Dielectric constant" value="11.7" color={P.ac} />
          <ResultBox label="Electron affinity" value="4.05 eV" color={P.ac} />
        </div>
      </Card>

      <Card color={P.ac} title="An indirect band gap" formula="E_photon + E_phonon ≥ E_g">
        <Prose>
          Freeing an electron costs at least the band gap, 1.12 eV. In silicon the lowest state of the conduction band does not sit at the same crystal momentum as the top of the valence band. A photon carries almost no momentum, so it can lift an electron straight up but not sideways. The jump straight up at Γ costs 3.4 eV. The cheaper jump to the conduction band minimum needs a lattice vibration, a phonon, to supply the missing momentum at the same moment.
        </Prose>
        <EKDiagram />
        <Note title="Why this matters for a solar cell.">
          A process that needs a photon and a phonon together is much less likely than one that needs a photon alone. Near the band edge silicon absorbs light weakly, which is why a silicon cell is about 150 μm thick while a direct-gap CdTe cell needs only a few micrometres. The same rule makes radiative recombination slow in silicon, so electrons and holes live long enough to be collected.
        </Note>
      </Card>

      <Card color={P.heat} title="The gap and the intrinsic carrier density change with temperature" formula="n_i = √(N_c N_v) exp(−E_g / 2k_B T)">
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <MAxes W={W} H={H} pad={pad} x0={200} x1={600} y0={4} y1={16} ylog yEvery={2} xLabel="temperature (K)" yLabel="n_i (cm^-3)">
            {({ X, Y }) => (
              <>
                <path d={path(curve.map(tk => [X(tk), Y(niT(tk))]))} fill="none" stroke={P.heat} strokeWidth={2.6} />
                <line x1={X(300)} y1={Y(1e4)} x2={X(300)} y2={Y(1e16)} stroke={T.muted} strokeDasharray="3 4" strokeWidth={0.8} />
                <text x={X(300) + 6} y={Y(10 ** 15.4)} fontSize={12} fill={T.muted}>room temperature</text>
                <circle cx={X(temp)} cy={Y(niT(temp))} r={6} fill={P.heat} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Temperature" value={temp} min={200} max={600} step={5} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
            <Prose>
              The band gap shrinks slightly as the crystal warms (the Varshni formula below, with the constants of the Ioffe database). The number of thermally broken bonds, n<sub>i</sub>, rises much faster because it depends on the gap through an exponential.
            </Prose>
          </div>
          <div>
            <CalcRow eq="E_g(T) = 1.17 − 4.73×10^-4 T²/(T + 636)" result={`${egT.toFixed(3)} eV`} color={P.heat} />
            <CalcRow eq="k_B T" result={`${(KB_EV * temp * 1000).toFixed(1)} meV`} color={P.heat} />
            <CalcRow eq="N_c = 6.2×10^15 T^(1.5)" result={<>{sci(6.2e15 * temp ** 1.5)} cm<sup>−3</sup></>} color={P.ac} />
            <CalcRow eq="N_v = 3.5×10^15 T^(1.5)" result={<>{sci(3.5e15 * temp ** 1.5)} cm<sup>−3</sup></>} color={P.warn} />
            <CalcRow eq="n_i" result={<>{sci(niT(temp))} cm<sup>−3</sup></>} color={P.main} />
          </div>
        </div>
        <Note>
          At 300 K the simple formula gives 8.7 × 10<sup>9</sup> cm<sup>−3</sup>. The value used in modern device modelling is 9.65 × 10<sup>9</sup> cm<sup>−3</sup> (Altermatt et al. 2003), and the rest of the chapter uses it. The steep rise with temperature is one reason a hot solar cell gives a lower voltage: more thermally generated carriers mean a larger dark current, as the J–V topic shows.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   3 — Light absorption
   ════════════════════════════════════════════════════════════════ */
function AbsorptionSection() {
  const [wl, setWl] = useState(800);
  const [lw, setLw] = useState(lg(180));     // log10 of the wafer thickness in μm
  const w = 10 ** lw * 1e-4;                // cm
  const a = alphaAt(wl);
  const frac = 1 - Math.exp(-a * w);
  const W = 560, H = 320, pad = { l: 66, r: 30, t: 30, b: 50 };
  const W2 = 560, H2 = 300, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const absJ = SI_WL.map((x, i) => AM15_J[i] * (1 - Math.exp(-SI_ALPHA[i] * w)));
  const jTot = J_ALL;
  const jIn = SI_WL.reduce((s, x, i) => s + (x <= 1100 ? absJ[i] * 10 : 0), 0);
  return (
    <div>
      <Card color={P.heat} title="Blue light stops at the surface, infrared goes deep" formula="I(x) = I_0 exp(−α x)">
        <Analogy>
          Throw a handful of sand and a handful of marbles into a hedge. The sand is caught by the first leaves. The marbles go deep, and a few come out the other side. Blue photons are the sand: silicon absorbs them within a fraction of a micrometre. Near-infrared photons are the marbles: they can travel a millimetre before they are absorbed.
        </Analogy>
        <Prose>
          The absorption coefficient α says how quickly light fades as it travels into the crystal. After a distance 1/α, the absorption depth, only 37% of the light is left. For silicon α changes by more than seven orders of magnitude between the ultraviolet and the band edge near 1100 nm. The curve is the measured absorption of pure silicon at 300 K (Green and Keevers 1995).
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <MAxes W={W} H={H} pad={pad} x0={300} x1={1200} y0={-2} y1={7} ylog yEvery={1} xLabel="wavelength (nm)" yLabel="α (cm^-1)">
            {({ X, Y, ph }) => (
              <>
                {Array.from({ length: 74 }, (_, i) => 380 + 5 * i).map(x => (
                  <rect key={x} x={X(x)} y={pad.t + ph - 7} width={X(x + 5) - X(x) + 0.5} height={7} fill={wlColor(x)} opacity={0.75} />
                ))}
                <path d={path(SI_WL.map((x, i) => [X(x), Y(SI_ALPHA[i])]))} fill="none" stroke={P.heat} strokeWidth={2.6} />
                <line x1={X(1107)} y1={Y(1e7)} x2={X(1107)} y2={Y(1e-2)} stroke={T.muted} strokeDasharray="4 4" strokeWidth={0.8} />
                <text x={X(1107) - 6} y={Y(1e6)} textAnchor="end" fontSize={12} fill={T.muted}>band gap, 1107 nm</text>
                <line x1={X(wl)} y1={Y(a)} x2={X(wl)} y2={pad.t + ph} stroke={P.main} strokeWidth={1} strokeDasharray="3 3" />
                <circle cx={X(wl)} cy={Y(a)} r={6} fill={P.main} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Wavelength" value={wl} min={300} max={1200} step={10} onChange={setWl} color={P.main} unit=" nm" format={v => v.toFixed(0)} />
            <SliderRow label="Wafer thickness" value={lw} min={0} max={3} step={0.02} onChange={setLw} color={P.warn} unit=" μm" format={v => Number((10 ** v).toPrecision(2)).toString()} />
          </div>
          <div>
            <CalcRow eq="photon energy = 1239.8 / λ" result={`${(HC / wl).toFixed(2)} eV`} color={P.heat} />
            <CalcRow eq="α" result={<>{sci(a)} cm<sup>−1</sup></>} color={P.heat} />
            <CalcRow eq="absorption depth 1/α" result={len(1 / a)} color={P.main} />
            <CalcRow eq="absorbed in one pass, 1 − e^(−αW)" result={`${(100 * frac).toFixed(frac > 0.999 ? 2 : 1)}%`} color={P.warn} />
          </div>
        </div>
      </Card>

      <Card color={P.warn} title="How much of the sunlight a wafer catches" formula="J = q ∫ Φ(λ) [1 − exp(−α W)] dλ">
        <Prose>
          The grey area is the photon flux of standard sunlight (the AM1.5G spectrum), written as the current it would give if every photon made one electron. The coloured part is what a wafer of the chosen thickness absorbs in a single pass, with no reflection and no mirror at the back. Thin wafers lose the red and near-infrared photons first.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "sunlight photons", color: tint(P.stone, "99"), width: 8 }, { label: "absorbed in one pass", color: P.warn, width: 8 }]} />
          <Axes W={W2} H={H2} pad={pad2} x0={300} x1={1200} y0={0} y1={0.08} xLabel="wavelength (nm)" yLabel="mA cm^-2 per nm" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <path d={`${path(SI_WL.map((x, i) => [X(x), Y(AM15_J[i])]))} L ${X(1200)} ${Y(0)} L ${X(300)} ${Y(0)} Z`} fill={tint(P.stone, "55")} stroke="none" />
                <path d={`${path(SI_WL.map((x, i) => [X(x), Y(absJ[i])]))} L ${X(1200)} ${Y(0)} L ${X(300)} ${Y(0)} Z`} fill={tint(P.warn, "70")} stroke={P.warn} strokeWidth={1.4} />
              </>
            )}
          </Axes>
        </svg>
        <div style={boxes}>
          <ResultBox label="All photons, 300–1100 nm" value={`${jTot.toFixed(1)} mA/cm²`} color={P.stone} />
          <ResultBox label="Absorbed in one pass" value={`${jIn.toFixed(1)} mA/cm²`} color={P.warn} sub={`wafer of ${Number((10 ** lw).toPrecision(2))} μm`} />
          <ResultBox label="Lost through the back" value={`${(jTot - jIn).toFixed(1)} mA/cm²`} color={P.main} />
        </div>
        <Note>
          A 180 μm wafer catches about 39 mA/cm² of the 43.7 mA/cm² on offer in one pass. Making it ten times thinner costs about a fifth of the current. The next topic shows how a textured front and a reflecting back recover most of this light without adding silicon.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   4 — Reflection and light trapping
   ════════════════════════════════════════════════════════════════ */
function TrapSketch() {
  const W = 560, H = 230, pw = 150, gap = 30, x0 = (W - 3 * pw - 2 * gap) / 2, top = 70, bot = 170;
  const panels = [
    { title: "flat, no mirror", sub: "path = W" },
    { title: "flat, rear mirror", sub: "path = 2W" },
    { title: "textured, rear mirror", sub: "path up to 4n²W ≈ 50W" }
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      {panels.map((p, k) => {
        const x = x0 + k * (pw + gap), teeth = 5, tw = pw / teeth;
        const surf = k === 2
          ? Array.from({ length: teeth * 2 + 1 }, (_, i) => [x + (i * tw) / 2, top + (i % 2 ? -14 : 0)])
          : [[x, top], [x + pw, top]];
        const ray = k === 0
          ? [[x + 60, 20], [x + 60, top], [x + 60, bot], [x + 60, bot + 26]]
          : k === 1
            ? [[x + 50, 20], [x + 50, top], [x + 70, bot], [x + 90, top], [x + 100, 20]]
            : [[x + 37, 20], [x + 37, top - 7], [x + 8, bot], [x + 50, top + 4], [x + 92, bot], [x + 134, top + 4], [x + 112, bot], [x + 70, top + 6]];
        return (
          <g key={k}>
            <path d={`${path(surf)} L ${x + pw} ${bot} L ${x} ${bot} Z`} fill={tint(P.warn, "1e")} stroke={P.stone} strokeWidth={1.2} />
            {k > 0 && <rect x={x} y={bot} width={pw} height={7} fill={P.stone} />}
            <path d={path(ray)} fill="none" stroke={P.heat} strokeWidth={2} strokeLinejoin="round" />
            <text x={x + pw / 2} y={bot + 36} textAnchor="middle" fontSize={12.5} fill={T.ink}>{p.title}</text>
            <text x={x + pw / 2} y={bot + 53} textAnchor="middle" fontSize={12} fill={T.muted}>{p.sub}</text>
          </g>
        );
      })}
    </svg>
  );
}

function LightTrappingSection() {
  const [n1, setN1] = useState(2.0);
  const [d, setD] = useState(75);
  const [lw, setLw] = useState(lg(180));
  const w = 10 ** lw * 1e-4;
  const W = 560, H = 320, pad = { l: 62, r: 30, t: 40, b: 50 };
  const wls = Array.from({ length: 91 }, (_, i) => 300 + 10 * i);
  const rBare = wls.map(x => reflect(x, 1, 0)), rArc = wls.map(x => reflect(x, n1, d));
  const wBare = weightedR(1, 0), wArc = d > 0 ? weightedR(n1, d) : wBare;
  const lostJ = r => SI_WL.reduce((s, x, i) => s + (x >= 400 && x <= 1100 ? AM15_J[i] * 10 * r(x) : 0), 0);
  const jLostBare = lostJ(x => reflect(x, 1, 0)), jLostArc = lostJ(x => reflect(x, n1, d));
  const lam = 4 * n1 * d;
  const jTot = J_ALL;
  const thick = Array.from({ length: 61 }, (_, i) => 10 ** (i / 20) * 1e-4);
  const modes = [
    { id: "single", label: "one pass", color: P.stone, dash: "6 4" },
    { id: "double", label: "rear mirror", color: P.ac },
    { id: "lambert", label: "ideal light trapping", color: P.ok }
  ];
  return (
    <div>
      <Card color={P.ac} title="An anti-reflection coating" formula="d = λ / (4 n_1),   n_1 = √(n_0 n_2)">
        <Analogy>
          Noise-cancelling headphones play a second sound wave that is exactly out of step with the noise, and the two cancel. An anti-reflection coating does the same with light. Part of the light reflects from the top of the coating and part from the silicon underneath. When the coating is a quarter of a wavelength thick, the two reflected waves are out of step and cancel, so the light goes into the cell instead.
        </Analogy>
        <Prose>
          Bare silicon reflects more than 30% of sunlight because its refractive index, close to 4, is far from that of air. The figure uses the measured optical constants of silicon and the thin-film formula for one layer at normal incidence. Cells are usually tuned for zero reflection near 600 nm, close to the peak of the solar spectrum. The ideal index there is √3.94 ≈ 1.98, which is why silicon nitride, with an index near 2, is the standard choice.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "bare silicon", color: P.stone, dash: "6 4" }, { label: "with the coating", color: P.ok }]} />
          <Axes W={W} H={H} pad={pad} x0={300} x1={1200} y0={0} y1={70} xLabel="wavelength (nm)" yLabel="reflection (%)" yTicksN={4}>
            {({ X, Y, ph }) => (
              <>
                {Array.from({ length: 74 }, (_, i) => 380 + 5 * i).map(x => (
                  <rect key={x} x={X(x)} y={pad.t + ph - 7} width={X(x + 5) - X(x) + 0.5} height={7} fill={wlColor(x)} opacity={0.75} />
                ))}
                <path d={path(wls.map((x, i) => [X(x), Y(100 * rBare[i])]))} fill="none" stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" />
                <path d={path(wls.map((x, i) => [X(x), Y(100 * rArc[i])]))} fill="none" stroke={P.ok} strokeWidth={2.6} />
                {d > 0 && lam >= 300 && lam <= 1200 && <line x1={X(lam)} y1={Y(0)} x2={X(lam)} y2={Y(60)} stroke={P.ok} strokeDasharray="3 4" strokeWidth={0.9} />}
                {d > 0 && lam >= 300 && lam <= 1200 && <text x={X(lam) + (lam > 1050 ? 4 : lam < 420 ? -4 : 0)} y={Y(63)} textAnchor={lam > 1050 ? "end" : lam < 420 ? "start" : "middle"} fontSize={12} fill={P.ok}>4 n₁ d = {lam.toFixed(0)} nm</text>}
              </>
            )}
          </Axes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Refractive index of the coating, n_1" value={n1} min={1.3} max={2.6} step={0.01} onChange={setN1} color={P.ok} />
            <SliderRow label="Thickness of the coating, d" value={d} min={0} max={150} step={1} onChange={setD} color={P.ok} unit=" nm" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="reflection, bare (sunlight-weighted)" result={`${(100 * wBare).toFixed(1)}%`} color={P.stone} />
            <CalcRow eq="reflection, coated (sunlight-weighted)" result={`${(100 * wArc).toFixed(1)}%`} color={P.ok} />
            <CalcRow eq="current reflected, bare" result={`${jLostBare.toFixed(1)} mA/cm²`} color={P.stone} />
            <CalcRow eq="current reflected, coated" result={`${jLostArc.toFixed(1)} mA/cm²`} color={P.ok} />
          </div>
        </div>
        <Note>
          The averages are weighted by the number of sunlight photons between 400 and 1100 nm. One layer can only cancel the reflection at one wavelength, so even the best single coating leaves about 8% here. Industrial cells add a textured surface of small pyramids. Light reflected from one face of a pyramid hits a neighbouring face and gets a second chance to enter.
        </Note>
      </Card>

      <Card color={P.ok} title="Light trapping keeps the light inside" formula="A = α / (α + 1/(4 n² W))">
        <Prose>
          Near the band gap a single pass through the wafer is not enough. A mirror at the back sends the light through a second time. A rough surface does much better: it scatters the light into oblique angles, and most of it is then trapped by total internal reflection at the front. For a surface that randomises the direction completely, the average path becomes 4n² times the thickness, about 50 for silicon (Yablonovitch 1982). The formula above is the absorption of such a wafer (Tiedje et al. 1984).
        </Prose>
        <TrapSketch />
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={modes} />
          <MAxes W={W} H={H} pad={pad} x0={0} x1={3} y0={0} y1={45} xlog xLabel="wafer thickness (μm)" yLabel="absorbed current (mA cm^-2)" xTicks={[0, 1, 2, 3].map(e => ({ v: 10 ** e, label: ["1", "10", "100", "1000"][e] }))}>
            {({ X, Y }) => (
              <>
                <line x1={X(1)} y1={Y(jTot)} x2={X(1000)} y2={Y(jTot)} stroke={T.muted} strokeDasharray="3 4" />
                <text x={X(1.3)} y={Y(jTot) - 6} fontSize={12} fill={T.muted}>every photon from 300 to 1100 nm: {jTot.toFixed(1)}</text>
                {modes.map(m => (
                  <path key={m.id} d={path(thick.map(t => [X(t * 1e4), Y(jAbs(t, m.id))]))} fill="none" stroke={m.color} strokeWidth={2.4} strokeDasharray={m.dash} />
                ))}
                <line x1={X(10 ** lw)} y1={Y(0)} x2={X(10 ** lw)} y2={Y(43)} stroke={P.warn} strokeDasharray="3 3" strokeWidth={1} />
                {modes.map(m => <circle key={m.id} cx={X(10 ** lw)} cy={Y(jAbs(w, m.id))} r={5} fill={m.color} stroke={T.panel} strokeWidth={1.5} />)}
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Wafer thickness" value={lw} min={0} max={3} step={0.02} onChange={setLw} color={P.warn} unit=" μm" format={v => Number((10 ** v).toPrecision(2)).toString()} />
            <Prose>No front reflection is included, so the three curves differ only in how the light travels inside.</Prose>
          </div>
          <div>
            {modes.map(m => <CalcRow key={m.id} eq={m.label} result={`${jAbs(w, m.id).toFixed(1)} mA/cm²`} color={m.color} />)}
          </div>
        </div>
        <Note>
          With ideal light trapping a film of 18 μm absorbs 40.8 mA/cm², more than a 180 μm wafer gives in one pass. Thinner silicon also loses fewer carriers to recombination in the bulk, which is why the highest calculated efficiency for silicon is reached at about 110 μm rather than in a very thick wafer (Richter et al. 2013).
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   5 — Doping
   ════════════════════════════════════════════════════════════════ */
function DopantLattice({ kind, frame }) {
  const W = 560, H = 290, nx = 5, ny = 3, sx = 96, sy = 86, ox = 88, oy = 60;
  const at = (i, j) => [ox + i * sx, oy + j * sy];
  const n = kind === "n";
  const col = n ? P.ac : P.warn;
  const bonds = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (i < nx - 1) bonds.push([i, j, i + 1, j]);
    if (j < ny - 1) bonds.push([i, j, i, j + 1]);
  }
  const missing = bonds.findIndex(b => b[0] === 2 && b[1] === 1 && b[2] === 3);
  const [cx, cy] = at(2, 1);
  const ang = (frame % 200) / 200 * 2 * Math.PI;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      {bonds.map((b, k) => {
        const [x1, y1] = at(b[0], b[1]), [x2, y2] = at(b[2], b[3]);
        const horiz = y1 === y2, off = 5;
        const dots = [0.4, 0.6].map(f => [x1 + f * (x2 - x1), y1 + f * (y2 - y1)]);
        return (
          <g key={k}>
            <line x1={x1 + (horiz ? 0 : -off)} y1={y1 + (horiz ? -off : 0)} x2={x2 + (horiz ? 0 : -off)} y2={y2 + (horiz ? -off : 0)} stroke={T.muted} strokeWidth={1.4} />
            <line x1={x1 + (horiz ? 0 : off)} y1={y1 + (horiz ? off : 0)} x2={x2 + (horiz ? 0 : off)} y2={y2 + (horiz ? off : 0)} stroke={T.muted} strokeWidth={1.4} />
            {dots.map(([x, y], dd) => (!n && k === missing && dd === 0 ? null : <circle key={dd} cx={x} cy={y} r={3.6} fill={P.ac} />))}
          </g>
        );
      })}
      {n && <circle cx={cx} cy={cy} r={58} fill="none" stroke={P.ac} strokeDasharray="4 4" strokeWidth={1.2} />}
      {Array.from({ length: nx * ny }, (_, k) => {
        const i = k % nx, j = Math.floor(k / nx);
        const [x, y] = at(i, j);
        const dop = i === 2 && j === 1;
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={19} fill={dop ? tint(col, "30") : T.panel} stroke={dop ? col : P.stone} strokeWidth={2} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fill={dop ? col : T.ink} fontWeight={dop ? 600 : 400}>{dop ? (n ? "P" : "B") : "Si"}</text>
          </g>
        );
      })}
      {n
        ? <Carrier x={cx + 58 * Math.cos(ang)} y={cy + 58 * Math.sin(ang)} kind="e" />
        : (() => { const hx = cx + 0.4 * sx; return <circle cx={hx} cy={cy} r={8} fill="none" stroke={P.warn} strokeWidth={2} strokeDasharray="3 2" />; })()}
      <text x={W / 2} y={H - 10} textAnchor="middle" fontSize={12.5} fill={col}>
        {n ? "phosphorus has five outer electrons: the fifth is held by only 45 meV" : "boron has three outer electrons: one bond is missing an electron, a hole bound by 45 meV"}
      </text>
    </svg>
  );
}

function BandLevels({ kind, logN }) {
  const W = 560, H = 316, x0 = 90, x1 = 400, yc = 50, yv = 240;
  const N = 10 ** logN, n = kind === "n";
  const Y = e => yv - (e / EG) * (yv - yc);       // energy above E_v
  const ef = n ? EG - VT * Math.log(NC / N) : VT * Math.log(NV / N);
  const ei = EG / 2 + (VT / 2) * Math.log(NV / NC);
  const lvl = n ? EG - 0.045 : 0.045;
  const col = n ? P.ac : P.warn;
  const maj = Array.from({ length: 10 }, (_, i) => x0 + 20 + i * 30);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      <rect x={x0} y={yc - 40} width={x1 - x0} height={40} fill={tint(P.ac, "12")} />
      <rect x={x0} y={yv} width={x1 - x0} height={40} fill={tint(P.warn, "12")} />
      <line x1={x0} y1={yc} x2={x1} y2={yc} stroke={P.ac} strokeWidth={2.6} />
      <line x1={x0} y1={yv} x2={x1} y2={yv} stroke={P.warn} strokeWidth={2.6} />
      <text x={x0 - 10} y={yc + 5} textAnchor="end" fontSize={13} fill={P.ac}>{sv("E_c")}</text>
      <text x={x0 - 10} y={yv + 5} textAnchor="end" fontSize={13} fill={P.warn}>{sv("E_v")}</text>
      <text x={x0 - 10} y={yc - 22} textAnchor="end" fontSize={12} fill={T.muted}>conduction</text>
      <text x={x0 - 10} y={yv + 26} textAnchor="end" fontSize={12} fill={T.muted}>valence</text>
      <line x1={x0} y1={Y(ei)} x2={x1} y2={Y(ei)} stroke={T.muted} strokeDasharray="4 4" />
      <text x={x1 + 10} y={Y(ei) + 4} fontSize={12.5} fill={T.muted}>{sv("E_i")} (intrinsic)</text>
      <line x1={x0} y1={Y(ef)} x2={x1} y2={Y(ef)} stroke={P.main} strokeWidth={2.4} />
      <text x={x1 + 10} y={Y(ef) + (n ? 14 : -6)} fontSize={13} fill={P.main}>{sv("E_F")} (Fermi level)</text>
      {/* dopant levels, all ionised */}
      {Array.from({ length: 5 }, (_, i) => x0 + 40 + i * 60).map((x, i) => (
        <g key={i}>
          <line x1={x - 14} y1={Y(lvl)} x2={x + 14} y2={Y(lvl)} stroke={col} strokeWidth={2} />
          <circle cx={x} cy={Y(lvl)} r={6.5} fill={T.panel} stroke={col} strokeWidth={1.4} />
          <text x={x} y={Y(lvl) + 4} textAnchor="middle" fontSize={11} fill={col} fontWeight={600}>{n ? "+" : "−"}</text>
        </g>
      ))}
      {/* carriers: many majority, one minority */}
      {maj.map((x, i) => <Carrier key={i} x={x} y={n ? yc - 20 : yv + 20} kind={n ? "e" : "h"} r={6} />)}
      <Carrier x={x0 + 160} y={n ? yv + 20 : yc - 20} kind={n ? "h" : "e"} r={6} />
      <text x={W / 2} y={H - 10} textAnchor="middle" fontSize={12} fill={col}>{sv(n ? "circled +: ionised donors, their level 45 meV below E_c" : "circled −: ionised acceptors, their level 45 meV above E_v")}</text>
    </svg>
  );
}

function DopingSection() {
  const [kind, setKind] = useState("n");
  const [logN, setLogN] = useState(16);
  const frame = useFrame(40);
  const N = 10 ** logN, n = kind === "n";
  const minority = (NI * NI) / N;
  const edge = n ? VT * Math.log(NC / N) : VT * Math.log(NV / N);
  const perSi = 5e22 / N;
  return (
    <div>
      <Card color={P.ac} title="A trace of phosphorus or boron changes everything" formula="n = N_D,   p = n_i² / N_D">
        <Analogy>
          In a classroom every desk has exactly the pencils its pupil needs, so nobody lends or borrows. A phosphorus pupil arrives with one pencil too many and is happy to lend it to anyone. A boron pupil arrives one pencil short and borrows from a neighbour, who then borrows from the next. One spare pencil moving around the room is an electron. One gap moving around is a hole.
        </Analogy>
        <Prose>
          Phosphorus sits in group V of the periodic table, one column to the right of silicon. In the crystal it takes the place of a silicon atom, uses four of its five outer electrons for the bonds, and the fifth is held so weakly, 45 meV, that the heat of the room sets it free. Boron, from group III, is one electron short, and the missing bond electron is a hole that is just as easy to free. Silicon with phosphorus is n-type, with boron p-type.
        </Prose>
        <DopantLattice kind={kind} frame={frame} />
        <Chips options={[{ id: "n", label: "phosphorus: n-type" }, { id: "p", label: "boron: p-type" }]} value={kind} onChange={setKind} color={n ? P.ac : P.warn} />
      </Card>

      <Card color={P.warn} title="Where the Fermi level sits" formula={n ? "E_c − E_F = k_B T ln(N_c / N_D)" : "E_F − E_v = k_B T ln(N_v / N_A)"}>
        <BandLevels kind={kind} logN={logN} />
        <div style={two}>
          <div>
            <Chips options={[{ id: "n", label: "n-type" }, { id: "p", label: "p-type" }]} value={kind} onChange={setKind} color={n ? P.ac : P.warn} />
            <SliderRow label={n ? "Donor density N_D" : "Acceptor density N_A"} value={logN} min={14} max={19} step={0.1} onChange={setLogN} color={n ? P.ac : P.warn} unit=" cm⁻³" format={pow10} />
          </div>
          <div>
            <CalcRow eq={n ? "electrons, n = N_D" : "holes, p = N_A"} result={<>{sci(N)} cm<sup>−3</sup></>} color={n ? P.ac : P.warn} />
            <CalcRow eq={n ? "holes, p = n_i²/N_D" : "electrons, n = n_i²/N_A"} result={<>{sci(minority)} cm<sup>−3</sup></>} color={n ? P.warn : P.ac} />
            <CalcRow eq={n ? "E_c − E_F" : "E_F − E_v"} result={`${(1000 * edge).toFixed(0)} meV`} color={P.main} />
            <CalcRow eq="silicon atoms per dopant" result={Math.round(perSi).toLocaleString("en-US")} color={P.stone} />
          </div>
        </div>
        <Note>
          The ionisation energy of 45 meV is only 1.7 k<sub>B</sub>T at room temperature, so practically every dopant is ionised and the majority density equals the dopant density. The product n·p stays at n<sub>i</sub>² = 9.3 × 10<sup>19</sup> cm<sup>−6</sup>, so a wafer doped to 10<sup>16</sup> cm<sup>−3</sup> has only about 10<sup>4</sup> minority carriers per cm³ in the dark. Light raises the minority density by many orders of magnitude, and it is the minority carriers that the cell must collect. Near N<sub>c</sub> ≈ 3 × 10<sup>19</sup> cm<sup>−3</sup> the Fermi level reaches the band edge and the simple formula no longer holds.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   6 — The p–n junction
   ════════════════════════════════════════════════════════════════ */
function JunctionSection() {
  const [lna, setLna] = useState(16);
  const [lnd, setLnd] = useState(19);
  const [v, setV] = useState(0);
  const na = 10 ** lna, nd = 10 ** lnd;
  const j = junction(na, nd, v);
  const vb = Math.max(j.vbi - v, 1e-3);
  const left = -(j.xp + 0.5 * j.w), right = Math.max(j.xn + 0.5 * j.w, 0.4 * -left);
  const phi = x => {                     // band bending, 0 deep in the p side, vb deep in the n side
    if (x <= -j.xp) return 0;
    if (x >= j.xn) return vb;
    if (x < 0) return (Q * na * (x + j.xp) ** 2) / (2 * EPS_SI * EPS0);
    return vb - (Q * nd * (j.xn - x) ** 2) / (2 * EPS_SI * EPS0);
  };
  const ecN = VT * Math.log(NC / nd);    // E_c − E_F on the n side
  const ec = x => ecN + vb - phi(x);     // energies relative to E_F on the n side
  const efp = -v;
  const xs = Array.from({ length: 241 }, (_, i) => left + ((right - left) * i) / 240);
  const lo = Math.min(...xs.map(x => ec(x) - EG), efp) - 0.15, hi = Math.max(...xs.map(ec)) + 0.15;
  const W = 560, H = 340, pad = { l: 62, r: 30, t: 34, b: 50 };
  const um = x => x * 1e4;
  const micron = cm => (cm * 1e4 >= 0.1 ? `${(cm * 1e4).toFixed(2)} μm` : `${(cm * 1e7).toFixed(cm * 1e7 < 10 ? 1 : 0)} nm`);
  return (
    <div>
      <Card color={P.ok} title="A built-in slope that sorts the charges" formula="V_bi = (k_B T/q) ln(N_A N_D / n_i²)">
        <Analogy>
          Two rooms share a door. One is crowded with people in blue shirts, the other with people in red. Open the door and some cross over, but each one who leaves pulls a little on the friend left behind, and soon the pull is strong enough to stop the flow. What remains near the door is a strip where nobody stands and a tug pointing from one room to the other. Anyone who later appears in that strip is pushed toward their own colour's side.
        </Analogy>
        <Prose>
          Where n-type and p-type silicon meet, electrons diffuse into the p side and holes into the n side. They leave behind ionised donors and acceptors, fixed charges that set up an electric field. The field grows until it stops the diffusion. The zone of fixed charge, the depletion region, holds the built-in voltage V<sub>bi</sub>. In the band picture the bands bend downhill toward the n side: electrons roll down to the n side, holes float up to the p side.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={um(left)} x1={um(right)} y0={lo} y1={hi} xLabel="position (μm), p side left, n side right" yLabel="energy (eV)" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <rect x={X(um(-j.xp))} y={Y(hi)} width={Math.max(1.5, X(um(j.xn)) - X(um(-j.xp)))} height={Y(lo) - Y(hi)} fill={tint(P.ok, "18")} />
                <text x={X(um(-j.xp)) + 6} y={Y(lo) - 6} fontSize={12} fill={P.ok}>depletion region</text>
                <path d={path(xs.map(x => [X(um(x)), Y(ec(x))]))} fill="none" stroke={P.ac} strokeWidth={2.6} />
                <path d={path(xs.map(x => [X(um(x)), Y(ec(x) - EG)]))} fill="none" stroke={P.warn} strokeWidth={2.6} />
                {v > 0.005
                  ? <>
                      <line x1={X(um(-j.xp))} y1={Y(0)} x2={X(um(right))} y2={Y(0)} stroke={P.main} strokeWidth={1.8} strokeDasharray="6 4" />
                      <line x1={X(um(left))} y1={Y(efp)} x2={X(um(j.xn))} y2={Y(efp)} stroke={P.plum} strokeWidth={1.8} strokeDasharray="6 4" />
                    </>
                  : <line x1={X(um(left))} y1={Y(0)} x2={X(um(right))} y2={Y(0)} stroke={P.main} strokeWidth={1.8} strokeDasharray="6 4" />}
                <text x={X(um(left)) + 6} y={Y(ec(left)) - 8} fontSize={12.5} fill={P.ac}>{sv("E_c")}</text>
                <text x={X(um(left)) + 6} y={Y(ec(left) - EG) + 18} fontSize={12.5} fill={P.warn}>{sv("E_v")}</text>
                {v > 0.005
                  ? <>
                      <text x={X(um(right)) - 4} y={Y(0) + 17} textAnchor="end" fontSize={12} fill={P.main}>{sv("E_Fn")}</text>
                      <text x={X(um(left)) + 6} y={Y(efp) + 16} fontSize={12} fill={P.plum}>{sv("E_Fp")}, lower by qV</text>
                    </>
                  : <text x={X(um(right)) - 4} y={Y(0) + 17} textAnchor="end" fontSize={12} fill={P.main}>{sv("E_F")}</text>}
                <Carrier x={X(um(-j.xp * 0.5))} y={Y(ec(-j.xp * 0.5)) - 12} kind="e" />
                <Arrow x1={X(um(-j.xp * 0.5)) + 12} y1={Y(ec(-j.xp * 0.5)) - 12} x2={X(um(-j.xp * 0.12)) + 12} y2={Y(ec(-j.xp * 0.12)) - 12} color={P.ac} width={1.8} />
                <Carrier x={X(um(-j.xp * 0.25))} y={Y(ec(-j.xp * 0.25) - EG) + 12} kind="h" />
                <Arrow x1={X(um(-j.xp * 0.25)) - 12} y1={Y(ec(-j.xp * 0.25) - EG) + 12} x2={X(um(-j.xp * 0.7)) - 12} y2={Y(ec(-j.xp * 0.7) - EG) + 12} color={P.warn} width={1.8} />
              </>
            )}
          </Axes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Base doping N_A (p side)" value={lna} min={14} max={18} step={0.1} onChange={setLna} color={P.warn} unit=" cm⁻³" format={pow10} />
            <SliderRow label="Emitter doping N_D (n side)" value={lnd} min={16} max={20} step={0.1} onChange={setLnd} color={P.ac} unit=" cm⁻³" format={pow10} />
            <SliderRow label="Forward voltage V" value={v} min={0} max={0.7} step={0.01} onChange={setV} color={P.plum} unit=" V" />
          </div>
          <div>
            <CalcRow eq="V_bi" result={`${j.vbi.toFixed(3)} V`} color={P.ok} />
            <CalcRow eq="depletion width W" result={micron(j.w)} color={P.main} />
            <CalcRow eq="in the base, x_p" result={micron(j.xp)} color={P.warn} />
            <CalcRow eq="in the emitter, x_n" result={micron(j.xn)} color={P.ac} />
            <CalcRow eq="peak field" result={`${(j.emax / 1000).toFixed(0)} kV/cm`} color={P.plum} />
          </div>
        </div>
        <Note>
          In a cell the emitter is doped much more heavily than the base, so the depletion region lies almost entirely in the base and is a fraction of a micrometre wide. That is small next to a wafer of 150 μm. Most carriers are created far from the field and reach the junction by diffusion, which is why their lifetime, the subject of the next topic, decides how many are collected. A forward voltage lowers the barrier by qV and splits the Fermi level in two: this is the state of a cell delivering power.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   7 — Recombination and lifetime
   ════════════════════════════════════════════════════════════════ */
const MECHS = [
  { id: "rad", label: "radiative", color: P.heat },
  { id: "aug", label: "Auger", color: P.plum },
  { id: "srh", label: "defects (SRH)", color: P.warn },
  { id: "surf", label: "surfaces", color: P.ok },
  { id: "eff", label: "effective", color: P.main, width: 3.2 }
];

function RecombinationSection() {
  const [lna, setLna] = useState(16);
  const [ltau, setLtau] = useState(-3);       // SRH lifetime parameter, log10 s
  const [ls, setLs] = useState(1);            // surface recombination velocity, log10 cm/s
  const [wum, setWum] = useState(180);
  const na = 10 ** lna, t0 = 10 ** ltau, sv_ = 10 ** ls, w = wum * 1e-4;
  const parts = dn => ({
    rad: tauRad(na, dn), aug: tauAug(na, dn), srh: tauSRH(na, dn, t0, t0), surf: tauSurf(w, sv_)
  });
  const eff = dn => { const p = parts(dn); return 1 / (1 / p.rad + 1 / p.aug + 1 / p.srh + 1 / p.surf); };
  const st = steady(na, w, eff);
  const p1 = parts(st.dn);
  const dom = MECHS.slice(0, 4).reduce((a, m) => (p1[m.id] < p1[a.id] ? m : a), MECHS[0]);
  const L = Math.sqrt(D_N * st.tau);
  const W = 560, H = 340, pad = { l: 62, r: 30, t: 40, b: 50 };
  const dns = Array.from({ length: 61 }, (_, i) => 10 ** (12 + i / 10));
  const val = (m, dn) => (m.id === "eff" ? eff(dn) : parts(dn)[m.id]);
  return (
    <div>
      <Card color={P.warn} title="Every carrier has a limited life" formula="1/τ_eff = 1/τ_rad + 1/τ_Auger + 1/τ_SRH + 1/τ_surf">
        <Analogy>
          Carry ice cubes across a warm room to a freezer at the far end. Some melt on the way. If they last long enough, most arrive. If the room is too warm or the walk too long, few do. Electrons and holes made by light are the ice cubes, the contacts are the freezer, and recombination is the melting. The lifetime τ says how long a carrier lasts, and the diffusion length L = √(Dτ) says how far it gets.
        </Analogy>
        <Prose>
          An electron and a hole that meet can recombine and give back their energy. Silicon has four ways for this to happen. Radiative recombination emits a photon and is slow in an indirect-gap crystal. Auger recombination hands the energy to a third carrier and dominates when the carrier densities are high. Shockley–Read–Hall (SRH) recombination goes through a defect level in the gap. Surface recombination is the same process at the dangling bonds of the wafer surface. The rates add, so the shortest lifetime wins.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={MECHS} />
          <MAxes W={W} H={H} pad={pad} x0={12} x1={18} y0={-6} y1={-1} xlog ylog xLabel="excess carrier density Δn (cm^-3)" yLabel="lifetime τ (s)">
            {({ X, Y }) => (
              <>
                <clipPath id="si-rec-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <g clipPath="url(#si-rec-clip)">
                  {MECHS.map(m => <path key={m.id} d={path(dns.map(dn => [X(dn), Y(Math.min(0.1, Math.max(1e-6, val(m, dn))))]))} fill="none" stroke={m.color} strokeWidth={m.width || 2.2} />)}
                </g>
                <line x1={X(st.dn)} y1={Y(10 ** -6)} x2={X(st.dn)} y2={Y(10 ** -1)} stroke={P.main} strokeDasharray="3 4" strokeWidth={0.9} />
                <circle cx={X(st.dn)} cy={Y(st.tau)} r={6.5} fill={P.main} stroke={T.panel} strokeWidth={2} />
                <text x={X(st.dn) + (st.dn > 1e17 ? -9 : 9)} y={Y(10 ** -5.6)} textAnchor={st.dn > 1e17 ? "end" : "start"} fontSize={12.5} fill={P.main}>one sun</text>
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Base doping N_A" value={lna} min={15} max={17} step={0.05} onChange={setLna} color={P.warn} unit=" cm⁻³" format={pow10} />
            <SliderRow label="Defect lifetime τ_n0 = τ_p0" value={ltau} min={-5} max={-2} step={0.05} onChange={setLtau} color={P.warn} format={v => time(10 ** v)} />
            <SliderRow label="Surface recombination velocity S" value={ls} min={-1} max={4} step={0.05} onChange={setLs} color={P.ok} unit=" cm/s" format={v => String(Number((10 ** v).toPrecision(2)))} />
            <SliderRow label="Wafer thickness W" value={wum} min={50} max={300} step={5} onChange={setWum} color={P.stone} unit=" μm" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="generation G = J_sc / (qW)" result={<>{sci(st.g)} cm<sup>−3</sup>s<sup>−1</sup></>} color={P.heat} />
            <CalcRow eq="Δn at one sun = G τ_eff" result={<>{sci(st.dn)} cm<sup>−3</sup></>} color={P.main} />
            <CalcRow eq="τ_eff" result={time(st.tau)} color={P.main} />
            <CalcRow eq="diffusion length L = √(Dτ_eff)" result={L < 0.1 ? `${(L * 1e4).toFixed(0)} μm` : `${(L * 10).toFixed(1)} mm`} color={P.ac} />
            <CalcRow eq="implied V_oc" result={`${st.ivoc.toFixed(3)} V`} color={P.ok} />
            <CalcRow eq="strongest loss at one sun" result={dom.label} color={dom.color} />
          </div>
        </div>
        <Note>
          The one-sun point solves G = Δn/τ<sub>eff</sub>(Δn) with J<sub>sc</sub> = 40 mA/cm². The implied voltage is the splitting of the quasi-Fermi levels, (k<sub>B</sub>T/q) ln(np/n<sub>i</sub>²): it is the highest voltage the wafer could deliver, and every recombination path pulls it down. The radiative coefficient (1.1 × 10<sup>−14</sup> cm³/s) and the Auger coefficients (C<sub>n</sub> = 1.1 × 10<sup>−30</sup>, C<sub>p</sub> = 3 × 10<sup>−31</sup> cm⁶/s) are the values of the Ioffe database. Fits made on today's very clean wafers treat Auger recombination as Coulomb-enhanced, with a rate that depends on doping and injection (Kerr and Cuevas 2002, Richter et al. 2012, Niewelt et al. 2022); the constant coefficients here are the simpler textbook form.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   8 — Deep-level defects
   ════════════════════════════════════════════════════════════════ */
const DEEP = [
  { id: "au_d", label: "Au, donor", et: 0.35, sn: 1e-15, sp: 3.5e-15, where: "E_v + 0.35 eV" },
  { id: "au_a", label: "Au, acceptor", et: EG - 0.55, sn: 8e-17, sp: 9e-15, where: "E_c − 0.55 eV" },
  { id: "pt_d", label: "Pt, donor", et: 0.32, sn: 5e-14, sp: 1e-15, where: "E_v + 0.32 eV" },
  { id: "zn_a", label: "Zn, acceptor", et: 0.32, sn: 1e-15, sp: 1e-13, where: "E_v + 0.32 eV" }
];

function DeepDefectsSection() {
  const [def, setDef] = useState("au_d");
  const [lnt, setLnt] = useState(12);
  const [ldn, setLdn] = useState(14);
  const [dop, setDop] = useState("B");
  const [lb, setLb] = useState(16);
  const [lo, setLo] = useState(18);
  const D = DEEP.find(d => d.id === def);
  const na = 1e16, nt = 10 ** lnt, dn = 10 ** ldn;
  const tn0 = 1 / (D.sn * VTH_N * nt), tp0 = 1 / (D.sp * VTH_P * nt);
  const tAt = et => tauSRH(na, dn, tn0, tp0, et);
  const tau = tAt(D.et);
  const L = Math.sqrt(D_N * tau);
  const W = 560, H = 330, pad = { l: 62, r: 30, t: 30, b: 50 };
  const ets = Array.from({ length: 113 }, (_, i) => (EG * i) / 112);
  const bo = dop === "B" ? (10 ** lb / 1e16) * (10 ** lo / 1e18) ** 2 : 0;
  return (
    <div>
      <Card color={P.plum} title="A level in the middle of the gap is a stepping stone" formula="τ_n0 = 1 / (σ_n v_th N_t)">
        <Analogy>
          A wide river is hard to cross in one jump. A stone in the middle turns it into two short hops, and people cross all day long. An impurity with a level near the middle of the band gap is that stone: an electron drops onto it, then a hole arrives and the pair is gone. A level close to one band edge is a stone near the bank, which barely helps, because the carrier that lands on it is soon shaken back off by the heat.
        </Analogy>
        <Prose>
          The Shockley–Read–Hall theory gives the lifetime from three numbers: the energy E<sub>t</sub> of the level, its capture cross-sections σ<sub>n</sub> and σ<sub>p</sub> for electrons and holes, and the defect density N<sub>t</sub>. The curve sweeps the level across the gap for the cross-sections of the chosen impurity, in p-type silicon with N<sub>A</sub> = 10<sup>16</sup> cm<sup>−3</sup>. The dot marks where the impurity actually sits. Levels and cross-sections are those of the Ioffe database; the thermal velocities are 2.3 × 10<sup>7</sup> and 1.65 × 10<sup>7</sup> cm/s.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <MAxes W={W} H={H} pad={pad} x0={0} x1={EG} y0={-8} y1={0} ylog yEvery={2} xLabel="level position E_t − E_v (eV)" yLabel="SRH lifetime (s)"
            xTicks={[0, 0.2, 0.4, 0.6, 0.8, 1.0, EG].map(v => ({ v, label: v === EG ? "1.12" : v.toFixed(1) }))}>
            {({ X, Y }) => (
              <>
                <clipPath id="si-srh-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <rect x={X(0.45)} y={pad.t} width={X(0.67) - X(0.45)} height={H - pad.t - pad.b} fill={tint(P.plum, "10")} />
                <text x={X(0.56)} y={pad.t + 16} textAnchor="middle" fontSize={12} fill={P.plum}>mid-gap</text>
                <g clipPath="url(#si-srh-clip)">
                  <path d={path(ets.map(e => [X(e), Y(tAt(e))]))} fill="none" stroke={P.plum} strokeWidth={2.6} />
                </g>
                <line x1={X(D.et)} y1={Y(tau)} x2={X(D.et)} y2={Y(1e-8)} stroke={P.warn} strokeDasharray="3 3" />
                <circle cx={X(D.et)} cy={Y(tau)} r={6.5} fill={P.warn} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <Chips options={DEEP.map(d => ({ id: d.id, label: d.label }))} value={def} onChange={setDef} color={P.warn} />
        <div style={two}>
          <div>
            <SliderRow label="Defect density N_t" value={lnt} min={10} max={14} step={0.05} onChange={setLnt} color={P.plum} unit=" cm⁻³" format={pow10} />
            <SliderRow label="Excess carriers Δn" value={ldn} min={12} max={16} step={0.05} onChange={setLdn} color={P.main} unit=" cm⁻³" format={pow10} />
          </div>
          <div>
            <CalcRow eq="level" result={D.where} color={P.warn} />
            <CalcRow eq="σ_n, σ_p" result={<>{sci(D.sn)}, {sci(D.sp)} cm²</>} color={P.plum} />
            <CalcRow eq="τ_n0 = 1/(σ_n v_th,n N_t)" result={time(tn0)} color={P.ac} />
            <CalcRow eq="τ_p0 = 1/(σ_p v_th,p N_t)" result={time(tp0)} color={P.warn} />
            <CalcRow eq="τ_SRH at the level" result={time(tau)} color={P.main} />
            <CalcRow eq="diffusion length" result={L < 0.1 ? `${(L * 1e4).toFixed(0)} μm` : `${(L * 10).toFixed(1)} mm`} color={P.ok} />
          </div>
        </div>
        <Note>
          In p-type silicon the electrons are the minority carriers, so the electron capture cross-section sets the low-injection lifetime. Platinum, with a σ<sub>n</sub> fifty times larger than gold's donor level, is far more harmful at the same density. Interstitial iron, the most common metal contaminant, also captures electrons much more readily than holes, which makes p-type wafers more sensitive to it than n-type wafers (Macdonald and Geerligs 2004). One part per billion of a metal is 5 × 10<sup>13</sup> atoms per cm³: move the slider there to see why solar silicon must be so pure.
        </Note>
      </Card>

      <Card color={P.warn} title="The boron–oxygen defect" formula="N_BO ∝ [B_s] [O_i]²">
        <Prose>
          Wafers grown by the Czochralski method take up about 10<sup>18</sup> oxygen atoms per cm³ from the quartz crucible. Under light, boron and oxygen form recombination centres that cut the lifetime within minutes to hours. Bothe and Schmidt (2006) found that its density grows linearly with the substitutional boron and with the square of the interstitial oxygen. Wafers doped with gallium instead of boron, and phosphorus-doped n-type wafers, do not show this loss.
        </Prose>
        <Chips options={[{ id: "B", label: "boron-doped p-type" }, { id: "Ga", label: "gallium-doped p-type" }, { id: "P", label: "phosphorus-doped n-type" }]} value={dop} onChange={setDop} color={P.warn} />
        <div style={two}>
          <div>
            <SliderRow label={`${dop === "B" ? "Boron" : dop === "Ga" ? "Gallium" : "Phosphorus"} density`} value={lb} min={15} max={17} step={0.05} onChange={setLb} color={P.warn} unit=" cm⁻³" format={pow10} />
            <SliderRow label="Interstitial oxygen [O_i]" value={lo} min={17} max={18.3} step={0.02} onChange={setLo} color={P.ac} unit=" cm⁻³" format={v => sci(10 ** v)} />
          </div>
          <div style={boxes}>
            <ResultBox label="B–O centres, relative" value={dop === "B" ? bo.toFixed(2) : "none"} color={P.warn} sub="1 = 10¹⁶ B with 10¹⁸ O" />
            <ResultBox label="Lifetime after light, relative" value={dop === "B" ? (bo > 0 ? `× ${(1 / bo).toFixed(2)}` : "—") : "unchanged"} color={P.ok} sub="when B–O centres dominate" />
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   9 — Surface passivation
   ════════════════════════════════════════════════════════════════ */
function SurfaceSketch({ mode }) {
  const W = 560, H = 276, n = 7, sx = 64, x0 = (W - (n - 1) * sx) / 2, ys = 140;
  const film = mode !== "bare";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      {film && <rect x={x0 - 40} y={56} width={(n - 1) * sx + 80} height={56} fill={tint(mode === "field" ? P.plum : P.ok, "26")} stroke={mode === "field" ? P.plum : P.ok} strokeWidth={1.2} />}
      {!film && <rect x={x0 - 40} y={56} width={(n - 1) * sx + 80} height={40} fill="none" stroke={T.muted} strokeWidth={1} strokeDasharray="4 4" />}
      {!film && <text x={W / 2} y={81} textAnchor="middle" fontSize={12.5} fill={T.muted}>no coating: the silicon meets the air</text>}
      {film && <text x={W / 2} y={76} textAnchor="middle" fontSize={12.5} fill={mode === "field" ? P.plum : P.ok}>{mode === "field" ? "Al₂O₃ with fixed negative charge" : "SiO₂ or a-Si:H, with hydrogen"}</text>}
      {mode === "field" && Array.from({ length: 9 }, (_, i) => x0 - 20 + i * ((n - 1) * sx + 40) / 8).map((x, i) => (
        <g key={i}><circle cx={x} cy={96} r={7} fill={T.panel} stroke={P.plum} strokeWidth={1.4} /><text x={x} y={100} textAnchor="middle" fontSize={12} fill={P.plum} fontWeight={600}>−</text></g>
      ))}
      {/* two rows of silicon with bonds */}
      {Array.from({ length: n }, (_, i) => x0 + i * sx).map((x, i) => (
        <g key={i}>
          <line x1={x} y1={ys} x2={x} y2={ys + 60} stroke={T.muted} strokeWidth={1.4} />
          {i < n - 1 && <line x1={x} y1={ys + 60} x2={x + sx} y2={ys + 60} stroke={T.muted} strokeWidth={1.4} />}
          {i < n - 1 && <line x1={x} y1={ys} x2={x + sx} y2={ys} stroke={T.muted} strokeWidth={1.4} />}
          {/* the bond that points out of the crystal */}
          {mode === "bare"
            ? <><line x1={x} y1={ys} x2={x} y2={ys - 26} stroke={P.warn} strokeWidth={1.6} /><circle cx={x} cy={ys - 28} r={4} fill={P.warn} /></>
            : mode === "chem"
              ? <><line x1={x} y1={ys} x2={x} y2={ys - 26} stroke={P.ok} strokeWidth={1.6} /><circle cx={x} cy={ys - 33} r={7} fill={tint(P.ok, "40")} stroke={P.ok} strokeWidth={1.4} /><text x={x} y={ys - 29} textAnchor="middle" fontSize={10} fill={P.ok}>H</text></>
              : <line x1={x} y1={ys} x2={x} y2={ys - 26} stroke={P.ok} strokeWidth={1.6} />}
          <circle cx={x} cy={ys} r={13} fill={T.panel} stroke={P.stone} strokeWidth={1.8} />
          <text x={x} y={ys + 4} textAnchor="middle" fontSize={11} fill={T.ink}>Si</text>
          <circle cx={x} cy={ys + 60} r={13} fill={T.panel} stroke={P.stone} strokeWidth={1.8} />
          <text x={x} y={ys + 64} textAnchor="middle" fontSize={11} fill={T.ink}>Si</text>
        </g>
      ))}
      {mode === "field" && [0.5, 2.5, 4.5].map((k, i) => <Carrier key={`h${i}`} x={x0 + k * sx} y={ys + 30} kind="h" r={6} />)}
      {mode === "field" && <>
        <Carrier x={x0 + 3.5 * sx} y={ys + 92} kind="e" r={6} />
        <Arrow x1={x0 + 3.5 * sx + 16} y1={ys + 80} x2={x0 + 3.5 * sx + 16} y2={ys + 104} color={P.ac} width={1.6} />
      </>}
      <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={mode === "bare" ? P.warn : P.ok}>
        {mode === "bare" ? "dangling bonds: each one is a level in the gap" : mode === "chem" ? "bonds completed: far fewer levels in the gap" : "holes pile up at the surface, electrons are kept away"}
      </text>
    </svg>
  );
}

function PassivationSection() {
  const [mode, setMode] = useState("bare");
  const [ls, setLs] = useState(lg(13));
  const [ltb, setLtb] = useState(-3);
  const [wum, setWum] = useState(180);
  const s = 10 ** ls, tb = 10 ** ltb, w = wum * 1e-4, na = 1e16;
  const ts = tauSurf(w, s);
  const tEff = 1 / (1 / tb + 1 / ts);
  const st = steady(na, w, dn => 1 / (1 / tauRad(na, dn) + 1 / tauAug(na, dn) + 1 / tauSRH(na, dn, tb, tb) + 1 / tauSurf(w, s)));
  const W = 560, H = 330, pad = { l: 62, r: 30, t: 30, b: 50 };
  const ss = Array.from({ length: 61 }, (_, i) => 10 ** (-1 + i / 10));
  const effAt = x => 1 / (1 / tb + 1 / tauSurf(w, x));
  const marks = [
    { s: 0.5, label: "thermal SiO₂", color: P.ac },
    { s: 13, label: "Al₂O₃ on p-type", color: P.plum }
  ];
  return (
    <div>
      <Card color={P.ok} title="Healing the surface" formula="τ_s ≈ W/(2S) + W²/(π² D)">
        <Analogy>
          The cut edge of a piece of cloth frays, and every loose thread can catch on something. You can hem the edge so the threads are tied off, or you can put a fence along it so that nothing comes close enough to catch. Surface passivation does both to the cut edge of a silicon crystal: it ties off the broken bonds (chemical passivation) and it uses fixed charge to keep one kind of carrier away (field-effect passivation).
        </Analogy>
        <Prose>
          At the surface of a wafer each silicon atom has lost a neighbour, and the broken bond leaves a level in the gap. Electrons and holes recombine there as they do at a defect in the bulk. The rate is written as a surface recombination velocity S. Hydrogen from a SiNₓ or amorphous silicon layer, or a grown SiO₂, completes most of these bonds. Aluminium oxide adds a large fixed negative charge, which repels electrons from the surface of p-type silicon (Dingemans and Kessels 2012).
        </Prose>
        <SurfaceSketch mode={mode} />
        <Chips options={[{ id: "bare", label: "bare surface" }, { id: "chem", label: "chemical passivation" }, { id: "field", label: "field-effect passivation" }]} value={mode} onChange={setMode} color={P.ok} />
      </Card>

      <Card color={P.ac} title="How much the surface costs" formula="1/τ_eff = 1/τ_bulk + 1/τ_s">
        <Prose>
          The surface lifetime depends on how fast carriers recombine at the surface and how long they take to get there. For equal S on both faces, the approximation above is within a few percent of the exact solution (Sproul 1994). The shaded band is the range for surfaces without passivation, which depends on how the surface was treated (Ioffe database).
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <MAxes W={W} H={H} pad={pad} x0={-1} x1={5} y0={-7} y1={-1} xlog ylog yEvery={1} xLabel="surface recombination velocity S (cm/s)" yLabel="lifetime (s)">
            {({ X, Y }) => (
              <>
                <rect x={X(1e2)} y={pad.t} width={X(7e4) - X(1e2)} height={H - pad.t - pad.b} fill={tint(P.warn, "14")} />
                <text x={(X(1e2) + X(7e4)) / 2} y={pad.t + 16} textAnchor="middle" fontSize={12} fill={P.warn}>no passivation</text>
                <path d={path(ss.map(x => [X(x), Y(Math.min(tauSurf(w, x), 0.1))]))} fill="none" stroke={P.ok} strokeWidth={2} strokeDasharray="6 4" />
                <path d={path(ss.map(x => [X(x), Y(effAt(x))]))} fill="none" stroke={P.main} strokeWidth={2.8} />
                <line x1={X(1e-1)} y1={Y(tb)} x2={X(1e5)} y2={Y(tb)} stroke={P.warn} strokeWidth={1.2} strokeDasharray="3 4" />
                <text x={X(1e5) - 4} y={Y(tb) - 7} textAnchor="end" fontSize={12} fill={P.warn}>bulk lifetime</text>
                <text x={X(3e2)} y={Y(Math.min(tauSurf(w, 3e2), 0.1)) - 10} fontSize={12} fill={P.ok}>surface only</text>
                {marks.map(m => (
                  <g key={m.s}>
                    <line x1={X(m.s)} y1={Y(effAt(m.s)) + 7} x2={X(m.s)} y2={Y(10 ** -6.1)} stroke={m.color} strokeWidth={1} strokeDasharray="2 3" />
                    <circle cx={X(m.s)} cy={Y(effAt(m.s))} r={5.5} fill={m.color} stroke={T.panel} strokeWidth={1.5} />
                    <text x={X(m.s)} y={Y(10 ** -6.1) + 14} textAnchor="middle" fontSize={12} fill={m.color}>{m.label}</text>
                  </g>
                ))}
                <circle cx={X(s)} cy={Y(tEff)} r={7} fill={P.main} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Surface recombination velocity S" value={ls} min={-1} max={5} step={0.05} onChange={setLs} color={P.ok} unit=" cm/s" format={v => String(Number((10 ** v).toPrecision(2)))} />
            <SliderRow label="Bulk lifetime" value={ltb} min={-4} max={-2} step={0.05} onChange={setLtb} color={P.warn} format={v => time(10 ** v)} />
            <SliderRow label="Wafer thickness W" value={wum} min={50} max={300} step={5} onChange={setWum} color={P.stone} unit=" μm" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="τ_s" result={time(ts)} color={P.ok} />
            <CalcRow eq="τ_eff (bulk and surfaces)" result={time(tEff)} color={P.main} />
            <CalcRow eq="limited by" result={ts < tb ? "the surfaces" : "the bulk"} color={ts < tb ? P.ok : P.warn} />
            <CalcRow eq="implied V_oc, N_A = 10^16 cm^-3" result={`${st.ivoc.toFixed(3)} V`} color={P.ac} />
          </div>
        </div>
        <Note>
          Hoex et al. (2006) measured S = 13 cm/s for Al₂O₃ on p-type and 2 cm/s on n-type silicon, as good as the thermal oxide of record cells; a film of only 7 nm still gave 5 cm/s on n-type. A thermally grown oxide can reach 0.5 cm/s. Without passivation, S = 10<sup>4</sup> cm/s cuts the effective lifetime of a 180 μm wafer to about 2 μs, and the implied voltage falls from 0.71 to 0.56 V. Al₂O₃ is now used in laboratory and industrial cells alike (Dingemans and Kessels 2012).
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   10 — The J–V curve
   ════════════════════════════════════════════════════════════════ */
function JVSection() {
  const [jsc, setJsc] = useState(40);
  const [lj0, setLj0] = useState(-13);
  const [lj02, setLj02] = useState(-11);
  const [rs, setRs] = useState(0.5);
  const [lrsh, setLrsh] = useState(4);
  const c = useMemo(() => cellCurve(jsc / 1000, 10 ** lj0, 1, rs, 10 ** lrsh, 10 ** lj02), [jsc, lj0, lj02, rs, lrsh]);
  const vo = c.voc / VT25;
  const ff0 = (vo - Math.log(vo + 0.72)) / (vo + 1);
  const W = 560, H = 340, pad = { l: 62, r: 30, t: 40, b: 50 };
  return (
    <div>
      <Card color={P.main} title="Current, voltage and the maximum power point" formula="J = J_L − J_01 [exp(qV′/k_B T) − 1] − J_02 [exp(qV′/2k_B T) − 1] − V′/R_sh">
        <Analogy>
          Fill a bucket from a tap that runs at a fixed rate. The bucket has a hole near the bottom, and the higher the water, the faster it leaks. With no outlet the water rises until the leak matches the tap: that height is the open-circuit voltage. Draw water off and the level drops. The light current is the tap, the diode is the leak, and the useful power is the water you draw off times the height it comes from.
        </Analogy>
        <Prose>
          In the dark a solar cell is a diode. Under light it also carries the light-generated current J<sub>L</sub> in the reverse direction; at zero voltage the cell delivers the short-circuit current J<sub>sc</sub>, nearly equal to J<sub>L</sub>. The recombination is described by two diodes. The first, with ideality factor 1 and saturation current J<sub>01</sub>, stands for recombination in the neutral regions and at the surfaces: the lower J<sub>01</sub>, the higher the voltage. The second, with ideality factor 2 and saturation current J<sub>02</sub>, stands for recombination inside the depletion region and lowers mainly the fill factor. The series resistance R<sub>s</sub> of the fingers and contacts, which enters through V′ = V + J R<sub>s</sub>, and the shunt resistance R<sub>sh</sub> of leakage paths also cost fill factor. The calculation is at 25 °C under one sun, 100 mW/cm².
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "current J (mA/cm²)", color: P.ac }, { label: "power P (mW/cm²)", color: P.heat }]} />
          <Axes W={W} H={H} pad={pad} x0={0} x1={0.8} y0={0} y1={45} xLabel="voltage (V)" yLabel="mA/cm² or mW/cm²" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <rect x={X(0)} y={Y(c.jmp * 1000)} width={X(c.vmp) - X(0)} height={Y(0) - Y(c.jmp * 1000)} fill={tint(P.heat, "18")} stroke={P.heat} strokeWidth={0.8} strokeDasharray="3 3" />
                <path d={path(c.pts.map(([v, j]) => [X(v), Y(Math.max(0, j * 1000))]))} fill="none" stroke={P.ac} strokeWidth={2.8} />
                <path d={path(c.pts.map(([v, j]) => [X(v), Y(Math.max(0, v * j * 1000))]))} fill="none" stroke={P.heat} strokeWidth={2.4} />
                <circle cx={X(c.vmp)} cy={Y(c.jmp * 1000)} r={6} fill={P.main} stroke={T.panel} strokeWidth={2} />
                <text x={X(c.vmp) + (c.vmp > 0.45 ? -8 : 10)} y={Y(c.jmp * 1000) + (c.vmp > 0.45 ? 22 : -12)} textAnchor={c.vmp > 0.45 ? "end" : "start"} fontSize={12.5} fill={P.main}>maximum power point</text>
                <circle cx={X(0)} cy={Y(c.jsc0 * 1000)} r={5} fill={P.ac} />
                <text x={X(0) + 8} y={Y(c.jsc0 * 1000) - 8} fontSize={12.5} fill={P.ac}>{sv("J_sc")}</text>
                <circle cx={X(c.voc)} cy={Y(0)} r={5} fill={P.ac} />
                <text x={X(c.voc) + 9} y={Y(0) - 9} fontSize={12.5} fill={P.ac}>{sv("V_oc")}</text>
              </>
            )}
          </Axes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Light-generated current J_L" value={jsc} min={30} max={44} step={0.1} onChange={setJsc} color={P.ac} unit=" mA/cm²" format={v => v.toFixed(1)} />
            <SliderRow label="Saturation current J_01, ideality 1" value={lj0} min={-15} max={-11} step={0.05} onChange={setLj0} color={P.warn} unit=" A/cm²" format={pow10} />
            <SliderRow label="Saturation current J_02, ideality 2" value={lj02} min={-11} max={-7} step={0.05} onChange={setLj02} color={P.plum} unit=" A/cm²" format={pow10} />
            <SliderRow label="Series resistance R_s" value={rs} min={0} max={3} step={0.05} onChange={setRs} color={P.stone} unit=" Ω cm²" />
            <SliderRow label="Shunt resistance R_sh" value={lrsh} min={1} max={5} step={0.05} onChange={setLrsh} color={P.ok} unit=" Ω cm²" format={v => Number((10 ** v).toPrecision(2)).toLocaleString("en-US")} />
          </div>
          <div>
            <CalcRow eq="V_oc" result={`${(c.voc * 1000).toFixed(0)} mV`} color={P.ac} />
            <CalcRow eq="V_mp, J_mp" result={`${(c.vmp * 1000).toFixed(0)} mV, ${(c.jmp * 1000).toFixed(1)} mA/cm²`} color={P.main} />
            <CalcRow eq="fill factor FF = P_max/(V_oc J_sc)" result={`${(100 * c.ff).toFixed(1)}%`} color={P.plum} />
            <CalcRow eq="ideal FF from V_oc (Green 1981)" result={`${(100 * ff0).toFixed(1)}%`} color={P.stone} />
            <CalcRow eq="efficiency η = P_max / 100 mW/cm²" result={`${(100 * c.pmax * 1000 / 100).toFixed(1)}%`} color={P.heat} />
          </div>
        </div>
        <Note>
          Lowering J<sub>01</sub> by a factor of ten raises V<sub>oc</sub> by (k<sub>B</sub>T/q) ln 10 = 59 mV, about 9% of the voltage. This is why so much of silicon research goes into recombination: better passivation and contacts with less recombination push J<sub>01</sub> down. Green's empirical formula, FF = (v<sub>oc</sub> − ln(v<sub>oc</sub> + 0.72))/(v<sub>oc</sub> + 1) with v<sub>oc</sub> = qV<sub>oc</sub>/(k<sub>B</sub>T), gives the fill factor of an ideal diode without resistive losses. The gap between it and the computed fill factor is what R<sub>s</sub>, R<sub>sh</sub> and the second diode cost.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   11 — Efficiency limits
   ════════════════════════════════════════════════════════════════ */
const SQ_CURVE = Array.from({ length: 126 }, (_, i) => { const eg = 0.5 + 0.02 * i; return [eg, sqAt(eg).eta]; });
const SQ_BEST = SQ_CURVE.reduce((a, b) => (b[1] > a[1] ? b : a));

function LimitsSection() {
  const [eg, setEg] = useState(1.12);
  const r = sqAt(eg);
  const inc = 1000.37;
  const parts = [
    { label: "below the gap, not absorbed", v: inc - r.pabs, color: P.stone },
    { label: "heat, energy above the gap", v: r.pabs - eg * r.jsc, color: P.heat },
    { label: "voltage below the gap", v: (eg - r.voc) * r.jsc, color: P.plum },
    { label: "fill factor below 1", v: r.voc * r.jsc - r.pmax, color: P.ac },
    { label: "electric power", v: r.pmax, color: P.ok }
  ];
  const W = 560, H = 320, pad = { l: 62, r: 30, t: 30, b: 50 };
  const BW = 560, BH = 64;
  let acc = 0;
  const limits = [
    { label: "detailed balance at 1.12 eV", v: 100 * sqAt(1.12).eta, note: "this page", color: P.stone },
    { label: "Tiedje et al. 1984", v: 29.8, note: "Auger, textured", color: P.plum },
    { label: "Richter et al. 2013", v: 29.43, note: "110 μm, undoped", color: P.plum },
    { label: "Niewelt et al. 2022", v: 29.4, note: "revised Auger", color: P.plum },
    { label: "Lin et al. 2023, best cell", v: 26.81, note: "heterojunction", color: P.ok }
  ];
  const LW = 560, LH = 230, lx0 = 210, lx1 = 500;
  return (
    <div>
      <Card color={P.heat} title="Why no single cell can turn all the sunlight into power" formula="η_max = max over V of V [J_sc − J_{0,rad} (exp(qV/k_B T) − 1)] / P_in">
        <Analogy>
          A vending machine takes only coins of one size and gives no change. Coins that are too small fall through. Coins that are too big are accepted, but the extra value is lost. Pick a small slot and you take every coin but lose a lot on the big ones; pick a large slot and you keep the value of each coin but take few of them. A band gap is that slot, and the best compromise for sunlight sits near 1.3 eV.
        </Analogy>
        <Prose>
          Shockley and Queisser (1961) asked what a perfect cell can do. Photons below the gap pass through. Photons above it create one electron–hole pair each, and the energy above the gap is lost as heat within picoseconds. Even a perfect cell must emit light, since a body that absorbs also emits, and this unavoidable radiative recombination sets J<sub>0</sub> and limits the voltage. The curve is that calculation done here with the AM1.5G spectrum at 25 °C.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={0.5} x1={3} y0={0} y1={35} xLabel="band gap (eV)" yLabel="maximum efficiency (%)" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <path d={path(SQ_CURVE.map(([e, v]) => [X(e), Y(100 * v)]))} fill="none" stroke={P.heat} strokeWidth={2.6} />
                <circle cx={X(SQ_BEST[0])} cy={Y(100 * SQ_BEST[1])} r={5} fill={P.heat} />
                <text x={X(SQ_BEST[0]) + 10} y={Y(100 * SQ_BEST[1]) - 6} fontSize={12.5} fill={P.heat}>best: {(100 * SQ_BEST[1]).toFixed(1)}% at {SQ_BEST[0].toFixed(2)} eV</text>
                <line x1={X(1.12)} y1={Y(0)} x2={X(1.12)} y2={Y(100 * sqAt(1.12).eta)} stroke={P.warn} strokeDasharray="3 3" />
                <text x={X(1.12) - 6} y={Y(5)} textAnchor="end" fontSize={12.5} fill={P.warn}>Si</text>
                <circle cx={X(eg)} cy={Y(100 * r.eta)} r={7} fill={P.main} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </Axes>
        </svg>
        <SliderRow label="Band gap" value={eg} min={0.5} max={3} step={0.01} onChange={setEg} color={P.main} unit=" eV" />
        <svg viewBox={`0 0 ${BW} ${BH}`} style={figStyle(BW)}>
          {parts.map((p, i) => {
            const x = 20 + (acc / inc) * (BW - 40), w = (p.v / inc) * (BW - 40);
            acc += p.v;
            return (
              <g key={i}>
                <rect x={x} y={14} width={Math.max(0, w)} height={36} fill={tint(p.color, "88")} stroke={T.panel} strokeWidth={1} />
                {w > 44 && <text x={x + w / 2} y={37} textAnchor="middle" fontSize={13} fill={T.ink}>{(100 * p.v / inc).toFixed(0)}%</text>}
              </g>
            );
          })}
        </svg>
        <div style={boxes}>
          {parts.map((p, i) => <ResultBox key={i} label={p.label} value={`${(100 * p.v / inc).toFixed(1)}%`} color={p.color} />)}
        </div>
        <div style={two}>
          <div>
            <CalcRow eq="J_sc, every photon above the gap" result={`${(r.jsc / 10).toFixed(1)} mA/cm²`} color={P.ac} />
            <CalcRow eq="V_oc, radiative limit" result={`${r.voc.toFixed(3)} V`} color={P.plum} />
          </div>
          <div>
            <CalcRow eq="fill factor" result={`${(100 * r.ff).toFixed(1)}%`} color={P.ac} />
            <CalcRow eq="efficiency" result={`${(100 * r.eta).toFixed(1)}%`} color={P.ok} />
          </div>
        </div>
        <Note>
          The calculation gives 33.7% at 1.34 eV and 33.4% for the 1.12 eV gap of silicon; Rühle (2016) tabulates the same limit for every band gap. The two biggest losses, light below the gap and heat above it, do not depend on the quality of the material at all. They are the reason for tandem cells, which stack two absorbers so that each photon meets a gap close to its own energy.
        </Note>
      </Card>

      <Card color={P.plum} title="Silicon's own limit, and how close cells have come">
        <Prose>
          A real silicon cell cannot reach 33.4%. The gap is indirect, so the wafer must be thick to absorb the light, and in a thick wafer full of carriers Auger recombination is far faster than radiative recombination. Free carriers also absorb some of the infrared light. Including these intrinsic losses lowers the limit to about 29.4%. The best cells are within three percentage points of it.
        </Prose>
        <svg viewBox={`0 0 ${LW} ${LH}`} style={figStyle(LW)}>
          {limits.map((l, i) => {
            const y = 24 + i * 40, x = lx0 + (l.v / 35) * (lx1 - lx0);
            return (
              <g key={i}>
                <text x={lx0 - 10} y={y + 5} textAnchor="end" fontSize={12.5} fill={T.ink}>{l.label}</text>
                <text x={lx0 - 10} y={y + 20} textAnchor="end" fontSize={11.5} fill={T.muted}>{l.note}</text>
                <rect x={lx0} y={y - 9} width={x - lx0} height={20} rx={3} fill={tint(l.color, "66")} />
                <text x={x + 6} y={y + 6} fontSize={12.5} fill={l.color} fontWeight={600}>{l.v.toFixed(l.v === 29.8 || l.v === 29.4 ? 1 : 2)}%</text>
              </g>
            );
          })}
          <line x1={lx0} y1={10} x2={lx0} y2={LH - 10} stroke={T.ink} strokeWidth={1} />
        </svg>
        <Note>
          The record cells lose the remaining few percent to reflection and shading at the front, to recombination at the contacts, and to resistance. Each of the cell designs in the next topics removes one of these losses.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   12 — Cell architectures
   ════════════════════════════════════════════════════════════════ */
const C_N_ = P.ac, C_P_ = P.warn, C_DI = P.plum, C_CT = P.ok, C_ME = P.stone, C_AL = P.heat;
const ARCH = [
  { id: "bsf", label: "Al-BSF", name: "Aluminium back surface field",
    rows: [
      { label: "silver fingers", color: C_ME, h: 0, kind: "fingers" },
      { label: "SiNₓ anti-reflection", color: C_DI, h: 9 },
      { label: "n⁺ emitter", color: C_N_, h: 11 },
      { label: "p-type wafer", color: C_P_, h: 92 },
      { label: "p⁺ back surface field", color: C_AL, h: 11 },
      { label: "aluminium", color: C_ME, h: 15 }
    ],
    info: [["Front", "SiNₓ over a phosphorus emitter, screen-printed silver"], ["Rear", "aluminium over the whole back, alloyed during firing into a p⁺ layer"], ["Wafer", "p-type"], ["Milestone", "the simple screen-printed cell, developed in the 1970s, on which industrial production was built (PVEducation)"]] },
  { id: "perc", label: "PERC", name: "Passivated emitter and rear cell",
    rows: [
      { label: "silver fingers", color: C_ME, h: 0, kind: "fingers" },
      { label: "SiNₓ anti-reflection", color: C_DI, h: 9 },
      { label: "n⁺ emitter", color: C_N_, h: 11 },
      { label: "p-type wafer", color: C_P_, h: 92 },
      { label: "Al₂O₃/SiNₓ, local openings", color: C_DI, h: 11, kind: "open" },
      { label: "aluminium, local p⁺", color: C_ME, h: 15 }
    ],
    info: [["Front", "as in the Al-BSF cell"], ["Rear", "a passivating dielectric that also reflects light, opened only where the aluminium makes contact"], ["Wafer", "p-type"], ["Milestone", "22.8%, the first PERC cell (Blakers et al. 1989)"]] },
  { id: "topcon", label: "TOPCon", name: "Tunnel-oxide passivated contact",
    rows: [
      { label: "silver fingers", color: C_ME, h: 0, kind: "fingers" },
      { label: "passivation and anti-reflection", color: C_DI, h: 9 },
      { label: "p⁺ boron emitter", color: C_P_, h: 11 },
      { label: "n-type wafer", color: C_N_, h: 88 },
      { label: "ultrathin SiO₂", color: C_DI, h: 4 },
      { label: "n⁺ polysilicon", color: C_CT, h: 11 },
      { label: "rear metal", color: C_ME, h: 12 }
    ],
    info: [["Front", "boron emitter, passivated, with a silver grid"], ["Rear", "a doped polysilicon layer on an ultrathin oxide: electrons pass, holes are kept away, and the metal never touches the wafer"], ["Wafer", "n-type"], ["Milestone", "23.0% with the first such rear contact (Feldmann et al. 2014); 26.0% for a cell contacted on both sides (Richter et al. 2021)"]] },
  { id: "shj", label: "Heterojunction", name: "Silicon heterojunction",
    rows: [
      { label: "silver fingers", color: C_ME, h: 0, kind: "fingers" },
      { label: "transparent conductive oxide", color: C_AL, h: 9 },
      { label: "n-type a-Si:H", color: C_N_, h: 6 },
      { label: "intrinsic a-Si:H", color: C_CT, h: 6 },
      { label: "n-type wafer", color: C_N_, h: 82 },
      { label: "intrinsic a-Si:H", color: C_CT, h: 6 },
      { label: "p-type a-Si:H", color: C_P_, h: 6 },
      { label: "transparent conductive oxide", color: C_AL, h: 9 },
      { label: "silver fingers", color: C_ME, h: 0, kind: "rearfingers" }
    ],
    info: [["Front and rear", "a few nanometres of intrinsic amorphous silicon, a doped amorphous layer and a transparent oxide on each side"], ["Why it works", "the metal and the doped layers are kept off the crystal surface, so the contacts recombine very little"], ["Wafer", "n-type"], ["Milestone", "26.81% with a fill factor of 86.59% on a 274 cm² cell (Lin et al. 2023)"]] },
  { id: "ibc", label: "Back contact", name: "Interdigitated back contact",
    rows: [
      { label: "anti-reflection, no metal", color: C_DI, h: 9 },
      { label: "n⁺ front surface field", color: C_N_, h: 8 },
      { label: "n-type wafer", color: C_N_, h: 94 },
      { label: "p⁺ and n⁺ side by side", color: C_P_, h: 12, kind: "split" },
      { label: "two interleaved contacts", color: C_ME, h: 14, kind: "splitm" }
    ],
    info: [["Front", "no metal at all, so nothing shades the cell"], ["Rear", "electron and hole contacts as interleaved fingers"], ["Wafer", "n-type, with a long lifetime, since carriers made near the front must cross the whole wafer"], ["Milestone", "above 26% for a heterojunction back-contact cell (Yoshikawa et al. 2017)"]] }
];

function ArchStack({ arch }) {
  const W = 560, x0 = 40, x1 = 340, lx = 372;
  let y = 46;
  const items = [];
  arch.rows.forEach((r, i) => {
    if (r.kind === "fingers") {
      items.push({ r, i, y0: 26, y1: 46 });
      return;
    }
    if (r.kind === "rearfingers") {
      items.push({ r, i, y0: y, y1: y + 20 });
      y += 20;
      return;
    }
    items.push({ r, i, y0: y, y1: y + r.h });
    y += r.h;
  });
  const H = y + 30;
  // spread the labels so that they never overlap
  const ly = items.map(it => (it.y0 + it.y1) / 2);
  for (let k = 1; k < ly.length; k++) if (ly[k] < ly[k - 1] + 17) ly[k] = ly[k - 1] + 17;
  const shift = Math.max(0, ly[ly.length - 1] - (H - 14));
  const lys = ly.map(v => v - shift);
  for (let k = lys.length - 2; k >= 0; k--) if (lys[k] > lys[k + 1] - 17) lys[k] = lys[k + 1] - 17;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
      {items.map(({ r, i, y0, y1 }) => {
        const fill = tint(r.color, "55");
        let shape;
        if (r.kind === "fingers") {
          shape = [90, 190, 290].map(x => <path key={x} d={`M ${x - 11} ${y1} Q ${x - 11} ${y0} ${x} ${y0} Q ${x + 11} ${y0} ${x + 11} ${y1} Z`} fill={tint(r.color, "bb")} />);
        } else if (r.kind === "rearfingers") {
          shape = [90, 190, 290].map(x => <path key={x} d={`M ${x - 11} ${y0} Q ${x - 11} ${y1} ${x} ${y1} Q ${x + 11} ${y1} ${x + 11} ${y0} Z`} fill={tint(r.color, "bb")} />);
        } else if (r.kind === "open") {
          shape = [[x0, 110], [130, 240], [260, x1]].map(([a, b]) => <rect key={a} x={a} y={y0} width={b - a} height={y1 - y0} fill={fill} />);
        } else if (r.kind === "split" || r.kind === "splitm") {
          const n = 6, w = (x1 - x0) / n;
          shape = Array.from({ length: n }, (_, k) => {
            const col = r.kind === "split" ? (k % 2 ? C_N_ : C_P_) : C_ME;
            const pad = r.kind === "splitm" ? 6 : 0;
            return <rect key={k} x={x0 + k * w + pad} y={y0} width={w - 2 * pad} height={y1 - y0} fill={tint(col, r.kind === "splitm" ? "bb" : "66")} />;
          });
        } else {
          shape = <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={fill} />;
        }
        return (
          <g key={i}>
            {shape}
            <line x1={x1 + 4} y1={(y0 + y1) / 2} x2={lx - 6} y2={lys[i]} stroke={tint(r.color, "aa")} strokeWidth={1} />
            <text x={lx} y={lys[i] + 4} fontSize={12.5} fill={T.ink}>{r.label}</text>
          </g>
        );
      })}
      <text x={(x0 + x1) / 2} y={H - 8} textAnchor="middle" fontSize={12} fill={T.muted}>light enters from the top; not to scale</text>
    </svg>
  );
}

function ArchitecturesSection() {
  const [id, setId] = useState("perc");
  const A = ARCH.find(a => a.id === id);
  return (
    <div>
      <Card color={P.ok} title="Five ways to build a silicon cell">
        <Analogy>
          Cars have kept four wheels and an engine for a century, but almost every other part has been redesigned many times. Silicon cells are the same: every design below uses the same wafer and the same junction physics. What changes is how the surfaces are passivated and how the contacts take out the charge without letting it recombine.
        </Analogy>
        <Prose>
          From left to right, each design removes one more loss: recombination at the rear surface (PERC), at the metal contacts (passivated contacts and heterojunctions), and finally the shadow of the front metal (back contacts).
        </Prose>
        <Chips options={ARCH.map(a => ({ id: a.id, label: a.label }))} value={id} onChange={setId} color={P.ok} />
        <div style={{ textAlign: "center", fontSize: 15.5, fontWeight: 500, color: P.ok, margin: "4px 0 8px" }}>{A.name}</div>
        <ArchStack arch={A} />
        {A.info.map(([k, v]) => <InfoRow key={k} label={k} value={v} />)}
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   13 — From sand to module
   ════════════════════════════════════════════════════════════════ */
const STEPS = [
  { t: "Quartz to silicon", l: ["Quartz", "to silicon"], text: "High-purity quartz rock is reduced with carbon in an electrode arc furnace at 1500 to 2000 °C, SiO₂ + 2C → Si + 2CO. The product, metallurgical-grade silicon, is about 98% pure, far too impure for a solar cell." },
  { t: "Purification", l: ["Purification", "(Siemens)"], text: "Powdered silicon reacts with HCl at 300 °C to give trichlorosilane, SiHCl₃, which boils at 31.8 °C and is distilled until electrically active impurities are below one part per billion. SiHCl₃ and hydrogen then react at 1100 °C for about 200 to 300 hours, and pure silicon grows on thin rods to 150 to 200 mm across." },
  { t: "Crystal growth", l: ["Crystal", "growth (Cz)"], text: "The polysilicon is melted in a quartz crucible. A seed crystal is dipped into the melt and slowly pulled up while it turns, and a single-crystal ingot grows from it (the Czochralski method, 1918). The crucible adds about 10¹⁸ oxygen atoms per cm³." },
  { t: "Wafering", l: ["Wafer", "slicing"], text: "The ingot is cut into blocks and sliced into thin wafers with a wire saw." },
  { t: "Texturing", l: ["Surface", "texture"], text: "An etch that attacks some crystal planes faster than others leaves a surface of random pyramids on wafers with the right orientation. Light reflected from one pyramid face hits the next, so less is lost." },
  { t: "Emitter", l: ["Phosphorus", "diffusion"], text: "A coating that contains phosphorus is applied, and the wafers travel through a belt furnace for about an hour. Phosphorus diffuses a short distance into the surface and forms the n⁺ emitter. An acid etch then removes the glassy layer left by the diffusion." },
  { t: "Coating", l: ["SiNₓ", "coating"], text: "Silicon nitride is deposited from silane and ammonia in a plasma-enhanced CVD reactor. The film is rich in hydrogen, SiNₓ:H, which passivates the surface, and its thickness gives the cell its blue colour." },
  { t: "Metallisation", l: ["Print and", "fire contacts"], text: "Silver fingers 100 to 200 μm wide and about 3 mm apart are screen-printed on the front, aluminium on the back. In a short firing step the silver paste etches through the nitride and contacts the emitter, and the aluminium alloys into the rear." },
  { t: "Module", l: ["Module", "assembly"], text: "Each cell gives only about 0.5 V, so cells are connected in series with flat wires called tabs. The connected cells are then encapsulated into a module that protects them from the weather." }
];

function ManufacturingSection() {
  const [k, setK] = useState(0);
  const W = 560, H = 318, bw = 148, bh = 70, gx = 38, gy = 34, x0 = (W - 3 * bw - 2 * gx) / 2, y0 = 22;
  const pos = i => { const row = Math.floor(i / 3), col = row % 2 ? 2 - (i % 3) : i % 3; return [x0 + col * (bw + gx), y0 + row * (bh + gy)]; };
  return (
    <div>
      <Card color={P.stone} title="From sand to a module on the roof" formula="SiO₂ → Si (98%) → Si (< 1 ppb impurities) → wafer → cell → module">
        <Analogy>
          Making a solar cell is like making a fine wine from grapes. The raw material is everywhere, but most of the value comes from careful purification, a single crystal grown without flaws, and a long chain of steps, each of which can spoil what came before.
        </Analogy>
        <Prose>
          The chain starts with one of the most common materials on Earth and ends with one of the purest. Click a step to read what happens in it. The facts on this page follow the PVEducation course on silicon cell manufacturing.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          {STEPS.map((s, i) => {
            if (i === STEPS.length - 1) return null;
            const [ax, ay] = pos(i), [bx, by] = pos(i + 1);
            const sameRow = ay === by;
            return sameRow
              ? <Arrow key={`a${i}`} x1={ax < bx ? ax + bw + 3 : ax - 3} y1={ay + bh / 2} x2={ax < bx ? bx - 4 : bx + bw + 4} y2={by + bh / 2} color={T.muted} width={1.6} />
              : <Arrow key={`a${i}`} x1={ax + bw / 2} y1={ay + bh + 3} x2={bx + bw / 2} y2={by - 4} color={T.muted} width={1.6} />;
          })}
          {STEPS.map((s, i) => {
            const [x, y] = pos(i), on = i === k;
            return (
              <g key={i} onClick={() => setK(i)} style={{ cursor: "pointer" }}>
                <rect x={x} y={y} width={bw} height={bh} rx={8} fill={on ? tint(P.main, "22") : T.panel} stroke={on ? P.main : T.border} strokeWidth={on ? 2 : 1.2} />
                <text x={x + bw / 2} y={y + bh / 2 - 4} textAnchor="middle" fontSize={13.5} fill={on ? P.main : T.ink} fontWeight={on ? 600 : 400}>{i + 1}. {s.l[0]}</text>
                <text x={x + bw / 2} y={y + bh / 2 + 15} textAnchor="middle" fontSize={13.5} fill={on ? P.main : T.ink} fontWeight={on ? 600 : 400}>{s.l[1]}</text>
              </g>
            );
          })}
        </svg>
        <Note title={`${k + 1}. ${STEPS[k].t}.`}>{STEPS[k].text}</Note>
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 10 }}>
          <button onClick={() => setK(Math.max(0, k - 1))} disabled={k === 0} style={{ padding: "6px 16px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.bg, color: k === 0 ? T.muted : T.ink, cursor: k === 0 ? "default" : "pointer", fontFamily: "inherit", fontSize: 14 }}>← previous step</button>
          <button onClick={() => setK(Math.min(STEPS.length - 1, k + 1))} disabled={k === STEPS.length - 1} style={{ padding: "6px 16px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.bg, color: k === STEPS.length - 1 ? T.muted : T.ink, cursor: k === STEPS.length - 1 ? "default" : "pointer", fontFamily: "inherit", fontSize: 14 }}>next step →</button>
        </div>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   14 — Degradation
   ════════════════════════════════════════════════════════════════ */
const DEGR = [
  { id: "lid", label: "LID (boron–oxygen)", rows: [
    ["What happens", "the bulk lifetime drops within the first minutes to hours of sunlight"],
    ["Where", "boron-doped Czochralski wafers, which contain both boron and oxygen"],
    ["Cause", "boron–oxygen recombination centres, linear in boron and quadratic in oxygen (Bothe and Schmidt 2006)"],
    ["What helps", "gallium instead of boron, or phosphorus-doped n-type wafers"]] },
  { id: "letid", label: "LeTID", rows: [
    ["What happens", "a loss that appears when cells are illuminated at elevated temperature"],
    ["Where", "first reported for multicrystalline silicon cells and modules (Kersten et al. 2015)"],
    ["Difference from LID", "it needs elevated temperature as well as light, as its name says: light and elevated temperature induced degradation"]] },
  { id: "pid", label: "PID (high voltage)", rows: [
    ["What happens", "power drops in modules that sit at a large voltage relative to their grounded frame (Pingel et al. 2010)"],
    ["Where", "p-type cells at the negative end of a string, biased negatively against the frame"],
    ["Cause", "sodium ions from the glass drift toward the cell; in the shunting type they decorate stacking faults that cross the junction (Naumann et al. 2014, Luo et al. 2017)"],
    ["What helps", "grounding the string so that the cells are not negative to the frame, as the figure below shows"]] }
];

function DegradationSection() {
  const [m, setM] = useState("pid");
  const [nm, setNm] = useState(20);
  const [vm, setVm] = useState(40);
  const [gnd, setGnd] = useState("mid");
  const [rate, setRate] = useState(0.5);
  const [yrs, setYrs] = useState(25);
  const D = DEGR.find(d => d.id === m);
  const total = nm * vm;
  const off = gnd === "neg" ? 0 : gnd === "pos" ? total : total / 2;
  const v = Array.from({ length: nm }, (_, i) => (i + 0.5) * vm - off);
  const neg = v.filter(x => x < 0).length;
  const W = 560, H = 300, pad = { l: 66, r: 24, t: 24, b: 46 };
  const vHi = Math.max(150, ...v) * 1.3, vLo = Math.min(-150, ...v) * 1.3;
  const W2 = 560, H2 = 280, pad2 = { l: 62, r: 30, t: 24, b: 46 };
  const left = 100 - rate * yrs;
  const yLo = Math.min(80, Math.floor((100 - rate * 30) / 10) * 10 - 10);
  return (
    <div>
      <Card color={P.warn} title="How silicon cells lose power in the field">
        <Analogy>
          A new car loses a little performance every year from ordinary wear, but some faults show up early and suddenly. Solar modules are similar. A slow, steady loss is expected over decades. A few specific mechanisms can take a larger bite, and each has a known cause and a known fix.
        </Analogy>
        <Chips options={DEGR.map(d => ({ id: d.id, label: d.label }))} value={m} onChange={setM} color={P.warn} />
        {D.rows.map(([k, val]) => <InfoRow key={k} label={k} value={val} />)}
      </Card>

      <Card color={P.plum} title="Potential-induced degradation and the string voltage" formula="V_module = (i − ½) V_m − V_ground">
        <Prose>
          Modules are wired in series into strings, so their voltages add up. The frames are grounded, which means every module sits at its own voltage relative to its frame. Where that voltage is strongly negative, sodium ions in the glass are pulled toward p-type cells. Choose how the string is grounded and watch which modules end up below zero.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={0} x1={nm} y0={vLo} y1={vHi} xLabel="module position along the string" yLabel="voltage to the frame (V)" yTicksN={5}
            xTicks={[{ v: 0.5, label: "1" }, { v: nm - 0.5, label: String(nm) }]}>
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(0)} x2={X(nm)} y2={Y(0)} stroke={T.ink} strokeWidth={1} />
                {v.map((x, i) => (
                  <rect key={i} x={X(i) + 1.5} y={Math.min(Y(x), Y(0))} width={Math.max(1, X(1) - X(0) - 3)} height={Math.abs(Y(x) - Y(0))} fill={x < 0 ? tint(P.warn, "aa") : tint(P.ok, "88")} />
                ))}
                <text x={X(nm / 2)} y={Y(vHi) + 14} textAnchor="middle" fontSize={12.5} fill={P.ok}>positive to the frame</text>
                <text x={X(nm / 2)} y={Y(vLo) - 8} textAnchor="middle" fontSize={12.5} fill={P.warn}>negative to the frame: PID risk for p-type cells</text>
              </>
            )}
          </Axes>
        </svg>
        <Chips options={[{ id: "neg", label: "negative end grounded" }, { id: "mid", label: "centre at ground" }, { id: "pos", label: "positive end grounded" }]} value={gnd} onChange={setGnd} color={P.plum} />
        <div style={two}>
          <div>
            <SliderRow label="Modules in the string" value={nm} min={10} max={30} step={1} onChange={setNm} color={P.stone} format={v => v.toFixed(0)} />
            <SliderRow label="Voltage per module V_m" value={vm} min={30} max={50} step={1} onChange={setVm} color={P.stone} unit=" V" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="string voltage" result={`${total.toFixed(0)} V`} color={P.stone} />
            <CalcRow eq="most negative module" result={`${Math.min(...v).toFixed(0)} V`} color={P.warn} />
            <CalcRow eq="modules below zero" result={`${neg} of ${nm}`} color={P.warn} />
          </div>
        </div>
      </Card>

      <Card color={P.ok} title="The slow loss over decades" formula="P(t) = P_0 (1 − r t)">
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Axes W={W2} H={H2} pad={pad2} x0={0} x1={30} y0={yLo} y1={100} xLabel="years in the field" yLabel="power (% of new)" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <path d={path([[X(0), Y(100)], [X(30), Y(100 - rate * 30)]])} fill="none" stroke={P.ok} strokeWidth={2.6} />
                <line x1={X(yrs)} y1={Y(yLo)} x2={X(yrs)} y2={Y(left)} stroke={P.main} strokeDasharray="3 3" />
                <circle cx={X(yrs)} cy={Y(left)} r={6.5} fill={P.main} stroke={T.panel} strokeWidth={2} />
                <text x={X(yrs) + (yrs > 12 ? -10 : 10)} y={yrs > 12 ? Y(left) + 24 : Math.max(22, Y(left) - 14)} textAnchor={yrs > 12 ? "end" : "start"} fontSize={12.5} fill={P.main}>{left.toFixed(1)}% after {yrs} years</text>
              </>
            )}
          </Axes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Degradation rate r" value={rate} min={0.1} max={2} step={0.05} onChange={setRate} color={P.ok} unit=" %/year" />
            <SliderRow label="Years" value={yrs} min={0} max={30} step={1} onChange={setYrs} color={P.main} format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="power left" result={`${left.toFixed(1)}%`} color={P.main} />
            <CalcRow eq="energy, relative to no loss" result={`${(100 - rate * yrs / 2).toFixed(1)}%`} color={P.ok} />
          </div>
        </div>
        <Note>
          Jordan and Kurtz collected nearly 2000 degradation rates measured in the field over 40 years and found a median of 0.5% per year. At that rate a module keeps 87.5% of its power after 25 years.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   15 — Movie
   ════════════════════════════════════════════════════════════════ */
function SiMovieSection() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Prose>
        The movie follows one photon through a silicon cell in nine short scenes: sunlight, absorption across the indirect gap, the p–n junction, collection at the contacts, the ways carriers are lost, surface passivation and the J–V curve. Press play, or pick a scene from the list under the player.
      </Prose>
      <div style={{ maxWidth: 980, margin: "0 auto", width: "100%", borderRadius: 14, overflow: "hidden", border: `2px solid ${tint(P.heat, "50")}`, boxShadow: `0 4px 24px ${tint(P.heat, "20")}` }}>
        <SiMovieModule />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   16 — Big questions
   ════════════════════════════════════════════════════════════════ */
const SI_FAQ = [
  { q: "SQ1. Why use silicon when direct-gap materials absorb light so much better?", a: [
    "A direct-gap absorber such as CdTe or GaAs needs only a few micrometres of material, and silicon needs a wafer over a hundred micrometres thick. Absorption is not the only thing that matters, though.",
    "Silicon is made from one of the most abundant materials on Earth, it is not toxic, it is stable in sunlight for decades, and its oxide and nitride passivate it well. The weak absorption that comes with the indirect gap also makes radiative recombination slow, so carriers live long enough to cross a thick wafer." ] },
  { q: "SQ2. Why are solar cells blue or black?", a: [
    "Bare silicon is grey and shiny because it reflects over 30% of light. The silicon nitride coating is tuned for minimum reflection near 600 nm, so it reflects mostly the blue end of the spectrum and the cell looks blue.",
    "A textured surface under the coating sends most of the remaining reflection back into the cell, so a textured cell looks darker still. The anti-reflection topic lets you change the coating and see which colours are reflected." ] },
  { q: "SQ3. Why does a hot cell give less power?", a: [
    "The current changes little with temperature, but the voltage drops. As the crystal warms, the intrinsic carrier density rises steeply, so the dark saturation current J₀ grows and the open-circuit voltage falls.",
    "This is why modules are rated at 25 °C and why a module on a hot roof in summer delivers less than its label, even though the sun is strong." ] },
  { q: "SQ4. Why is the industry moving to n-type wafers?", a: [
    "Two reasons. Phosphorus-doped n-type wafers do not suffer the boron–oxygen degradation of boron-doped p-type wafers. And common metal impurities such as interstitial iron capture electrons far more readily than holes, so they hurt p-type silicon, where electrons are the minority carriers, much more than n-type (Macdonald and Geerligs 2004).",
    "Passivated-contact, heterojunction and back-contact cells, the designs behind the highest efficiencies, are usually built on n-type wafers." ] },
  { q: "SQ5. How thin could a silicon wafer be?", a: [
    "With good light trapping a much thinner wafer absorbs almost as much light as a thick one, and a thinner wafer loses fewer carriers in its volume. Richter et al. found the highest limiting efficiency, 29.43%, for a wafer of about 110 μm.",
    "In practice the wafer also has to survive sawing, handling and soldering, and thin wafers break more easily. The light-trapping topic shows how much light a thin wafer keeps." ] },
  { q: "SQ6. What keeps real cells below the 29.4% limit?", a: [
    "Light lost to reflection and to the shadow of the front metal, recombination at the contacts and at defects in the wafer, and resistance in the fingers and contacts.",
    "Each major cell design attacks one of these: PERC passivates the rear, passivated contacts and heterojunctions stop recombination at the metal, and back-contact cells remove the shadow from the front." ] },
  { q: "SQ7. What is a tandem cell?", a: [
    "A tandem stacks a cell with a wider band gap on top of a silicon cell. The top cell uses the blue and green photons at a higher voltage, and the red and infrared light passes through to the silicon underneath.",
    "Because each photon meets a gap closer to its own energy, less is lost as heat, and a tandem can exceed the single-junction limit. Perovskite on silicon is one such combination." ] },
  { q: "SQ8. How long does a silicon module last?", a: [
    "Field data gathered over 40 years give a median power loss of 0.5% per year (Jordan and Kurtz 2013). At that rate a module still delivers 87.5% of its original power after 25 years.",
    "Besides this slow loss, a module can fail in its package: cracked cells, discoloured encapsulant, delamination, a failed junction box, or potential-induced degradation when the system is grounded the wrong way (Köntges et al. 2014)." ] }
];

function SiFAQSection() {
  const [open, setOpen] = useState("SQ1");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {SI_FAQ.map((item, i) => {
        const id = item.q.split(".")[0];
        const color = [P.main, P.ac, P.heat, P.op, P.plum, P.ok, P.warn, P.stone][i % 8];
        return (
          <Accordion key={id} title={item.q} color={color} isOpen={open === id} onClick={() => setOpen(open === id ? null : id)}>
            {item.a.map((p, k) => <div key={k} style={{ fontSize: 14.5, lineHeight: 1.8, color: T.ink, margin: k ? "10px 0 0" : 0 }}>{p}</div>)}
          </Accordion>
        );
      })}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   Sections and module
   ════════════════════════════════════════════════════════════════ */
const SI_BLOCKS = [
  { id: "material", label: "Silicon and Light", color: P.heat },
  { id: "carriers", label: "Charge Carriers", color: P.ac },
  { id: "device", label: "The Working Cell", color: P.main },
  { id: "making", label: "Making and Ageing", color: P.ok },
  { id: "bigq", label: "Big Questions", color: P.stone }
];

const SI_SECTIONS = [
  { id: "why", block: "material", label: "Why Silicon?", Component: WhySiliconSection,
    nextReason: "Everything a cell does starts with the crystal. The next topic looks at how silicon atoms bond and why its band gap is indirect." },
  { id: "band", block: "material", label: "Crystal & Band Gap", Component: CrystalBandSection,
    nextReason: "An indirect gap means weak absorption near the band edge. The next topic shows how deep each colour of light gets into the wafer." },
  { id: "absorb", block: "material", label: "Light Absorption", Component: AbsorptionSection,
    nextReason: "A bare wafer reflects a third of the light and lets the infrared out through the back. The next topic shows how coatings and texture keep it in." },
  { id: "trap", block: "material", label: "Reflection & Light Trapping", Component: LightTrappingSection,
    nextReason: "Absorbed light makes electrons and holes. To use them the cell needs n-type and p-type regions, which come from doping." },
  { id: "doping", block: "carriers", label: "Doping: n-type and p-type", Component: DopingSection,
    nextReason: "Putting n-type and p-type silicon side by side makes the junction that separates the charges." },
  { id: "junction", block: "carriers", label: "The p–n Junction", Component: JunctionSection,
    nextReason: "Most carriers are made far from the junction and must diffuse to it. The next topic asks how long they survive on the way." },
  { id: "recomb", block: "carriers", label: "Recombination & Lifetime", Component: RecombinationSection,
    nextReason: "In real wafers the shortest lifetimes usually come from impurities and defects. The next topic looks at what makes a defect harmful." },
  { id: "deep", block: "carriers", label: "Deep-Level Defects", Component: DeepDefectsSection,
    nextReason: "The surface of the wafer is the largest defect of all. The next topic shows how it is passivated." },
  { id: "passiv", block: "carriers", label: "Surface Passivation", Component: PassivationSection,
    nextReason: "With absorption, separation and recombination in place, the next topic puts them together into the current–voltage curve of a cell." },
  { id: "jv", block: "device", label: "The J–V Curve", Component: JVSection,
    nextReason: "Even a perfect cell cannot convert all the light. The next topic finds the limits, first for any material and then for silicon." },
  { id: "limits", block: "device", label: "Efficiency Limits", Component: LimitsSection,
    nextReason: "Real cells close the gap to the limit one loss at a time. The next topic compares the cell designs that did it." },
  { id: "arch", block: "making", label: "Cell Architectures", Component: ArchitecturesSection,
    nextReason: "Every design starts from the same wafer. The next topic follows silicon from quartz to a finished module." },
  { id: "make", block: "making", label: "From Sand to Module", Component: ManufacturingSection,
    nextReason: "Once in the field, a module has to last for decades. The next topic covers how silicon cells lose power and why." },
  { id: "degrade", block: "making", label: "Degradation: LID, LeTID, PID", Component: DegradationSection,
    nextReason: "The movie replays the life of one photon in the cell, from the sun to the J–V curve." },
  { id: "movie", block: "making", label: "Silicon Solar Cell Movie", Component: SiMovieSection,
    nextReason: "The last topic collects questions that come up often about silicon solar cells and answers them briefly." },
  { id: "faq", block: "bigq", label: "Big Questions", Component: SiFAQSection }
];

export default function SiSolarModule({ references = [] }) {
  const [active, setActive] = useState(SI_SECTIONS[0].id);
  const sec = SI_SECTIONS.find(s => s.id === active) || SI_SECTIONS[0];
  const { Component } = sec;
  return (
    <ChapterShell blocks={SI_BLOCKS} sections={SI_SECTIONS} active={active} onSelect={setActive} references={references}>
      <Component />
    </ChapterShell>
  );
}
