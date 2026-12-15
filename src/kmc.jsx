import { useState, useMemo, useRef, useEffect } from "react";
import { tint } from "./blogPalette.js";
import ChapterShell from "./chapter_shell.jsx";
import KmcMovieModule from "./kmc_movie.jsx";
import {
  T, P, niceTicks, niceMax, sv, useFrame, Card, Analogy, Prose, Note, SliderRow, CalcRow, InfoRow, Chips, Accordion,
  figStyle, two, mono, minus, path, Arrow
} from "./chapter_kit.jsx";
import {
  KB, NU, rate, rng, makeDiffusion, stepDiffusion, msd, makeLatticeGas, stepLatticeGas, coverage,
  tpdGrid, tpdRun, tpdPeak, makeZGB, stepZGB, makeGrowth, stepGrowth, islands
} from "./kmc_sim.js";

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
// a time in everyday units
const fmtTime = s => {
  if (!Number.isFinite(s)) return "never";
  const p = v => String(Number(v.toPrecision(2)));
  if (s < 1e-12) return `${p(s * 1e15)} fs`;
  if (s < 1e-9) return `${p(s * 1e12)} ps`;
  if (s < 1e-6) return `${p(s * 1e9)} ns`;
  if (s < 1e-3) return `${p(s * 1e6)} μs`;
  if (s < 1) return `${p(s * 1e3)} ms`;
  if (s < 120) return `${p(s)} s`;
  if (s < 7200) return `${p(s / 60)} min`;
  if (s < 172800) return `${p(s / 3600)} h`;
  if (s < 6.3e7) return `${p(s / 86400)} days`;
  const y = s / 3.156e7;
  return y < 1e4 ? `${p(y)} years` : <>{sci(y)} years</>;
};
const perS = v => <>{sci(v)} s<sup>−1</sup></>;
const pct = v => `${(100 * v).toFixed(1)}%`;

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
            {it.box
              ? <rect x={x0 + 4} y={y - 6} width={16} height={12} fill={tint(it.color, "66")} stroke={it.color} strokeWidth={1} />
              : it.dot
                ? <circle cx={x0 + 12} cy={y} r={5} fill={it.color} />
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

// Faint grid of lattice cells
function Grid({ L, cell, ox, oy }) {
  const d = [];
  for (let i = 0; i <= L; i++) {
    d.push(`M${ox + i * cell},${oy}V${oy + L * cell}`);
    d.push(`M${ox},${oy + i * cell}H${ox + L * cell}`);
  }
  return (
    <>
      <rect x={ox} y={oy} width={L * cell} height={L * cell} fill={T.panel} />
      <path d={d.join("")} stroke={T.border} strokeWidth={0.5} fill="none" />
    </>
  );
}

/* ════════════════════════════════════════════════════════════════
   1 — Why kinetic Monte Carlo?
   ════════════════════════════════════════════════════════════════ */
function WhyKMCSection() {
  const [ea, setEa] = useState(0.8);
  const [temp, setTemp] = useState(300);
  const k = rate(ea, temp), wait = 1 / k;
  const W = 560, H = 340, pad = { l: 66, r: 66, t: 40, b: 50 };
  const eas = Array.from({ length: 151 }, (_, i) => 0.1 + i * 0.01).filter(e => { const w = 1 / rate(e, temp); return w <= 1e10 && w >= 1e-14; });
  const refs = [{ v: 1e-6, label: "1 μs" }, { v: 1, label: "1 s" }, { v: 3.156e7, label: "1 year" }];
  const ex = 1 / rate(0.8, 300);
  return (
    <div>
      <Card color={P.main} title="Rare events and the time-scale gap" formula="k = ν exp(−E_a / k_B T)">
        <Analogy>
          A frog sits on a lily pad for minutes, then jumps to the next pad in a fraction of a second. If you filmed it at a thousand frames per second to catch every jump, almost all of the film would show a frog sitting still. A better record lists only the jumps: which pad, and how long the frog waited before each one. Molecular dynamics is the film. Kinetic Monte Carlo is the list.
        </Analogy>
        <Prose>
          Atoms in a solid or on a surface vibrate around 10<sup>13</sup> times per second. Most of that motion goes nowhere, and the atom stays on its site. Now and then a vibration carries it over an energy barrier E<sub>a</sub> into the next site, and the rate k of such events falls exponentially with the barrier. Molecular dynamics follows every vibration with a time step of about a femtosecond, so it cannot wait for events that take milliseconds or hours. Kinetic Monte Carlo (KMC) skips the vibrations. It keeps a list of the possible events and their rates, picks the next event at random in proportion to its rate, and moves the clock forward by the time that event took (Voter 2007; Andersen et al. 2019). Move the sliders to see how far apart the two time scales are.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: `mean waiting time 1/k at ${temp} K`, color: P.main }]} />
          <MAxes W={W} H={H} pad={pad} x0={0.1} x1={1.6} y0={-14} y1={10} ylog yEvery={4} xLabel="barrier E_a (eV)" yLabel="waiting time (s)">
            {({ X, Y }) => (
              <>
                {refs.map(r => (
                  <g key={r.label}>
                    <line x1={X(0.1)} y1={Y(r.v)} x2={X(1.6)} y2={Y(r.v)} stroke={P.stone} strokeDasharray="5 4" strokeWidth={1} />
                    <text x={W - pad.r + 6} y={Y(r.v) + 4} fontSize={12.5} fill={P.stone}>{r.label}</text>
                  </g>
                ))}
                {eas.length > 1 && <path d={path(eas.map(e => [X(e), Y(1 / rate(e, temp))]))} fill="none" stroke={P.main} strokeWidth={2.6} />}
                {wait <= 1e10 && wait >= 1e-14 && <circle cx={X(ea)} cy={Y(wait)} r={6.5} fill={P.main} stroke={T.panel} strokeWidth={2} />}
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Barrier E_a" value={ea} min={0.1} max={1.6} step={0.01} onChange={setEa} color={P.main} unit=" eV" />
            <SliderRow label="Temperature T" value={temp} min={200} max={1200} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="rate k, with ν = 10^13 s^(−1)" result={perS(k)} color={P.main} />
            <CalcRow eq="mean waiting time 1/k" result={fmtTime(wait)} color={P.main} />
            <CalcRow eq="vibrations per event, ν/k" result={sci(NU / k)} color={P.heat} />
            <CalcRow eq="MD steps of 1 fs per event" result={sci(wait / 1e-15)} color={P.warn} />
          </div>
        </div>
        <Note>
          A barrier of 0.8 eV at 300 K gives one event every {fmtTime(ex)}. Molecular dynamics would need {sci(ex / 1e-15)} steps of 1 fs to see it once; a billion steps cover only 1 μs. KMC needs one step per event, whatever the barrier. The price is that every event and its rate must be known in advance, and the events must be rare compared with the vibrations, so that each one is independent of the last.
        </Note>
      </Card>

      <Card color={P.ac} title="Kinetic Monte Carlo in brief">
        <InfoRow label="Input" value="a list of events, each with a rate" />
        <InfoRow label="Output" value="a sequence of states and the time at which each one was reached" />
        <InfoRow label="Main assumption" value="events are rare and independent: the next one does not depend on how the system arrived" />
        <InfoRow label="First algorithms" value="Bortz, Kalos and Lebowitz (1975) for spins; Gillespie (1976) for chemical reactions" />
        <InfoRow label="Theory" value="Fichthorn and Weinberg (1991): with detailed balance, correct time steps and independent events, KMC follows the real dynamics" />
        <InfoRow label="Typical uses" value="diffusion, adsorption and reactions on surfaces, catalysis, crystal growth" />
        <Note>
          The chapter builds KMC up one piece at a time: where the rates come from, why the waiting times are random, the algorithm itself, how a model is set up from DFT, and then five worked examples that run in your browser.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   2 — Rates from transition state theory
   ════════════════════════════════════════════════════════════════ */
const landscape = (f, ea, de) => (f <= 0.5
  ? ea * Math.sin((Math.PI * (f - 0.2)) / 0.6) ** 2
  : de + (ea - de) * Math.sin((Math.PI * (0.8 - f)) / 0.6) ** 2);

function RatesSection() {
  const [ea, setEa] = useState(0.7);
  const [dE, setDE] = useState(-0.2);
  const [temp, setTemp] = useState(500);
  const [err, setErr] = useState(0.1);
  const frame = useFrame(50);
  const de = Math.min(dE, ea - 0.05);
  const kt = KB * temp;
  const kf = rate(ea, temp), kb = rate(ea - de, temp);
  const W = 560, H = 296;
  const eTop = ea + 0.12, eBot = Math.min(0, de) - 0.18;
  const X = f => 50 + f * 460, Y = e => 38 + ((eTop - e) / (eTop - eBot)) * 218;
  const curve = Array.from({ length: 95 }, (_, i) => { const f = 0.03 + i * 0.01; return [X(f), Y(landscape(f, ea, de))]; });
  const bf = 0.2 + 0.035 * Math.sin(frame * 0.9);
  // Arrhenius plot
  const W2 = 560, H2 = 320, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const lk = (e, x) => lg(NU) - (e * x) / (1000 * KB * Math.LN10);   // log10 k at 1000/T = x
  const yLo = Math.floor(lk(ea + err, 4)) - 1, yHi = 14;
  const every = [1, 2, 3, 4, 5, 6, 8, 10].find(e => (yHi - yLo) / e <= 6);
  const xs = Array.from({ length: 61 }, (_, i) => 1 + i * 0.05);
  const f300 = Math.exp(0.1 / (KB * 300)), f1000 = Math.exp(0.1 / (KB * 1000));
  return (
    <div>
      <Card color={P.ac} title="Crossing a barrier" formula="k = ν exp(−E_a / k_B T)">
        <Analogy>
          Put a marble in a bowl and shake the bowl gently. The marble rattles around the bottom many times before one shake, stronger than the rest, throws it over the rim. Shake harder, which is a higher temperature, and it escapes sooner. Make the rim higher and it waits much longer, because large shakes are exponentially rarer than small ones.
        </Analogy>
        <Prose>
          Transition state theory gives the rate of an event as the frequency with which the atom attempts the crossing, ν, times the probability that it has enough energy to reach the saddle point, exp(−E<sub>a</sub>/k<sub>B</sub>T) (Eyring 1935; Hänggi et al. 1990). The barrier E<sub>a</sub> is the energy of the saddle point, the transition state, above the initial state. The reverse event starts from the final state and crosses the same saddle, so its barrier is E<sub>a</sub> − ΔE, where ΔE is the energy of the final state relative to the initial one. The ball vibrates in the initial well; change the barrier, the reaction energy and the temperature.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <path d={path(curve)} fill="none" stroke={T.ink} strokeWidth={2.4} />
          <line x1={X(0.2)} y1={Y(0)} x2={X(0.5) - 9} y2={Y(0)} stroke={P.ac} strokeDasharray="4 4" strokeWidth={1} />
          <line x1={X(0.5) + 9} y1={Y(de)} x2={X(0.8)} y2={Y(de)} stroke={P.heat} strokeDasharray="4 4" strokeWidth={1} />
          <Arrow x1={X(0.5) - 9} y1={Y(0)} x2={X(0.5) - 9} y2={Y(ea) + 3} color={P.ac} width={2} />
          <Arrow x1={X(0.5) + 9} y1={Y(de)} x2={X(0.5) + 9} y2={Y(ea) + 3} color={P.heat} width={2} />
          <text x={X(0.5) - 16} y={Y(0.25 * ea) + 4} textAnchor="end" fontSize={12.5} fill={P.ac}>{sv("E_a")}</text>
          <text x={X(0.5) + 16} y={Y(de + 0.25 * (ea - de)) + 4} fontSize={12.5} fill={P.heat}>{sv("E_a − ΔE")}</text>
          <text x={X(0.5)} y={Y(ea) - 14} textAnchor="middle" fontSize={12.5} fill={T.ink}>transition state</text>
          <text x={X(0.2)} y={Y(0) + 26} textAnchor="middle" fontSize={12.5} fill={P.ac}>initial state</text>
          <text x={X(0.8)} y={Y(de) + 26} textAnchor="middle" fontSize={12.5} fill={P.heat}>final state</text>
          <circle cx={X(bf)} cy={Y(landscape(bf, ea, de)) - 9} r={8} fill={P.main} stroke={T.panel} strokeWidth={1.5} />
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Barrier E_a" value={ea} min={0.2} max={1.5} step={0.01} onChange={setEa} color={P.ac} unit=" eV" />
            <SliderRow label="Reaction energy ΔE" value={dE} min={-0.5} max={0.5} step={0.01} onChange={setDE} color={P.heat} unit=" eV" format={v => minus(Math.min(v, ea - 0.05).toFixed(2))} />
            <SliderRow label="Temperature T" value={temp} min={250} max={1000} step={10} onChange={setTemp} color={P.warn} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="forward rate k_f" result={perS(kf)} color={P.ac} />
            <CalcRow eq="backward rate k_b" result={perS(kb)} color={P.heat} />
            <CalcRow eq="k_f / k_b = exp(−ΔE / k_B T)" result={sci(kf / kb)} color={P.main} />
            <CalcRow eq="share in the final state at equilibrium" result={pct(1 / (1 + Math.exp(de / kt)))} color={P.main} />
          </div>
        </div>
        <Note>
          The ratio of the two rates depends only on ΔE, not on the barrier. This is detailed balance, and every KMC model must keep it, or the simulation drifts towards the wrong equilibrium (Fichthorn and Weinberg 1991). Here both directions share one prefactor; in general the two differ.
        </Note>
      </Card>

      <Card color={P.warn} title="The prefactor and the Arrhenius plot" formula="log k = log ν − E_a / (2.303 k_B T)">
        <Prose>
          In harmonic transition state theory, the prefactor is the product of the vibrational frequencies of the initial state divided by the product of the real frequencies at the saddle point, which has one mode fewer: the unstable mode along the path (Vineyard 1957). The result is close to a vibrational frequency, so this chapter uses ν = 10<sup>13</sup> s<sup>−1</sup> throughout. On an Arrhenius plot, log k against 1/T, an event gives a straight line whose slope is set by the barrier. The dashed line has a barrier larger by δ, as if it had been computed with an error.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "barrier E_a", color: P.ac }, { label: "barrier E_a + δ", color: P.warn, dash: "6 4" }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={1} x1={4} y0={yLo} y1={yHi} ylog yEvery={every} xLabel="1000 / T (K^{−1})" yLabel="rate k (s^{−1})">
            {({ X: AX, Y: AY }) => (
              <>
                <path d={path(xs.map(x => [AX(x), AY(10 ** lk(ea, x))]))} fill="none" stroke={P.ac} strokeWidth={2.6} />
                <path d={path(xs.map(x => [AX(x), AY(10 ** lk(ea + err, x))]))} fill="none" stroke={P.warn} strokeWidth={2.4} strokeDasharray="6 4" />
                <line x1={AX(1000 / temp)} y1={AY(10 ** lk(ea, 1000 / temp))} x2={AX(1000 / temp)} y2={AY(10 ** lk(ea + err, 1000 / temp))} stroke={P.main} strokeWidth={1.2} strokeDasharray="2 3" />
                <circle cx={AX(1000 / temp)} cy={AY(10 ** lk(ea, 1000 / temp))} r={6} fill={P.ac} stroke={T.panel} strokeWidth={2} />
                <circle cx={AX(1000 / temp)} cy={AY(10 ** lk(ea + err, 1000 / temp))} r={6} fill={P.warn} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Error in the barrier δ" value={err} min={0} max={0.3} step={0.01} onChange={setErr} color={P.warn} unit=" eV" />
          </div>
          <div>
            <CalcRow eq={`k at ${temp} K, barrier E_a`} result={perS(kf)} color={P.ac} />
            <CalcRow eq={`k at ${temp} K, barrier E_a + δ`} result={perS(rate(ea + err, temp))} color={P.warn} />
            <CalcRow eq="factor exp(δ / k_B T)" result={sci(Math.exp(err / kt))} color={P.main} />
          </div>
        </div>
        <Note>
          An error of 0.1 eV in a barrier changes its rate by a factor of {f300.toFixed(0)} at 300 K and of {f1000.toFixed(1)} at 1000 K. The accuracy of the barriers therefore sets how far a KMC prediction can be trusted, most of all at low temperature.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   3 — Waiting times
   ════════════════════════════════════════════════════════════════ */
function WaitingSection() {
  const [K, setK] = useState(2);
  const [n, setN] = useState("1000");
  const [seed, setSeed] = useState(1);
  const N = +n;
  const waits = useMemo(() => { const R = rng(seed * 7919 + N); return Array.from({ length: N }, () => -Math.log(1 - R()) / K); }, [K, N, seed]);
  const mean = waits.reduce((a, b) => a + b, 0) / N;
  const sd = Math.sqrt(waits.reduce((a, b) => a + (b - mean) ** 2, 0) / (N - 1));
  const longer = waits.filter(w => w > 1 / K).length / N;
  const tmax = 5 / K, nb = 25, bw = tmax / nb;
  const hist = new Array(nb).fill(0);
  waits.forEach(w => { const b = Math.floor(w / bw); if (b < nb) hist[b]++; });
  const dens = hist.map(c => c / (N * bw));
  const ymax = niceMax(Math.max(K, ...dens) * 1.08);
  const tw = 12 / K, ticks = [];
  let acc = 0;
  for (const w of waits) { acc += w; if (acc > tw) break; ticks.push(acc); }
  const W = 560, H = 390, pad = { l: 66, r: 30, t: 140, b: 50 };
  const tlX = v => pad.l + (v / tw) * (W - pad.l - pad.r);
  const ts = Array.from({ length: 101 }, (_, i) => (i / 100) * tmax);
  return (
    <div>
      <Card color={P.heat} title="The clock moves in random steps" formula="Δt = −ln(u) / K">
        <Analogy>
          Heat a pan of popcorn. You can say how many kernels pop per second once it is going, but not when the next one will pop. A kernel that has not popped yet is no closer to popping than one you just added. Rare events in atoms work the same way: an atom that has waited a long time in its site is no more likely to hop in the next instant than one that just arrived.
        </Analogy>
        <Prose>
          Because the system forgets its past, the chance that nothing has happened after a time t is exp(−Kt), where K is the total rate of all possible events. The waiting time is therefore drawn from an exponential distribution: take a uniform random number u between 0 and 1, set exp(−KΔt) = u, and solve, Δt = −ln(u)/K. The mean of these waits is 1/K. Gillespie (1976) showed that the time to the first of many independent events follows the same rule with K equal to the sum of their rates. The figure draws many waits and compares them with the exponential law.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={24} textAnchor="middle" fontSize={12.5} fill={T.ink}>{`the first events on a time line, K = ${K.toFixed(1)} per ns`}</text>
          <line x1={pad.l} y1={62} x2={W - pad.r} y2={62} stroke={T.ink} strokeWidth={1} />
          {ticks.map((t, i) => <line key={i} x1={tlX(t)} y1={44} x2={tlX(t)} y2={62} stroke={P.heat} strokeWidth={2} />)}
          <text x={pad.l} y={82} textAnchor="middle" fontSize={12} fill={T.muted}>0</text>
          <text x={W - pad.r} y={82} textAnchor="middle" fontSize={12} fill={T.muted}>{`${tw.toFixed(1)} ns`}</text>
          <Legend W={W} y={112} items={[{ label: `${N} random waits`, color: P.heat, box: true }, { label: "K exp(−K t)", color: P.main }]} />
          <MAxes W={W} H={H} pad={pad} x0={0} x1={tmax} y0={0} y1={ymax} xLabel="waiting time Δt (ns)" yLabel="probability per ns" yTicksN={3}>
            {({ X, Y }) => (
              <>
                {dens.map((d, b) => (
                  <rect key={b} x={X(b * bw) + 0.5} y={Y(d)} width={Math.max(0, X(bw) - X(0) - 1)} height={Y(0) - Y(d)} fill={tint(P.heat, "55")} stroke={P.heat} strokeWidth={0.6} />
                ))}
                <path d={path(ts.map(t => [X(t), Y(K * Math.exp(-K * t))]))} fill="none" stroke={P.main} strokeWidth={2.6} />
                <line x1={X(1 / K)} y1={Y(0)} x2={X(1 / K)} y2={Y(ymax)} stroke={P.stone} strokeDasharray="4 4" strokeWidth={1} />
                <text x={X(1 / K) + 8} y={Y(ymax * 0.6)} fontSize={12.5} fill={P.stone}>mean 1/K</text>
              </>
            )}
          </MAxes>
        </svg>
        <Chips color={P.heat} value={n} onChange={setN} options={[{ id: "100", label: "100 draws" }, { id: "1000", label: "1000 draws" }, { id: "10000", label: "10000 draws" }]} />
        <Chips color={P.main} value="" onChange={() => setSeed(s => s + 1)} options={[{ id: "again", label: "Draw again" }]} />
        <div style={two}>
          <div>
            <SliderRow label="Total rate K" value={K} min={0.5} max={5} step={0.1} onChange={setK} color={P.heat} unit=" per ns" format={v => v.toFixed(1)} />
          </div>
          <div>
            <CalcRow eq="mean of the draws" result={`${mean.toFixed(3)} ns`} color={P.heat} />
            <CalcRow eq="1/K" result={`${(1 / K).toFixed(3)} ns`} color={P.main} />
            <CalcRow eq="standard deviation of the draws" result={`${sd.toFixed(3)} ns`} color={P.heat} />
            <CalcRow eq="waits longer than 1/K" result={`${pct(longer)} (exact 36.8%)`} color={P.stone} />
          </div>
        </div>
        <Note>
          The standard deviation of an exponential distribution equals its mean, so the waits scatter widely: about a third of them are longer than the mean. Using the fixed step 1/K for every event would give the right average clock but the wrong spread of times. Fichthorn and Weinberg (1991) showed that drawing Δt this way makes KMC a faithful simulation of a Poisson process, so its clock can be compared with experiment.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   4 — The BKL algorithm
   ════════════════════════════════════════════════════════════════ */
const BKL_EVENTS = [
  { label: "terrace hop", n: 3, ea: 0.40, color: P.ac },
  { label: "step-down hop", n: 1, ea: 0.48, color: P.ok },
  { label: "bond to a neighbour", n: 1, ea: 0.52, color: P.plum },
  { label: "desorb", n: 1, ea: 0.60, color: P.heat }
];

function BKLSection() {
  const [temp, setTemp] = useState(600);
  const [steps, setSteps] = useState([]);
  const ks = BKL_EVENTS.map(e => e.n * rate(e.ea, temp));
  const K = ks.reduce((a, b) => a + b, 0);
  const cum = [];
  ks.forEach((k, i) => cum.push((cum[i - 1] || 0) + k));
  const take = m => setSteps(old => {
    const out = old.slice();
    for (let j = 0; j < m; j++) {
      const R = rng(4242 + 2 * out.length);
      const u1 = R(), u2 = R();
      let i = 0;
      while (i < 3 && u1 * K >= cum[i]) i++;
      out.push({ ev: i, u1, dt: -Math.log(1 - u2) / K });
    }
    return out;
  });
  const act = id => (id === "one" ? take(1) : id === "hundred" ? take(100) : setSteps([]));
  const last = steps[steps.length - 1];
  const clock = steps.reduce((a, s) => a + s.dt, 0);
  const counts = BKL_EVENTS.map((_, i) => steps.filter(s => s.ev === i).length);
  const W = 560, H = 246, bx0 = 30, bx1 = 530;
  const BX = v => bx0 + (v / K) * (bx1 - bx0);
  return (
    <div>
      <Card color={P.plum} title="One step of kinetic Monte Carlo" formula="choose i with probability k_i / K, then t → t − ln(u_2) / K">
        <Analogy>
          Think of a raffle where every possible event buys tickets in proportion to its rate. A fast event holds many tickets, a slow one only a few. Each step draws one ticket, and the event that owns it happens. Then the clock moves on by a random wait, short when many tickets were sold and long when few were. Fast events win most draws, but every event wins now and then, as often as its rate says.
        </Analogy>
        <Prose>
          Bortz, Kalos and Lebowitz (1975) and, for chemical reactions, Gillespie (1976) wrote down the same procedure. (1) List every event that can happen from the current state, with its rate k<sub>i</sub>. (2) Add them up, K = Σk<sub>i</sub>. (3) Draw a random number u<sub>1</sub> and walk along the list until the running sum passes u<sub>1</sub>K; that event happens. (4) Draw u<sub>2</sub> and move the clock forward by −ln(u<sub>2</sub>)/K. (5) Update the rates of the events near the change, and repeat. Every step carries out an event, so nothing is wasted. An older approach picks an event at random and accepts it with probability k<sub>i</sub>/k<sub>max</sub>; when the rates span many orders of magnitude almost every trial is rejected. The example is an atom near a step edge, with example barriers of 0.40 eV for a hop on the terrace, 0.48 eV for a hop down the step, 0.52 eV for bonding to a neighbour and 0.60 eV for desorption.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={22} textAnchor="middle" fontSize={12.5} fill={T.ink}>each event gets a share of the bar in proportion to its rate</text>
          {BKL_EVENTS.map((e, i) => {
            const a = BX(cum[i] - ks[i]), b = BX(cum[i]);
            const on = last && last.ev === i;
            return <rect key={i} x={a} y={80} width={Math.max(0.8, b - a)} height={44} fill={tint(e.color, on ? "cc" : "66")} stroke={on ? T.ink : e.color} strokeWidth={on ? 2 : 1} />;
          })}
          {last && (
            <g>
              <Arrow x1={BX(last.u1 * K)} y1={54} x2={BX(last.u1 * K)} y2={78} color={T.ink} width={1.8} />
              <text x={Math.min(500, Math.max(60, BX(last.u1 * K)))} y={48} textAnchor="middle" fontSize={12.5} fill={T.ink}>{sv("u_1 K")}</text>
            </g>
          )}
          <text x={bx0} y={142} textAnchor="middle" fontSize={12} fill={T.muted}>0</text>
          <text x={bx1} y={142} textAnchor="middle" fontSize={12} fill={T.muted}>K</text>
          {BKL_EVENTS.map((e, i) => {
            const x = 40 + (i % 2) * 260, y = 170 + Math.floor(i / 2) * 26;
            return (
              <g key={i}>
                <rect x={x} y={y - 10} width={14} height={12} fill={tint(e.color, "88")} stroke={e.color} />
                <text x={x + 22} y={y + 1} fontSize={12.5} fill={T.ink}>{`${e.label}${e.n > 1 ? ` ×${e.n}` : ""}: ${pct(ks[i] / K)}`}</text>
              </g>
            );
          })}
          <text x={W / 2} y={H - 10} textAnchor="middle" fontSize={12.5} fill={last ? T.ink : T.muted}>
            {last ? `step ${steps.length}: ${BKL_EVENTS[last.ev].label}, clock now ${fmtTime(clock * 1)}` : "press One step to draw the first event"}
          </text>
        </svg>
        <Chips color={P.plum} value="" onChange={act} options={[{ id: "one", label: "One step" }, { id: "hundred", label: "100 steps" }, { id: "reset", label: "Start again" }]} />
        <div style={two}>
          <div>
            <SliderRow label="Temperature T" value={temp} min={400} max={1000} step={10} onChange={v => { setTemp(v); setSteps([]); }} color={P.warn} unit=" K" format={v => v.toFixed(0)} />
            {BKL_EVENTS.map((e, i) => (
              <CalcRow key={i} eq={`${e.label}${e.n > 1 ? ` (${e.n} ways)` : ""}`} result={perS(ks[i])} color={e.color} />
            ))}
            <CalcRow eq="total rate K" result={perS(K)} color={P.main} />
            <CalcRow eq="mean time per step, 1/K" result={fmtTime(1 / K)} color={P.main} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ ...mono, fontSize: 13.5, minHeight: 150, whiteSpace: "pre" }}>
              {steps.length === 0 && <div style={{ color: T.muted }}>no steps yet</div>}
              {steps.slice(-6).map((s, j) => (
                <div key={j}>{`${String(steps.length - Math.min(6, steps.length) + j + 1).padStart(3, " ")} ${BKL_EVENTS[s.ev].label.padEnd(19, " ")} Δt ${fmtTime(s.dt)}`}</div>
              ))}
            </div>
            <CalcRow eq={`share of ${steps.length} steps`} result="steps / rate" color={T.muted} />
            {BKL_EVENTS.map((e, i) => (
              <CalcRow key={i} eq={e.label} result={`${steps.length ? pct(counts[i] / steps.length) : "–"} / ${pct(ks[i] / K)}`} color={e.color} />
            ))}
          </div>
        </div>
        <Note>
          Run 100 steps a few times and the shares of the events approach their shares of the total rate. The time steps are of the order of 1/K, which is set by the fastest events. A model with one very fast event spends nearly all its steps on it, a problem taken up in the topic on fast events. Bortz, Kalos and Lebowitz grouped the spins of their model into classes by local environment, so that the list did not have to be rebuilt from scratch at every step; the method is also called the n-fold way after these classes.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   5 — The lattice and the event catalogue
   ════════════════════════════════════════════════════════════════ */
const NBR = [[-1, 0], [0, -1], [1, 0], [0, 1]];

function balanceRun(dE, temp, honest, steps = 4000) {
  const R = rng(9), ea = 0.5;
  const kAB = rate(ea, temp), kBA = honest ? rate(ea - dE, temp) : rate(ea, temp);
  let s = 0, tA = 0, tB = 0;
  for (let i = 0; i < steps; i++) {
    const dt = -Math.log(1 - R()) / (s ? kBA : kAB);
    if (s) tB += dt; else tA += dt;
    s = 1 - s;
  }
  return tB / (tA + tB);
}

function LatticeSection() {
  const [occ, setOcc] = useState([true, false, false, false]);
  const [temp, setTemp] = useState(500);
  const [dE, setDE] = useState(-0.05);
  const [temp2, setTemp2] = useState(400);
  const [mode, setMode] = useState("ok");
  const n = occ.filter(Boolean).length;
  const E0 = 0.5, Eb = 0.25, ea = E0 + n * Eb, k = rate(ea, temp), free = 4 - n;
  const W = 560, H = 340, s = 64, cx = W / 2, cy = 160;
  const site = (i, j) => [cx + (i - 2) * s, cy + (j - 2) * s];
  const others = [[0, 0], [4, 1], [1, 4], [4, 4], [0, 3]];
  const toggle = d => setOcc(o => o.map((v, i) => (i === d ? !v : v)));
  const pB = balanceRun(dE, temp2, mode === "ok");
  const boltz = 1 / (1 + Math.exp(dE / (KB * temp2)));
  const W2 = 560, H2 = 210, b0 = 150, b1 = 520;
  const bar = (y, f, label) => (
    <g>
      <text x={b0 - 12} y={y + 22} textAnchor="end" fontSize={12.5} fill={T.ink}>{label}</text>
      <rect x={b0} y={y} width={(1 - f) * (b1 - b0)} height={34} fill={tint(P.ac, "55")} stroke={P.ac} strokeWidth={1} />
      <rect x={b0 + (1 - f) * (b1 - b0)} y={y} width={f * (b1 - b0)} height={34} fill={tint(P.heat, "55")} stroke={P.heat} strokeWidth={1} />
      <text x={b0 + 6} y={y + 22} fontSize={12.5} fill={T.ink}>{`A ${pct(1 - f)}`}</text>
      <text x={b1 - 6} y={y + 22} textAnchor="end" fontSize={12.5} fill={T.ink}>{`B ${pct(f)}`}</text>
    </g>
  );
  return (
    <div>
      <Card color={P.ac} title="Sites, neighbours and rules" formula="E_a = E_0 + n E_b">
        <Analogy>
          A board game has a board of squares and a rule book. The rule book does not list every position of every piece; it says what a piece may do depending on what is next to it. A lattice KMC model is the same. The board is the lattice of sites, and the event catalogue is the rule book, with a rate written next to every rule.
        </Analogy>
        <Prose>
          In lattice KMC every atom or molecule sits on a site of a fixed grid, and each event is a local rule: what must be on which sites before the event, what is there after it, and the rate. A simple and common rule for diffusion is bond counting. An atom with n occupied neighbour sites must break n bonds to hop, so its barrier is E<sub>0</sub> + nE<sub>b</sub>, and it can hop only to an empty neighbour site. Here E<sub>0</sub> = 0.50 eV and E<sub>b</sub> = 0.25 eV, example values. Click the four sites next to the blue atom to fill or empty them.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          {Array.from({ length: 25 }, (_, q) => {
            const i = q % 5, j = Math.floor(q / 5);
            if ((Math.abs(i - 2) + Math.abs(j - 2) <= 1) || others.some(([a, c]) => a === i && c === j)) return null;
            const [x, y] = site(i, j);
            return <circle key={q} cx={x} cy={y} r={4} fill={T.muted} opacity={0.6} />;
          })}
          {others.map(([i, j], q) => { const [x, y] = site(i, j); return <circle key={q} cx={x} cy={y} r={17} fill={tint(P.stone, "88")} stroke={P.stone} strokeWidth={1.5} />; })}
          {NBR.map(([dx, dy], d) => {
            const [x, y] = site(2 + dx, 2 + dy);
            return occ[d]
              ? <line key={`b${d}`} x1={cx} y1={cy} x2={x} y2={y} stroke={P.stone} strokeWidth={6} opacity={0.6} />
              : <Arrow key={`a${d}`} x1={cx + dx * 20} y1={cy + dy * 20} x2={cx + dx * (s - 20)} y2={cy + dy * (s - 20)} color={P.ok} width={2.4} />;
          })}
          {NBR.map(([dx, dy], d) => {
            const [x, y] = site(2 + dx, 2 + dy);
            return (
              <circle key={`s${d}`} cx={x} cy={y} r={17} onClick={() => toggle(d)} style={{ cursor: "pointer" }}
                fill={occ[d] ? tint(P.stone, "aa") : tint(P.ok, "10")} stroke={occ[d] ? P.stone : P.ok} strokeWidth={1.5} strokeDasharray={occ[d] ? undefined : "4 3"} />
            );
          })}
          <circle cx={cx} cy={cy} r={18} fill={P.ac} stroke={T.panel} strokeWidth={2} />
          <text x={W / 2} y={H - 12} textAnchor="middle" fontSize={12.5} fill={T.muted}>green arrows: allowed hops; grey bars: bonds to occupied neighbours</text>
        </svg>
        <Chips color={P.ac} value={`n${n}`} onChange={id => { const m = +id.slice(1); setOcc([0, 1, 2, 3].map(i => i < m)); }}
          options={[0, 1, 2, 3].map(m => ({ id: `n${m}`, label: `${m} neighbour${m === 1 ? "" : "s"}` }))} />
        <div style={two}>
          <div>
            <SliderRow label="Temperature T" value={temp} min={300} max={800} step={10} onChange={setTemp} color={P.warn} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="occupied neighbours n" result={String(n)} color={P.stone} />
            <CalcRow eq="barrier E_a = E_0 + n E_b" result={`${ea.toFixed(2)} eV`} color={P.ac} />
            <CalcRow eq="rate of each allowed hop" result={free ? perS(k) : "–"} color={P.ac} />
            <CalcRow eq="allowed hops" result={String(free)} color={P.ok} />
            <CalcRow eq="mean time before the atom moves" result={free ? fmtTime(1 / (free * k)) : "never"} color={P.main} />
          </div>
        </div>
        <Note>
          A neighbour changes the barrier by E<sub>b</sub> = 0.25 eV, which at 500 K is a factor of {Math.exp(0.25 / (KB * 500)).toFixed(0)} in the rate. Atoms with many neighbours stay put and lone atoms run about, which is how islands form in the growth example. Only the sites next to an event change, so after each step only the rates in that neighbourhood need updating. An event that is missing from the catalogue never happens in the simulation, however likely it is in nature.
        </Note>
      </Card>

      <Card color={P.heat} title="Checking detailed balance" formula="k_{A→B} / k_{B→A} = exp(−ΔE / k_B T)">
        <Prose>
          A two-state system, A and B, with B lower or higher by ΔE. The KMC run hops back and forth 4000 times and adds up the time spent in each state. With rates that obey detailed balance the time shares match the Boltzmann populations. If the backward barrier ignores ΔE, as in a catalogue with a mistake, the run settles at the wrong populations, and nothing in the run itself warns you.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <text x={W2 / 2} y={26} textAnchor="middle" fontSize={12.5} fill={T.ink}>share of the time spent in A and in B</text>
          {bar(48, pB, "KMC, 4000 steps")}
          {bar(118, boltz, "Boltzmann")}
          <text x={W2 / 2} y={H2 - 14} textAnchor="middle" fontSize={12.5} fill={mode === "ok" ? P.ok : P.warn}>{mode === "ok" ? "the two bars agree within the noise of the run" : "the KMC run settles at the wrong populations"}</text>
        </svg>
        <Chips color={P.heat} value={mode} onChange={setMode} options={[{ id: "ok", label: "rates obey detailed balance" }, { id: "bad", label: "backward rate ignores ΔE" }]} />
        <div style={two}>
          <div>
            <SliderRow label="Energy of B relative to A, ΔE" value={dE} min={-0.15} max={0.15} step={0.005} onChange={setDE} color={P.heat} unit=" eV" format={v => minus(v.toFixed(3))} />
            <SliderRow label="Temperature T" value={temp2} min={200} max={800} step={10} onChange={setTemp2} color={P.warn} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="time share in B, KMC" result={pct(pB)} color={P.heat} />
            <CalcRow eq="Boltzmann 1 / (1 + exp(ΔE / k_B T))" result={pct(boltz)} color={P.main} />
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   6 — Rates from DFT and NEB
   ════════════════════════════════════════════════════════════════ */
const FLOW = [
  { id: "states", label: "1. States", box: ["DFT", "energies of all states"], title: "Relax every state",
    text: "Each configuration the model can visit is relaxed with DFT: an adsorbate on each type of site, and each neighbour pattern that changes an energy. The energy differences give the reaction energies ΔE of all events.",
    rows: [["Gives", "the energies of the minima"], ["Watch", "every neighbour pattern that changes an energy is one more calculation"]] },
  { id: "barriers", label: "2. Barriers", box: ["NEB", "barrier of every event"], title: "Find each saddle point",
    text: "The nudged elastic band method with a climbing image finds the minimum-energy path of each event and the saddle point at its top (Henkelman et al. 2000). The barrier is the energy of the saddle point minus the energy of the initial state. The Catalysis chapter shows NEB step by step.",
    rows: [["Gives", "E_a for every event, in both directions"], ["Check", "one imaginary vibrational mode at the saddle"]] },
  { id: "prefactors", label: "3. Prefactors", box: ["Vibrations", "prefactor ν (Vineyard)"], title: "Compute the vibrations",
    text: "Harmonic transition state theory takes the prefactor from the vibrational frequencies at the minimum and at the saddle point (Vineyard 1957). When the frequencies are not computed, a value of the order of a vibrational frequency is used instead, as in this chapter.",
    rows: [["Gives", "ν for every event"], ["Formula", "ν = ∏ ν_i (minimum) / ∏ ν_i (saddle, real modes)"]] },
  { id: "catalogue", label: "4. Catalogue", box: ["Event catalogue", "k = ν exp(−E_{a}/k_{B}T)"], title: "Write the event catalogue",
    text: "Each event becomes a rule on the lattice: which sites it needs, how it changes them, and its rate. Adsorption from the gas gets its rate from the kinetic theory of gases, the number of molecules hitting a site per second times the chance that they stick (Reuter and Scheffler 2006).",
    rows: [["Gives", "the list of events and rates the KMC code reads"], ["Check", "forward and backward rates obey detailed balance"]] },
  { id: "kmc", label: "5. KMC", box: ["KMC", "rates and structures in time"], title: "Run and average",
    text: "The KMC run gives coverages, turnover frequencies and surface structures as they change with time, temperature and pressure. Reuter and Scheffler (2006) followed this chain from DFT to KMC for CO oxidation on RuO₂(110) and found turnover frequencies in quantitative agreement with the experimental data then available.",
    rows: [["Gives", "rates, coverages and structures over time"], ["Check", "results do not change with lattice size, run length or random seed"]] }
];

function DFTSection() {
  const [step, setStep] = useState("barriers");
  const [ea1, setEa1] = useState(0.8);
  const [ea2, setEa2] = useState(0.7);
  const [temp, setTemp] = useState(500);
  const S = FLOW.find(f => f.id === step);
  const W = 560, H = 250;
  const boxes = [[20, 30, 160], [200, 30, 160], [380, 30, 160], [330, 160, 210], [20, 160, 210]];
  const k1 = rate(ea1, temp), k2 = rate(ea2, temp), r = 1 / (1 / k1 + 1 / k2), x1 = k2 / (k1 + k2);
  const kt = KB * temp;
  const W2 = 560, H2 = 300, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const ds = Array.from({ length: 81 }, (_, i) => -0.4 + i * 0.01);
  const X1 = d => 1 / (1 + Math.exp(-d / kt));
  const dd = Math.max(-0.4, Math.min(0.4, ea1 - ea2));
  return (
    <div>
      <Card color={P.ac} title="From DFT energies to a KMC model" formula="k = ν exp(−E_a / k_B T)">
        <Analogy>
          A train timetable is built from the time each leg of the journey takes. Get one leg wrong and every connection after it is off. A KMC model is built the same way: each rate in the catalogue comes from an energy computed with DFT, and the simulation can be no better than those numbers.
        </Analogy>
        <Prose>
          A first-principles KMC model takes all of its rates from electronic-structure calculations, so it needs no parameters fitted to the experiment it is meant to predict (Reuter and Scheffler 2006; Stamatakis and Vlachos 2012). The figure shows the chain. Click a step, or a box, to see what it gives and what to check.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Arrow x1={182} y1={65} x2={198} y2={65} color={T.muted} width={1.8} />
          <Arrow x1={362} y1={65} x2={378} y2={65} color={T.muted} width={1.8} />
          <Arrow x1={460} y1={102} x2={460} y2={158} color={T.muted} width={1.8} />
          <Arrow x1={328} y1={195} x2={232} y2={195} color={T.muted} width={1.8} />
          {FLOW.map((f, i) => {
            const [x, y, w] = boxes[i], on = f.id === step;
            return (
              <g key={f.id} onClick={() => setStep(f.id)} style={{ cursor: "pointer" }}>
                <rect x={x} y={y} width={w} height={70} rx={8} fill={tint(P.ac, on ? "30" : "10")} stroke={on ? P.ac : tint(P.ac, "66")} strokeWidth={on ? 2.2 : 1.2} />
                <text x={x + w / 2} y={y + 28} textAnchor="middle" fontSize={13} fill={on ? P.ac : T.ink} fontWeight={on ? 600 : 500}>{f.box[0]}</text>
                <text x={x + w / 2} y={y + 50} textAnchor="middle" fontSize={12} fill={T.muted}>{sv(f.box[1])}</text>
              </g>
            );
          })}
        </svg>
        <Chips color={P.ac} value={step} onChange={setStep} options={FLOW.map(f => ({ id: f.id, label: f.label }))} />
        <Note title={`${S.title}.`}>{S.text}</Note>
        <div style={{ marginTop: 8 }}>
          {S.rows.map(([a, b]) => <InfoRow key={a} label={a} value={b} />)}
        </div>
      </Card>

      <Card color={P.plum} title="Which barrier matters most?" formula="X_i = (k_i / r) ∂r/∂k_i">
        <Prose>
          Not every barrier needs the same care. The degree of rate control X<sub>i</sub> says by how much the overall rate r changes, in relative terms, when the rate constant of step i changes (Stegelmann et al. 2009). For two steps in a row, r = 1/(1/k<sub>1</sub> + 1/k<sub>2</sub>) and X<sub>1</sub> = k<sub>2</sub>/(k<sub>1</sub> + k<sub>2</sub>). The step with the higher barrier takes over the control, and the switch happens within a few k<sub>B</sub>T of equal barriers.
        </Prose>
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "X_1, step 1", color: P.plum }, { label: "X_2, step 2", color: P.ok }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={-0.4} x1={0.4} y0={0} y1={1} xLabel="E_{a1} − E_{a2} (eV)" yLabel="degree of rate control" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <path d={path(ds.map(d => [X(d), Y(X1(d))]))} fill="none" stroke={P.plum} strokeWidth={2.6} />
                <path d={path(ds.map(d => [X(d), Y(1 - X1(d))]))} fill="none" stroke={P.ok} strokeWidth={2.6} />
                <circle cx={X(dd)} cy={Y(X1(dd))} r={6} fill={P.plum} stroke={T.panel} strokeWidth={2} />
                <circle cx={X(dd)} cy={Y(1 - X1(dd))} r={6} fill={P.ok} stroke={T.panel} strokeWidth={2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Barrier of step 1, E_a1" value={ea1} min={0.4} max={1.2} step={0.01} onChange={setEa1} color={P.plum} unit=" eV" />
            <SliderRow label="Barrier of step 2, E_a2" value={ea2} min={0.4} max={1.2} step={0.01} onChange={setEa2} color={P.ok} unit=" eV" />
            <SliderRow label="Temperature T" value={temp} min={300} max={900} step={10} onChange={setTemp} color={P.warn} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="k_1" result={perS(k1)} color={P.plum} />
            <CalcRow eq="k_2" result={perS(k2)} color={P.ok} />
            <CalcRow eq="overall rate r" result={perS(r)} color={P.main} />
            <CalcRow eq="X_1" result={x1.toFixed(3)} color={P.plum} />
            <CalcRow eq="X_2" result={(1 - x1).toFixed(3)} color={P.ok} />
          </div>
        </div>
        <Note>
          In a full KMC model the degree of rate control is found by changing one rate constant by a small amount, with its reverse rate changed by the same factor, and running the model again. The steps with large X<sub>i</sub> are the ones whose barriers deserve the most accurate calculations.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   7 — Diffusion by hopping
   ════════════════════════════════════════════════════════════════ */
const TRACK_COLORS = [P.heat, P.plum, P.ok];

function DiffusionSection() {
  const [cov, setCov] = useState(5);
  const [ea, setEa] = useState(0.5);
  const [running, setRunning] = useState(true);
  const L = 40;
  const sim = useRef(null);
  const make = c => {
    const s = makeDiffusion({ L, n: Math.max(1, Math.round((c / 100) * L * L)), seed: 3 });
    s.hist = [[0, 0]];
    s.trail = [[], [], []].map((t, i) => (i < s.n ? [[s.x[i], s.y[i]]] : []));
    s.onHop = i => { if (i < 3) { const t = s.trail[i]; t.push([s.x[i], s.y[i]]); if (t.length > 160) t.shift(); } };
    return s;
  };
  if (!sim.current) sim.current = make(cov);
  const redraw = useRunner(running, 80, () => {
    const s = sim.current, target = s.t + 0.25;
    let guard = 0;
    while (s.t < target && guard < 6000) { stepDiffusion(s, 1, 20); guard += 20; }
    s.hist.push([s.t, msd(s)]);
    if (s.t > 200) setRunning(false);
  });
  const reset = c => { sim.current = make(c); setRunning(true); redraw(); };
  const s = sim.current;
  const t = s.t, m = msd(s), ratio = t > 0 ? m / (4 * t) : 1;
  const k = rate(ea, 300), D0 = k * (2.5e-8) ** 2;
  const cell = 10, ox = 20, oy = 20, W = 440, H = 470;
  const xmax = niceMax(Math.max(20, t)), ymax = niceMax(Math.max(4 * xmax, m) * 1.02);
  const W2 = 560, H2 = 300, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const hist = s.hist.length > 400 ? s.hist.filter((_, i) => i % Math.ceil(s.hist.length / 400) === 0) : s.hist;
  const segs = tr => {
    const out = [];
    for (let i = 1; i < tr.length; i++) {
      const [a, b] = tr[i - 1], [c, d] = tr[i];
      if (Math.abs(a - c) + Math.abs(b - d) === 1) out.push(`M${ox + (a + 0.5) * cell},${oy + (b + 0.5) * cell}L${ox + (c + 0.5) * cell},${oy + (d + 0.5) * cell}`);
    }
    return out.join("");
  };
  return (
    <div>
      <Card color={P.ok} title="Diffusion as a random walk of hops" formula="⟨r²⟩ = 4 D t,  D = k a²">
        <Analogy>
          A person walking home in a thick fog takes each step in a random direction. After a hundred steps they are not a hundred steps from where they started but about ten, the square root of the number of steps. Atoms diffuse on a surface the same way, one hop at a time, and the square of the distance they cover grows in proportion to time.
        </Analogy>
        <Prose>
          Each particle on the square lattice hops to any of its four neighbour sites with rate k, but only if that site is empty. The mean squared displacement ⟨r²⟩, averaged over all particles, grows linearly in time, and in two dimensions its slope is 4D. A lone particle makes 4k hops per unit time, each of length a, so D = ka² exactly. Raise the coverage and watch the slope fall below the line for a free particle.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Grid L={L} cell={cell} ox={ox} oy={oy} />
          {s.trail.map((tr, i) => <path key={`t${i}`} d={segs(tr)} stroke={TRACK_COLORS[i]} strokeWidth={2} fill="none" opacity={0.8} />)}
          {Array.from({ length: s.n }, (_, i) => (
            <circle key={i} cx={ox + (s.x[i] + 0.5) * cell} cy={oy + (s.y[i] + 0.5) * cell} r={4.2} fill={i < 3 ? TRACK_COLORS[i] : P.ac} />
          ))}
          <text x={W / 2} y={H - 16} textAnchor="middle" fontSize={12.5} fill={T.muted}>40 × 40 sites with periodic edges; three particles leave a trail</text>
        </svg>
        {runChips(running, () => setRunning(r => !r), () => reset(cov))}
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "KMC, all particles", color: P.ok }, { label: "4kt, a free particle", color: P.stone, dash: "6 4" }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={0} x1={xmax} y0={0} y1={ymax} xLabel="time k t (hops per neighbour)" yLabel="⟨r^2⟩ (in units of a^2)" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <path d={path([[X(0), Y(0)], [X(Math.min(xmax, ymax / 4)), Y(Math.min(ymax, 4 * xmax))]])} stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" fill="none" />
                <path d={path(hist.map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke={P.ok} strokeWidth={2.6} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Coverage (restarts the run)" value={cov} min={1} max={50} step={1} onChange={v => { setCov(v); reset(v); }} color={P.ac} unit="%" format={v => v.toFixed(0)} />
            <SliderRow label="Hop barrier E_a, at 300 K" value={ea} min={0.3} max={0.9} step={0.01} onChange={setEa} color={P.warn} unit=" eV" />
          </div>
          <div>
            <CalcRow eq="particles on 1600 sites" result={String(s.n)} color={P.ac} />
            <CalcRow eq="time k t" result={t.toFixed(1)} color={P.main} />
            <CalcRow eq="⟨r²⟩ / (4kt) = D / D_0" result={ratio.toFixed(2)} color={P.ok} />
            <CalcRow eq="D_0 = k a², a = 2.5 Å" result={<>{sci(D0)} cm²/s</>} color={P.warn} />
            <CalcRow eq="real time simulated" result={fmtTime(t / k)} color={P.warn} />
          </div>
        </div>
        <Note>
          At low coverage the ratio scatters around 1; the scatter comes from following only a few dozen particles. At higher coverage a particle often finds its way blocked, and right after a hop the site it has just left is the one most likely to be empty, so the next hop tends to go back. Both effects slow the particles down. The barrier and the lattice spacing only set the clock: the same run stands for nanoseconds or hours. Mo et al. (1991) found a barrier of 0.67 eV for silicon atoms diffusing on Si(001) by counting islands with a scanning tunnelling microscope, which is the kind of number such a model takes as input.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   8 — Adsorption and desorption
   ════════════════════════════════════════════════════════════════ */
function AdsorptionSection() {
  const [lkp, setLkp] = useState(0);
  const [eps, setEps] = useState(0);
  const [running, setRunning] = useState(true);
  const sim = useRef(null);
  const L = 32, temp = 300, kp = 10 ** lkp;
  if (!sim.current) {
    const s = makeLatticeGas({ L, seed: 5 });
    stepLatticeGas(s, 1, 1, 0, temp, 30000);
    s.hist = [[s.t, coverage(s)]];
    sim.current = s;
  }
  const par = useRef({ kp, eps });
  par.current = { kp, eps };
  const redraw = useRunner(running, 80, () => {
    const s = sim.current, t0 = s.t, { kp: a, eps: e } = par.current;
    let c = 0;
    while (s.t - t0 < 0.5 && c < 8000) { stepLatticeGas(s, a, 1, e, temp, 50); c += 50; }
    s.hist.push([s.t, coverage(s)]);
    if (s.hist.length > 300) s.hist.shift();
  });
  const reset = () => { const s = makeLatticeGas({ L, seed: 5 }); s.hist = [[0, 0]]; sim.current = s; setRunning(true); redraw(); };
  const s = sim.current;
  const theta = coverage(s), lang = kp / (1 + kp);
  const recent = s.hist.slice(-20);
  const avg = recent.reduce((a, h) => a + h[1], 0) / recent.length;
  let occN = 0, nbSum = 0;
  for (let m = 0; m <= 4; m++) { occN += s.cnt[1 + m]; nbSum += m * s.cnt[1 + m]; }
  const nb = occN ? nbSum / occN : 0;
  const cell = 12, ox = 16, oy = 16, W = 416, H = 448;
  const tEnd = s.hist[s.hist.length - 1][0], tStart = Math.max(s.hist[0][0], tEnd - 50);
  const W2 = 560, H2 = 290, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  const shade = ["55", "77", "99", "bb", "ee"];
  return (
    <div>
      <Card color={P.ac} title="Langmuir adsorption, one molecule at a time" formula="θ = K P / (1 + K P)">
        <Analogy>
          Picture a car park with a steady stream of cars arriving and drivers leaving at random. Cars can only park in empty spaces, so the fuller the car park, the fewer arrivals find room. It fills until as many cars leave per minute as find a space. Now suppose drivers like to chat with their neighbours and leave later when the spaces beside them are taken: the car park fills up more, and the cars bunch together.
        </Analogy>
        <Prose>
          Molecules from the gas adsorb on empty sites with rate k<sub>ads</sub>, proportional to the pressure, and desorb with rate k<sub>des</sub>. Without interactions the steady coverage is Langmuir's θ = KP/(1 + KP), with KP = k<sub>ads</sub>/k<sub>des</sub> (Langmuir 1918), and the KMC run should reproduce it, a simple check that the code is right. In this model an occupied neighbour site lowers the desorption rate by a factor exp(−ε/k<sub>B</sub>T), as an attraction ε between adsorbates would. Molecules then cluster into islands, and the coverage climbs above the Langmuir value. The temperature is 300 K and time is counted in units of 1/k<sub>des</sub>.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Grid L={L} cell={cell} ox={ox} oy={oy} />
          {Array.from({ length: s.N }, (_, i) => (s.occ[i]
            ? <rect key={i} x={ox + (i % L) * cell + 1} y={oy + Math.floor(i / L) * cell + 1} width={cell - 2} height={cell - 2} rx={2} fill={tint(P.ac, shade[s.cls[i] - 1] || "55")} />
            : null))}
          <text x={W / 2} y={H - 16} textAnchor="middle" fontSize={12.5} fill={T.muted}>32 × 32 sites; darker squares have more occupied neighbours</text>
        </svg>
        {runChips(running, () => setRunning(r => !r), reset)}
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "KMC coverage", color: P.ac }, { label: "Langmuir, no interactions", color: P.stone, dash: "6 4" }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={tStart} x1={Math.max(tStart + 50, tEnd)} y0={0} y1={1} xLabel="time (units of 1/k_{des})" yLabel="coverage θ" yTicksN={4}
            xTicks={niceTicks(tStart, Math.max(tStart + 50, tEnd), 4).out.filter(v => v >= tStart).map(v => ({ v, label: v.toFixed(0) }))}>
            {({ X, Y }) => (
              <>
                <line x1={X(tStart)} y1={Y(lang)} x2={X(Math.max(tStart + 50, tEnd))} y2={Y(lang)} stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" />
                <path d={path(s.hist.filter(h => h[0] >= tStart).map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke={P.ac} strokeWidth={2.4} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="K P = k_ads / k_des" value={lkp} min={-2} max={1} step={0.05} onChange={setLkp} color={P.ac} format={v => String(Number((10 ** v).toPrecision(2)))} />
            <SliderRow label="Attraction between neighbours ε" value={eps} min={0} max={0.04} step={0.002} onChange={setEps} color={P.plum} unit=" eV" format={v => v.toFixed(3)} />
          </div>
          <div>
            <CalcRow eq="coverage now, KMC" result={theta.toFixed(3)} color={P.ac} />
            <CalcRow eq="coverage, mean of the last 10 time units" result={avg.toFixed(3)} color={P.ac} />
            <CalcRow eq="Langmuir θ = KP / (1 + KP)" result={lang.toFixed(3)} color={P.stone} />
            <CalcRow eq="occupied neighbours per molecule" result={nb.toFixed(2)} color={P.plum} />
            <CalcRow eq="the same for a random layer, 4θ" result={(4 * theta).toFixed(2)} color={P.stone} />
          </div>
        </div>
        <Note>
          With ε = 0 the KMC coverage fluctuates around the Langmuir line and each molecule has 4θ occupied neighbours on average, as in a random layer. Switch on the attraction and both numbers rise: the molecules gather into islands, and the islands hold on to them. Rate equations that treat the layer as well mixed, the mean-field picture, cannot see this. KMC follows the actual arrangement on the lattice, with its correlations and fluctuations (Reuter and Scheffler 2006).
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   9 — Temperature-programmed desorption
   ════════════════════════════════════════════════════════════════ */
function TPDSection() {
  const [E, setE] = useState(1.0);
  const [beta, setBeta] = useState(5);
  const [lnu, setLnu] = useState(13);
  const [sites, setSites] = useState("one");
  const nu = 10 ** lnu;
  const data = useMemo(() => {
    const Es = sites === "one" ? [E] : [E, E + 0.3];
    const N0 = 6000, per = N0 / Es.length;
    const grids = Es.map(e => tpdGrid(e, beta, nu, 100, 1300, 0.5));
    const temps = [];
    grids.forEach((g, j) => { for (const T0 of tpdRun(g, per, 17 + j)) temps.push(T0); });
    const tps = Es.map(e => tpdPeak(e, beta, nu));
    const x0 = Math.max(100, Math.floor((Math.min(...tps) - 110) / 50) * 50);
    const x1 = Math.ceil((Math.max(...tps) + 90) / 50) * 50;
    const bw = (x1 - x0) / 60;
    const hist = new Array(60).fill(0);
    temps.forEach(t => { const b = Math.floor((t - x0) / bw); if (b >= 0 && b < 60) hist[b]++; });
    const dens = hist.map(c => c / (N0 * bw));
    const curve = [];
    const g0 = grids[0];
    for (let i = 0; i < g0.Ts.length; i += 2) {
      const T0 = g0.Ts[i];
      if (T0 < x0 || T0 > x1) continue;
      let v = 0;
      Es.forEach((e, j) => { v += (rate(e, T0, nu) / beta) * Math.exp(-grids[j].I[i]) / Es.length; });
      curve.push([T0, v]);
    }
    const bmax = dens.indexOf(Math.max(...dens));
    return { Es, tps, x0, x1, bw, dens, curve, peakKMC: x0 + (bmax + 0.5) * bw, N0 };
  }, [E, beta, nu, sites]);
  const ymax = niceMax(Math.max(...data.dens, ...data.curve.map(c => c[1])) * 1.12);
  const W = 560, H = 320, pad = { l: 66, r: 30, t: 40, b: 50 };
  return (
    <div>
      <Card color={P.heat} title="Temperature-programmed desorption" formula="E / (k_B T_p²) = (ν / β) exp(−E / k_B T_p)">
        <Analogy>
          Warm a tray of ice cubes of different sizes at a steady rate. The small ones melt first, the big ones later, and if you watched the drips you would see a burst of water for each size. TPD does this with molecules on a surface: it heats the surface at a steady rate and counts the molecules that leave. Each kind of binding site gives its own burst, at a temperature set by how strongly it holds them.
        </Analogy>
        <Prose>
          The surface is heated at β kelvin per second, so the desorption rate k = ν exp(−E/k<sub>B</sub>T) rises steeply with time. Each molecule desorbs with first-order kinetics, independent of the others. With rates that change in time, the waiting time is drawn from the integrated rate, n∫k dt = −ln u, where n is the number of molecules left (Jansen 2012). The KMC run lets 6000 molecules go, one at a time, and the histogram of their desorption temperatures is compared with the solution of the rate equation. Redhead (1962) showed that the peak T<sub>p</sub> of first-order desorption satisfies the condition in the title, and does not depend on the starting coverage.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: `KMC, ${data.N0} molecules`, color: P.heat, box: true }, { label: "rate equation", color: P.main }]} />
          <MAxes W={W} H={H} pad={pad} x0={data.x0} x1={data.x1} y0={0} y1={ymax} xLabel="temperature (K)" yLabel="desorption rate (per K)" yTicksN={3}>
            {({ X, Y }) => (
              <>
                {data.dens.map((d, b) => (
                  <rect key={b} x={X(data.x0 + b * data.bw) + 0.4} y={Y(d)} width={Math.max(0, X(data.bw) - X(0) - 0.8)} height={Y(0) - Y(d)} fill={tint(P.heat, "55")} stroke={P.heat} strokeWidth={0.5} />
                ))}
                <path d={path(data.curve.map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke={P.main} strokeWidth={2.6} />
                {data.tps.map((tp, j) => (
                  <g key={j}>
                    <line x1={X(tp)} y1={Y(0)} x2={X(tp)} y2={Y(ymax) + 22} stroke={P.stone} strokeWidth={1} strokeDasharray="4 4" />
                    <text x={X(tp)} y={Y(ymax) + 14} textAnchor="middle" fontSize={12.5} fill={P.stone}>{sv(`T_p = ${tp.toFixed(0)} K`)}</text>
                  </g>
                ))}
              </>
            )}
          </MAxes>
        </svg>
        <Chips color={P.heat} value={sites} onChange={setSites} options={[{ id: "one", label: "one kind of site" }, { id: "two", label: "two kinds of site, E and E + 0.3 eV" }]} />
        <div style={two}>
          <div>
            <SliderRow label="Desorption energy E" value={E} min={0.5} max={1.6} step={0.01} onChange={setE} color={P.heat} unit=" eV" />
            <SliderRow label="Heating rate β" value={beta} min={1} max={20} step={0.5} onChange={setBeta} color={P.warn} unit=" K/s" format={v => v.toFixed(1)} />
            <SliderRow label="Prefactor ν" value={lnu} min={11} max={15} step={0.1} onChange={setLnu} color={P.stone} unit=" s⁻¹" format={v => <>10<sup>{v.toFixed(1)}</sup></>} />
          </div>
          <div>
            {data.tps.map((tp, j) => (
              <CalcRow key={j} eq={`T_p from the condition, E = ${data.Es[j].toFixed(2)} eV`} result={`${tp.toFixed(0)} K`} color={P.stone} />
            ))}
            <CalcRow eq="highest bin of the KMC histogram" result={`${data.peakKMC.toFixed(0)} K`} color={P.heat} />
            <CalcRow eq="E / k_B T_p" result={(data.Es[0] / (KB * data.tps[0])).toFixed(1)} color={P.main} />
          </div>
        </div>
        <Note>
          A faster ramp moves the peak to a higher temperature, and so does a stronger bond. Since the peak depends on both E and ν, a single TPD curve cannot give the energy without an assumed prefactor; changing the heating rate and following the shift of the peak gives both. The KMC histogram follows the rate equation here because the molecules do not interact. With attraction or repulsion between them the two would part, and only the KMC run would show the change.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   10 — CO oxidation: the ZGB model
   ════════════════════════════════════════════════════════════════ */
const ZGB_Y1 = 0.3874, ZGB_Y2 = 0.5256;

function ZGBSection() {
  const [y, setY] = useState(0.45);
  const [running, setRunning] = useState(true);
  const L = 48;
  const sim = useRef(null);
  const make = () => { const s = makeZGB({ L, seed: 11 }); s.hist = [[0, 0, 0, 0]]; s.mcs = 0; return s; };
  if (!sim.current) sim.current = make();
  const yRef = useRef(y);
  yRef.current = y;
  const redraw = useRunner(running, 80, () => {
    const s = sim.current;
    for (let m = 0; m < 2; m++) {
      const c0 = s.co2;
      stepZGB(s, yRef.current, s.N);
      s.mcs++;
      s.hist.push([s.mcs, s.nCO / s.N, s.nO / s.N, (s.co2 - c0) / s.N]);
    }
    if (s.hist.length > 700) s.hist.splice(0, s.hist.length - 700);
    if (s.nCO + s.nO === s.N) setRunning(false);
  });
  const reset = () => { sim.current = make(); setRunning(true); redraw(); };
  const s = sim.current;
  const recent = s.hist.slice(-50);
  const r = recent.reduce((a, h) => a + h[3], 0) / recent.length;
  const poisoned = s.nCO + s.nO === s.N;
  const cell = 8, ox = 18, oy = 18, W = 420, H = 446;
  const W2 = 560, H2 = 136, PX = v => 40 + v * 480;
  const W3 = 560, H3 = 300, pad3 = { l: 66, r: 30, t: 40, b: 50 };
  const x1 = Math.max(300, s.mcs), x0 = x1 - 300;
  const shown = s.hist.filter(h => h[0] >= x0);
  return (
    <div>
      <Card color={P.warn} title="CO oxidation on a lattice: the ZGB model" formula="CO + ½ O₂ → CO₂">
        <Analogy>
          Imagine a dance floor where couples need two free spots side by side but single dancers need only one. Singles and couples meet and leave the floor together. If too many singles arrive, they fill every gap and no couple can ever get on: the floor jams with singles. If too few arrive, couples take over and the floor jams the other way. Only in between does the dancing keep going.
        </Analogy>
        <Prose>
          Ziff, Gulari and Barshad (1986) wrote down the simplest lattice model of CO oxidation on a metal. A site is picked at random. With probability y a CO molecule tries to adsorb there; otherwise an O<sub>2</sub> molecule tries to adsorb on it and a random neighbour, and both sites must be empty. A new CO next to an O, or a new O next to a CO, reacts at once to CO<sub>2</sub>, which leaves the surface. Time is counted in Monte Carlo steps per site, one attempt per site. The model has no energies at all, yet its surface jams with oxygen at low y and with CO at high y, the poisoning seen on real catalysts.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Grid L={L} cell={cell} ox={ox} oy={oy} />
          {Array.from({ length: s.N }, (_, i) => (s.st[i]
            ? <rect key={i} x={ox + (i % L) * cell} y={oy + Math.floor(i / L) * cell} width={cell} height={cell} fill={s.st[i] === 1 ? P.ac : P.warn} />
            : null))}
          <text x={W / 2} y={H - 14} textAnchor="middle" fontSize={12.5} fill={T.muted}>48 × 48 sites: <tspan fill={P.ac}>CO</tspan> and <tspan fill={P.warn}>O</tspan>; empty sites are pale</text>
        </svg>
        {runChips(running, () => setRunning(v => !v), reset)}
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <rect x={PX(0)} y={44} width={PX(ZGB_Y1) - PX(0)} height={38} fill={tint(P.warn, "44")} />
          <rect x={PX(ZGB_Y1)} y={44} width={PX(ZGB_Y2) - PX(ZGB_Y1)} height={38} fill={tint(P.ok, "55")} />
          <rect x={PX(ZGB_Y2)} y={44} width={PX(1) - PX(ZGB_Y2)} height={38} fill={tint(P.ac, "44")} />
          <text x={(PX(0) + PX(ZGB_Y1)) / 2} y={68} textAnchor="middle" fontSize={12.5} fill={T.ink}>O covers the surface</text>
          <text x={(PX(ZGB_Y1) + PX(ZGB_Y2)) / 2} y={68} textAnchor="middle" fontSize={12.5} fill={T.ink}>reactive</text>
          <text x={(PX(ZGB_Y2) + PX(1)) / 2} y={68} textAnchor="middle" fontSize={12.5} fill={T.ink}>CO covers the surface</text>
          {[0, ZGB_Y1, ZGB_Y2, 1].map(v => (
            <g key={v}>
              <line x1={PX(v)} y1={82} x2={PX(v)} y2={88} stroke={T.ink} />
              <text x={PX(v)} y={103} textAnchor="middle" fontSize={12} fill={T.muted}>{v === 0 || v === 1 ? String(v) : v.toFixed(3)}</text>
            </g>
          ))}
          <text x={W2 / 2} y={H2 - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>CO fraction in the gas, y</text>
          <path d={`M ${PX(y)} 42 L ${PX(y) - 7} 30 L ${PX(y) + 7} 30 Z`} fill={T.ink} />
          <text x={Math.min(500, Math.max(60, PX(y)))} y={22} textAnchor="middle" fontSize={12.5} fill={T.ink}>{`y = ${y.toFixed(3)}`}</text>
        </svg>
        <svg viewBox={`0 0 ${W3} ${H3}`} style={figStyle(W3)}>
          <Legend W={W3} y={18} items={[{ label: "CO coverage", color: P.ac }, { label: "O coverage", color: P.warn }, { label: "CO₂ per site per step", color: P.ok }]} />
          <MAxes W={W3} H={H3} pad={pad3} x0={x0} x1={x1} y0={0} y1={1} xLabel="Monte Carlo steps per site" yLabel="coverage or rate" yTicksN={4}
            xTicks={niceTicks(x0, x1, 4).out.map(v => ({ v, label: v.toFixed(0) }))}>
            {({ X, Y }) => (
              <>
                <path d={path(shown.map(h => [X(h[0]), Y(h[1])]))} fill="none" stroke={P.ac} strokeWidth={2.2} />
                <path d={path(shown.map(h => [X(h[0]), Y(h[2])]))} fill="none" stroke={P.warn} strokeWidth={2.2} />
                <path d={path(shown.map(h => [X(h[0]), Y(h[3])]))} fill="none" stroke={P.ok} strokeWidth={2.2} />
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="CO fraction in the gas y (restarts the run)" value={y} min={0.3} max={0.6} step={0.005} onChange={v => { setY(v); reset(); }} color={P.warn} format={v => v.toFixed(3)} />
          </div>
          <div>
            <CalcRow eq="Monte Carlo steps per site" result={String(s.mcs)} color={P.main} />
            <CalcRow eq="CO coverage" result={(s.nCO / s.N).toFixed(3)} color={P.ac} />
            <CalcRow eq="O coverage" result={(s.nO / s.N).toFixed(3)} color={P.warn} />
            <CalcRow eq="CO₂ per site per step, last 50 steps" result={r.toFixed(3)} color={P.ok} />
            <CalcRow eq="state of the surface" result={poisoned ? (s.nCO > s.nO ? "poisoned by CO" : "poisoned by O") : "reacting"} color={poisoned ? P.warn : P.ok} />
          </div>
        </div>
        <Note>
          On a very large lattice the reactive window runs from y<sub>1</sub> = 0.3874 to y<sub>2</sub> = 0.5256. At y<sub>1</sub> the oxygen coverage grows smoothly to one, a continuous transition (Voigt and Ziff 1997); at y<sub>2</sub> the surface jumps to full CO coverage, an abrupt one (Ziff and Brosilow 1992). On this small lattice a run close to either edge can jam early by chance, and just below y<sub>2</sub> it can stay reactive for a long time before a CO patch takes over.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   11 — Thin-film growth
   ════════════════════════════════════════════════════════════════ */
const GROWTH_L = 80;
const GROWTH_REF = { pts: [], started: false, listeners: new Set() };
function startGrowthRefs() {
  if (GROWTH_REF.started) return;
  GROWTH_REF.started = true;
  const exps = [3, 4, 5, 6];
  let idx = 0, s = null;
  const work = () => {
    const t0 = performance.now();
    while (performance.now() - t0 < 12) {
      if (!s) {
        if (idx >= exps.length) return;
        s = makeGrowth({ L: GROWTH_L, seed: 31 + idx });
      }
      if (stepGrowth(s, 10 ** exps[idx], 3000, 0.1)) {
        GROWTH_REF.pts.push([10 ** exps[idx], islands(s)]);
        GROWTH_REF.listeners.forEach(f => f());
        s = null; idx++;
      }
    }
    setTimeout(work, 0);
  };
  setTimeout(work, 0);
}

function GrowthSection() {
  const [lr, setLr] = useState(5);
  const [running, setRunning] = useState(true);
  const [mine, setMine] = useState([]);
  const [, setRefTick] = useState(0);
  const sim = useRef(null);
  const make = () => makeGrowth({ L: GROWTH_L, seed: 13 });
  if (!sim.current) sim.current = make();
  const lrRef = useRef(lr);
  lrRef.current = lr;
  useEffect(() => {
    const f = () => setRefTick(x => x + 1);
    GROWTH_REF.listeners.add(f);
    startGrowthRefs();
    return () => { GROWTH_REF.listeners.delete(f); };
  }, []);
  const redraw = useRunner(running, 80, () => {
    const s = sim.current, d0 = s.dep, R = 10 ** lrRef.current;
    let c = 0, done = false;
    while (s.dep < d0 + 8 && c < 80000 && !done) { done = stepGrowth(s, R, 500, 0.1); c += 500; }
    if (done) { setRunning(false); setMine(m => [...m, [R, islands(s)]]); }
  });
  const reset = () => { sim.current = make(); setRunning(true); redraw(); };
  const s = sim.current;
  const theta = s.dep / s.N, nIsl = islands(s);
  const cell = 5, ox = 20, oy = 20, W = 440, H = 466;
  const pts = GROWTH_REF.pts;
  let slope = null, c0 = null;
  if (pts.length >= 2) {
    const xs = pts.map(p => lg(p[0])), ys = pts.map(p => lg(p[1]));
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    c0 = my + mx / 3;
  }
  const W2 = 560, H2 = 300, pad2 = { l: 66, r: 30, t: 40, b: 50 };
  return (
    <div>
      <Card color={P.ok} title="Nucleation and growth of islands" formula="N ∝ (D/F)^(−1/3)">
        <Analogy>
          Children are let into a playground one at a time and run around until they bump into someone, then stay to play. If they run fast compared with how often new children come in, each one has time to find a group that is already there, and you get a few large groups. If they are let in quickly, they bump into each other before finding a group and start many small ones. The number of groups tells you how fast the children run.
        </Analogy>
        <Prose>
          Atoms land on the surface at a rate F per site and then hop with rate D. Two atoms that meet form a stable island that no longer moves, and an atom that touches an island joins it; the critical island size is i = 1. Early on, the single atoms meet each other and new islands form. Later the islands catch the newcomers first and the number of islands levels off. That number depends on the ratio D/F: the more hops an atom makes before the next one arrives, the fewer islands. Rate equations predict N ∝ (D/F)<sup>−χ</sup> with χ = i/(i + 2), which is 1/3 for i = 1 (Venables et al. 1984), and KMC simulations of this model follow it (Amar et al. 1994). The run stops at 0.1 monolayer.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <rect x={ox} y={oy} width={GROWTH_L * cell} height={GROWTH_L * cell} fill={T.panel} stroke={T.border} />
          {Array.from({ length: s.N }, (_, i) => (s.occ[i]
            ? <rect key={i} x={ox + (i % GROWTH_L) * cell} y={oy + Math.floor(i / GROWTH_L) * cell} width={cell} height={cell} fill={s.mpos[i] >= 0 ? P.heat : P.ok} />
            : null))}
          <text x={W / 2} y={H - 14} textAnchor="middle" fontSize={12.5} fill={T.muted}>80 × 80 sites: <tspan fill={P.ok}>atoms in islands</tspan> and <tspan fill={P.heat}>single atoms</tspan></text>
        </svg>
        {runChips(running, () => setRunning(v => !v), reset, "Grow")}
        <svg viewBox={`0 0 ${W2} ${H2}`} style={figStyle(W2)}>
          <Legend W={W2} y={18} items={[{ label: "four reference runs", color: P.ok, dot: true }, { label: "your runs", color: P.main, dot: true }, { label: "slope −1/3", color: P.stone, dash: "6 4" }]} />
          <MAxes W={W2} H={H2} pad={pad2} x0={2.7} x1={6.3} y0={0.8} y1={2.6} xlog ylog xLabel="D/F" yLabel="islands at 0.1 monolayer">
            {({ X, Y }) => (
              <>
                {c0 != null && <path d={path([[X(10 ** 2.8), Y(10 ** (c0 - 2.8 / 3))], [X(10 ** 6.2), Y(10 ** (c0 - 6.2 / 3))]])} stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" fill="none" />}
                {pts.map(([a, b], i) => <circle key={`r${i}`} cx={X(a)} cy={Y(b)} r={6} fill={P.ok} stroke={T.panel} strokeWidth={1.5} />)}
                {mine.map(([a, b], i) => <circle key={`m${i}`} cx={X(a)} cy={Y(Math.max(7, b))} r={5} fill={P.main} stroke={T.panel} strokeWidth={1.5} />)}
                {pts.length < 4 && <text x={X(10 ** 4.5)} y={Y(10 ** 2.45)} textAnchor="middle" fontSize={12.5} fill={T.muted}>{`reference runs: ${pts.length} of 4 done`}</text>}
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="D/F (restarts the run)" value={lr} min={3} max={6} step={0.5} onChange={v => { setLr(v); reset(); }} color={P.ok} format={v => <>10<sup>{v.toFixed(1)}</sup></>} />
          </div>
          <div>
            <CalcRow eq="coverage θ" result={`${theta.toFixed(3)} ML`} color={P.main} />
            <CalcRow eq="islands of two atoms or more" result={String(nIsl)} color={P.ok} />
            <CalcRow eq="single atoms still moving" result={String(s.n1)} color={P.heat} />
            <CalcRow eq="slope of the reference runs" result={slope == null ? "running" : minus(slope.toFixed(2))} color={P.stone} />
          </div>
        </div>
        <Note>
          The four reference runs, computed in your browser when this topic opened, fall close to the line of slope −1/3 over three decades of D/F. Scanning tunnelling microscopes count islands on real surfaces, and since D = ν exp(−E<sub>a</sub>/k<sub>B</sub>T), island densities measured at several temperatures give the diffusion barrier (Brune 1998). Mo et al. (1991) found 0.67 eV for silicon on Si(001) this way.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   12 — Fast events and other pitfalls
   ════════════════════════════════════════════════════════════════ */
function PitfallsSection() {
  const [eaF, setEaF] = useState(0.2);
  const [eaS, setEaS] = useState(0.8);
  const [temp, setTemp] = useState(400);
  const kf = rate(eaF, temp), ks = rate(eaS, temp), steps = 1 + kf / ks;
  const W = 560, H = 300, pad = { l: 66, r: 30, t: 40, b: 50 };
  const ds = Array.from({ length: 141 }, (_, i) => -0.2 + i * 0.01);
  const kt = KB * temp;
  const lsteps = d => lg(1 + Math.exp(d / kt));
  const ok = ds.filter(d => lsteps(d) <= 20);
  const dd = Math.max(-0.2, Math.min(1.2, eaS - eaF));
  return (
    <div>
      <Card color={P.heat} title="When one event is much faster than the rest" formula="steps per slow event = 1 + k_fast / k_slow">
        <Analogy>
          A security guard must log every door that opens in a building. One door has a broken latch and swings open and shut all day in the wind. The guard spends the whole shift logging that door and almost never gets to record anyone who actually comes in. KMC is the guard: it has to carry out every event, even one that keeps undoing itself.
        </Analogy>
        <Prose>
          The time per KMC step is about 1/K, and K is set by the fastest events. If an atom hops back and forth between two sites with a small barrier while the interesting event has a large one, almost every step goes to the back-and-forth hops, and the clock creeps forward. With one fast and one slow event, the number of steps per slow event is 1 + k<sub>fast</sub>/k<sub>slow</sub>. Change the barriers and see how fast this grows.
        </Prose>
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Legend W={W} y={18} items={[{ label: `steps per slow event at ${temp} K`, color: P.heat }]} />
          <MAxes W={W} H={H} pad={pad} x0={-0.2} x1={1.2} y0={0} y1={20} ylog yEvery={4} xLabel="difference of barriers E_{slow} − E_{fast} (eV)" yLabel="KMC steps per slow event">
            {({ X, Y }) => (
              <>
                {ok.length > 1 && <path d={path(ok.map(d => [X(d), Y(10 ** lsteps(d))]))} fill="none" stroke={P.heat} strokeWidth={2.6} />}
                {lsteps(dd) <= 20 && <circle cx={X(dd)} cy={Y(10 ** lsteps(dd))} r={6.5} fill={P.main} stroke={T.panel} strokeWidth={2} />}
              </>
            )}
          </MAxes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Barrier of the fast event" value={eaF} min={0.05} max={0.6} step={0.01} onChange={setEaF} color={P.ac} unit=" eV" />
            <SliderRow label="Barrier of the slow event" value={eaS} min={0.4} max={1.4} step={0.01} onChange={setEaS} color={P.heat} unit=" eV" />
            <SliderRow label="Temperature T" value={temp} min={200} max={800} step={10} onChange={setTemp} color={P.warn} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="k_fast" result={perS(kf)} color={P.ac} />
            <CalcRow eq="k_slow" result={perS(ks)} color={P.heat} />
            <CalcRow eq="KMC steps per slow event" result={sci(steps)} color={P.main} />
            <CalcRow eq="computer time at 10^7 steps per second" result={fmtTime(steps / 1e7)} color={P.warn} />
            <CalcRow eq="real time per slow event" result={fmtTime(1 / ks)} color={P.stone} />
          </div>
        </div>
        <Note>
          The fix is to slow the fast events down without changing what the slow ones do. The accelerated superbasin method lowers the rates of processes that are seen many times, with an estimate of the error this causes (Chatterjee and Voter 2010). Dybeck et al. (2017) find reactions that have reached quasi-equilibrium from how often they run forward and back, and scale their rates automatically. Andersen et al. (2019) show how such schemes are used in practice.
        </Note>
      </Card>

      <Card color={P.stone} title="What else can go wrong">
        <InfoRow label="Missing events" value="an event not in the catalogue never happens; adaptive KMC searches for saddle points around each new state and finds events on the fly (Henkelman and Jónsson 2001)" />
        <InfoRow label="Fixed lattice" value="atoms sit on predefined sites; strain, surface reconstructions and moves of several atoms at once need off-lattice methods" />
        <InfoRow label="Rare-event assumption" value="transition state theory assumes each crossing is rare and is not followed at once by a recrossing; very low barriers break this (Hänggi et al. 1990)" />
        <InfoRow label="Barrier errors" value={`KMC results are sensitive to errors in the rates (Andersen et al. 2019); 0.1 eV in a barrier is a factor of ${Math.exp(0.1 / (KB * 300)).toFixed(0)} in its rate at 300 K`} />
        <InfoRow label="Statistics" value="each run is one random history; results are averaged over several runs with different random seeds" />
        <Note>
          Henkelman and Jónsson (2001) grew Al(100) with adaptive KMC and found that the surface stays smooth even at 30 K, because several atoms move together with a lower barrier than a single atom hopping on the terrace. A lattice model with single-atom hops only would have missed it. Another route to long times keeps the real dynamics and speeds up the waiting between events instead, as hyperdynamics does (Voter 1997).
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   13 — Movie
   ════════════════════════════════════════════════════════════════ */
function KmcMovieSection() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Prose>
        The movie runs through kinetic Monte Carlo in nine short scenes: the gap between vibrations and events, a hop over a barrier, random waiting times, one step of the algorithm, and three of the examples of this chapter computed with the same code. Press play, or pick a scene from the list under the player.
      </Prose>
      <div style={{ maxWidth: 980, margin: "0 auto", width: "100%", borderRadius: 14, overflow: "hidden", border: `2px solid ${tint(P.ok, "50")}`, boxShadow: `0 4px 24px ${tint(P.ok, "20")}` }}>
        <KmcMovieModule />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   14 — Big questions
   ════════════════════════════════════════════════════════════════ */
const KMC_FAQ = [
  { q: "KQ1. How is kinetic Monte Carlo different from Metropolis Monte Carlo?", a: [
    "Metropolis Monte Carlo (Metropolis et al. 1953) samples configurations with their Boltzmann weights. Its moves need not be physical and it has no clock, so it gives equilibrium averages but not how fast the system gets there.",
    "KMC moves only by physical events, each chosen in proportion to its real rate, and every step advances a clock. It gives the path to equilibrium, or a steady state far from equilibrium, such as a working catalyst." ] },
  { q: "KQ2. Where does the list of events come from?", a: [
    "In lattice KMC the modeller writes it, guided by experiment and by calculations. Each event needs a barrier, usually from a nudged elastic band calculation, and a prefactor.",
    "Anything left out of the list cannot happen in the simulation. Adaptive KMC searches for saddle points around each new state as the run goes (Henkelman and Jónsson 2001). In the growth of Al(100) it found moves of several atoms at once with lower barriers than single hops, which keep the surface smooth even at 30 K." ] },
  { q: "KQ3. Why is the time step random and not fixed?", a: [
    "Because the events themselves happen at random. In a system that forgets its past, the time to the next event follows an exponential distribution, and Δt = −ln(u)/K draws from it exactly.",
    "A fixed step of 1/K gives the same average clock but not the spread of times, which matters for rare events, short runs and anything compared with a measured time (Fichthorn and Weinberg 1991)." ] },
  { q: "KQ4. How large a lattice, and how many runs?", a: [
    "Large enough that the answer stops changing when the lattice grows, and long enough that the averages stop drifting. Islands or patches as large as the lattice are cut off by its periodic edges.",
    "Each run is one random history, so results from several runs with different random seeds are averaged, and their spread gives the error bar." ] },
  { q: "KQ5. When is a mean-field rate equation good enough?", a: [
    "When the adsorbates are well mixed: weak interactions between them and fast diffusion compared with reaction. Then the coverages from rate equations, like the microkinetic models of the Catalysis chapter, agree with KMC.",
    "When adsorbates attract or repel each other, form islands, or block each other's sites, the rates depend on the local arrangement, which a mean-field model averages away and KMC keeps (Reuter and Scheffler 2006)." ] },
  { q: "KQ6. What does KMC do with very fast events?", a: [
    "It carries them out one by one, so a fast event that achieves nothing, such as an atom hopping back and forth between two sites, can take nearly all the steps. The topic on fast events shows how many.",
    "Acceleration schemes lower the rates of such events in a controlled way (Chatterjee and Voter 2010; Dybeck et al. 2017)." ] },
  { q: "KQ7. Can KMC handle a temperature that changes in time?", a: [
    "Yes. The waiting time is then drawn from the integrated rate, n∫k dt = −ln u, instead of from a constant one (Jansen 2012). The TPD topic uses this to simulate a heating ramp." ] },
  { q: "KQ8. Which codes are used for KMC?", a: [
    "For lattice models: kmos (Hoffmann et al. 2014), KMCLib (Leetmaa and Skorodumova 2014), and the graph-theoretical framework of Stamatakis and Vlachos (2011), which handles molecules that occupy several sites. For off-lattice adaptive KMC: EON (Chill et al. 2014), which also offers parallel replica dynamics and hyperdynamics.",
    "The examples in this chapter run on short JavaScript functions in your browser, written for the chapter." ] }
];

function KmcFAQSection() {
  const [open, setOpen] = useState("KQ1");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {KMC_FAQ.map((item, i) => {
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
const KMC_BLOCKS = [
  { id: "idea", label: "The Idea", color: P.main },
  { id: "model", label: "Building a Model", color: P.ac },
  { id: "examples", label: "Worked Examples", color: P.ok },
  { id: "limits", label: "Limits", color: P.heat },
  { id: "bigq", label: "Big Questions", color: P.stone }
];

const KMC_SECTIONS = [
  { id: "why", block: "idea", label: "Why Kinetic Monte Carlo?", Component: WhyKMCSection,
    nextReason: "Every KMC model starts from rates. The next topic shows where a rate comes from and how strongly it depends on the barrier." },
  { id: "rates", block: "idea", label: "Rates from Transition State Theory", Component: RatesSection,
    nextReason: "A rate says how often an event happens on average, not when. The next topic shows why the waiting times are random." },
  { id: "waits", block: "idea", label: "Random Waiting Times", Component: WaitingSection,
    nextReason: "With rates and waiting times in hand, the next topic puts them together into one step of the algorithm." },
  { id: "bkl", block: "idea", label: "The BKL Algorithm", Component: BKLSection,
    nextReason: "The algorithm needs a list of events. The next topic shows how a lattice model writes that list as local rules." },
  { id: "lattice", block: "model", label: "Lattice & Event Catalogue", Component: LatticeSection,
    nextReason: "The rules need numbers. The next topic follows the chain from DFT and NEB to the rates in the catalogue." },
  { id: "dft", block: "model", label: "Rates from DFT & NEB", Component: DFTSection,
    nextReason: "The first worked example is the simplest one: particles hopping on a lattice, and the diffusion coefficient that comes out." },
  { id: "diffusion", block: "examples", label: "Diffusion by Hopping", Component: DiffusionSection,
    nextReason: "Next, molecules arrive from the gas and leave again, and KMC reproduces the Langmuir isotherm." },
  { id: "adsorption", block: "examples", label: "Adsorption & Desorption", Component: AdsorptionSection,
    nextReason: "If the surface is heated while the molecules leave, their rates change in time. The next topic simulates such an experiment." },
  { id: "tpd", block: "examples", label: "Temperature-Programmed Desorption", Component: TPDSection,
    nextReason: "Adsorption, reaction and desorption together give a working catalyst. The next topic is the classic lattice model of CO oxidation." },
  { id: "zgb", block: "examples", label: "CO Oxidation: the ZGB Model", Component: ZGBSection,
    nextReason: "The last example grows a thin film: atoms land, hop and meet to form islands." },
  { id: "growth", block: "examples", label: "Thin-Film Growth", Component: GrowthSection,
    nextReason: "All the examples ran quickly because their rates were close together. The next topic shows what happens when they are not, and other limits of KMC." },
  { id: "pitfalls", block: "limits", label: "Fast Events & Pitfalls", Component: PitfallsSection,
    nextReason: "The movie replays the chapter, from the time-scale gap to islands on a growing film." },
  { id: "movie", block: "limits", label: "Kinetic Monte Carlo Movie", Component: KmcMovieSection,
    nextReason: "The last topic collects questions that come up often about kinetic Monte Carlo and answers them briefly." },
  { id: "faq", block: "bigq", label: "Big Questions", Component: KmcFAQSection }
];

export default function KmcModule({ references = [] }) {
  const [active, setActive] = useState(KMC_SECTIONS[0].id);
  const sec = KMC_SECTIONS.find(s => s.id === active) || KMC_SECTIONS[0];
  const { Component } = sec;
  return (
    <ChapterShell blocks={KMC_BLOCKS} sections={KMC_SECTIONS} active={active} onSelect={setActive} references={references}>
      <Component />
    </ChapterShell>
  );
}
