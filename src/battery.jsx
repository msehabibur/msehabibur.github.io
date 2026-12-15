import { useState, useMemo, useRef, useEffect } from "react";
import { tint } from "./blogPalette.js";
import ChapterShell from "./chapter_shell.jsx";
import BatteryMovieModule from "./battery_movie.jsx";
import {
  T, P, niceTicks, niceMax, sv, useFrame, Card, Analogy, Prose, Note, SliderRow, CalcRow, InfoRow, Chips, Accordion,
  figStyle, two, minus, path, Arrow
} from "./chapter_kit.jsx";
import {
  KB, rate, ELECTRODES, molarMass, capacity, rsG, binodal, rsVoltage, lowerHull, hullSteps,
  mdRun, arrheniusFit, makeLG, stepLG, lgMSD, lgMeasure, makeChannels, reachable, layeredD
} from "./battery_sim.js";

/* ─── Formatting and plot helpers ─── */
const lg = Math.log10;
const mant = v => { const e = Math.floor(lg(Math.abs(v)) + 1e-9); return [v / 10 ** e, e]; };
// a number in plain or scientific form, as HTML
const sci = (v, d = 1) => {
  if (!Number.isFinite(v)) return "∞";
  if (v === 0) return "0";
  const [m, e] = mant(v);
  if (e >= -2 && e <= 3) return String(Number(v.toPrecision(d + 1)));
  const ms = m.toFixed(d);
  return <>{Number(ms) === 1 ? "" : `${ms} × `}10<sup>{minus(String(e))}</sup></>;
};
const fmtTime = s => {
  if (!Number.isFinite(s)) return "never";
  const p = v => String(Number(v.toPrecision(2)));
  if (s < 1e-6) return `${p(s * 1e9)} ns`;
  if (s < 1e-3) return `${p(s * 1e6)} μs`;
  if (s < 1) return `${p(s * 1e3)} ms`;
  if (s < 120) return `${p(s)} s`;
  if (s < 7200) return `${p(s / 60)} min`;
  if (s < 172800) return `${p(s / 3600)} h`;
  if (s < 6.3e7) return `${p(s / 86400)} days`;
  return `${p(s / 3.156e7)} years`;
};
// the same as a string for sv(), e.g. "2.8 × 10^{15}"
const sciS = v => {
  const [m, e] = mant(v);
  if (e >= -2 && e <= 3) return String(Number(v.toPrecision(2)));
  return `${m.toFixed(1)} × 10^{${minus(String(e))}}`;
};
const pow10 = v => <>10<sup>{minus(v.toFixed(1))}</sup></>;
const perS = v => <>{sci(v)} s<sup>−1</sup></>;
const cm2s = v => <>{sci(v)} cm<sup>2</sup>/s</>;
const pct = v => `${(100 * v).toFixed(1)}%`;
const A_JUMP = 3e-8;                                  // jump length a = 3 Å, in cm

// Axes with either axis linear or logarithmic. On a log axis the limits are powers of ten (exponents).
const X_TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1].map(v => ({ v, label: v.toFixed(1) }));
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
  const widths = items.map(it => 34 + it.label.replace(/[_^{}]/g, "").length * 6.6);
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 14;
  let cx = x != null ? x : (W - total) / 2;
  return (
    <g>
      {items.map((it, i) => {
        const x0 = cx; cx += widths[i] + 14;
        return (
          <g key={i}>
            {it.box
              ? <rect x={x0 + 4} y={y - 6} width={16} height={12} fill={tint(it.color, "66")} stroke={it.color} strokeWidth={1} />
              : it.dot
                ? <circle cx={x0 + 12} cy={y} r={5} fill={it.hollow ? T.panel : it.color} stroke={it.color} strokeWidth={it.hollow ? 2 : 0} />
                : <line x1={x0} y1={y} x2={x0 + 24} y2={y} stroke={it.color} strokeWidth={it.width || 2.4} strokeDasharray={it.dash} />}
            <text x={x0 + 30} y={y + 4} fontSize={12.5} fill={T.ink}>{sv(it.label)}</text>
          </g>
        );
      })}
    </g>
  );
}

// Calls fn every ms while on, and redraws after each call
function useRunner(on, ms, fn) {
  const [, setTick] = useState(0);
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return undefined;
    const id = setInterval(() => { ref.current(); setTick(x => x + 1); }, ms);
    return () => clearInterval(id);
  }, [on, ms]);
  return () => setTick(x => x + 1);
}

const runChips = (running, onRun, onReset, runLabel = "Run") => (
  <Chips color={P.main} value={running ? "run" : ""} onChange={id => (id === "run" ? onRun() : onReset())}
    options={[{ id: "run", label: running ? "Pause" : runLabel }, { id: "reset", label: "Start again" }]} />
);

/* ════════════════════════════════════════════════════════════════
   1 — How a lithium-ion cell works
   ════════════════════════════════════════════════════════════════ */
const CELL_SLOTS_A = [0, 1, 2, 3].flatMap(g => [[78, 131 + g * 40], [134, 131 + g * 40]]);
const CELL_SLOTS_C = [0, 1, 2, 3].flatMap(g => [[428, 131 + g * 40], [484, 131 + g * 40]]);

function CellSection() {
  const [mode, setMode] = useState("discharge");
  const frame = useFrame(50);
  const W = 560, H = 336;
  const dis = mode === "discharge";
  const sec = (frame * 0.05) % 11;                 // one cycle: 8 ions, then a pause
  const ions = CELL_SLOTS_A.map((a, k) => {
    const c = CELL_SLOTS_C[k];
    const from = dis ? a : c, to = dis ? c : a;
    const f = Math.max(0, Math.min(1, (sec - k * 1.15) / 1.1));
    const e = f < 0.5 ? 2 * f * f : -1 + (4 - 2 * f) * f;
    const lift = Math.sin(Math.PI * e) * 26;
    return { x: from[0] + (to[0] - from[0]) * e, y: from[1] + (to[1] - from[1]) * e - lift, moving: f > 0 && f < 1 };
  });
  const moved = ions.filter((_, k) => sec > k * 1.15 + 1.1).length;
  // electrons run round the wire: up from the anode on discharge, the other way on charge
  const wire = [[106, 96], [106, 62], [456, 62], [456, 96]];
  const segL = [34, 350, 34], tot = 418;
  const along = d => {
    let r = ((d % tot) + tot) % tot;
    for (let i = 0; i < 3; i++) {
      if (r <= segL[i]) { const f = r / segL[i]; return [wire[i][0] + (wire[i + 1][0] - wire[i][0]) * f, wire[i][1] + (wire[i + 1][1] - wire[i][1]) * f]; }
      r -= segL[i];
    }
    return wire[3];
  };
  const eDots = Array.from({ length: 9 }, (_, i) => along((dis ? 1 : -1) * frame * 3 + i * (tot / 9)));
  return (
    <div>
      <Card color={P.main} title="Two hosts and a shuttle" formula="LiC_6 + CoO_2 → C_6 + LiCoO_2">
        <Analogy>
          Picture two car parks on either side of a river. Cars (the lithium ions) cross on a ferry, the electrolyte, which takes cars but no drivers. The drivers (the electrons) must go round by the road bridge, and the road bridge is where they do useful work, such as lighting a lamp. Charging the battery drives everyone back to the first car park, which is uphill.
        </Analogy>
        <Prose>
          A battery cell stores energy in two electrodes, a reductant (the anode) and an oxidant (the cathode), kept apart by an electrolyte. The electrolyte carries the ionic part of the reaction inside the cell and forces the electronic part through the outside circuit (Goodenough and Park 2013). In a lithium-ion cell both electrodes are hosts: lithium sits between the carbon layers of graphite on one side (Dahn 1991) and between the CoO<sub>2</sub> layers of LiCoO<sub>2</sub> on the other (Mizushima et al. 1980). On discharge, lithium leaves the graphite as Li<sup>+</sup>, crosses the electrolyte and enters the oxide, while an electron goes round the circuit. Charging runs it backwards. Because the lithium rocks back and forth between two hosts, these are often called rocking-chair cells (Tarascon and Guyomard 1991).
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend x={14} y={18} items={[{ label: "Li^+ ion", color: P.op, dot: true }]} />
          <Legend x={432} y={18} items={[{ label: "electron", color: P.heat, dot: true }]} />
          <path d={path(wire)} fill="none" stroke={T.muted} strokeWidth={2} />
          <circle cx={281} cy={62} r={15} fill={dis ? tint(P.heat, (frame % 20 < 10 ? "55" : "33")) : T.panel} stroke={dis ? P.heat : P.ac} strokeWidth={2} />
          {dis
            ? [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = (k * Math.PI) / 4; return <line key={`r${k}`} x1={281 + 19 * Math.cos(a)} y1={62 + 19 * Math.sin(a)} x2={281 + 25 * Math.cos(a)} y2={62 + 25 * Math.sin(a)} stroke={P.heat} strokeWidth={1.6} opacity={frame % 20 < 10 ? 1 : 0.4} />; })
            : <text x={281} y={67} textAnchor="middle" fontSize={14} fill={P.ac}>+</text>}
          <text x={281} y={30} textAnchor="middle" fontSize={12.5} fill={T.ink}>{dis ? "lamp" : "charger"}</text>
          {eDots.map(([x, y], i) => <circle key={`e${i}`} cx={x} cy={y} r={3.6} fill={P.heat} />)}
          {/* graphite */}
          <rect x={46} y={96} width={120} height={180} fill={T.panel} stroke={T.border} />
          {[0, 1, 2, 3, 4].map(g => <line key={`g${g}`} x1={52} y1={111 + g * 40} x2={160} y2={111 + g * 40} stroke={P.stone} strokeWidth={4} />)}
          {/* electrolyte and separator */}
          <rect x={178} y={96} width={206} height={180} fill={tint(P.ac, "14")} />
          <line x1={281} y1={100} x2={281} y2={272} stroke={T.muted} strokeWidth={1.4} strokeDasharray="5 5" />
          {/* LiCoO2 */}
          <rect x={396} y={96} width={120} height={180} fill={T.panel} stroke={T.border} />
          {[0, 1, 2, 3, 4].map(g => <rect key={`c${g}`} x={402} y={106 + g * 40} width={108} height={10} fill={tint(P.plum, "55")} stroke={P.plum} strokeWidth={1} />)}
          {ions.map((p, k) => <circle key={`i${k}`} cx={p.x} cy={p.y} r={7.5} fill={P.op} stroke={T.panel} strokeWidth={1.5} opacity={p.moving ? 1 : 0.9} />)}
          <text x={106} y={298} textAnchor="middle" fontSize={12.5} fill={T.ink}>graphite</text>
          <text x={281} y={298} textAnchor="middle" fontSize={12.5} fill={T.ink}>electrolyte and separator</text>
          <text x={456} y={298} textAnchor="middle" fontSize={12.5} fill={T.ink}>{sv("LiCoO_2")}</text>
          <text x={106} y={320} textAnchor="middle" fontSize={12.5} fill={T.muted}>{dis ? "gives up Li" : "takes Li back"}</text>
          <text x={456} y={320} textAnchor="middle" fontSize={12.5} fill={T.muted}>{dis ? "takes Li" : "gives up Li"}</text>
        </svg>
        <Chips color={P.main} value={mode} onChange={setMode} options={[{ id: "discharge", label: "Discharge" }, { id: "charge", label: "Charge" }]} />
        <div style={two}>
          <div>
            <CalcRow eq="Li⁺ moves, inside the cell" result={dis ? "graphite → oxide" : "oxide → graphite"} color={P.op} />
            <CalcRow eq="electrons move, outside" result={dis ? "graphite → oxide" : "oxide → graphite"} color={P.heat} />
          </div>
          <div>
            <CalcRow eq="ions moved in this cycle" result={`${moved} of 8`} color={P.main} />
            <CalcRow eq="energy" result={dis ? "released to the lamp" : "stored from the charger"} color={P.main} />
          </div>
        </div>
        <Note>
          Each ion that crosses the electrolyte is matched by one electron in the wire, so the current in the circuit is the flow of lithium inside the cell. The separator is a porous film soaked in electrolyte; it keeps the two electrodes from touching while letting the ions through.
        </Note>
      </Card>

      <Card color={P.ac} title="The parts of a cell">
        <InfoRow label="Anode (negative)" value="graphite, with Li between the carbon layers; silicon and lithium metal hold more" />
        <InfoRow label="Cathode (positive)" value="layered LiCoO_2 (Mizushima et al. 1980), spinel LiMn_{2}O_4, olivine LiFePO_4 (Padhi et al. 1997)" />
        <InfoRow label="Electrolyte" value="a lithium salt in an organic liquid; solid electrolytes are the subject of a later topic" />
        <InfoRow label="Separator" value="a porous film between the electrodes" />
        <InfoRow label="Surface film" value="the solid electrolyte interphase (SEI), a layer that forms on the anode (Peled 1979)" />
        <Note>
          The ancestors of today's cell are the TiS<sub>2</sub> cathode of Whittingham (1976), the LiCoO<sub>2</sub> cathode of Mizushima et al. (1980), whose open-circuit voltage against lithium was about twice that of Li<sub>x</sub>TiS<sub>2</sub>, and a carbon anode in place of lithium metal, the step that made the cell practical (Yoshino 2012). This chapter follows the lithium: what sets the voltage, how much charge a gram can hold, how fast the ions move, and how a cell wears out.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   2 — Voltage from chemical potentials
   ════════════════════════════════════════════════════════════════ */
function VoltageSection() {
  const [eg, setEg] = useState(3.0);
  const [dA, setDA] = useState(0.4);
  const [dC, setDC] = useState(-0.3);
  const [dE, setDE] = useState(-3.9);
  const W = 560, H = 340;
  const muA = eg + dA, muC = -dC;                    // energies, with the HOMO at 0
  const lo = Math.min(-0.7, muC - 0.35), hi = Math.max(eg + 0.9, muA + 0.35);
  const Y = e => 54 + ((hi - e) / (hi - lo)) * 240;
  const V = muA - muC;
  const anodeBad = dA > 0, cathBad = dC > 0;
  // second card
  const W2 = 560, H2 = 272;
  const Y2 = e => 70 + (-e / 5.4) * 140;
  return (
    <div>
      <Card color={P.ac} title="Where the voltage comes from" formula="V = (μ_A − μ_C) / e">
        <Analogy>
          Water runs from a high tank to a low tank, and the height difference sets how hard it pushes. In a cell the two tanks are the electrodes and the height is the energy of their electrons. The pipe between them has its own limits: if one tank sits higher than the pipe can stand, the pipe starts to dissolve, unless a crust forms on its wall.
        </Analogy>
        <Prose>
          The open-circuit voltage is the difference between the electrochemical potentials of the anode, μ<sub>A</sub>, and the cathode, μ<sub>C</sub>, divided by the charge of the electron. The electrolyte has a window of its own, the gap between its lowest unoccupied orbital (LUMO) and its highest occupied orbital (HOMO). An anode whose μ<sub>A</sub> lies above the LUMO reduces the electrolyte, and a cathode whose μ<sub>C</sub> lies below the HOMO oxidizes it. A cell can still work outside the window if a passivating layer forms that lets Li<sup>+</sup> through, but the layer adds resistance and uses up lithium (Goodenough and Park 2013). Move the levels and the width of the window.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={124} y={32} textAnchor="middle" fontSize={12.5} fill={P.op}>anode</text>
          <text x={280} y={32} textAnchor="middle" fontSize={12.5} fill={P.ac}>electrolyte</text>
          <text x={436} y={32} textAnchor="middle" fontSize={12.5} fill={P.plum}>cathode</text>
          <rect x={210} y={Y(eg)} width={140} height={Y(0) - Y(eg)} fill={tint(P.ok, "26")} />
          <line x1={210} y1={Y(eg)} x2={350} y2={Y(eg)} stroke={P.ac} strokeWidth={2.4} />
          <line x1={210} y1={Y(0)} x2={350} y2={Y(0)} stroke={P.ac} strokeWidth={2.4} />
          <text x={280} y={Y(eg) - 8} textAnchor="middle" fontSize={12.5} fill={P.ac}>LUMO</text>
          <text x={280} y={Y(0) + 19} textAnchor="middle" fontSize={12.5} fill={P.ac}>HOMO</text>
          <text x={280} y={(Y(eg) + Y(0)) / 2 + 4} textAnchor="middle" fontSize={12.5} fill={P.ok}>{`window ${eg.toFixed(1)} eV`}</text>
          <line x1={210} y1={Y(eg)} x2={210} y2={Y(0)} stroke={T.border} />
          <line x1={350} y1={Y(eg)} x2={350} y2={Y(0)} stroke={T.border} />
          <line x1={64} y1={Y(muA)} x2={184} y2={Y(muA)} stroke={P.op} strokeWidth={3} />
          <text x={124} y={Y(muA) - 9} textAnchor="middle" fontSize={12.5} fill={P.op}>{sv("μ_A")}</text>
          {anodeBad && <text x={124} y={Y(muA) + 21} textAnchor="middle" fontSize={12.5} fill={P.warn}>needs an SEI</text>}
          <line x1={376} y1={Y(muC)} x2={496} y2={Y(muC)} stroke={P.plum} strokeWidth={3} />
          <text x={436} y={Y(muC) - 9} textAnchor="middle" fontSize={12.5} fill={P.plum}>{sv("μ_C")}</text>
          {cathBad && <text x={436} y={Y(muC) + 21} textAnchor="middle" fontSize={12.5} fill={P.warn}>oxidizes the liquid</text>}
          <line x1={184} y1={Y(muA)} x2={210} y2={Y(muA)} stroke={P.op} strokeWidth={1} strokeDasharray="3 4" />
          <line x1={350} y1={Y(muA)} x2={524} y2={Y(muA)} stroke={P.op} strokeWidth={1} strokeDasharray="3 4" />
          <line x1={496} y1={Y(muC)} x2={524} y2={Y(muC)} stroke={P.plum} strokeWidth={1} strokeDasharray="3 4" />
          <Arrow x1={524} y1={Y(muA) + 2} x2={524} y2={Y(muC) - 2} color={P.main} width={2} />
          <text x={538} y={(Y(muA) + Y(muC)) / 2 + 4} textAnchor="middle" fontSize={12.5} fill={P.main}>eV</text>
          <text x={18} y={174} textAnchor="middle" fontSize={12.5} fill={T.muted} transform="rotate(-90, 18, 174)">electron energy</text>
          <text x={280} y={H - 10} textAnchor="middle" fontSize={12.5} fill={T.muted}>example levels; only differences matter</text>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Electrolyte window E_g" value={eg} min={1.5} max={5} step={0.1} onChange={setEg} color={P.ok} unit=" eV" format={v => v.toFixed(1)} />
            <SliderRow label="μ_A above the LUMO" value={dA} min={-1} max={1} step={0.05} onChange={setDA} color={P.op} unit=" eV" format={v => minus(v.toFixed(2))} />
            <SliderRow label="μ_C below the HOMO" value={dC} min={-1} max={1} step={0.05} onChange={setDC} color={P.plum} unit=" eV" format={v => minus(v.toFixed(2))} />
          </div>
          <div>
            <CalcRow eq="open-circuit voltage" result={`${V.toFixed(2)} V`} color={P.main} />
            <CalcRow eq="anode" result={anodeBad ? "outside the window" : "inside the window"} color={anodeBad ? P.warn : P.ok} />
            <CalcRow eq="cathode" result={cathBad ? "outside the window" : "inside the window"} color={cathBad ? P.warn : P.ok} />
            <CalcRow eq="voltage the window allows" result={`${eg.toFixed(1)} V`} color={P.ok} />
          </div>
        </div>
        <Note>
          With water the window allows at most 1.5 V, which is why lithium-ion cells use organic electrolytes with a wider one (Goodenough and Park 2013). Graphite lies above the window of these liquids, so a carbon anode always grows a solid electrolyte interphase on its first charge, and the lithium bound in that layer is lost to the cell (Goodenough and Kim 2010).
        </Note>
      </Card>

      <Card color={P.plum} title="The average voltage from total energies" formula="V = −[E(LiH) − E(H) − E(Li)] / e">
        <Prose>
          The voltage is the free energy of the cell reaction per electron. For the reaction Li + H → LiH, where H is the empty host, the free energy is close to the change in total energy at 0 K, which DFT gives directly. Aydinol et al. (1997) used this to predict average intercalation voltages of oxides and sulfides with no experimental input, and found that the lithium gives its electron partly to the oxygen or sulfur, which is why oxides give higher voltages than sulfides. Between two compositions x<sub>1</sub> and x<sub>2</sub> the same rule gives V = −[E(Li<sub>x2</sub>H) − E(Li<sub>x1</sub>H) − (x<sub>2</sub> − x<sub>1</sub>)E(Li)] / [(x<sub>2</sub> − x<sub>1</sub>)e]. Move the reaction energy.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <line x1={90} y1={Y2(0)} x2={230} y2={Y2(0)} stroke={P.op} strokeWidth={3} />
          <text x={160} y={Y2(0) - 12} textAnchor="middle" fontSize={12.5} fill={P.op}>Li metal + empty host</text>
          <line x1={330} y1={Y2(dE)} x2={470} y2={Y2(dE)} stroke={P.plum} strokeWidth={3} />
          <text x={400} y={Y2(dE) + 24} textAnchor="middle" fontSize={12.5} fill={P.plum}>lithiated host</text>
          <line x1={230} y1={Y2(0)} x2={300} y2={Y2(0)} stroke={T.muted} strokeDasharray="3 4" />
          <Arrow x1={290} y1={Y2(0) + 2} x2={290} y2={Y2(dE) - 2} color={P.main} width={2} />
          <text x={280} y={(Y2(0) + Y2(dE)) / 2 + 4} textAnchor="end" fontSize={12.5} fill={P.main}>{sv(`ΔE = ${minus(dE.toFixed(2))} eV`)}</text>
          <text x={280} y={H2 - 10} textAnchor="middle" fontSize={12.5} fill={T.muted}>energy per lithium atom</text>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Reaction energy per Li, ΔE" value={dE} min={-5} max={-1} step={0.05} onChange={setDE} color={P.plum} unit=" eV" format={v => minus(v.toFixed(2))} />
          </div>
          <div>
            <CalcRow eq="average voltage −ΔE / e" result={`${(-dE).toFixed(2)} V`} color={P.main} />
            <CalcRow eq="energy per mole of Li" result={`${(-dE * 96.485).toFixed(0)} kJ`} color={P.plum} />
          </div>
        </div>
        <Note>
          Semi-local functionals (LDA and GGA) underestimate these voltages for transition-metal compounds, because the self-interaction error does not cancel between the lithiated and the empty host. DFT+U with a U computed for each compound reproduces the measured voltages of olivine, layered and spinel cathodes (Zhou et al. 2004). Calculations of this kind have been used to search for new cathodes before making them (Ceder et al. 1998).
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   3 — Capacity and energy
   ════════════════════════════════════════════════════════════════ */
function CapacitySection() {
  const [sel, setSel] = useState("lfp");
  const [cat, setCat] = useState("lfp");
  const [an, setAn] = useState("gr");
  const [volt, setVolt] = useState(3.3);
  const e = ELECTRODES.find(x => x.id === sel);
  const M = molarMass(e.mass), Q = capacity(e);
  const W = 560, H = 300, pad = { l: 168, r: 64, t: 22, b: 46 };
  const ec = ELECTRODES.find(x => x.id === cat), ea = ELECTRODES.find(x => x.id === an);
  const qc = capacity(ec), qa = capacity(ea), qPair = 1 / (1 / qc + 1 / qa);
  const mc = 1000 / qc, ma = 1000 / qa;
  const W2 = 560, H2 = 156, gMax = niceMax(mc + ma + 0.5);
  const GX = g => 40 + (g / gMax) * 480;
  return (
    <div>
      <Card color={P.heat} title="How much charge a gram can hold" formula="Q = n F / (3.6 M)">
        <Analogy>
          A car park is rated by how many cars it holds for its weight of concrete. An electrode is rated the same way: how many lithium ions, each bringing one electron, it can take up per gram. Light hosts that take many lithium ions each come out on top.
        </Analogy>
        <Prose>
          If each formula unit of mass M (in g/mol) takes up n lithium ions, a mole of it stores n moles of electrons, n·F coulombs, where F = 96 485 C/mol. Dividing by 3.6 turns coulombs per gram into milliampere-hours per gram, the unit used for battery materials. The capacities below are theoretical: they assume every lithium can be moved. Cathodes are counted with their lithium, anodes per gram of the empty host. Pick a material.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          {(() => {
            const X = q => pad.l + ((lg(q) - 2) / 2) * (W - pad.l - pad.r), yAx = H - pad.b;
            return (
              <>
                <line x1={pad.l} y1={pad.t} x2={pad.l} y2={yAx} stroke={T.ink} />
                <line x1={pad.l} y1={yAx} x2={W - pad.r} y2={yAx} stroke={T.ink} />
                {[100, 200, 500, 1000, 2000, 5000, 10000].map(v => (
                  <g key={v}>
                    <line x1={X(v)} y1={yAx} x2={X(v)} y2={yAx + 4} stroke={T.ink} />
                    <text x={X(v)} y={yAx + 19} textAnchor="middle" fontSize={12} fill={T.muted}>{v}</text>
                  </g>
                ))}
                <text x={pad.l + (W - pad.l - pad.r) / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>theoretical capacity (mAh/g)</text>
                {ELECTRODES.map((el, i) => {
                  const q = capacity(el), y = pad.t + 10 + i * 37, on = el.id === sel;
                  const col = el.side === "cathode" ? P.plum : P.op;
                  return (
                    <g key={el.id} style={{ cursor: "pointer" }} onClick={() => setSel(el.id)}>
                      <rect x={X(100)} y={y} width={X(q) - X(100)} height={24} fill={tint(col, on ? "aa" : "44")} stroke={col} strokeWidth={on ? 2 : 1} />
                      <text x={pad.l - 8} y={y + 17} textAnchor="end" fontSize={12.5} fill={on ? col : T.ink}>{sv(el.label)}</text>
                      <text x={X(q) + 6} y={y + 17} fontSize={12.5} fill={T.ink}>{q.toFixed(0)}</text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
        <Chips color={P.heat} value={sel} onChange={setSel} options={ELECTRODES.map(x => ({ id: x.id, label: x.label.split(",")[0] }))} />
        <div style={two}>
          <div>
            <CalcRow eq="mass counted per formula" result={`${M.toFixed(2)} g/mol`} color={P.heat} />
            <CalcRow eq="Li per formula, n" result={String(e.nLi)} color={P.heat} />
          </div>
          <div>
            <CalcRow eq="Q = n × 26 801 / M" result={`${Q.toFixed(0)} mAh/g`} color={P.main} />
            <CalcRow eq="relative to graphite" result={`${(Q / capacity(ELECTRODES[3])).toFixed(2)} ×`} color={P.main} />
          </div>
        </div>
        <Note>
          Practical capacities are lower. Padhi et al. (1997) could take only about 0.6 Li per formula unit out of LiFePO<sub>4</sub> at first, about 100 to 110 mAh/g of the 170 possible. Silicon stands out because each silicon atom takes up 3.75 lithium atoms: Li<sub>15</sub>Si<sub>4</sub> is the fully lithiated phase at room temperature (Obrovac and Christensen 2004), which gives almost ten times the capacity of graphite.
        </Note>
      </Card>

      <Card color={P.op} title="From capacity to energy" formula="energy = V × Q, with 1/Q = 1/Q_C + 1/Q_A">
        <Prose>
          The energy a cell stores is its average voltage times its charge. A cell needs both electrodes, so the charge per gram of active material is set by the two capacities together, like resistors in parallel: the electrode with the smaller capacity weighs most. The bar shows how many grams of each electrode one ampere-hour needs. Choose a pair and an average cell voltage.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <rect x={GX(0)} y={44} width={GX(mc) - GX(0)} height={40} fill={tint(P.plum, "66")} stroke={P.plum} />
          <rect x={GX(mc)} y={44} width={Math.max(1, GX(mc + ma) - GX(mc))} height={40} fill={tint(P.op, "66")} stroke={P.op} />
          <text x={280} y={30} textAnchor="middle" fontSize={12.5}>
            <tspan fill={P.plum}>{sv(`${ec.label} ${mc.toFixed(2)} g`)}</tspan>
            <tspan fill={T.muted}>{"  +  "}</tspan>
            <tspan fill={P.op}>{`${ea.label.split(",")[0]} ${ma.toFixed(2)} g`}</tspan>
            <tspan fill={T.muted}>{`  =  ${(mc + ma).toFixed(2)} g`}</tspan>
          </text>
          <line x1={GX(0)} y1={98} x2={GX(gMax)} y2={98} stroke={T.ink} />
          {niceTicks(0, gMax, 5).out.map(v => (
            <g key={v}>
              <line x1={GX(v)} y1={98} x2={GX(v)} y2={102} stroke={T.ink} />
              <text x={GX(v)} y={117} textAnchor="middle" fontSize={12} fill={T.muted}>{v}</text>
            </g>
          ))}
          <text x={280} y={146} textAnchor="middle" fontSize={12.5} fill={T.muted}>grams of active material per ampere-hour</text>
        </svg>
        <div style={two}>
          <div>
            <Chips color={P.plum} value={cat} onChange={setCat} options={ELECTRODES.filter(x => x.side === "cathode").map(x => ({ id: x.id, label: x.label }))} />
            <Chips color={P.op} value={an} onChange={setAn} options={ELECTRODES.filter(x => x.id === "gr" || x.id === "si").map(x => ({ id: x.id, label: x.label.split(",")[0] }))} />
            <SliderRow label="Average cell voltage" value={volt} min={2} max={4.5} step={0.05} onChange={setVolt} color={P.main} unit=" V" />
          </div>
          <div>
            <CalcRow eq="capacity of the pair" result={`${qPair.toFixed(0)} mAh/g`} color={P.op} />
            <CalcRow eq="energy of the pair" result={`${(qPair * volt).toFixed(0)} Wh/kg`} color={P.main} />
            <CalcRow eq="cathode share of the mass" result={pct(mc / (mc + ma))} color={P.plum} />
          </div>
        </div>
        <Note>
          These are upper limits for the active materials alone; electrolyte, separator, foils and casing add weight. Tarascon and Guyomard (1991) measured 250 Wh/kg of electrode materials for LiMn<sub>2</sub>O<sub>4</sub> against carbon at an average 3.7 V; the calculator gives {(capacity(ELECTRODES[1]) * capacity(ELECTRODES[3]) / (capacity(ELECTRODES[1]) + capacity(ELECTRODES[3])) * 3.7).toFixed(0)} Wh/kg for the ideal pair with graphite. Swapping graphite for silicon helps less than the factor of ten suggests, because the cathode then makes up most of the mass.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   4 — Voltage profiles
   ════════════════════════════════════════════════════════════════ */
function ProfileSection() {
  const [om, setOm] = useState(0.07);
  const [temp, setTemp] = useState(300);
  const [e25, setE25] = useState(-0.03);
  const [e50, setE50] = useState(-0.08);
  const [e75, setE75] = useState(-0.02);
  const [vAvg, setVAvg] = useState(4.0);
  const V0 = 3.5, kt = KB * temp;
  const x1 = binodal(om, temp);
  const xs = Array.from({ length: 197 }, (_, i) => 0.015 + i * 0.005);
  const gs = xs.map(x => rsG(x, om, temp));
  const gLo = Math.min(...gs), gHi = Math.max(...gs, 0);
  const W = 560, H = 270, pad = { l: 66, r: 30, t: 40, b: 50 };
  const H2 = 290;
  const vLo = V0 - 0.35, vHi = V0 + 0.35;
  const clampV = v => Math.max(vLo, Math.min(vHi, v));
  // convex hull card
  const pts = [{ x: 0, e: 0 }, { x: 0.25, e: e25 }, { x: 0.5, e: e50 }, { x: 0.75, e: e75 }, { x: 1, e: 0 }];
  const hull = lowerHull(pts), steps = hullSteps(hull, vAvg);
  const onHull = p => hull.some(h => h.x === p.x);
  const sLo = Math.min(...steps.map(s => s.v)) - 0.15, sHi = Math.max(...steps.map(s => s.v)) + 0.15;
  return (
    <div>
      <Card color={P.plum} title="Sloping or flat: one phase or two" formula="μ = Ω(1 − 2x) + k_{B}T ln[x / (1 − x)]">
        <Analogy>
          People filling a theatre who do not care where they sit spread out evenly, and every newcomer has to squeeze in a little more than the last. If they prefer to sit next to someone, the hall splits into a full block and an empty block, and each newcomer simply extends the full block: the cost of one more person stays the same until the hall is full.
        </Analogy>
        <Prose>
          Put lithium on the sites of a host at a fraction x and let neighbours attract each other with an energy Ω, a regular-solution model. The chemical potential of lithium, μ, rises with x, and the cell voltage falls with it, V = V<sub>0</sub> − μ/e. While Ω is below 2k<sub>B</sub>T the lithium mixes at every x and the voltage slopes. Above 2k<sub>B</sub>T the free energy g(x) bends the wrong way in the middle, the host splits into a lithium-poor and a lithium-rich phase, and the voltage stays flat while one phase grows at the expense of the other. The common tangent of g(x) marks the two phases.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "free energy g(x)", color: P.plum }, { label: "common tangent", color: P.warn, dash: "6 4" }]} />
          <MAxes W={W} H={H} pad={pad} x0={0} x1={1} y0={gLo - 0.1 * (gHi - gLo + 1e-3)} y1={gHi + 0.1 * (gHi - gLo + 1e-3)} xLabel="Li fraction x" yLabel="g (eV per site)">
            {({ X, Y }) => (
              <>
                <path d={path(xs.map((x, i) => [X(x), Y(gs[i])]))} fill="none" stroke={P.plum} strokeWidth={2.6} />
                {x1 != null && (
                  <>
                    <line x1={X(x1)} y1={Y(rsG(x1, om, temp))} x2={X(1 - x1)} y2={Y(rsG(x1, om, temp))} stroke={P.warn} strokeWidth={2} strokeDasharray="6 4" />
                    <circle cx={X(x1)} cy={Y(rsG(x1, om, temp))} r={5.5} fill={P.warn} />
                    <circle cx={X(1 - x1)} cy={Y(rsG(x1, om, temp))} r={5.5} fill={P.warn} />
                  </>
                )}
              </>
            )}
          </MAxes>
        </svg>
        <svg viewBox={`0 0 ${W} ${H2}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "equilibrium voltage", color: P.main }, ...(x1 != null ? [{ label: "two phases", color: P.warn, box: true }] : [])]} />
          <MAxes W={W} H={H2} pad={pad} x0={0} x1={1} y0={vLo} y1={vHi} xLabel="Li fraction x" yLabel="voltage vs Li (V)">
            {({ X, Y }) => (
              <>
                {x1 != null && <rect x={X(x1)} y={Y(vHi)} width={X(1 - x1) - X(x1)} height={Y(vLo) - Y(vHi)} fill={tint(P.warn, "1c")} />}
                <path d={path(xs.map(x => [X(x), Y(clampV(rsVoltage(x, om, temp, V0)))]))} fill="none" stroke={P.main} strokeWidth={2.8} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Interaction Ω" value={om} min={-0.05} max={0.15} step={0.005} onChange={setOm} color={P.plum} unit=" eV" format={v => minus(v.toFixed(3))} />
            <SliderRow label="Temperature T" value={temp} min={200} max={700} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="2k_{B}T" result={`${(2 * kt).toFixed(3)} eV`} color={P.heat} />
            <CalcRow eq="behaviour" result={x1 != null ? "two phases" : "one phase"} color={x1 != null ? P.warn : P.ok} />
            <CalcRow eq="flat between x =" result={x1 != null ? `${x1.toFixed(3)} and ${(1 - x1).toFixed(3)}` : "none"} color={P.warn} />
            <CalcRow eq="V_0 in this example" result={`${V0.toFixed(2)} V`} color={P.main} />
          </div>
        </div>
        <Note>
          LiFePO<sub>4</sub> is the textbook flat case: lithium goes in and out through a two-phase reaction at 3.5 V (Padhi et al. 1997). Li<sub>x</sub>CoO<sub>2</sub> slopes but shows three phase transitions between x = 1 and 0.4, one of them an ordering of lithium and vacancies near x = 1/2 (Reimers and Dahn 1992). Phase separation inside one particle is not always seen: above a critical current, LiFePO<sub>4</sub> nanoparticles fill uniformly (Bai et al. 2011).
        </Note>
      </Card>

      <Card color={P.ok} title="Steps from the convex hull" formula="V = V_avg − ΔE_f / Δx">
        <Prose>
          A first-principles voltage profile starts from the formation energies E<sub>f</sub>(x) of ordered arrangements of lithium and vacancies, measured from the straight line between the empty and the full host. Only arrangements on the lower convex hull are stable at 0 K. Each segment of the hull is a two-phase region with a constant voltage, the average voltage minus the slope of the segment, so the 0 K profile is a staircase. Structures above the hull leave no step. Wolverton and Zunger (1998) and Van der Ven et al. (1998) computed Li<sub>x</sub>CoO<sub>2</sub> this way and found the ordered phase at x = 1/2 seen in experiment. Move the three formation energies.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "on the hull", color: P.ok, dot: true }, { label: "above the hull", color: P.stone, dot: true, hollow: true }]} />
          <MAxes W={W} H={H} pad={pad} x0={-0.04} x1={1.04} xTicks={X_TICKS} y0={-0.13} y1={0.06} xLabel="Li fraction x" yLabel="E_f (eV per formula)">
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(0)} stroke={T.muted} strokeDasharray="3 4" />
                <path d={path(hull.map(p => [X(p.x), Y(p.e)]))} fill="none" stroke={P.ok} strokeWidth={2.6} />
                {pts.map(p => <circle key={p.x} cx={X(p.x)} cy={Y(p.e)} r={6.5} fill={onHull(p) ? P.ok : T.panel} stroke={onHull(p) ? P.ok : P.stone} strokeWidth={2} />)}
              </>
            )}
          </MAxes>
        </svg>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <MAxes W={W} H={H} pad={{ ...pad, t: 24 }} x0={-0.04} x1={1.04} xTicks={X_TICKS} y0={sLo} y1={sHi} xLabel="Li fraction x" yLabel="voltage vs Li (V)">
            {({ X, Y }) => (
              <path d={path(steps.flatMap((s, i) => {
                const seg = [[X(s.x0), Y(s.v)], [X(s.x1), Y(s.v)]];
                return i < steps.length - 1 ? [...seg, [X(s.x1), Y(steps[i + 1].v)]] : seg;
              }))} fill="none" stroke={P.main} strokeWidth={2.8} />
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="E_f at x = 0.25" value={e25} min={-0.12} max={0.04} step={0.005} onChange={setE25} color={P.ok} unit=" eV" format={v => minus(v.toFixed(3))} />
            <SliderRow label="E_f at x = 0.5" value={e50} min={-0.12} max={0.04} step={0.005} onChange={setE50} color={P.ok} unit=" eV" format={v => minus(v.toFixed(3))} />
            <SliderRow label="E_f at x = 0.75" value={e75} min={-0.12} max={0.04} step={0.005} onChange={setE75} color={P.ok} unit=" eV" format={v => minus(v.toFixed(3))} />
            <SliderRow label="Average voltage" value={vAvg} min={3} max={4.5} step={0.05} onChange={setVAvg} color={P.main} unit=" V" />
          </div>
          <div>
            {steps.map((s, i) => <CalcRow key={i} eq={`step ${i + 1}: x from ${s.x0} to ${s.x1}`} result={`${s.v.toFixed(2)} V`} color={P.main} />)}
            <CalcRow eq="stable phases in between" result={String(hull.length - 2)} color={P.ok} />
          </div>
        </div>
        <Note>
          The energies here are example values. At room temperature the steps round off, because lithium and vacancies mix a little near each boundary; lattice models with Monte Carlo sampling turn the staircase into a finite-temperature profile (Urban et al. 2016).
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   5 — Ion hopping and diffusion
   ════════════════════════════════════════════════════════════════ */
const PATHS = [
  { id: "1d", label: "1D channel", z: 2, d: 1 },
  { id: "2d", label: "2D layer", z: 6, d: 2 },
  { id: "3d", label: "3D network", z: 6, d: 3 }
];
function HoppingSection() {
  const [ea, setEa] = useState(0.5);
  const [temp, setTemp] = useState(300);
  const [geo, setGeo] = useState("3d");
  const [lr, setLr] = useState(3);                   // log10 of the radius in nm
  const g = PATHS.find(p => p.id === geo);
  const G = rate(ea, temp), D = (g.z / (2 * g.d)) * A_JUMP ** 2 * G;
  const r = 10 ** lr, tFill = (r * 1e-7) ** 2 / D;
  const W = 560, H = 330, pad = { l: 66, r: 70, t: 40, b: 50 };
  const tAt = rr => (rr * 1e-7) ** 2 / D;
  const yLo = Math.floor(lg(tAt(10))) - 1, yHi = Math.ceil(lg(tAt(1e4))) + 1;
  const every = [1, 2, 3, 4].find(e => (yHi - yLo) / e <= 6);
  const refs = [{ v: 60, label: "1 min" }, { v: 3600, label: "1 hour" }, { v: 86400, label: "1 day" }].filter(q => lg(q.v) > yLo && lg(q.v) < yHi);
  const frame = useFrame(60);
  // a small hopping animation: one ion on a row of sites
  const hopT = (frame % 40) / 40, site = Math.floor(frame / 40) % 6;
  return (
    <div>
      <Card color={P.op} title="From a hop to a diffusion coefficient" formula="D = (z / 2d) a² ν exp(−E_a / k_{B}T)">
        <Analogy>
          Someone crossing a field of stepping stones in thick fog picks each step at random. After a hundred steps they are not a hundred stones from the start but about ten. The distance grows with the square root of time, so going twice as far takes four times as long.
        </Analogy>
        <Prose>
          A lithium ion vibrates in its site and now and then hops over a barrier E<sub>a</sub> into an empty neighbour site, with rate Γ = ν exp(−E<sub>a</sub>/k<sub>B</sub>T) for each of its z neighbours at distance a. The barrier comes from a nudged elastic band calculation (Henkelman et al. 2000), and the Kinetic Monte Carlo chapter shows how such rates drive a simulation. After many random hops in d dimensions the mean squared displacement is 2dDt, which gives the diffusion coefficient above for a single ion with empty neighbours. Lithium has to reach the middle of each electrode particle, which takes about r<sup>2</sup>/D for a particle of radius r. Here a = 3 Å and ν = 10<sup>13</sup> s<sup>−1</sup>.
        </Prose>
        <svg viewBox="0 0 560 110" style={figStyle(560)}>
          {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={70 + i * 60} cy={62} r={9} fill={T.panel} stroke={T.border} strokeWidth={1.5} />)}
          {(() => {
            const x0 = 70 + (site + 1) * 60, f = hopT < 0.7 ? 0 : (hopT - 0.7) / 0.3;
            const jig = hopT < 0.7 ? 3 * Math.sin(frame * 1.7) : 0;
            return <circle cx={x0 + f * 60 + jig} cy={62 - Math.sin(Math.PI * f) * 22} r={10} fill={P.op} />;
          })()}
          <text x={280} y={22} textAnchor="middle" fontSize={12.5} fill={T.muted}>vibrate, vibrate, hop: about ν / Γ vibrations per hop</text>
          <text x={280} y={100} textAnchor="middle" fontSize={12.5} fill={T.muted}>{sv(`here ν / Γ = ${sciS(1e13 / G)}`)}</text>
        </svg>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "time to reach the centre, r^2/D", color: P.op }]} />
          <MAxes W={W} H={H} pad={pad} x0={1} x1={4} y0={yLo} y1={yHi} xlog ylog yEvery={every} xLabel="particle radius r (nm)" yLabel="time (s)">
            {({ X, Y }) => (
              <>
                {refs.map(q => (
                  <g key={q.label}>
                    <line x1={X(10)} y1={Y(q.v)} x2={X(1e4)} y2={Y(q.v)} stroke={P.stone} strokeDasharray="5 4" strokeWidth={1} />
                    <text x={W - pad.r + 6} y={Y(q.v) + 4} fontSize={12.5} fill={P.stone}>{q.label}</text>
                  </g>
                ))}
                <path d={path([[X(10), Y(tAt(10))], [X(1e4), Y(tAt(1e4))]])} fill="none" stroke={P.op} strokeWidth={2.6} />
                <circle cx={X(r)} cy={Y(tFill)} r={6.5} fill={P.op} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <Chips color={P.op} value={geo} onChange={setGeo} options={PATHS.map(p => ({ id: p.id, label: p.label }))} />
        <div style={two}>
          <div>
            <SliderRow label="Barrier E_a" value={ea} min={0.15} max={0.9} step={0.01} onChange={setEa} color={P.op} unit=" eV" />
            <SliderRow label="Temperature T" value={temp} min={250} max={350} step={1} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
            <SliderRow label="Particle radius r" value={lr} min={1} max={4} step={0.05} onChange={setLr} color={P.main} unit=" nm" format={v => String(Math.round(10 ** v))} />
          </div>
          <div>
            <CalcRow eq="hop rate Γ, per neighbour" result={perS(G)} color={P.op} />
            <CalcRow eq={`D, with z = ${g.z} and d = ${g.d}`} result={cm2s(D)} color={P.op} />
            <CalcRow eq="time r²/D" result={fmtTime(tFill)} color={P.main} />
          </div>
        </div>
        <Note>
          At 300 K a barrier of 0.5 eV gives D near 10<sup>−11</sup> cm<sup>2</sup>/s, and a particle with a radius of 1 μm fills in about five minutes; at 0.7 eV the same particle needs about a week. This is why electrode materials are made as small particles, and why a barrier difference of 0.1 eV matters so much. For channels that run in one direction only, Malik et al. (2010) showed that D itself depends on particle size, the subject of a later topic.
        </Note>
      </Card>

      <Card color={P.stone} title="Where diffusion numbers come from">
        <InfoRow label="Barrier and rate" value="NEB barrier (Henkelman et al. 2000) and the formula above; exact for one ion with empty neighbours" />
        <InfoRow label="Lattice KMC" value="many ions, barriers that depend on the neighbours (Van der Ven et al. 2001)" />
        <InfoRow label="Molecular dynamics" value="no list of hops needed; short runs at high temperature (He et al. 2018)" />
        <InfoRow label="Electrochemistry" value="the galvanostatic intermittent titration technique gives the chemical diffusion coefficient (Weppner and Huggins 1977)" />
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   6 — Diffusion from molecular dynamics
   ════════════════════════════════════════════════════════════════ */
const MD_TEMPS = [700, 900, 1100, 1300, 1500];
function MDSection() {
  const [ea, setEa] = useState(0.3);
  const [lt, setLt] = useState(2);                   // log10 of the run length in ps
  const [nIon, setNIon] = useState(32);
  const [seed, setSeed] = useState(1);
  const tps = 10 ** lt;
  const runs = useMemo(() => mdRun({ ea, temps: MD_TEMPS, tps, nIon, seed }), [ea, tps, nIon, seed]);
  const fit = arrheniusFit(runs);
  const a2 = A_JUMP ** 2;
  const dTrue300 = rate(ea, 300) * a2, dFit300 = fit ? Math.exp(fit.lnD(300)) * a2 : null;
  const W = 560, H = 340, pad = { l: 66, r: 30, t: 40, b: 50 };
  const yHi = Math.ceil(lg(rate(ea, 1600) * a2)) + 1;
  const yLo = Math.floor(Math.min(lg(dTrue300), dFit300 ? lg(dFit300) : 0)) - 1;
  const every = [1, 2, 3, 4].find(e => (yHi - yLo) / e <= 6);
  const xs = Array.from({ length: 61 }, (_, i) => 0.6 + i * 0.05);
  // conductivity card
  const [nLi, setNLi] = useState(20);
  const [lD, setLD] = useState(-7);
  const [hr, setHr] = useState(1);
  const sigma = (nLi * 1e27 * (1.602177e-19) ** 2 * 10 ** lD * 1e-4) / (1.380649e-23 * 300 * hr) * 10;   // S/m → mS/cm
  const W2 = 560, H2 = 170, SX = v => 40 + ((lg(v) + 6) / 6) * 480;        // S/cm from 1e-6 to 1
  const marks = [
    { v: 1e-4, label: "power target", y: 40 },
    { v: 1e-3, label: "liquids", y: 62 },
    { v: 1.2e-2, label: "Li_{10}GeP_{2}S_{12}", y: 40 }
  ];
  return (
    <div>
      <Card color={P.warn} title="Counting hops at high temperature" formula="D = ⟨r²⟩ / (6t)">
        <Analogy>
          To find out how fast a crowd spreads, you film it for ten seconds. If in that time only three people take a step, your estimate depends on which three moved. Film a busier crowd, or film for longer, and the estimate settles down.
        </Analogy>
        <Prose>
          Molecular dynamics needs no list of hops: the ions move under the forces, and D follows from the mean squared displacement. Ab initio MD, however, is limited to a few hundred atoms and less than a nanosecond, so it sees only a limited number of hops and its diffusion coefficients carry large statistical errors (He et al. 2018). Runs are therefore made at high temperature, where hops are frequent, and D at room temperature is read off a straight line on an Arrhenius plot. The simulation here mimics this: each of N ions hops at random with the barrier you choose, for a run of the length you choose, at five temperatures. Press "Run again" to see the scatter.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "true D", color: P.stone }, { label: "MD estimate", color: P.warn, dot: true }, { label: "fit, extended to 300 K", color: P.main, dash: "6 4" }]} />
          <MAxes W={W} H={H} pad={pad} x0={0.6} x1={3.6} y0={yLo} y1={yHi} ylog yEvery={every} xLabel="1000 / T (K^{−1})" yLabel="D (cm^2/s)">
            {({ X, Y }) => (
              <>
                <path d={path(xs.map(x => [X(x), Y(rate(ea, 1000 / x) * a2)]))} fill="none" stroke={P.stone} strokeWidth={2} />
                {fit && <path d={path([[X(0.6), Y(Math.exp(fit.lnD(1000 / 0.6)) * a2)], [X(1000 / 300), Y(dFit300)]])} fill="none" stroke={P.main} strokeWidth={2.2} strokeDasharray="6 4" />}
                {runs.filter(rn => rn.D > 0).map(rn => <circle key={rn.T} cx={X(1000 / rn.T)} cy={Y(rn.D * a2)} r={6} fill={P.warn} stroke={T.panel} strokeWidth={1.5} />)}
                <line x1={X(1000 / 300)} y1={Y(10 ** yHi)} x2={X(1000 / 300)} y2={Y(10 ** yLo)} stroke={P.heat} strokeDasharray="3 4" />
                <text x={X(1000 / 300) - 6} y={Y(10 ** yHi) + 16} textAnchor="end" fontSize={12.5} fill={P.heat}>300 K</text>
                <circle cx={X(1000 / 300)} cy={Y(dTrue300)} r={6} fill={P.stone} />
                {dFit300 && <circle cx={X(1000 / 300)} cy={Y(dFit300)} r={6} fill="none" stroke={P.main} strokeWidth={2.4} />}
              </>
            )}
          </MAxes>
        </svg>
        <Chips color={P.warn} value="" onChange={() => setSeed(s => s + 1)} options={[{ id: "again", label: "Run again" }]} />
        <div style={two}>
          <div>
            <SliderRow label="Barrier E_a" value={ea} min={0.15} max={0.6} step={0.01} onChange={setEa} color={P.warn} unit=" eV" />
            <SliderRow label="Run length" value={lt} min={1} max={3} step={0.05} onChange={setLt} color={P.main} unit=" ps" format={v => String(Math.round(10 ** v))} />
            <SliderRow label="Mobile ions N" value={nIon} min={4} max={128} step={4} onChange={setNIon} color={P.ac} unit="" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="hops seen at 700 K" result={String(runs[0].hops)} color={P.warn} />
            <CalcRow eq="fitted E_a" result={fit ? `${fit.ea.toFixed(3)} eV` : "no hops"} color={P.main} />
            <CalcRow eq="D at 300 K, true" result={cm2s(dTrue300)} color={P.stone} />
            <CalcRow eq="D at 300 K, from the fit" result={dFit300 ? cm2s(dFit300) : "none"} color={P.main} />
            <CalcRow eq="ratio fit / true" result={dFit300 ? sci(dFit300 / dTrue300) : "none"} color={P.main} />
          </div>
        </div>
        <Note>
          With few hops at the lowest temperature, the fitted barrier wanders by a few hundredths of an eV from run to run, and the extrapolated D at 300 K by a factor that can exceed two. Longer runs and more ions help. The method also assumes that the mechanism does not change between 700 K and room temperature. Used with care it is powerful: Mo et al. (2012) showed this way that Li<sub>10</sub>GeP<sub>2</sub>S<sub>12</sub> conducts in three dimensions rather than one, and Deng et al. (2017) predicted room-temperature conductivities of Li<sub>6</sub>PS<sub>5</sub>Cl in reasonable agreement with experiment.
        </Note>
      </Card>

      <Card color={P.ac} title="From diffusion to conductivity" formula="σ = n e² D* / (k_{B}T H_R)">
        <Prose>
          The Nernst–Einstein relation turns a diffusion coefficient into an ionic conductivity: n mobile ions per volume, each with charge e. The tracer diffusion coefficient D* follows single ions, while the conductivity follows the motion of all of them together; the ratio of the two is the Haven ratio H<sub>R</sub> (Murch 1982), which is 1 when the ions move independently. The scale marks a target for a power battery, σ &gt; 10<sup>−4</sup> S/cm (Goodenough and Kim 2010), the 1 mS/cm that liquid electrolytes exceed (Wang et al. 2015), and the 12 mS/cm of Li<sub>10</sub>GeP<sub>2</sub>S<sub>12</sub> at room temperature (Kamaya et al. 2011).
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <line x1={SX(1e-6)} y1={100} x2={SX(1)} y2={100} stroke={T.ink} />
          {[-6, -5, -4, -3, -2, -1, 0].map(e => (
            <g key={e}>
              <line x1={SX(10 ** e)} y1={100} x2={SX(10 ** e)} y2={105} stroke={T.ink} />
              <text x={SX(10 ** e)} y={122} textAnchor="middle" fontSize={12} fill={T.muted}>{e === 0 ? "1" : <>10<tspan baselineShift="super" fontSize="0.72em">{minus(String(e))}</tspan></>}</text>
            </g>
          ))}
          {marks.map(m => (
            <g key={m.label}>
              <line x1={SX(m.v)} y1={m.y + 6} x2={SX(m.v)} y2={100} stroke={P.stone} strokeDasharray="3 3" />
              <text x={SX(m.v)} y={m.y} textAnchor="middle" fontSize={12.5} fill={P.stone}>{sv(m.label)}</text>
            </g>
          ))}
          <circle cx={SX(Math.min(1, Math.max(1e-6, sigma / 1000)))} cy={100} r={8} fill={P.ac} stroke={T.panel} strokeWidth={2} />
          <text x={280} y={158} textAnchor="middle" fontSize={12.5} fill={T.muted}>ionic conductivity at 300 K (S/cm)</text>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Mobile Li per nm³, n" value={nLi} min={2} max={50} step={1} onChange={setNLi} color={P.ac} unit="" format={v => v.toFixed(0)} />
            <SliderRow label="Tracer diffusion D*" value={lD} min={-10} max={-5} step={0.05} onChange={setLD} color={P.warn} unit=" cm²/s" format={pow10} />
            <SliderRow label="Haven ratio H_R" value={hr} min={0.3} max={1} step={0.05} onChange={setHr} color={P.plum} unit="" />
          </div>
          <div>
            <CalcRow eq="σ at 300 K" result={<>{sci(sigma)} mS/cm</>} color={P.ac} />
            <CalcRow eq="above the power target" result={sigma >= 0.1 ? "yes" : "no"} color={sigma >= 0.1 ? P.ok : P.warn} />
          </div>
        </div>
        <Note>
          With 20 mobile Li per nm<sup>3</sup>, a tracer diffusion coefficient of 10<sup>−7</sup> cm<sup>2</sup>/s already gives about 12 mS/cm. A Haven ratio below 1 means the ions move in a correlated way that carries charge better than independent hops would; concerted motion of this kind is one of the topics of the solid electrolyte section.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   7 — Many ions: tracer and chemical diffusion
   ════════════════════════════════════════════════════════════════ */
const TRACK_COLORS = [P.warn, P.plum, P.heat];
let LG_REF = null;                                    // reference points, computed once in small chunks
function useLGRef() {
  const [, setN] = useState(0);
  useEffect(() => {
    if (LG_REF && LG_REF.done) return undefined;
    if (!LG_REF) LG_REF = { pts: [], done: false };
    const xsAll = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    let alive = true;
    const next = () => {
      if (!alive) return;
      const i = LG_REF.pts.length;
      if (i >= xsAll.length) { LG_REF.done = true; setN(n => n + 1); return; }
      LG_REF.pts.push(lgMeasure({ x: xsAll[i], seed: 11 + i }));
      setN(n => n + 1);
      setTimeout(next, 30);
    };
    const id = setTimeout(next, 60);
    return () => { alive = false; clearTimeout(id); };
  }, []);
  return LG_REF ? LG_REF.pts : [];
}
function ManyIonsSection() {
  const [cov, setCov] = useState(50);
  const [running, setRunning] = useState(true);
  const L = 30;
  const sim = useRef(null);
  const make = c => {
    const s = makeLG({ L, x: c / 100, seed: 5 });
    s.trail = [0, 1, 2].map(i => (i < s.n ? [[s.px[i], s.py[i]]] : []));
    return s;
  };
  if (!sim.current) sim.current = make(cov);
  const redraw = useRunner(running, 80, () => {
    const s = sim.current;
    stepLG(s, s.t + 0.2);
    [0, 1, 2].forEach(i => {
      if (i >= s.n) return;
      const tr = s.trail[i], last = tr[tr.length - 1];
      if (last[0] !== s.px[i] || last[1] !== s.py[i]) { tr.push([s.px[i], s.py[i]]); if (tr.length > 120) tr.shift(); }
    });
    if (s.t > 400) setRunning(false);
  });
  const reset = c => { sim.current = make(c); setRunning(true); redraw(); };
  const ref = useLGRef();
  const s = sim.current;
  const x = s.n / s.N, tracer = s.t > 0 ? lgMSD(s) / (4 * s.t) : 1;
  const cell = 10, ox = 20, oy = 20, W = 340, H = 364;
  const segs = tr => {
    const out = [];
    for (let i = 1; i < tr.length; i++) {
      const [a, b] = tr[i - 1], [c, d] = tr[i];
      if (Math.abs(a - c) + Math.abs(b - d) === 1) out.push(`M${ox + (a + 0.5) * cell},${oy + (b + 0.5) * cell}L${ox + (c + 0.5) * cell},${oy + (d + 0.5) * cell}`);
    }
    return out.join("");
  };
  const W2 = 560, H2 = 320, pad2 = { l: 66, r: 30, t: 44, b: 50 };
  const grid = [];
  for (let i = 0; i <= L; i++) { grid.push(`M${ox + i * cell},${oy}V${oy + L * cell}`); grid.push(`M${ox},${oy + i * cell}H${ox + L * cell}`); }
  return (
    <div>
      <Card color={P.ok} title="Crowded lattices" formula="D_chem = Θ D_J,  Θ = 1/(1 − x)">
        <Analogy>
          In a packed corridor any one person makes slow progress, and when they do step into a gap they often step back again, because the gap they left is the one most likely to be free. Yet the crowd as a whole still spreads out from where it is dense to where it is thin, pushed by its own crowding.
        </Analogy>
        <Prose>
          With many ions there are three diffusion coefficients. The tracer coefficient D* follows one ion. The jump coefficient D<sub>J</sub> follows the centre of mass of all of them. The chemical coefficient D<sub>chem</sub>, which says how fast a concentration gradient flattens out, is D<sub>J</sub> times the thermodynamic factor Θ, which measures how strongly the chemical potential rises with concentration (Weppner and Huggins 1977; Van der Ven and Ceder 2000). For ions that only block each other, Θ = 1/(1 − x). The simulation runs ions on a 30 × 30 lattice, each trying its four hops at the same rate, refused when the site is taken; the plot shows all three coefficients, measured at nine fillings.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <rect x={ox} y={oy} width={L * cell} height={L * cell} fill={T.panel} />
          <path d={grid.join("")} stroke={T.border} strokeWidth={0.5} fill="none" />
          {s.trail.map((tr, i) => <path key={`t${i}`} d={segs(tr)} stroke={TRACK_COLORS[i]} strokeWidth={2} fill="none" opacity={0.85} />)}
          {Array.from({ length: s.n }, (_, i) => (
            <circle key={i} cx={ox + (s.px[i] + 0.5) * cell} cy={oy + (s.py[i] + 0.5) * cell} r={4.2} fill={i < 3 ? TRACK_COLORS[i] : P.ac} />
          ))}
          <text x={W / 2} y={H - 16} textAnchor="middle" fontSize={12.5} fill={T.muted}>three ions leave a trail</text>
        </svg>
        {runChips(running, () => setRunning(r => !r), () => reset(cov))}
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={16} items={[{ label: "D*/D_0", color: P.ac, dot: true }, { label: "D_J/D_0", color: P.heat, dot: true }, { label: "D_chem/D_0", color: P.ok, dot: true }]} />
          <Legend W={W2} y={36} items={[{ label: "1 − x", color: P.heat, dash: "6 4" }, { label: "1", color: P.ok, dash: "6 4" }]} />
          <MAxes W={W2} H={H2} pad={{ ...pad2, t: 52 }} x0={0} x1={1} y0={0} y1={1.2} xLabel="filling x" yLabel="D / D_0">
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(1)} x2={X(1)} y2={Y(1)} stroke={P.ok} strokeWidth={1.6} strokeDasharray="6 4" />
                <line x1={X(0)} y1={Y(1)} x2={X(1)} y2={Y(0)} stroke={P.heat} strokeWidth={1.6} strokeDasharray="6 4" />
                {ref.map(p => (
                  <g key={p.x}>
                    <circle cx={X(p.x)} cy={Y(p.tracer)} r={5.5} fill={P.ac} />
                    <circle cx={X(p.x)} cy={Y(p.jump)} r={5.5} fill={P.heat} />
                    <circle cx={X(p.x)} cy={Y(p.jump / (1 - p.x))} r={5.5} fill={P.ok} />
                  </g>
                ))}
                <line x1={X(x)} y1={Y(0)} x2={X(x)} y2={Y(1.2)} stroke={P.main} strokeDasharray="3 4" />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Filling x (restarts the run)" value={cov} min={5} max={95} step={5} onChange={v => { setCov(v); reset(v); }} color={P.main} unit="%" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="ions on 900 sites" result={String(s.n)} color={P.ac} />
            <CalcRow eq="D*/D_0 in this run" result={tracer.toFixed(2)} color={P.ac} />
            <CalcRow eq="free share of sites, 1 − x" result={(1 - x).toFixed(2)} color={P.heat} />
            <CalcRow eq="Θ = 1/(1 − x)" result={(1 / (1 - x)).toFixed(2)} color={P.ok} />
          </div>
        </div>
        <Note>
          The jump coefficient follows 1 − x, the chance that the target site is free, and the tracer coefficient falls below it, because an ion that has just hopped tends to hop back into the site it left. The chemical coefficient stays close to D<sub>0</sub> at every filling: the blocking that slows each ion is matched by the push of the gradient. In real hosts the ions also attract or repel each other, Θ can be large, and Van der Ven and Ceder (2000) found it plays an important role in Li<sub>x</sub>CoO<sub>2</sub> at high lithium content. Electrochemical titration measures D<sub>chem</sub>.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   8 — LiFePO4: one-dimensional channels
   ════════════════════════════════════════════════════════════════ */
function OlivineSection() {
  const [lN, setLN] = useState(2);                   // log10 sites per channel
  const [pd, setPd] = useState(1);                   // defect share, %
  const [seed, setSeed] = useState(3);
  const N = Math.round(10 ** lN), p = pd / 100;
  const nCh = 12;
  const chans = useMemo(() => makeChannels({ nCh, N, p, seed }), [N, p, seed]);
  const shown = chans.reduce((a, c) => a + c.reduce((b, v) => b + (v === 0 ? 1 : 0), 0), 0) / (nCh * N);
  const f = reachable(N, p);
  const W = 560, H = 300, x0 = 70, x1 = 520, rowH = 16, y0 = 50;
  const cw = (x1 - x0) / N;
  const runs = c => {
    const out = [];
    let i = 0;
    while (i < N) { let j = i; while (j < N && c[j] === c[i]) j++; out.push([i, j, c[i]]); i = j; }
    return out;
  };
  const cols = [P.ok, tint(P.stone, "55"), P.warn];
  const W2 = 560, H2 = 290, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const Ns = Array.from({ length: 61 }, (_, i) => 10 ** (1 + i * 0.05));
  return (
    <div>
      <Card color={P.plum} title="Channels and the defects that block them" formula="f = reachable share of the sites">
        <Analogy>
          A mountain has many single-lane tunnels running through it, all in the same direction. One broken-down lorry closes a tunnel for everyone behind it. A short tunnel rarely has a breakdown; in a long one, almost every tunnel has one somewhere, and most of the road inside can only be reached from the two ends.
        </Analogy>
        <Prose>
          In olivine LiFePO<sub>4</sub>, lithium moves along channels that run in the [010] direction, on a curved path between neighbouring sites (Islam et al. 2005). Nishimura et al. (2008) saw this curved, one-dimensional path directly with neutron diffraction and the maximum entropy method. Crossing from one channel to the next costs much more energy (Morgan et al. 2004). The most common intrinsic defect is the Li–Fe antisite pair (Islam et al. 2005), and an iron ion on a lithium site sits in the channel and blocks it. Malik et al. (2010) showed that for such one-dimensional channels the diffusion coefficient depends on particle size, slower in bulk than in nanoparticles. In the model each site holds a blocking defect with probability p, and lithium can enter a channel only at its two ends.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "reachable", color: P.ok, box: true }, { label: "cut off", color: P.stone, box: true }, { label: "defect", color: P.warn, box: true }]} />
          {chans.map((c, r) => (
            <g key={r}>
              {runs(c).map(([a, b, v]) => (
                <rect key={a} x={x0 + a * cw} y={y0 + r * (rowH + 3)} width={Math.max(v === 2 ? 2.5 : 0.5, (b - a) * cw)} height={rowH} fill={cols[v]} />
              ))}
            </g>
          ))}
          <text x={x0 - 8} y={y0 + 12} textAnchor="end" fontSize={12.5} fill={T.muted}>Li in</text>
          <text x={x1 + 8} y={y0 + 12} fontSize={12.5} fill={T.muted}>Li in</text>
          <Arrow x1={200} y1={H - 18} x2={390} y2={H - 18} color={T.muted} width={1.6} />
          <text x={180} y={H - 13} textAnchor="end" fontSize={12.5} fill={T.muted}>{`${nCh} channels of ${N} sites`}</text>
          <text x={400} y={H - 13} fontSize={12.5} fill={T.muted}>[010]</text>
        </svg>
        <Chips color={P.plum} value="" onChange={() => setSeed(s2 => s2 + 1)} options={[{ id: "new", label: "New defects" }]} />
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: `reachable share, p = ${pd.toFixed(1)}%`, color: P.plum }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={1} x1={4} y0={0} y1={1} xlog xLabel="sites per channel" yLabel="reachable share f">
            {({ X, Y }) => (
              <>
                <path d={path(Ns.map(n => [X(n), Y(reachable(n, p))]))} fill="none" stroke={P.plum} strokeWidth={2.6} />
                <circle cx={X(N)} cy={Y(f)} r={6.5} fill={P.plum} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Sites per channel" value={lN} min={1} max={3} step={0.05} onChange={setLN} color={P.main} unit="" format={v => String(Math.round(10 ** v))} />
            <SliderRow label="Antisite defects p" value={pd} min={0} max={5} step={0.1} onChange={setPd} color={P.warn} unit="%" format={v => v.toFixed(1)} />
          </div>
          <div>
            <CalcRow eq="reachable share, exact" result={pct(f)} color={P.plum} />
            <CalcRow eq="reachable in the channels drawn" result={pct(shown)} color={P.ok} />
            <CalcRow eq="mean distance between defects" result={p > 0 ? `${Math.round(1 / p)} sites` : "no defects"} color={P.warn} />
          </div>
        </div>
        <Note>
          With 1% defects, a channel of 100 sites leaves {pct(reachable(100, 0.01))} of its sites reachable from the ends, one of 1000 sites only {pct(reachable(1000, 0.01))}. In a large crystal the lithium must then leave the channel to get past a defect, which costs far more, so the effective diffusion is slow; in a small particle most channels are clear. This simple count captures why LiFePO<sub>4</sub> works so well as nanoparticles.
        </Note>
      </Card>

      <Card color={P.stone} title="LiFePO₄ in brief">
        <InfoRow label="Voltage" value="3.5 V against lithium, flat, from a two-phase reaction (Padhi et al. 1997)" />
        <InfoRow label="Path" value="one-dimensional and curved along [010] (Islam et al. 2005; Nishimura et al. 2008)" />
        <InfoRow label="Between channels" value="high barriers (Morgan et al. 2004)" />
        <InfoRow label="Main defect" value="Li–Fe antisite pair (Islam et al. 2005)" />
        <InfoRow label="Doping" value="only divalent ions such as Mn on the Fe site are favourable (Islam et al. 2005)" />
        <InfoRow label="At high current" value="particles fill without phase separation (Bai et al. 2011)" />
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   9 — Layered oxides
   ════════════════════════════════════════════════════════════════ */
function LayeredSection() {
  const [cEmpty, setCEmpty] = useState("yes");
  const [eT, setET] = useState(0.3);
  const [eO, setEO] = useState(0.8);
  const [xSel, setXSel] = useState(0.6);
  const temp = 300;
  const W = 560, H = 270;
  // a patch of the triangular Li layer: A hops to the empty site B, past the shared neighbours C and D
  const s = 74, cx0 = 280, cy0 = 135;
  const at = (i, j) => [cx0 + (i + j / 2) * s, cy0 + j * s * 0.866];
  const A = at(-0.5, 0), B = at(0.5, 0), C = at(0, -1), D = at(0, 1);
  const others = [at(-1.5, 0), at(1.5, 0), at(-1, -1), at(1, -1), at(-1, 1), at(1, 1)];
  const tet = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  const rim = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return `${p[0] + (q[0] - p[0]) * 17 / d},${p[1] + (q[1] - p[1]) * 17 / d}`; };
  const viaT = cEmpty === "yes";
  const frame = useFrame(60);
  const ph = (frame % 50) / 50, f = ph < 0.4 ? 0 : Math.min(1, (ph - 0.4) / 0.4);
  const ion = viaT
    ? (f < 0.5 ? [A[0] + (tet[0] - A[0]) * 2 * f, A[1] + (tet[1] - A[1]) * 2 * f] : [tet[0] + (B[0] - tet[0]) * (2 * f - 1), tet[1] + (B[1] - tet[1]) * (2 * f - 1)])
    : [A[0] + (B[0] - A[0]) * f, A[1]];
  const xs = Array.from({ length: 95 }, (_, i) => 0.02 + i * 0.01);
  const ds = xs.map(x => layeredD(x, eT, eO, temp));
  const yLo = Math.floor(lg(Math.min(...ds))), yHi = Math.ceil(lg(Math.max(...ds)));
  const every = [1, 2, 3, 4, 5].find(e => (yHi - yLo) / e <= 6);
  const W2 = 560, H2 = 320, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const shareT = (1 - xSel * xSel) * Math.exp(-eT / (KB * temp)) / ((1 - xSel * xSel) * Math.exp(-eT / (KB * temp)) + xSel * xSel * Math.exp(-eO / (KB * temp)));
  return (
    <div>
      <Card color={P.heat} title="Hops through a divacancy" formula="D ∝ (1 − x)[(1 − x²) k_T + x² k_O]">
        <Analogy>
          Crossing a crowded room, you can squeeze straight between two people standing close together, which is hard work. If one of them has stepped away, you walk round through the gap instead. How easily you cross depends less on you than on whether your neighbours have left.
        </Analogy>
        <Prose>
          In LiCoO<sub>2</sub> lithium fills a flat triangular layer between CoO<sub>2</sub> slabs. A lithium ion next to an empty site can hop straight across, squeezing between two oxygen ions, or curve through the tetrahedral site above the triangle it shares with a neighbour, which needs that neighbour site to be empty too. Kinetic Monte Carlo with first-principles barriers showed that lithium in Li<sub>x</sub>CoO<sub>2</sub> moves by this divacancy mechanism, that the barrier depends strongly on the lithium content, and that the diffusion coefficient changes by orders of magnitude with x (Van der Ven and Ceder 2000; Van der Ven et al. 2001). Ion A hops to the empty site B; C and D are the two sites they share. Toggle C.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          {[...others, C, D].map(([x, y], i) => {
            const empty = (i === 6 && viaT);
            return <circle key={i} cx={x} cy={y} r={17} fill={empty ? T.panel : tint(P.op, "88")} stroke={empty ? T.muted : P.op} strokeWidth={1.5} strokeDasharray={empty ? "4 3" : undefined} />;
          })}
          <circle cx={B[0]} cy={B[1]} r={17} fill={T.panel} stroke={T.muted} strokeWidth={1.5} strokeDasharray="4 3" />
          {f === 0 && <circle cx={A[0]} cy={A[1]} r={17} fill={P.op} />}
          {f > 0 && <circle cx={A[0]} cy={A[1]} r={17} fill={T.panel} stroke={T.muted} strokeWidth={1.5} strokeDasharray="4 3" />}
          {viaT
            ? <path d={`M${rim(A, tet)} L${tet[0]},${tet[1]} L${rim(B, tet)}`} fill="none" stroke={P.ok} strokeWidth={2.2} strokeDasharray="5 4" />
            : <line x1={A[0] + 17} y1={A[1]} x2={B[0] - 17} y2={B[1]} stroke={P.warn} strokeWidth={2.2} strokeDasharray="5 4" />}
          {viaT && <circle cx={tet[0]} cy={tet[1]} r={5} fill={P.ok} />}
          {f > 0 && <circle cx={ion[0]} cy={ion[1]} r={15} fill={P.op} />}
          {[["A", A], ["B", B], ["C", C], ["D", D]].map(([l, [x, y]]) => <text key={l} x={x} y={y + 5} textAnchor="middle" fontSize={13} fill={T.ink}>{l}</text>)}
          <text x={280} y={24} textAnchor="middle" fontSize={12.5} fill={viaT ? P.ok : P.warn}>{sv(viaT ? "C is empty: through the tetrahedral site, barrier E_T" : "C and D are full: straight between two oxygens, barrier E_O")}</text>
          <text x={280} y={H - 10} textAnchor="middle" fontSize={12.5} fill={T.muted}>top view of one lithium layer</text>
        </svg>
        <Chips color={P.heat} value={cEmpty} onChange={setCEmpty} options={[{ id: "yes", label: "C empty" }, { id: "no", label: "C full" }]} />
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "simple estimate of D at 300 K", color: P.heat }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={0} x1={1} y0={yLo} y1={yHi} ylog yEvery={every} xLabel="Li fraction x" yLabel="D / (a^2 ν)">
            {({ X, Y }) => (
              <>
                <path d={path(xs.map((x, i) => [X(x), Y(ds[i])]))} fill="none" stroke={P.heat} strokeWidth={2.6} />
                <circle cx={X(xSel)} cy={Y(layeredD(xSel, eT, eO, temp))} r={6.5} fill={P.heat} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Barrier through the tetrahedral site E_T" value={eT} min={0.2} max={0.6} step={0.01} onChange={setET} color={P.ok} unit=" eV" />
            <SliderRow label="Barrier between two oxygens E_O" value={eO} min={0.5} max={1.0} step={0.01} onChange={setEO} color={P.warn} unit=" eV" />
            <SliderRow label="Li fraction x" value={xSel} min={0.05} max={0.98} step={0.01} onChange={setXSel} color={P.heat} unit="" />
          </div>
          <div>
            <CalcRow eq="chance that C or D is empty, 1 − x²" result={pct(1 - xSel * xSel)} color={P.ok} />
            <CalcRow eq="hops via the tetrahedral site" result={pct(shareT)} color={P.ok} />
            <CalcRow eq="D relative to x = 0.5" result={sci(layeredD(xSel, eT, eO, temp) / layeredD(0.5, eT, eO, temp))} color={P.heat} />
          </div>
        </div>
        <Note>
          The barriers are example values and the estimate treats the neighbours as random, which a KMC simulation does not; the trend is the point. As the layer fills, empty pairs become rare, hops through the tetrahedral site die out, and D drops by orders of magnitude. Knowing what controls the barrier is also a design rule: Kang et al. (2006) used calculations to change the structure of Li(Ni<sub>0.5</sub>Mn<sub>0.5</sub>)O<sub>2</sub> and obtained a rate capability considerably better than that of LiCoO<sub>2</sub>.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   10 — Solid electrolytes
   ════════════════════════════════════════════════════════════════ */
function SuperionicSection() {
  const [ls, setLs] = useState(-3.5);                // log10 sigma at 25 °C, S/cm
  const [ea, setEa] = useState(0.45);
  const [spread, setSpread] = useState(0.8);
  const T25 = 298.15;
  const sigT = (s25, e, T) => (s25 * T25 / T) * Math.exp(-(e / KB) * (1 / T - 1 / T25));
  const W = 560, H = 340, pad = { l: 66, r: 30, t: 44, b: 50 };
  const xs = Array.from({ length: 41 }, (_, i) => 2.5 + i * 0.04);   // 1000/T from 2.5 to 4.1
  const s25 = 10 ** ls;
  // concerted-hop cartoon: three ions in a periodic landscape
  const W2 = 560, H2 = 300, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const site = th => 0.5 * (1 - Math.cos(th)) + 0.2 * (1 - Math.cos(3 * th)) / 2;
  const phases = [0, 1, 2].map(i => (2 * Math.PI * i * spread) / 3);
  const shifts = Array.from({ length: 101 }, (_, i) => i / 100);
  const single = shifts.map(sh => site(2 * Math.PI * sh));
  const together = shifts.map(sh => phases.reduce((a, p) => a + site(2 * Math.PI * sh + p), 0) / 3);
  const togMin = Math.min(...together), barT = Math.max(...together) - togMin, barS = Math.max(...single);
  return (
    <div>
      <Card color={P.ac} title="Fast ion conductors" formula="σT = A exp(−E_a / k_{B}T)">
        <Analogy>
          Most solids hold their ions like seats in a cinema: an ion can only move when a neighbouring seat is free and it squeezes past the armrest. In a fast ion conductor the seats are set out so that the gaps between them are wide and evenly spaced, and the ions flow almost like a liquid while the framework around them stays solid.
        </Analogy>
        <Prose>
          Solid electrolytes could remove two weaknesses of the organic liquids, their flammability and their limited stability, but a solid that conducts lithium as well as a liquid is hard to find (Wang et al. 2015). Kamaya et al. (2011) found Li<sub>10</sub>GeP<sub>2</sub>S<sub>12</sub>, with 12 mS/cm at room temperature, higher than liquid organic electrolytes. Among oxides, garnets reach about 10<sup>−3</sup> S/cm at 25 °C with an activation energy of 0.35 eV in Li<sub>6.4</sub>La<sub>3</sub>Zr<sub>1.4</sub>Ta<sub>0.6</sub>O<sub>12</sub>, while the first lithium garnets, Li<sub>5</sub>La<sub>3</sub>M<sub>2</sub>O<sub>12</sub>, reached only about 10<sup>−6</sup> S/cm (Thangadurai et al. 2014). Conductivity is plotted as σT on an Arrhenius plot because the Nernst–Einstein relation puts a 1/T in front of the exponential. Add a material of your own.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={16} items={[{ label: "your material", color: P.ac }, { label: "Ta-doped garnet", color: P.plum }, { label: "measured at 25 °C", color: P.warn, dot: true }]} />
          <MAxes W={W} H={H} pad={pad} x0={2.5} x1={4.1} y0={-8} y1={0} ylog yEvery={2} xLabel="1000 / T (K^{−1})" yLabel="σ (S/cm)">
            {({ X, Y }) => (
              <>
                <line x1={X(2.5)} y1={Y(1e-3)} x2={X(4.1)} y2={Y(1e-3)} stroke={P.stone} strokeDasharray="5 4" />
                <text x={X(4.1) - 4} y={Y(1e-3) - 7} textAnchor="end" fontSize={12.5} fill={P.stone}>1 mS/cm</text>
                <path d={path(xs.map(x => [X(x), Y(sigT(1e-3, 0.35, 1000 / x))]))} fill="none" stroke={P.plum} strokeWidth={2.4} />
                <path d={path(xs.map(x => [X(x), Y(Math.max(1e-9, sigT(s25, ea, 1000 / x)))]))} fill="none" stroke={P.ac} strokeWidth={2.8} />
                <line x1={X(1000 / T25)} y1={Y(1)} x2={X(1000 / T25)} y2={Y(1e-8)} stroke={P.heat} strokeDasharray="3 4" />
                <text x={X(1000 / T25) + 6} y={Y(1e-8) - 8} fontSize={12.5} fill={P.heat}>25 °C</text>
                <circle cx={X(1000 / T25)} cy={Y(1.2e-2)} r={6.5} fill={P.warn} />
                <text x={X(1000 / T25) + 10} y={Y(1.2e-2) + 4} fontSize={12.5} fill={P.warn}>{sv("Li_{10}GeP_{2}S_{12}")}</text>
                <circle cx={X(1000 / T25)} cy={Y(1e-6)} r={6.5} fill={P.warn} />
                <text x={X(1000 / T25) + 10} y={Y(1e-6) + 4} fontSize={12.5} fill={P.warn}>{sv("Li_{5}La_{3}M_{2}O_{12}")}</text>
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="σ at 25 °C" value={ls} min={-7} max={-1} step={0.05} onChange={setLs} color={P.ac} unit=" S/cm" format={pow10} />
            <SliderRow label="Activation energy E_a" value={ea} min={0.15} max={0.8} step={0.01} onChange={setEa} color={P.ac} unit=" eV" />
          </div>
          <div>
            <CalcRow eq="σ at −20 °C" result={<>{sci(sigT(s25, ea, 253.15))} S/cm</>} color={P.ac} />
            <CalcRow eq="σ at 60 °C" result={<>{sci(sigT(s25, ea, 333.15))} S/cm</>} color={P.ac} />
            <CalcRow eq="drop from 25 to −20 °C" result={`${(s25 / sigT(s25, ea, 253.15)).toFixed(1)} ×`} color={P.warn} />
          </div>
        </div>
        <Note>
          A low activation energy matters most in the cold. Before Li<sub>10</sub>GeP<sub>2</sub>S<sub>12</sub>, solid electrolytes reached 10<sup>−2</sup> S/cm only at 50 to 80 °C (Kamaya et al. 2011). Calculations later showed that it conducts in all three directions, not only along the channels first expected (Mo et al. 2012). Inside a cell, grain boundaries and interfaces add resistance of their own, which bulk numbers do not include (Bachman et al. 2016).
        </Note>
      </Card>

      <Card color={P.plum} title="Why some frameworks are fast" formula="E_together < E_alone">
        <Prose>
          Wang et al. (2015) compared the anion frameworks of fast lithium conductors and found that a body-centred cubic arrangement of anions, in which lithium hops directly between neighbouring tetrahedral sites, is the most favourable for high conductivity; it occurs in several known fast conductors. He et al. (2017) found with ab initio MD that in superionic conductors the ions do not hop one at a time but move together in concerted migrations with low barriers, because the mobile ions sit at sites of different energy and push on each other. The cartoon shows the idea for three ions in a row of sites: when they sit at different points of the landscape, one goes uphill while another goes downhill, and moving together costs less than a single hop.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "one ion alone", color: P.warn }, { label: "three together, per ion", color: P.plum }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={0} x1={1} y0={0} y1={1} xLabel="shift along the path (site spacings)" yLabel="energy / single barrier">
            {({ X, Y }) => (
              <>
                <path d={path(shifts.map((sh, i) => [X(sh), Y(single[i] / barS)]))} fill="none" stroke={P.warn} strokeWidth={2.4} />
                <path d={path(shifts.map((sh, i) => [X(sh), Y((together[i] - togMin) / barS)]))} fill="none" stroke={P.plum} strokeWidth={2.8} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="How far apart the ions sit in the landscape" value={spread} min={0} max={1} step={0.02} onChange={setSpread} color={P.plum} unit="" />
          </div>
          <div>
            <CalcRow eq="barrier for one ion alone" result="1.00" color={P.warn} />
            <CalcRow eq="barrier per ion, moving together" result={(barT / barS).toFixed(2)} color={P.plum} />
          </div>
        </div>
        <Note>
          This is a cartoon of the idea, not a calculation for a real material. When all three ions sit at equivalent sites (slider at 0), moving together costs each of them the full barrier; spread over the landscape, most of the barrier cancels. Real superionic conductors combine both ingredients of He et al. (2017): mobile ions at sites of different energy and strong interactions between them.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   11 — Graphite, silicon and lithium plating
   ════════════════════════════════════════════════════════════════ */
const STAGES = [4, 3, 2, 1];
// Example equilibrium curve and kinetics for the plating model; not fitted to a real cell
const uGraphite = s => 0.085 + 0.16 * Math.exp(-s / 0.1) + 0.05 * (1 - s);
function AnodeSection() {
  const [stage, setStage] = useState(2);
  const [cr, setCr] = useState(2);
  const [tc, setTc] = useState(10);
  const W = 560, H = 284;
  const Tk = tc + 273.15, kt = KB * Tk;
  const c0 = 2.0 * Math.exp(-(0.6 / KB) * (1 / Tk - 1 / 298.15));
  const R = 0.01 * Math.exp((0.3 / KB) * (1 / Tk - 1 / 298.15));
  const etaCT = 2 * kt * Math.asinh(cr / (2 * c0)), etaR = cr * R, eta = etaCT + etaR;
  const ss = Array.from({ length: 99 }, (_, i) => 0.01 + i * 0.01);
  const phi = s => uGraphite(s) - eta;
  const onset = ss.find(s => phi(s) < 0);
  const W2 = 560, H2 = 310, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  return (
    <div>
      <Card color={P.op} title="Lithium in graphite: staging" formula="stage n: Li in every n-th gallery">
        <Analogy>
          A library fills a new set of shelves one whole shelf at a time rather than putting one book on every shelf. Graphite does the same with lithium: early on it fills every fourth gap between carbon layers, then every third, then every second, and finally all of them.
        </Analogy>
        <Prose>
          Lithium enters the gaps (galleries) between the carbon layers of graphite. It does not spread evenly: in a stage-n compound only every n-th gallery is filled. Dahn (1991) mapped the phase diagram of Li<sub>x</sub>C<sub>6</sub> with in situ X-ray diffraction: a dilute stage 1 below x = 0.04, then stage 4, stage 3, a liquid-like stage 2, stage 2, and finally the full stage-1 compound LiC<sub>6</sub>, with two-phase regions between most of them. Each two-phase region gives a voltage plateau, as in the topic on voltage profiles.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          {STAGES.map((n, k) => {
            const x0 = 32 + k * 128, on = n === stage;
            return (
              <g key={n} style={{ cursor: "pointer" }} onClick={() => setStage(n)}>
                <rect x={x0} y={30} width={112} height={196} rx={6} fill={on ? tint(P.op, "14") : T.panel} stroke={on ? P.op : T.border} strokeWidth={on ? 2 : 1} />
                {Array.from({ length: 9 }, (_, l) => <line key={l} x1={x0 + 10} y1={44 + l * 21} x2={x0 + 102} y2={44 + l * 21} stroke={P.stone} strokeWidth={3} />)}
                {Array.from({ length: 8 }, (_, gIdx) => ((gIdx + 1) % n === 0
                  ? [0, 1, 2, 3].map(j => <circle key={`${gIdx}-${j}`} cx={x0 + 22 + j * 23} cy={54.5 + gIdx * 21} r={5} fill={P.op} />)
                  : null))}
                <text x={x0 + 56} y={246} textAnchor="middle" fontSize={12.5} fill={on ? P.op : T.ink}>{`stage ${n}`}</text>
                <text x={x0 + 56} y={264} textAnchor="middle" fontSize={12.5} fill={T.muted}>{sv(n === 1 ? "LiC_6" : `LiC_{${6 * n}}`)}</text>
              </g>
            );
          })}
        </svg>
        <Chips color={P.op} value={stage} onChange={setStage} options={STAGES.map(n => ({ id: n, label: `Stage ${n}` }))} />
        <div style={two}>
          <div>
            <CalcRow eq="galleries filled" result={n2s(stage)} color={P.op} />
            <CalcRow eq="ideal composition" result={stage === 1 ? "LiC_6" : `LiC_${6 * stage}`} color={P.op} />
          </div>
          <div>
            <CalcRow eq="x in Li_{x}C_6" result={(1 / stage).toFixed(2)} color={P.main} />
            <CalcRow eq="capacity used" result={`${(capacity(ELECTRODES[3]) / stage).toFixed(0)} mAh/g`} color={P.main} />
          </div>
        </div>
        <Note>
          The ideal compositions assume completely filled galleries; real stage compounds hold somewhat less lithium per gallery. Silicon behaves very differently: crystalline silicon turns amorphous as lithium enters, and the highly lithiated amorphous phase suddenly crystallizes as Li<sub>15</sub>Si<sub>4</sub> at 50 mV. Cycling silicon above 50 mV avoids this and gives better cycling (Obrovac and Christensen 2004).
        </Note>
      </Card>

      <Card color={P.warn} title="Lithium plating during fast charge" formula="plating when φ = U − η < 0 V vs Li">
        <Prose>
          During charge the graphite sits a little below its equilibrium potential U, by an overpotential η that grows with the current and with the cold: the charge-transfer reaction and the electrolyte both slow down at low temperature. If the potential of the graphite falls below that of lithium metal, lithium deposits on the surface as metal instead of entering the graphite. This plating is why carbon anodes need an SEI that forms rapidly and why fast charging is risky (Goodenough and Kim 2010). The curves use a toy model with example values: a Butler–Volmer charge-transfer term with an activation energy of 0.6 eV and a resistance that rises in the cold.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "equilibrium U", color: P.stone, dash: "6 4" }, { label: "graphite while charging", color: P.op }, { label: "plating", color: P.warn, box: true }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={0} x1={1} y0={-0.2} y1={0.3} xLabel="graphite state of charge" yLabel="potential vs Li (V)">
            {({ X, Y }) => (
              <>
                <rect x={X(0)} y={Y(0)} width={X(1) - X(0)} height={Y(-0.2) - Y(0)} fill={tint(P.warn, "1c")} />
                <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(0)} stroke={P.warn} strokeWidth={1.6} />
                <path d={path(ss.map(sv0 => [X(sv0), Y(Math.min(0.3, uGraphite(sv0)))]))} fill="none" stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" />
                <path d={path(ss.map(sv0 => [X(sv0), Y(Math.max(-0.2, Math.min(0.3, phi(sv0))))]))} fill="none" stroke={P.op} strokeWidth={2.8} />
                {onset != null && <circle cx={X(onset)} cy={Y(0)} r={6.5} fill={P.warn} stroke={T.panel} strokeWidth={2} />}
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Charging rate" value={cr} min={0.2} max={6} step={0.1} onChange={setCr} color={P.op} unit=" C" format={v => v.toFixed(1)} />
            <SliderRow label="Temperature" value={tc} min={-20} max={45} step={1} onChange={setTc} color={P.heat} unit=" °C" format={v => minus(v.toFixed(0))} />
          </div>
          <div>
            <CalcRow eq="charge-transfer part of η" result={`${(1000 * etaCT).toFixed(0)} mV`} color={P.op} />
            <CalcRow eq="resistive part of η" result={`${(1000 * etaR).toFixed(0)} mV`} color={P.op} />
            <CalcRow eq="plating starts at" result={onset != null ? `${(100 * onset).toFixed(0)}% charged` : "no plating"} color={onset != null ? P.warn : P.ok} />
          </div>
        </div>
        <Note>
          A rate of 1C charges the cell in an hour, 4C in fifteen minutes. In the model, plating begins near the end of charge, where the graphite potential is already lowest, and moves to lower states of charge as the rate rises or the temperature falls. Charging schemes avoid it by lowering the current in the cold and near full charge.
        </Note>
      </Card>
    </div>
  );
}
const n2s = n => (n === 1 ? "all" : n === 2 ? "every second" : n === 3 ? "every third" : "every fourth");

/* ════════════════════════════════════════════════════════════════
   12 — Ageing
   ════════════════════════════════════════════════════════════════ */
function AgeingSection() {
  const [l1, setL1] = useState(5);                   // % lost after one year at 25 °C
  const [ea, setEa] = useState(0.5);
  const [seed, setSeed] = useState(2);
  const Tr = 298.15, Tt = 333.15;
  const fac = Tk => Math.exp(-(ea / (2 * KB)) * (1 / Tk - 1 / Tr));      // √D scales with exp(−E_a/2k_{B}T)
  const A25 = l1, A60 = l1 * fac(Tt), A45 = l1 * fac(318.15);
  // a simulated accelerated test at 60 °C: 13 points over 180 days, with ±0.3% scatter
  const test = useMemo(() => {
    let a = seed * 9301 + 49297;
    const R = () => { a = (a * 233280 + 49297) % 2147483647; return a / 2147483647; };
    return Array.from({ length: 13 }, (_, i) => {
      const d = i * 15, t = d / 365.25;
      return { d, loss: A60 * Math.sqrt(t) + (i ? 0.3 * (R() + R() + R() - 1.5) : 0) };
    });
  }, [A60, seed]);
  const fitA = test.reduce((s, p) => s + p.loss * Math.sqrt(p.d / 365.25), 0) / test.reduce((s, p) => s + p.d / 365.25, 0);
  const pred25 = fitA / fac(Tt);
  const yrs80 = (20 / pred25) ** 2, yrs80true = (20 / A25) ** 2;
  const W = 560, H = 290, pad = { l: 66, r: 30, t: 40, b: 50 };
  const W2 = 560, H2 = 310;
  const ys = Array.from({ length: 121 }, (_, i) => i * 0.125);
  const lossMax = niceMax(Math.max(...test.map(p => p.loss), A60 * Math.sqrt(0.5)) * 1.1);
  return (
    <div>
      <Card color={P.stone} title="SEI growth and the square-root law" formula="Q_loss = A √t,  A ∝ exp(−E_a / 2k_{B}T)">
        <Analogy>
          Ice on a pond thickens fast on the first cold night and slowly after that, because the heat has to get out through the ice already formed. The film on a battery anode grows the same way: the electrolyte has to get through the layer that is already there before it can react.
        </Analogy>
        <Prose>
          The solid electrolyte interphase forms when the electrolyte reacts with the anode, and the lithium it binds is lost to the cell (Peled 1979; Goodenough and Park 2013). If the layer grows only as fast as reactants can diffuse through it, its thickness, and so the lithium it has consumed, grows with the square root of time, with a prefactor that rises with temperature. Pinson and Bazant (2013) showed that a simple model of SEI growth of this kind explains the capacity fade of commercial cells with graphite anodes, and predicts later fade from short accelerated tests at high temperature. The example below does exactly that: a simulated test at 60 °C for six months, fitted to A√t and scaled down to 25 °C with an assumed activation energy.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: "test at 60 °C", color: P.warn, dot: true }, { label: "fit A√t", color: P.warn }]} />
          <MAxes W={W} H={H} pad={pad} x0={0} x1={180} y0={0} y1={lossMax} xLabel="days at 60 °C" yLabel="capacity lost (%)">
            {({ X, Y }) => (
              <>
                <path d={path(Array.from({ length: 61 }, (_, i) => i * 3).map(d => [X(d), Y(fitA * Math.sqrt(d / 365.25))]))} fill="none" stroke={P.warn} strokeWidth={2.4} />
                {test.map(p => <circle key={p.d} cx={X(p.d)} cy={Y(Math.max(0, p.loss))} r={5.5} fill={P.warn} stroke={T.panel} strokeWidth={1.5} />)}
              </>
            )}
          </MAxes>
        </svg>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "25 °C, predicted", color: P.ok }, { label: "25 °C, true", color: P.stone, dash: "6 4" }, { label: "45 °C, true", color: P.heat, dash: "6 4" }]} />
          <MAxes W={W2} H={H2} pad={pad} x0={0} x1={15} y0={60} y1={100} xLabel="years" yLabel="capacity left (%)">
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(80)} x2={X(15)} y2={Y(80)} stroke={P.warn} strokeDasharray="3 4" />
                <text x={X(0) + 8} y={Y(80) - 7} textAnchor="start" fontSize={12.5} fill={P.warn}>80%</text>
                <path d={path(ys.map(t => [X(t), Y(Math.max(60, 100 - A45 * Math.sqrt(t)))]))} fill="none" stroke={P.heat} strokeWidth={2} strokeDasharray="6 4" />
                <path d={path(ys.map(t => [X(t), Y(Math.max(60, 100 - pred25 * Math.sqrt(t)))]))} fill="none" stroke={P.ok} strokeWidth={4} opacity={0.75} />
                <path d={path(ys.map(t => [X(t), Y(Math.max(60, 100 - A25 * Math.sqrt(t)))]))} fill="none" stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" />
              </>
            )}
          </MAxes>
        </svg>
        <Chips color={P.warn} value="" onChange={() => setSeed(s => s + 1)} options={[{ id: "again", label: "Test again" }]} />
        <div style={two}>
          <div>
            <SliderRow label="Loss after one year at 25 °C" value={l1} min={1} max={10} step={0.5} onChange={setL1} color={P.stone} unit="%" format={v => v.toFixed(1)} />
            <SliderRow label="Activation energy of the growth E_a" value={ea} min={0.2} max={1.0} step={0.02} onChange={setEa} color={P.heat} unit=" eV" />
          </div>
          <div>
            <CalcRow eq="60 °C runs faster by" result={`${fac(Tt).toFixed(2)} ×`} color={P.warn} />
            <CalcRow eq="years to 80% at 25 °C, predicted" result={yrs80 < 100 ? yrs80.toFixed(1) : "over 100"} color={P.ok} />
            <CalcRow eq="years to 80% at 25 °C, true" result={yrs80true < 100 ? yrs80true.toFixed(1) : "over 100"} color={P.stone} />
          </div>
        </div>
        <Note>
          Losses and activation energy are example values. Because the loss grows as √t, nearly 30% of the loss of the first year happens in its first month, and halving the loss rate quadruples the life. The prediction is only as good as the activation energy used to scale it: an error of 0.1 eV changes the 25 °C lifetime by about a factor of {Math.exp((0.1 / KB) * (1 / Tr - 1 / Tt)).toFixed(1)}.
        </Note>
      </Card>

      <Card color={P.plum} title="Three ways to lose capacity">
        <InfoRow label="Loss of lithium inventory" value="lithium bound in the SEI or plated as metal can no longer cycle" />
        <InfoRow label="Loss of positive electrode" value="cathode material that cracks, loses contact or changes phase" />
        <InfoRow label="Loss of negative electrode" value="anode material that is cut off, as in silicon that swells and shrinks" />
        <Note>
          Birkl et al. (2017) built coin cells with known losses of each kind and showed that the three modes leave different marks on the open-circuit voltage curve, so the cause of fade in a cell can be found by fitting that curve. Silicon anodes lose capacity faster than graphite partly because their large change in volume breaks the SEI and exposes fresh surface, which Pinson and Bazant (2013) included in their model.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   13 — Movie
   ════════════════════════════════════════════════════════════════ */
function BatteryMovieSection() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Prose>
        The movie follows the lithium through the chapter in ten short scenes: the cell, the voltage, the capacity, the shape of the voltage curve, a single hop, the channels of LiFePO<sub>4</sub>, solid electrolytes and the slow loss of capacity. Press play, or pick a scene from the list under the player.
      </Prose>
      <div style={{ maxWidth: 980, margin: "0 auto", width: "100%", borderRadius: 14, overflow: "hidden", border: `2px solid ${tint(P.ok, "50")}`, boxShadow: `0 4px 24px ${tint(P.ok, "20")}` }}>
        <BatteryMovieModule />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   14 — Big questions
   ════════════════════════════════════════════════════════════════ */
const BATT_FAQ = [
  { q: "BQ1. Why lithium?", a: [
    "Lithium is the lightest metal and gives up one electron per atom, so a gram of it stores 3862 mAh, the most of any anode in the capacity topic. Its ion is small and moves through the hosts and electrolytes described in this chapter.",
    "Even so, cells use graphite instead of lithium metal, because the carbon anode made the cell practical (Yoshino 2012)." ] },
  { q: "BQ2. What limits how fast a battery can charge?", a: [
    "Several steps in series: lithium moving through the electrolyte, crossing the interface into each particle, and diffusing to its centre, which takes about r²/D. Goodenough and Park (2013) list the rate of Li⁺ transfer across interfaces and within the host as what limits the charge a cell can take in a given time.",
    "At the anode, lithium plating sets a hard limit, most of all in the cold (Goodenough and Kim 2010)." ] },
  { q: "BQ3. Why does plain DFT get the voltage wrong?", a: [
    "In LDA and GGA an electron partly interacts with itself, and this error does not cancel between the lithiated and the empty host, so redox potentials come out too low. DFT+U with a U computed for each compound fixes most of it (Zhou et al. 2004).",
    "Hybrid functionals are another option; Urban et al. (2016) review the strengths and weaknesses of each for voltages and phase diagrams." ] },
  { q: "BQ4. Can a molecular-dynamics run at 1000 K predict room temperature?", a: [
    "Only if the mechanism stays the same over the whole range, so that the Arrhenius plot is a straight line, and only with enough hops to make each point reliable. He et al. (2018) show how to estimate the statistical error from the number of hops and which materials are fast enough for the method.",
    "A phase change or a change of mechanism between the simulated temperatures and room temperature breaks the extrapolation." ] },
  { q: "BQ5. Which diffusion coefficient does an experiment measure?", a: [
    "Electrochemical titration measures the chemical diffusion coefficient, which includes the thermodynamic factor (Weppner and Huggins 1977). Isotope tracer experiments measure the tracer coefficient, and conductivity measures the collective motion of the charge.",
    "Comparing them needs the thermodynamic factor and the Haven ratio (Murch 1982), as the topic on crowded lattices shows." ] },
  { q: "BQ6. What do continuum cell models add?", a: [
    "They follow concentrations and potentials through the whole cell, electrodes and electrolyte together, with composite electrodes and concentrated-solution transport (Doyle et al. 1993). The diffusion coefficients, voltages and rate constants from atomistic calculations become their inputs.",
    "Such models show which step limits a given design, and how the answer changes with particle size and electrode thickness." ] },
  { q: "BQ7. Why are solid-state batteries not everywhere yet?", a: [
    "High bulk conductivity is no longer the main problem (Kamaya et al. 2011). Grain boundaries and interfaces add resistance (Bachman et al. 2016), and the electrolyte must stay stable against both electrodes.",
    "Mo et al. (2012) used calculations to explain the electrochemical stability window of Li₁₀GeP₂S₁₂, one of the properties that decides whether an electrolyte can be paired with a given anode and cathode." ] },
  { q: "BQ8. Where do lattice models and kinetic Monte Carlo fit in?", a: [
    "When the energy of a lithium ion depends on its neighbours, a cluster expansion fitted to DFT describes the energies and barriers of every arrangement, and Monte Carlo samples them. Van der Ven et al. (2001) used this to compute diffusion in LiₓCoO₂ with KMC, keeping detailed balance at every step.",
    "The same lattice models give finite-temperature voltage profiles and phase diagrams (Urban et al. 2016)." ] }
];

function BatteryFAQSection() {
  const [open, setOpen] = useState("BQ1");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {BATT_FAQ.map((item, i) => {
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
const BATT_BLOCKS = [
  { id: "cell", label: "How a Battery Works", color: P.main },
  { id: "diff", label: "Ion Diffusion", color: P.ac },
  { id: "mat", label: "Materials", color: P.ok },
  { id: "age", label: "Ageing", color: P.heat },
  { id: "bigq", label: "Big Questions", color: P.stone }
];

const BATT_SECTIONS = [
  { id: "cell", block: "cell", label: "How a Lithium-Ion Cell Works", Component: CellSection,
    nextReason: "The lithium moves because the two electrodes hold it with different energies. The next topic turns that difference into a voltage." },
  { id: "voltage", block: "cell", label: "Voltage from Chemical Potentials", Component: VoltageSection,
    nextReason: "Voltage is half of the energy. The other half is how much charge each gram can hold." },
  { id: "capacity", block: "cell", label: "Capacity and Energy", Component: CapacitySection,
    nextReason: "The voltage is not constant as the cell empties. The next topic explains why some curves slope and others stay flat." },
  { id: "profile", block: "cell", label: "Voltage Profiles", Component: ProfileSection,
    nextReason: "Everything so far assumed equilibrium. How fast the lithium gets there is set by diffusion, starting with a single hop." },
  { id: "hopping", block: "diff", label: "Ion Hopping and Diffusion", Component: HoppingSection,
    nextReason: "When the hops are not known in advance, molecular dynamics finds them. The next topic shows what that costs in statistics." },
  { id: "md", block: "diff", label: "Diffusion from Molecular Dynamics", Component: MDSection,
    nextReason: "A real electrode holds many ions that get in each other's way. The next topic shows what crowding does to diffusion." },
  { id: "crowd", block: "diff", label: "Many Ions: Tracer and Chemical Diffusion", Component: ManyIonsSection,
    nextReason: "The first material is LiFePO₄, where the lithium moves along one-dimensional channels." },
  { id: "olivine", block: "mat", label: "LiFePO₄: One-Dimensional Channels", Component: OlivineSection,
    nextReason: "In layered oxides the lithium moves in two dimensions, and whether it can hop depends on its neighbours." },
  { id: "layered", block: "mat", label: "Layered Oxides: Divacancy Hops", Component: LayeredSection,
    nextReason: "The electrolyte has to move lithium too. The next topic is about solids that do it as well as liquids." },
  { id: "solid", block: "mat", label: "Solid Electrolytes", Component: SuperionicSection,
    nextReason: "The last material is the anode, where lithium can also do something unwanted: plate out as metal." },
  { id: "anode", block: "mat", label: "Graphite, Silicon and Plating", Component: AnodeSection,
    nextReason: "Plating is one way a cell loses capacity. The next topic looks at the slow, steady loss to the SEI." },
  { id: "ageing", block: "age", label: "Ageing and the √t Law", Component: AgeingSection,
    nextReason: "The movie replays the chapter, from the shuttle of ions to the slow loss of capacity." },
  { id: "movie", block: "age", label: "Battery Movie", Component: BatteryMovieSection,
    nextReason: "The last topic collects questions that come up often about batteries and ion diffusion, and answers them briefly." },
  { id: "faq", block: "bigq", label: "Big Questions", Component: BatteryFAQSection }
];

export default function BatteryModule({ references = [] }) {
  const [active, setActive] = useState(BATT_SECTIONS[0].id);
  const sec = BATT_SECTIONS.find(s => s.id === active) || BATT_SECTIONS[0];
  const { Component } = sec;
  return (
    <ChapterShell blocks={BATT_BLOCKS} sections={BATT_SECTIONS} active={active} onSelect={setActive} references={references}>
      <Component />
    </ChapterShell>
  );
}
