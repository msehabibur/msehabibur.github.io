import { useState, useMemo } from "react";
import { tint } from "./blogPalette.js";
import ChapterShell from "./chapter_shell.jsx";
import fx from "./fx.jsx";
import {
  T, P, niceTicks, niceMax, sv, useFrame, Card, Analogy, Prose, Note, SliderRow, CalcRow, ResultBox, InfoRow, Chips, Accordion,
  figStyle, mono, two, boxes, Axes, minus, path, Arrow, LogAxes
} from "./chapter_kit.jsx";

const KB_EV = 8.617333e-5;      // eV/K
const H_EVS = 4.135668e-15;     // eV s
const R_GAS = 8.314462;         // J/(mol K)
const EV_KJ = 96.485;           // 1 eV per particle in kJ/mol
const tst = (dG, temp) => ((KB_EV * temp) / H_EVS) * Math.exp(-dG / (KB_EV * temp));   // rate constant, 1/s
const sci = (v, d = 1) => {
  if (!Number.isFinite(v) || v === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e >= -2 && e <= 3) return v.toPrecision(d + 2).replace(/\.?0+$/, "");
  return <>{(v / 10 ** e).toFixed(d)} × 10<sup>{minus(e)}</sup></>;
};
const span = v => {     // a time in seconds, in everyday units
  if (v < 1e-9) return `${(v * 1e12).toPrecision(2)} ps`;
  if (v < 1e-6) return `${(v * 1e9).toPrecision(2)} ns`;
  if (v < 1e-3) return `${(v * 1e6).toPrecision(2)} μs`;
  if (v < 1) return `${(v * 1e3).toPrecision(2)} ms`;
  if (v < 120) return `${v.toPrecision(2)} s`;
  if (v < 7200) return `${(v / 60).toPrecision(2)} min`;
  if (v < 172800) return `${(v / 3600).toPrecision(2)} h`;
  if (v < 3.156e7 * 2) return `${(v / 86400).toPrecision(2)} days`;
  if (v < 3.156e7 * 1e6) return `${(v / 3.156e7).toPrecision(2)} years`;
  return "longer than a million years";
};
// smooth curve through stationary points [x, E]: flat at every point, cosine between them
const through = (pts, n = 24) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, e0] = pts[i], [x1, e1] = pts[i + 1];
    for (let k = 0; k <= n; k++) { const s = k / n; out.push([x0 + s * (x1 - x0), e0 + (e1 - e0) * (1 - Math.cos(Math.PI * s)) / 2]); }
  }
  return out;
};

/* ════════════════════════════════════════════════════════════════
   1 — What is catalysis?
   ════════════════════════════════════════════════════════════════ */
function WhatIsCatalysisSection() {
  const [eaU, setEaU] = useState(2.0);
  const [eaC, setEaC] = useState(0.8);
  const [temp, setTemp] = useState(500);

  const dE = -0.5;
  const W = 560, H = 330, pad = { l: 62, r: 44, t: 46, b: 46 };
  const lo = -1.4, hi = niceMax(Math.max(eaU, eaC) + 0.2);
  const unc = through([[0, 0], [0.5, eaU], [1, dE]]);
  const cat = through([[0, 0], [0.2, -0.4], [0.5, -0.4 + eaC], [0.8, -0.9], [1, dE]]);
  const ratio = Math.exp((eaU - eaC) / (KB_EV * temp));

  return (
    <div>
      <Card color={P.main} title="A catalyst opens a faster route between the same start and end" formula="rate ∝ exp(−E_a / k_B T)">
        <Analogy>
          Two towns are separated by a mountain. The old road climbs over the pass. A tunnel joins the same two towns at the same heights, but the climb is much smaller, so far more traffic gets through each hour. A catalyst is the tunnel. It does not move the towns, and it is still there after every car has passed.
        </Analogy>

        <Prose>
          A reaction is slow when the molecules must pass through a high-energy arrangement on the way, the transition state. A catalyst binds the reactants and lets them react through a sequence of smaller steps, each with a lower barrier. The energies of the reactants and of the products do not change, so the catalyst speeds up the forward and the reverse reaction equally and leaves the equilibrium where it was.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={134} y1={21} x2={160} y2={21} stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" />
          <text x={166} y={25} fontSize={12.5} fill={T.ink}>without catalyst</text>
          <line x1={300} y1={21} x2={326} y2={21} stroke={P.op} strokeWidth={2.6} />
          <text x={332} y={25} fontSize={12.5} fill={T.ink}>on the catalyst</text>
          <Axes W={W} H={H} pad={pad} x0={0} x1={1} y0={lo} y1={hi} xLabel="progress of the reaction" yLabel="energy (eV)" xTicks={[{ v: 0, label: "reactants" }, { v: 1, label: "products" }]}>
            {({ X, Y }) => (
              <>
                <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                <path d={path(unc.map(([x, e]) => [X(x), Y(e)]))} fill="none" stroke={P.stone} strokeWidth={2} strokeDasharray="6 4" />
                <path d={path(cat.map(([x, e]) => [X(x), Y(e)]))} fill="none" stroke={P.op} strokeWidth={2.6} />
                <text x={X(0.2)} y={Y(-0.4) + 20} textAnchor="middle" fontSize={12} fill={P.op}>adsorbed</text>
                <text x={X(0.8)} y={Y(-0.9) + 20} textAnchor="middle" fontSize={12} fill={P.op}>adsorbed</text>
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Barrier without catalyst" value={eaU} min={1} max={3} step={0.05} onChange={v => setEaU(Math.max(v, eaC + 0.05))} color={P.stone} unit=" eV" />
            <SliderRow label="Highest barrier on the catalyst" value={eaC} min={0.2} max={2} step={0.05} onChange={v => setEaC(Math.min(v, eaU - 0.05))} color={P.op} unit=" eV" />
            <SliderRow label="Temperature" value={temp} min={300} max={1000} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="k_B T" result={`${(KB_EV * temp * 1000).toFixed(1)} meV`} color={P.heat} />
            <CalcRow eq="barrier lowered by" result={`${(eaU - eaC).toFixed(2)} eV = ${((eaU - eaC) * EV_KJ).toFixed(0)} kJ/mol`} color={P.op} />
            <CalcRow eq="speed-up, exp(ΔE_a / k_B T)" result={sci(ratio)} color={P.main} />
            <CalcRow eq="reaction energy (unchanged)" result="−0.50 eV" color={P.stone} />
          </div>
        </div>
        <Note>
          The rate depends on the barrier through an exponential, so a modest drop in the barrier changes the rate by many orders of magnitude. The effect is largest at low temperature. This is why a catalyst lets a reaction run at a temperature where, without it, nothing would happen on a human time scale.
        </Note>
      </Card>

      <Card color={P.ac} title="Kinds of catalysis">
        <InfoRow label="Heterogeneous" value="solid catalyst, gas or liquid reactants; the subject of this chapter" />
        <InfoRow label="Homogeneous" value="catalyst dissolved in the same phase as the reactants, often a metal complex" />
        <InfoRow label="Enzymes" value="proteins that catalyse the reactions of living cells" />
        <InfoRow label="Electrocatalysis" value="reaction at an electrode, driven by the applied potential" />
        <InfoRow label="Photocatalysis" value="reaction driven by electrons and holes created by light" />
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   2 — Surfaces and active sites
   ════════════════════════════════════════════════════════════════ */
function SurfacesSection() {
  const [facet, setFacet] = useState("111");
  const W = 560, H = facet === "211" ? 226 : 300, base = 182;
  const r = 19, a = 42;

  const atoms = [];
  if (facet === "111") {
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) atoms.push([101.5 + i * a + (j % 2) * (a / 2), 62 + j * a * 0.866]);
  } else if (facet === "100") {
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) atoms.push([112 + i * a, 56 + j * a]);
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const A = (i, j) => atoms[j * 9 + i];
  const sites = facet === "111"
    ? [
        { p: A(2, 2), col: P.op, label: "top" },
        { p: mid(A(4, 2), A(5, 2)), col: P.heat, label: "bridge" },
        { p: [(A(6, 2)[0] + A(7, 2)[0] + A(6, 3)[0]) / 3, (A(6, 2)[1] + A(7, 2)[1] + A(6, 3)[1]) / 3], col: P.ok, label: "hollow (3 atoms)" }
      ]
    : facet === "100"
      ? [
          { p: A(2, 2), col: P.op, label: "top" },
          { p: mid(A(4, 2), A(5, 2)), col: P.heat, label: "bridge" },
          { p: [(A(6, 2)[0] + A(7, 3)[0]) / 2, (A(6, 2)[1] + A(7, 3)[1]) / 2], col: P.ok, label: "hollow (4 atoms)" }
        ]
      : [];
  const info = {
    "111": { name: "Close-packed (111) terrace", cn: 9, text: "Each surface atom has six neighbours in the plane and three below. It is the most stable and least reactive face of an fcc metal." },
    "100": { name: "Square (100) terrace", cn: 8, text: "Each surface atom has four neighbours in the plane and four below. The surface is more open and binds most adsorbates a little more strongly." },
    "211": { name: "Stepped (211) surface", cn: 7, text: "Atoms at the edge of a step have lost five of their twelve neighbours. They bind adsorbates strongly and are often the sites where bonds are broken." }
  }[facet];

  // side view of a stepped surface: the upper terrace ends in a step edge
  const upper = Array.from({ length: 5 }, (_, i) => ({ edge: i === 4 }));

  return (
    <div>
      <Card color={P.ac} title="The reaction happens on the surface, and not every site is equal" formula="coordination number of a bulk fcc atom = 12">
        <Analogy>
          Workers in the middle of a crowded workshop have both hands busy. Workers at the edge of a bench have a hand free to pick up something new. Atoms inside a metal are fully surrounded by neighbours. Atoms at the surface have neighbours missing, and the fewer neighbours an atom has, the more strongly it holds on to a molecule that lands on it.
        </Analogy>

        <Prose>
          A solid catalyst works through the atoms it exposes. Different crystal faces expose atoms with different numbers of neighbours, and steps, kinks and defects expose atoms with fewer still. An adsorbed molecule can sit on top of one atom, on a bridge between two, or in a hollow between three or four. Choose a surface to see its sites.
        </Prose>

        <Chips color={P.ac} value={facet} onChange={setFacet} options={[{ id: "111", label: "(111) terrace" }, { id: "100", label: "(100) terrace" }, { id: "211", label: "Step" }]} />
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={26} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>{info.name}, {facet === "211" ? "side view" : "top view"}</text>
          {facet !== "211" && atoms.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={r} fill={tint(P.ac, "30")} stroke={P.ac} strokeWidth={1.4} />)}
          {facet !== "211" && sites.map((s, i) => <circle key={`s${i}`} cx={s.p[0]} cy={s.p[1]} r={7} fill={s.col} stroke={T.panel} strokeWidth={1.5} />)}
          {facet !== "211" && sites.map((s, i) => (
            <g key={`l${i}`}>
              <circle cx={[118, 218, 318][i]} cy={H - 22} r={6} fill={s.col} />
              <text x={[118, 218, 318][i] + 12} y={H - 18} fontSize={12.5} fill={T.ink}>{s.label}</text>
            </g>
          ))}
          {facet === "211" && (
            <>
              {Array.from({ length: 12 }, (_, i) => <circle key={`b${i}`} cx={49 + i * a} cy={base} r={r} fill={tint(P.ac, "30")} stroke={P.ac} strokeWidth={1.4} />)}
              {Array.from({ length: 11 }, (_, i) => <circle key={`m${i}`} cx={70 + i * a} cy={base - a * 0.84} r={r} fill={tint(P.ac, "30")} stroke={P.ac} strokeWidth={1.4} />)}
              {upper.map((u, i) => <circle key={`u${i}`} cx={49 + a + i * a} cy={base - 2 * a * 0.84} r={r} fill={u.edge ? tint(P.op, "55") : tint(P.ac, "30")} stroke={u.edge ? P.op : P.ac} strokeWidth={u.edge ? 2.2 : 1.4} />)}
              <text x={49 + a + 4 * a} y={base - 2 * a * 0.84 - 30} textAnchor="middle" fontSize={12.5} fill={P.op} fontWeight={500}>step edge, 7 neighbours</text>
              <text x={70 + 8.5 * a} y={base - a * 0.84 - 30} textAnchor="middle" fontSize={12.5} fill={P.ac} fontWeight={500}>terrace, 9 neighbours</text>
            </>
          )}
        </svg>

        <div style={boxes}>
          <ResultBox label="Neighbours of a surface atom" value={`${info.cn}`} color={P.ac} sub="12 in the bulk" />
          <ResultBox label="Bonds missing" value={`${12 - info.cn}`} color={P.op} />
        </div>
        <Prose>{info.text}</Prose>
        <Note>
          Real catalysts are nanoparticles a few nanometres across on a support such as alumina or zirconia. A small particle has a large fraction of edge and corner atoms, and the boundary between metal and support adds sites of its own. The site that does most of the chemistry, the active site, can be a small minority of all surface atoms.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   3 — Adsorption
   ════════════════════════════════════════════════════════════════ */
function AdsorptionSection() {
  const [dH, setDH] = useState(-1.0);
  const [temp, setTemp] = useState(500);
  const [logP, setLogP] = useState(0);
  const [depth, setDepth] = useState(1.6);

  const dS = -0.002;                               // eV/K, entropy lost on adsorption
  const K = Math.exp(-(dH - temp * dS) / (KB_EV * temp));   // per bar
  const theta = p => (K * p) / (1 + K * p);
  const pNow = 10 ** logP;
  const W = 560, H = 310, pad = { l: 62, r: 22, t: 30, b: 46 };
  const ps = Array.from({ length: 121 }, (_, i) => 10 ** (-10 + i * 0.1));
  const lpad = { l: 62, r: 22, t: 30, b: 46 };

  // potential energy of a molecule approaching the surface
  const phys = z => 0.15 * ((1 - Math.exp(-1.3 * (z - 3.2))) ** 2 - 1);
  const chem = z => depth * ((1 - Math.exp(-1.5 * (z - 1.5))) ** 2 - 1) + 0.9;
  const zs = Array.from({ length: 141 }, (_, i) => 0.9 + i * 0.03);
  let zc = null;
  for (let i = 1; i < zs.length; i++) if ((chem(zs[i - 1]) - phys(zs[i - 1])) * (chem(zs[i]) - phys(zs[i])) < 0 && zs[i] > 1.6) { zc = zs[i]; break; }
  const barrier = zc ? Math.max(phys(zc), chem(zc)) : null;
  const PW = 560, PH = 320, ppad = { l: 62, r: 22, t: 46, b: 46 };

  return (
    <div>
      <Card color={P.heat} title="Adsorption: the first step of every surface reaction" formula="E_ads = E(surface + molecule) − E(surface) − E(molecule)">
        <Analogy>
          A ball rolling toward a wall can stick to it lightly, like a sticky note, or it can be gripped firmly, like a magnet on a fridge. A molecule meeting a surface has the same two options. Weak sticking without new chemical bonds is physisorption. Firm bonding to the surface atoms is chemisorption, and only chemisorption changes the molecule enough to make it react.
        </Analogy>

        <Prose>
          The adsorption energy is the energy of the surface with the molecule on it, minus the energies of the clean surface and of the molecule in the gas. A negative value means the molecule gains energy by adsorbing. The figure shows the energy of a molecule as it approaches the surface. Far out it follows the shallow physisorption curve. Close in, the chemisorption curve takes over, and where the two cross there can be a barrier to climb.
        </Prose>

        <svg viewBox={`0 0 ${PW} ${PH}`} style={figStyle(PW)}>
          <line x1={128} y1={21} x2={154} y2={21} stroke={P.ac} strokeWidth={2} strokeDasharray="6 4" />
          <text x={160} y={25} fontSize={12.5} fill={T.ink}>physisorbed molecule</text>
          <line x1={318} y1={21} x2={344} y2={21} stroke={P.op} strokeWidth={2.6} />
          <text x={350} y={25} fontSize={12.5} fill={T.ink}>chemisorbed</text>
          <Axes W={PW} H={PH} pad={ppad} x0={0.9} x1={5.1} y0={-2.5} y1={1.5} xLabel="distance from the surface (Å)" yLabel="energy (eV)">
            {({ X, Y }) => (
              <>
                <clipPath id="ads-clip"><rect x={ppad.l} y={ppad.t} width={PW - ppad.l - ppad.r} height={PH - ppad.t - ppad.b} /></clipPath>
                <line x1={X(0.9)} y1={Y(0)} x2={X(5.1)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                <g clipPath="url(#ads-clip)">
                  <path d={path(zs.map(z => [X(z), Y(phys(z))]))} fill="none" stroke={P.ac} strokeWidth={2} strokeDasharray="6 4" />
                  <path d={path(zs.map(z => [X(z), Y(chem(z))]))} fill="none" stroke={P.op} strokeWidth={2.6} />
                </g>
                {zc && <circle cx={X(zc)} cy={Y(barrier)} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />}
              </>
            )}
          </Axes>
        </svg>
        <SliderRow label="Strength of the chemical bond to the surface" value={depth} min={0.6} max={3.2} step={0.05} onChange={setDepth} color={P.op} unit=" eV" />
        <div style={boxes}>
          <ResultBox label="Chemisorption energy" value={`${minus((0.9 - depth).toFixed(2))} eV`} color={P.op} sub="depth of the solid curve" />
          <ResultBox label="Crossing point" value={zc ? `${minus(barrier.toFixed(2))} eV` : "none"} color={P.heat} sub={zc && barrier > 0 ? "above zero: activated adsorption" : "below zero: no barrier"} />
        </div>
        <Note>
          When the crossing lies above the energy of the free molecule, the molecule needs thermal energy to reach the chemisorbed state, and adsorption is said to be activated. A surface that binds more strongly pulls the chemisorption curve down, lowers the crossing, and removes the barrier. The same link between a stronger bond and a lower barrier returns later in the chapter as the Brønsted–Evans–Polanyi relation.
        </Note>
      </Card>

      <Card color={P.ac} title="How much of the surface is covered: the Langmuir isotherm" formula="θ = K P / (1 + K P)">
        <Prose>
          At equilibrium the fraction θ of sites that are occupied depends on the pressure P of the gas and on the equilibrium constant K. Langmuir's model assumes one molecule per site and no interaction between neighbours. K follows from the free energy of adsorption, ΔG = ΔH − TΔS. A molecule loses most of its gas-phase entropy when it is held on a surface, so ΔS is negative. Here ΔS is set to −2 meV/K, close to the standard entropy of gaseous CO, 197.7 J/(mol K).
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          {(() => {
              const pw = W - lpad.l - lpad.r, ph = H - lpad.t - lpad.b;
              const X = v => lpad.l + ((Math.log10(v) + 10) / 12) * pw;
              const Yl = v => lpad.t + ph * (1 - v);
              return (
                <>
                  <line x1={lpad.l} y1={lpad.t} x2={lpad.l} y2={lpad.t + ph} stroke={T.ink} strokeWidth={1} />
                  <line x1={lpad.l} y1={lpad.t + ph} x2={lpad.l + pw} y2={lpad.t + ph} stroke={T.ink} strokeWidth={1} />
                  {[-10, -8, -6, -4, -2, 0, 2].map(e => (
                    <g key={e}>
                      <line x1={X(10 ** e)} y1={lpad.t + ph} x2={X(10 ** e)} y2={lpad.t + ph + 4} stroke={T.ink} strokeWidth={1} />
                      <text x={X(10 ** e)} y={lpad.t + ph + 19} textAnchor="middle" fontSize={12} fill={T.muted}>{e === 0 ? "1" : <>10<tspan baselineShift="super" fontSize="0.72em">{minus(e)}</tspan></>}</text>
                    </g>
                  ))}
                  <text x={lpad.l + pw / 2} y={H - 8} textAnchor="middle" fontSize={12.5} fill={T.muted}>pressure (bar)</text>
                  <text x={15} y={lpad.t + ph / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 15, ${lpad.t + ph / 2})`}>coverage θ</text>
                  {[0, 0.25, 0.5, 0.75, 1].map(v => (
                    <g key={v}>
                      <line x1={lpad.l - 4} y1={Yl(v)} x2={lpad.l} y2={Yl(v)} stroke={T.ink} strokeWidth={1} />
                      <text x={lpad.l - 7} y={Yl(v) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{v.toFixed(2)}</text>
                    </g>
                  ))}
                  <line x1={X(1e-10)} y1={Yl(0.5)} x2={X(100)} y2={Yl(0.5)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                  <path d={path(ps.map(p => [X(p), Yl(theta(p))]))} fill="none" stroke={P.ac} strokeWidth={2.4} />
                  <line x1={X(pNow)} y1={Yl(0)} x2={X(pNow)} y2={Yl(theta(pNow))} stroke={P.heat} strokeWidth={1.2} strokeDasharray="3 3" />
                  <circle cx={X(pNow)} cy={Yl(theta(pNow))} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
                </>
              );
            })()}
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Adsorption enthalpy ΔH" value={dH} min={-2.5} max={-0.2} step={0.05} onChange={setDH} color={P.op} unit=" eV" format={v => minus(v.toFixed(2))} />
            <SliderRow label="Temperature" value={temp} min={200} max={1000} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
            <SliderRow label="Pressure" value={logP} min={-10} max={2} step={0.1} onChange={setLogP} color={P.ac} unit=" bar" format={v => (10 ** v).toExponential(1)} />
          </div>
          <div>
            <CalcRow eq="ΔG = ΔH − TΔS" result={`${minus((dH - temp * dS).toFixed(2))} eV`} color={P.plum} />
            <CalcRow eq="K = exp(−ΔG / k_B T)" result={<>{sci(K)} bar⁻¹</>} color={P.plum} />
            <CalcRow eq="half coverage at P = 1/K" result={<>{sci(1 / K)} bar</>} color={P.stone} />
            <CalcRow eq="coverage θ at this pressure" result={theta(pNow) < 0.001 ? theta(pNow).toExponential(1) : theta(pNow).toFixed(3)} color={P.heat} />
          </div>
        </div>
        <Note>
          Heating empties the surface, because the entropy term −TΔS grows and makes ΔG less negative. A strongly bound molecule stays on the surface up to high temperature and can block the sites. A weakly bound one leaves before it has a chance to react. A working catalyst needs something in between.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   4 — Mechanisms
   ════════════════════════════════════════════════════════════════ */
function MechanismsSection() {
  const frame = useFrame();
  const [mech, setMech] = useState("LH");
  const [kb, setKb] = useState(1);
  const [pa, setPa] = useState(1);

  const W = 560, H = 226, ySurf = 166, rS = 17;
  const cyc = (frame % 160) / 160;               // one cycle of the cartoon
  const ph = s => Math.max(0, Math.min(1, (cyc - s) / 0.22));
  const surf = Array.from({ length: 13 }, (_, i) => 52 + i * 38);
  const mol = (x, y, col, label, op = 1) => (
    <g opacity={op}>
      <circle cx={x} cy={y} r={12} fill={col} />
      <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fill="var(--ch-on-accent)" fontWeight={500}>{label}</text>
    </g>
  );
  const lerp = (a, b, s) => a + (b - a) * s;
  let scene, caption, vacant = false;
  if (mech === "LH") {
    const a1 = ph(0), d = ph(0.3), out = ph(0.72);
    const ax = lerp(204, 268, d), bx = lerp(356, 292, d);
    scene = (
      <>
        {out < 0.02 && mol(ax, lerp(58, ySurf - rS - 12, a1), P.ac, "A")}
        {out < 0.02 && mol(bx, lerp(58, ySurf - rS - 12, a1), P.heat, "B")}
        {out >= 0.02 && <g opacity={1 - out * 0.9}>{mol(268, lerp(ySurf - rS - 12, 58, out), P.ac, "A")}{mol(292, lerp(ySurf - rS - 12, 58, out), P.heat, "B")}</g>}
      </>
    );
    caption = "both molecules adsorb, meet on the surface and react; the product leaves";
  } else if (mech === "ER") {
    const a1 = ph(0), hit = ph(0.35), out = ph(0.7);
    scene = (
      <>
        {out < 0.02 && mol(280, lerp(58, ySurf - rS - 12, a1), P.ac, "A")}
        {out < 0.02 && mol(lerp(420, 304, hit), lerp(52, ySurf - rS - 22, hit), P.heat, "B")}
        {out >= 0.02 && <g opacity={1 - out * 0.9}>{mol(280, lerp(ySurf - rS - 12, 58, out), P.ac, "A")}{mol(304, lerp(ySurf - rS - 22, 52, out), P.heat, "B")}</g>}
      </>
    );
    caption = "one molecule is adsorbed; the other strikes it directly from the gas";
  } else {
    const take = ph(0.05), out = ph(0.3), fill = ph(0.62);
    const ox = 318;                                   // the lattice oxygen that reacts
    vacant = take >= 1 && fill < 1;
    scene = (
      <>
        {take < 1 && mol(ox, lerp(58, ySurf - rS - 14, take), P.ac, "A")}
        {take >= 1 && out < 1 && <g opacity={1 - out * 0.9}>{mol(ox - 12, lerp(ySurf - rS - 14, 58, out), P.ac, "A")}{mol(ox + 12, lerp(ySurf - 6, 62, out), P.warn, "O")}</g>}
        {vacant && <circle cx={ox} cy={ySurf} r={rS} fill="none" stroke={P.warn} strokeWidth={1.6} strokeDasharray="4 3" />}
        {vacant && fill > 0 && mol(ox, lerp(58, ySurf - 2, fill), P.warn, "O", fill)}
      </>
    );
    caption = "the reactant takes an oxygen atom from the oxide; the vacancy is refilled from the gas";
  }

  // Langmuir–Hinshelwood rate against the pressure of A, with B competing for the same sites
  const rate = p => (p * kb) / (1 + p + kb) ** 2;
  const RW = 560, RH = 300, pad = { l: 62, r: 22, t: 30, b: 46 };
  const xs = Array.from({ length: 121 }, (_, i) => i * 0.1);

  return (
    <div>
      <Card color={P.plum} title="Three ways for a surface reaction to proceed">
        <Analogy>
          Two people can meet at a dance in different ways. Both can be on the dance floor and find each other there. One can be on the floor while the other walks straight in from the door. Or the hall can lend a partner of its own and replace that partner later. The three classic surface mechanisms are these three stories.
        </Analogy>

        <Chips color={P.plum} value={mech} onChange={setMech} options={[{ id: "LH", label: "Langmuir–Hinshelwood" }, { id: "ER", label: "Eley–Rideal" }, { id: "MvK", label: "Mars–van Krevelen" }]} />
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={26} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>{{ LH: "Langmuir–Hinshelwood", ER: "Eley–Rideal", MvK: "Mars–van Krevelen" }[mech]} mechanism</text>
          {surf.map((x, i) => (vacant && x === 318 ? null : <circle key={i} cx={x} cy={ySurf} r={rS} fill={tint(mech === "MvK" && i % 2 ? P.warn : P.stone, "35")} stroke={mech === "MvK" && i % 2 ? P.warn : P.stone} strokeWidth={1.3} />))}
          {scene}
          <text x={W / 2} y={H - 14} textAnchor="middle" fontSize={12} fill={T.muted}>{caption}</text>
        </svg>

        <InfoRow label="Langmuir–Hinshelwood" value="rate = k θ_A θ_B; by far the most common for metals" />
        <InfoRow label="Eley–Rideal" value="rate = k θ_A P_B; rare, needs a very reactive gas molecule" />
        <InfoRow label="Mars–van Krevelen" value="the lattice supplies an atom and is restored afterwards; typical for oxides" />
        <Note>
          Reducible oxides often work in the third way. On indium oxide, a catalyst for making methanol from CO₂, calculations show that oxygen vacancies surrounded by three indium atoms are the sites that activate CO₂ and split H₂.
        </Note>
      </Card>

      <Card color={P.ac} title="Competition for sites" formula="rate = k K_A P_A K_B P_B / (1 + K_A P_A + K_B P_B)²">
        <Prose>
          In the Langmuir–Hinshelwood mechanism both reactants need a site. Raising the pressure of A first speeds the reaction up. Raise it further and A crowds B off the surface, and the rate falls again. The best rate comes when the two coverages are equal. Move the slider for B and watch the maximum shift.
        </Prose>
        <svg viewBox={`0 0 ${RW} ${RH}`} style={figStyle(RW)}>
          <Axes W={RW} H={RH} pad={pad} x0={0} x1={12} y0={0} y1={0.3} xLabel="K_A P_A" yLabel="rate / k" yTicksN={3}>
            {({ X, Y }) => (
              <>
                <path d={path(xs.map(x => [X(x), Y(rate(x))]))} fill="none" stroke={P.ac} strokeWidth={2.4} />
                <line x1={X(pa)} y1={Y(0)} x2={X(pa)} y2={Y(rate(pa))} stroke={P.heat} strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={X(pa)} cy={Y(rate(pa))} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="K_A P_A" value={pa} min={0} max={12} step={0.1} onChange={setPa} color={P.heat} format={v => v.toFixed(1)} />
            <SliderRow label="K_B P_B" value={kb} min={0.1} max={10} step={0.1} onChange={setKb} color={P.ac} format={v => v.toFixed(1)} />
          </div>
          <div>
            <CalcRow eq="coverage of A" result={(pa / (1 + pa + kb)).toFixed(2)} color={P.heat} />
            <CalcRow eq="coverage of B" result={(kb / (1 + pa + kb)).toFixed(2)} color={P.ac} />
            <CalcRow eq="empty sites" result={(1 / (1 + pa + kb)).toFixed(2)} color={P.stone} />
            <CalcRow eq="rate / k = θ_A θ_B" result={rate(pa).toFixed(3)} color={P.plum} />
          </div>
        </div>
        <Note>
          A reaction order that turns negative at high pressure is the fingerprint of site blocking. On In₂O₃ the measured order in water is −0.9: the product water holds on to the active sites and slows methanol synthesis.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   5 — Transition state theory
   ════════════════════════════════════════════════════════════════ */
function TSTSection() {
  const [dG, setDG] = useState(0.75);
  const [temp, setTemp] = useState(300);

  const k = tst(dG, temp);
  const W = 560, H = 320, pad = { l: 62, r: 22, t: 30, b: 46 };
  const invT = Array.from({ length: 81 }, (_, i) => 0.8 + i * 0.0525);       // 1000/T from 0.8 to 5
  const yOf = x => Math.log10(tst(dG, 1000 / x));
  const yLo = Math.floor(yOf(5)) - 1, yHi = 14;

  return (
    <div>
      <Card color={P.op} title="From a barrier to a rate" formula="k = (k_B T / h) exp(−ΔG‡ / k_B T)">
        <Analogy>
          Hikers gather at the foot of a pass. Every so often one of them has enough energy to reach the top, and once there, walks down the other side. The number crossing per hour is the number of attempts per hour times the fraction with enough energy. Transition state theory makes the same count for molecules.
        </Analogy>

        <Prose>
          The factor k<sub>B</sub>T/h is the attempt frequency, about 6 × 10¹² per second at room temperature. The exponential is the fraction of attempts that reach the transition state, set by the free energy of activation ΔG‡. The result k is the number of times per second that one adsorbed molecule makes the step. On a plot of log k against 1/T the theory gives a nearly straight line, the Arrhenius plot, and its slope is the barrier.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={0.8} x1={5} y0={yLo} y1={yHi} xLabel="1000 / T (K⁻¹)" yLabel="log_{10} of k (s⁻¹)" yTicksN={5}>
            {({ X, Y }) => (
              <>
                {yLo < 0 && <line x1={X(0.8)} y1={Y(0)} x2={X(5)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />}
                <path d={path(invT.map(x => [X(x), Y(yOf(x))]))} fill="none" stroke={P.op} strokeWidth={2.4} />
                <circle cx={X(1000 / temp)} cy={Y(Math.log10(k))} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Free energy of activation ΔG‡" value={dG} min={0.1} max={2.5} step={0.01} onChange={setDG} color={P.op} unit=" eV" />
            <SliderRow label="Temperature" value={temp} min={200} max={1250} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="attempt frequency k_B T / h" result={<>{sci((KB_EV * temp) / H_EVS)} s⁻¹</>} color={P.heat} />
            <CalcRow eq="ΔG‡ in kJ/mol" result={`${(dG * EV_KJ).toFixed(0)} kJ/mol`} color={P.stone} />
            <CalcRow eq="rate constant k" result={<>{sci(k)} s⁻¹</>} color={P.op} />
            <CalcRow eq="average wait for one event, 1/k" result={span(1 / k)} color={P.plum} />
          </div>
        </div>
        <Note>
          A useful landmark: a barrier of 0.75 eV gives about one event per second at 300 K. Each extra 0.06 eV at room temperature makes the step ten times slower. An error of 0.1 eV in a computed barrier, a typical uncertainty of DFT, therefore changes the predicted rate by a factor of about fifty at 300 K, and by a factor of ten at 500 K.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   6 — Reaction energy diagrams
   ════════════════════════════════════════════════════════════════ */
function EnergyDiagramSection() {
  const [shift, setShift] = useState(0);
  const [temp, setTemp] = useState(500);

  // free energies (eV) along one catalytic cycle; a positive shift means weaker binding
  const dGr = -0.6;
  const I = [0, -0.3 + shift, -0.5 + shift, -0.9 + shift];        // reactants, three adsorbed intermediates
  const TS = [null, 0.5 + 0.5 * shift, 0.2 + 0.5 * shift];        // barrier after I[1] and after I[2]
  const names = ["reactants", "A*", "B*", "C*", "products"];
  // stationary points in order
  const pts = [[0, I[0]], [1, I[1]], [1.5, TS[1]], [2, I[2]], [2.5, TS[2]], [3, I[3]], [4, dGr]];
  // energetic span: highest transition state minus lowest intermediate, counted around the cycle
  const tsList = [{ e: TS[1], pos: 1.5, name: "first barrier" }, { e: TS[2], pos: 2.5, name: "second barrier" }, { e: dGr, pos: 4, name: "product release" }];
  const inList = I.map((e, i) => ({ e, pos: i, name: names[i] }));
  let best = { v: -Infinity };
  for (const t of tsList) for (const s of inList) {
    const v = t.e - s.e + (t.pos < s.pos ? dGr : 0);
    if (v > best.v) best = { v, t, s };
  }
  const tof = tst(best.v, temp);

  const W = 560, H = 340, pad = { l: 62, r: 30, t: 30, b: 50 };
  const curve = through(pts);

  return (
    <div>
      <Card color={P.main} title="Reading a reaction energy diagram" formula="TOF ≈ (k_B T / h) exp(−δE / k_B T)">
        <Analogy>
          A relay race is as fast as its slowest handover. In a catalytic cycle the slow handover is set by two things together: the runner who is most comfortable where they are, and the highest hurdle still ahead of them. The height from one to the other is what the whole cycle has to pay on every turn.
        </Analogy>

        <Prose>
          A catalytic cycle is a chain of steps: adsorption, one or more surface reactions, and release of the product. The diagram plots the free energy of every intermediate and transition state. The overall drop from reactants to products is fixed by thermodynamics. The rate is governed by the energetic span δE, the climb from the most stable intermediate to the highest transition state that follows it. The slider makes all intermediates bind more strongly or more weakly, and the barriers follow by half as much.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={-0.3} x1={4.3} y0={-2} y1={1.5} xLabel="steps of the cycle" yLabel="free energy (eV)"
            xTicks={names.map((n, i) => ({ v: i, label: n }))}>
            {({ X, Y }) => (
              <>
                <line x1={X(-0.3)} y1={Y(0)} x2={X(4.3)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                <path d={path(curve.map(([x, e]) => [X(x), Y(e)]))} fill="none" stroke={P.main} strokeWidth={2.4} />
                {pts.filter(p => Number.isInteger(p[0])).map((p, i) => <line key={i} x1={X(p[0]) - 16} y1={Y(p[1])} x2={X(p[0]) + 16} y2={Y(p[1])} stroke={T.ink} strokeWidth={2.4} />)}
                <line x1={X(best.s.pos) - 20} y1={Y(best.s.e)} x2={X(best.s.pos) + 20} y2={Y(best.s.e)} stroke={P.ac} strokeWidth={4} />
                <circle cx={X(best.t.pos)} cy={Y(best.t.e)} r={6} fill={P.warn} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Binding of the intermediates (negative = stronger)" value={shift} min={-0.8} max={0.8} step={0.01} onChange={setShift} color={P.ac} unit=" eV" format={v => minus(v.toFixed(2))} />
            <SliderRow label="Temperature" value={temp} min={300} max={900} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="most stable state (thick bar)" result={best.s.name} color={P.ac} />
            <CalcRow eq="highest point after it (dot)" result={best.t.name} color={P.warn} />
            <CalcRow eq="energetic span δE" result={`${best.v.toFixed(2)} eV`} color={P.main} />
            <CalcRow eq="turnover frequency" result={<>{sci(tof)} s⁻¹</>} color={P.op} />
          </div>
        </div>
        <Note>
          Push the slider to the right and the surface binds weakly: the first barrier, where a bond of the reactant is broken, becomes the highest point. Push it to the left and the last intermediate sinks into a deep well, and releasing the product becomes the costly step. The fastest cycle lies between the two. This is the Sabatier principle, treated two topics ahead.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   7 — Microkinetics and turnover frequency
   ════════════════════════════════════════════════════════════════ */
function MicrokineticsSection() {
  const [ea, setEa] = useState(1.0);
  const [dH, setDH] = useState(-0.8);
  const [logP, setLogP] = useState(0);
  const [temp, setTemp] = useState(500);

  const dS = -0.002, p = 10 ** logP;
  const at = t => {
    const K = Math.exp(-(dH - t * dS) / (KB_EV * t)), th = (K * p) / (1 + K * p);
    return { K, th, tof: tst(ea, t) * th };
  };
  const now = at(temp);
  const eApp = -KB_EV * (Math.log(at(temp * 1.01).tof) - Math.log(at(temp / 1.01).tof)) / (1 / (temp * 1.01) - 1 / (temp / 1.01));
  const W = 560, H = 330, pad = { l: 62, r: 22, t: 46, b: 46 };
  const xs = Array.from({ length: 91 }, (_, i) => 0.8 + i * 0.03);          // 1000/T
  const ys = xs.map(x => Math.log10(at(1000 / x).tof));
  const yHi = Math.ceil(Math.max(...ys)) + 1, yLo = Math.floor(Math.min(...ys)) - 1;

  return (
    <div>
      <Card color={P.plum} title="Turnover frequency: reactions per site per second" formula="TOF = k θ">
        <Analogy>
          A restaurant serves meals at a rate that depends on how fast the kitchen cooks and on how many tables are occupied. Empty tables produce nothing however fast the kitchen is. A surface site works the same way: it turns over only when a reactant is sitting on it.
        </Analogy>

        <Prose>
          A microkinetic model writes a rate equation for every elementary step and solves for the coverages at steady state. The smallest example has two steps. A molecule A adsorbs and desorbs quickly, so its coverage θ follows the Langmuir isotherm. The adsorbed A* then reacts with rate constant k and the product leaves at once. The rate per site, the turnover frequency, is k times θ.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={150} y1={21} x2={176} y2={21} stroke={P.plum} strokeWidth={2.4} />
          <text x={182} y={25} fontSize={12.5} fill={T.ink}>turnover frequency</text>
          <line x1={322} y1={21} x2={348} y2={21} stroke={P.stone} strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={354} y={25} fontSize={12.5} fill={T.ink}>k alone (θ = 1)</text>
          <Axes W={W} H={H} pad={pad} x0={0.8} x1={3.5} y0={yLo} y1={yHi} xLabel="1000 / T (K⁻¹)" yLabel="log_{10} of TOF (s⁻¹)" yTicksN={5}>
            {({ X, Y }) => (
              <>
                <clipPath id="mk-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <g clipPath="url(#mk-clip)">
                  <path d={path(xs.map(x => [X(x), Y(Math.log10(tst(ea, 1000 / x)))]))} fill="none" stroke={P.stone} strokeWidth={1.4} strokeDasharray="5 3" />
                  <path d={path(xs.map((x, i) => [X(x), Y(ys[i])]))} fill="none" stroke={P.plum} strokeWidth={2.4} />
                </g>
                <circle cx={X(1000 / temp)} cy={Y(Math.log10(now.tof))} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Barrier of the surface reaction" value={ea} min={0.4} max={2} step={0.01} onChange={setEa} color={P.op} unit=" eV" />
            <SliderRow label="Adsorption enthalpy of A" value={dH} min={-2} max={-0.2} step={0.01} onChange={setDH} color={P.ac} unit=" eV" format={v => minus(v.toFixed(2))} />
            <SliderRow label="Pressure of A" value={logP} min={-4} max={2} step={0.1} onChange={setLogP} color={P.stone} unit=" bar" format={v => (10 ** v).toPrecision(2)} />
            <SliderRow label="Temperature" value={temp} min={290} max={1250} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="coverage θ" result={now.th < 0.001 ? now.th.toExponential(1) : now.th.toFixed(3)} color={P.ac} />
            <CalcRow eq="rate constant k" result={<>{sci(tst(ea, temp))} s⁻¹</>} color={P.op} />
            <CalcRow eq="TOF = k θ" result={<>{sci(now.tof)} s⁻¹</>} color={P.plum} />
            <CalcRow eq="apparent activation energy" result={`${minus(eApp.toFixed(2))} eV`} color={P.heat} />
            <CalcRow eq="reaction order in A, 1 − θ" result={(1 - now.th).toFixed(2)} color={P.stone} />
          </div>
        </div>
        <Note>
          At low temperature the surface is full, the order in A is zero, and the measured activation energy equals the true barrier. At high temperature the molecules leave before they react. The order in A rises to one and the apparent activation energy falls to the barrier plus the adsorption enthalpy, which can even be negative. A measured activation energy is a property of the whole network, not of one step.
        </Note>
      </Card>

      <Card color={P.ac} title="Which step controls the rate?">
        <InfoRow label="Rate-determining step" value="the single slow step, when all other steps are close to equilibrium" />
        <InfoRow label="Energetic span" value="most stable intermediate and highest later transition state, taken together" />
        <InfoRow label="Degree of rate control" value="how much the overall rate changes when the energy of one state is changed" />
        <Note>
          In a real network several steps can share control, and which ones they are changes with temperature and pressure. The degree of rate control is computed from the microkinetic model by lowering one transition state a little and recording the change in the rate. Steps with a value near one are the ones worth improving.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   8 — Sabatier principle and volcano plots
   ════════════════════════════════════════════════════════════════ */
// Two-step model with one descriptor ΔE (eV): activation gets easier and product release harder as binding gets stronger.
const volc = (dE, temp) => {
  const e1 = Math.max(0, 0.9 + 0.5 * dE), e2 = Math.max(0, 0.2 - 0.7 * dE);
  const k1 = tst(e1, temp), k2 = tst(e2, temp);
  return { k1, k2, tof: 1 / (1 / k1 + 1 / k2) };
};

function VolcanoSection() {
  const [dE, setDE] = useState(-0.6);
  const [temp, setTemp] = useState(500);

  const W = 560, H = 340, pad = { l: 62, r: 22, t: 46, b: 46 };
  const xs = Array.from({ length: 121 }, (_, i) => -2.4 + i * 0.025);
  const now = volc(dE, temp);
  const top = xs.reduce((m, x) => (volc(x, temp).tof > volc(m, temp).tof ? x : m), xs[0]);
  const yHi = Math.ceil(Math.log10(volc(top, temp).tof)) + 2, yLo = yHi - 16;

  return (
    <div>
      <Card color={P.heat} title="Not too strong, not too weak" formula="Sabatier principle">
        <Analogy>
          A good waiter picks up plates quickly and puts them down again quickly. A waiter who cannot hold a plate serves nothing. A waiter who will not let go of a plate also serves nothing. The best catalyst holds the reacting molecules firmly enough to change them and loosely enough to release the product.
        </Analogy>

        <Prose>
          The figure uses a model with two steps and one number that describes the catalyst, the binding energy ΔE of the key intermediate. A surface that binds strongly breaks the bonds of the reactant easily, but the product then stays on the surface. A surface that binds weakly releases the product easily, but cannot activate the reactant. The overall rate is limited by the slower of the two, which gives a curve with a maximum, called a volcano plot.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={66} y1={21} x2={92} y2={21} stroke={P.heat} strokeWidth={2.6} />
          <text x={98} y={25} fontSize={12.5} fill={T.ink}>overall rate</text>
          <line x1={194} y1={21} x2={220} y2={21} stroke={P.ac} strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={226} y={25} fontSize={12.5} fill={T.ink}>product release</text>
          <line x1={350} y1={21} x2={376} y2={21} stroke={P.op} strokeWidth={1.4} strokeDasharray="2 3" />
          <text x={382} y={25} fontSize={12.5} fill={T.ink}>activation of reactant</text>
          <Axes W={W} H={H} pad={pad} x0={-2.4} x1={0.6} y0={yLo} y1={yHi} xLabel="binding energy ΔE of the intermediate (eV)" yLabel="log_{10} of TOF (s⁻¹)" yTicksN={4}>
            {({ X, Y }) => (
              <>
                <clipPath id="vol-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <g clipPath="url(#vol-clip)">
                  <path d={path(xs.map(x => [X(x), Y(Math.log10(volc(x, temp).k2))]))} fill="none" stroke={P.ac} strokeWidth={1.4} strokeDasharray="5 3" />
                  <path d={path(xs.map(x => [X(x), Y(Math.log10(volc(x, temp).k1))]))} fill="none" stroke={P.op} strokeWidth={1.4} strokeDasharray="2 3" />
                  <path d={path(xs.map(x => [X(x), Y(Math.log10(volc(x, temp).tof))]))} fill="none" stroke={P.heat} strokeWidth={2.6} />
                </g>
                <circle cx={X(dE)} cy={Y(Math.log10(now.tof))} r={5.5} fill={P.main} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Binding energy ΔE" value={dE} min={-2.4} max={0.6} step={0.01} onChange={setDE} color={P.main} unit=" eV" format={v => minus(v.toFixed(2))} />
            <SliderRow label="Temperature" value={temp} min={300} max={900} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
          </div>
          <div>
            <CalcRow eq="this catalyst is limited by" result={now.k1 < now.k2 ? "activation" : "product release"} color={now.k1 < now.k2 ? P.op : P.ac} />
            <CalcRow eq="TOF of this catalyst" result={<>{sci(now.tof)} s⁻¹</>} color={P.main} />
            <CalcRow eq="top of the volcano at ΔE" result={`${minus(top.toFixed(2))} eV`} color={P.heat} />
            <CalcRow eq="TOF at the top" result={<>{sci(volc(top, temp).tof)} s⁻¹</>} color={P.heat} />
          </div>
        </div>
        <Note>
          Measured rates follow this shape for many reactions. For the hydrogen evolution reaction, the exchange current of the metals plotted against the calculated hydrogen adsorption energy forms a volcano with platinum near the top. The value of a volcano plot is practical: once the descriptor is known, a new material can be placed on the curve from one adsorption energy, before any rate is measured.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   9 — The d-band model
   ════════════════════════════════════════════════════════════════ */
function DBandSection() {
  const [ed, setEd] = useState(-1.5);

  // one adsorbate level coupled to the d band: bonding and antibonding states
  const ea = -6, V = 3.0, wid = 2.0;
  const root = Math.sqrt(((ea - ed) / 2) ** 2 + V * V);
  const bond = (ea + ed) / 2 - root, anti = (ea + ed) / 2 + root;
  const fill = Math.max(0, Math.min(1, (0 - (anti - wid / 2)) / wid));     // filled fraction of the antibonding state
  const W = 560, H = 360, yT = 44, yB = 322;
  const Y = e => yT + ((3 - e) / 13) * (yB - yT);        // energies from +3 to −10 eV relative to the Fermi level
  const colD = 150, colM = 300, colA = 450;
  // semi-elliptic d band, 4 eV wide, centred at ed
  const band = Array.from({ length: 41 }, (_, i) => { const s = -1 + i / 20; return { e: ed + 2 * s, w: 58 * Math.sqrt(Math.max(0, 1 - s * s)) }; });
  const bandPath = path([...band.map(b => [colD - b.w, Y(b.e)]), ...band.slice().reverse().map(b => [colD + b.w, Y(b.e)])]) + " Z";
  const filled = band.filter(b => b.e <= 0);
  const fillPath = filled.length > 1 ? path([...filled.map(b => [colD - b.w, Y(b.e)]), ...filled.slice().reverse().map(b => [colD + b.w, Y(b.e)])]) + " Z" : null;
  const box = (x, e, w, col, f) => (
    <g>
      <rect x={x - 44} y={Y(e + w / 2)} width={88} height={Y(e - w / 2) - Y(e + w / 2)} rx={3} fill={tint(col, "14")} stroke={col} strokeWidth={1.4} />
      {f > 0 && <rect x={x - 44} y={Math.max(Y(e + w / 2), Y(Math.min(0, e + w / 2)))} width={88} height={Math.max(0, Y(e - w / 2) - Math.max(Y(e + w / 2), Y(Math.min(0, e + w / 2))))} rx={3} fill={tint(col, "66")} />}
    </g>
  );

  return (
    <div>
      <Card color={P.plum} title="Why metals bind molecules differently: the d-band model" formula="higher d-band centre → stronger bond">
        <Analogy>
          Two people shaking hands grip well if both have a hand free. If one of them is already holding a bag in that hand, the grip is weak. When a molecule bonds to a metal, new states form above and below the original levels. The upper ones work against the bond. If they stay empty the bond is strong. If the metal fills them with electrons, the bond is weak.
        </Analogy>

        <Prose>
          All transition metals have a broad band of s and p electrons that binds adsorbates in a similar way. The differences between metals come from the narrow d band. A level of the adsorbate couples to the d band and splits into a bonding state below and an antibonding state above. The Fermi level decides how much of the antibonding state is occupied. When the centre of the d band lies high, close to the Fermi level, the antibonding state is pushed above it and stays empty. Move the d-band centre and watch the antibonding state fill.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={colD} y={26} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>metal d band</text>
          <text x={colM} y={26} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>states after bonding</text>
          <text x={colA} y={26} textAnchor="middle" fontSize={13} fill={T.ink} fontWeight={500}>adsorbate level</text>
          <line x1={62} y1={yT} x2={62} y2={yB} stroke={T.ink} strokeWidth={1} />
          {[2, 0, -2, -4, -6, -8, -10].map(e => (
            <g key={e}>
              <line x1={58} y1={Y(e)} x2={62} y2={Y(e)} stroke={T.ink} strokeWidth={1} />
              <text x={55} y={Y(e) + 4} textAnchor="end" fontSize={12} fill={T.muted}>{minus(e)}</text>
            </g>
          ))}
          <text x={16} y={(yT + yB) / 2} textAnchor="middle" fontSize={12.5} fill={T.muted} transform={`rotate(-90, 16, ${(yT + yB) / 2})`}>{sv("energy relative to E_F (eV)")}</text>
          <line x1={62} y1={Y(0)} x2={W - 22} y2={Y(0)} stroke={P.warn} strokeWidth={1.2} strokeDasharray="5 4" />
          <text x={W - 24} y={Y(0) - 7} textAnchor="end" fontSize={12.5} fill={P.warn} fontWeight={500}>Fermi level</text>
          <path d={bandPath} fill={tint(P.ac, "14")} stroke={P.ac} strokeWidth={1.4} />
          {fillPath && <path d={fillPath} fill={tint(P.ac, "66")} />}
          <line x1={colD - 66} y1={Y(ed)} x2={colD + 66} y2={Y(ed)} stroke={P.ac} strokeWidth={1.4} strokeDasharray="3 3" />
          {box(colM, anti, wid, P.op, fill)}
          {box(colM, bond, wid, P.ok, 1)}
          <text x={colM} y={Y(anti + wid / 2) - 8} textAnchor="middle" fontSize={12.5} fill={P.op} fontWeight={500}>antibonding</text>
          <text x={colM} y={Y(bond - wid / 2) + 18} textAnchor="middle" fontSize={12.5} fill={P.ok} fontWeight={500}>bonding</text>
          <line x1={colA - 40} y1={Y(ea)} x2={colA + 40} y2={Y(ea)} stroke={P.heat} strokeWidth={3} />
          <line x1={colD + 62} y1={Y(ed)} x2={colM - 46} y2={Y(anti)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="2 3" />
          <line x1={colD + 62} y1={Y(ed)} x2={colM - 46} y2={Y(bond)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="2 3" />
          <line x1={colA - 42} y1={Y(ea)} x2={colM + 46} y2={Y(anti)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="2 3" />
          <line x1={colA - 42} y1={Y(ea)} x2={colM + 46} y2={Y(bond)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="2 3" />
          <text x={W / 2} y={H - 12} textAnchor="middle" fontSize={12} fill={T.muted}>dark shading: states filled with electrons</text>
        </svg>

        <SliderRow label="Centre of the d band, relative to the Fermi level" value={ed} min={-4.5} max={-0.5} step={0.05} onChange={setEd} color={P.ac} unit=" eV" format={v => minus(v.toFixed(2))} />
        <div style={boxes}>
          <ResultBox label="Antibonding state filled" value={`${(fill * 100).toFixed(0)}%`} color={P.op} />
          <ResultBox label="Bond to the surface" value={fill < 0.15 ? "strong" : fill < 0.6 ? "intermediate" : "weak"} color={fill < 0.15 ? P.ok : fill < 0.6 ? P.heat : P.warn} />
        </div>
        <Note>
          The picture explains two trends. Going from left to right along a row of transition metals the d band fills and its centre sinks, so adsorbates bind more weakly. In copper, silver and gold the d band is full and lies well below the Fermi level, which is why gold is the least reactive of the metals. The same picture tells how to tune a catalyst. Stretching the surface, alloying, or placing the metal on another metal all shift the d-band centre and with it the adsorption energies. The figure is a schematic with one adsorbate level and a fixed coupling strength.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   10 — Scaling relations and BEP
   ════════════════════════════════════════════════════════════════ */
const FAMILIES = {
  C: { name: "CH_x on C", xmax: 4, list: [["CH", 1], ["CH₂", 2], ["CH₃", 3]] },
  N: { name: "NH_x on N", xmax: 3, list: [["NH", 1], ["NH₂", 2]] },
  O: { name: "OH on O", xmax: 2, list: [["OH", 1]] }
};

function ScalingSection() {
  const [fam, setFam] = useState("C");
  const [alpha, setAlpha] = useState(0.5);
  const [dErxn, setDErxn] = useState(-0.5);

  const F = FAMILIES[fam];
  const W = 560, H = 320, pad = { l: 62, r: 100, t: 30, b: 46 };
  const cols = [P.op, P.heat, P.ok];
  const BW = 560, BH = 300, bpad = { l: 62, r: 22, t: 30, b: 46 };
  const beta = 1.0, ea = Math.max(0, alpha * dErxn + beta);

  return (
    <div>
      <Card color={P.ok} title="Adsorption energies are tied to each other" formula="ΔE(AH_x) = γ ΔE(A) + ξ,   γ = (x_max − x) / x_max">
        <Analogy>
          On a seesaw, pushing one end down lifts the other. A catalyst surface that binds a carbon atom more strongly also binds CH, CH₂ and CH₃ more strongly, each by a fixed fraction. The intermediates of a reaction cannot be adjusted one by one. They move together.
        </Analogy>

        <Prose>
          Calculations for many transition-metal surfaces show that the adsorption energy of a hydrogenated species AH<sub>x</sub> is a straight-line function of the adsorption energy of the bare atom A. The slope γ depends only on how many bonds the atom still has to offer: x<sub>max</sub> is 4 for carbon, 3 for nitrogen and 2 for oxygen. The intercept ξ depends on the species and on the kind of site, and is left out of the figure, which shows only the slopes.
        </Prose>

        <Chips color={P.ok} value={fam} onChange={setFam} options={Object.keys(FAMILIES).map(id => ({ id, label: FAMILIES[id].name }))} />
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={-2} x1={2} y0={-2} y1={2} xLabel={`change in the adsorption energy of ${fam} (eV)`} yLabel="change for AH_x (eV)">
            {({ X, Y }) => (
              <>
                <line x1={X(-2)} y1={Y(0)} x2={X(2)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                <line x1={X(0)} y1={Y(-2)} x2={X(0)} y2={Y(2)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                <line x1={X(-2)} y1={Y(-2)} x2={X(2)} y2={Y(2)} stroke={P.stone} strokeWidth={1.4} strokeDasharray="5 3" />
                <text x={X(2) + 8} y={Y(2) + 4} fontSize={12.5} fill={P.stone}>{fam}, slope 1</text>
                {F.list.map(([name, x], i) => {
                  const g = (F.xmax - x) / F.xmax;
                  return (
                    <g key={name}>
                      <line x1={X(-2)} y1={Y(-2 * g)} x2={X(2)} y2={Y(2 * g)} stroke={cols[i]} strokeWidth={2.4} />
                      <text x={X(2) + 8} y={Y(2 * g) + 4} fontSize={12.5} fill={cols[i]} fontWeight={500}>{name}, {g.toFixed(2)}</text>
                    </g>
                  );
                })}
              </>
            )}
          </Axes>
        </svg>
        <Note>
          Scaling relations are what make volcano plots possible, because they reduce a whole network of intermediates to one or two descriptors. They are also a limit. If two intermediates of a reaction need different binding strengths, a pure metal surface cannot give both. Much of catalyst design is the search for sites that escape the scaling line: alloys, metal–oxide interfaces, single atoms on a support.
        </Note>
      </Card>

      <Card color={P.op} title="Barriers follow reaction energies: the Brønsted–Evans–Polanyi relation" formula="E_a = α ΔE + β">
        <Prose>
          Within a family of similar surfaces, the barrier of a bond-breaking step changes in a straight line with the reaction energy of that step. A surface that makes the step more downhill also lowers its barrier. With a relation of this kind and the scaling relations above, the barriers of a network no longer need to be computed one by one. A few adsorption energies are enough for a first estimate.
        </Prose>
        <svg viewBox={`0 0 ${BW} ${BH}`} style={figStyle(BW)}>
          <Axes W={BW} H={BH} pad={bpad} x0={-2} x1={1} y0={0} y1={2} xLabel="reaction energy ΔE of the step (eV)" yLabel="barrier E_a (eV)">
            {({ X, Y }) => (
              <>
                <clipPath id="bep-clip"><rect x={bpad.l} y={bpad.t} width={BW - bpad.l - bpad.r} height={BH - bpad.t - bpad.b} /></clipPath>
                <g clipPath="url(#bep-clip)">
                  <path d={path(Array.from({ length: 61 }, (_, i) => { const x = -2 + i * 0.05; return [X(x), Y(Math.max(0, alpha * x + beta))]; }))} fill="none" stroke={P.op} strokeWidth={2.4} />
                </g>
                <line x1={X(dErxn)} y1={Y(0)} x2={X(dErxn)} y2={Y(ea)} stroke={P.heat} strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={X(dErxn)} cy={Y(ea)} r={5.5} fill={P.heat} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Slope α" value={alpha} min={0.1} max={1} step={0.01} onChange={setAlpha} color={P.op} />
            <SliderRow label="Reaction energy ΔE of the step" value={dErxn} min={-2} max={1} step={0.01} onChange={setDErxn} color={P.heat} unit=" eV" format={v => minus(v.toFixed(2))} />
          </div>
          <div>
            <CalcRow eq="β (barrier of a thermoneutral step)" result="1.00 eV" color={P.stone} />
            <CalcRow eq="E_a = α ΔE + β" result={`${ea.toFixed(2)} eV`} color={P.op} />
            <CalcRow eq="rate constant at 500 K" result={<>{sci(tst(ea, 500))} s⁻¹</>} color={P.plum} />
          </div>
        </div>
        <Note>
          The slope α lies between 0 and 1. A value near 1 means the transition state resembles the final state, as in the breaking of strong bonds such as N₂. The line and its constants in this figure are illustrative, with β fixed at 1 eV. Fitted values exist for specific families of reactions and surfaces.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   11 — CO₂ to methanol: thermodynamics
   ════════════════════════════════════════════════════════════════ */
// Standard enthalpies of formation (kJ/mol) and entropies (J/(mol K)) of the gases at 298.15 K.
// CO2, H2, H2O, CO: NIST Chemistry WebBook. CH3OH: NIST CCCBDB (Gurvich).
const THERMO = {
  CO2: { h: -393.51, s: 213.79 }, H2: { h: 0, s: 130.68 }, CH3OH: { h: -201.0, s: 239.87 },
  H2O: { h: -241.83, s: 188.84 }, CO: { h: -110.53, s: 197.66 }
};
const RXN = {
  meoh: { dH: THERMO.CH3OH.h + THERMO.H2O.h - THERMO.CO2.h - 3 * THERMO.H2.h, dS: THERMO.CH3OH.s + THERMO.H2O.s - THERMO.CO2.s - 3 * THERMO.H2.s },
  rwgs: { dH: THERMO.CO.h + THERMO.H2O.h - THERMO.CO2.h - THERMO.H2.h, dS: THERMO.CO.s + THERMO.H2O.s - THERMO.CO2.s - THERMO.H2.s }
};
const Keq = (r, tK) => Math.exp(-(r.dH * 1000 - tK * r.dS) / (R_GAS * tK));
// equilibrium of CO2 + 3H2 = CH3OH + H2O and CO2 + H2 = CO + H2O for 1 mol CO2 and `ratio` mol H2, ideal gases
function equilibrium(tK, pBar, ratio) {
  const lnK1 = Math.log(Keq(RXN.meoh, tK)), lnK2 = Math.log(Keq(RXN.rwgs, tK));
  const y = (x1, x2) => { const n = 1 + ratio - 2 * x1; return { c: (1 - x1 - x2) / n, h: (ratio - 3 * x1 - x2) / n, m: x1 / n, w: (x1 + x2) / n, co: x2 / n }; };
  const f1 = (x1, x2) => { const q = y(x1, x2); return Math.log((q.m * q.w) / (q.c * q.h ** 3) / (pBar * pBar)) - lnK1; };
  const f2 = (x1, x2) => { const q = y(x1, x2); return Math.log((q.co * q.w) / (q.c * q.h)) - lnK2; };
  const solve1 = x2 => { let lo = 1e-13, hi = Math.min(1 - x2, (ratio - x2) / 3) - 1e-13; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f1(m, x2) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
  let lo = 1e-13, hi = Math.min(1, ratio) - 1e-9;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f2(solve1(m), m) > 0) hi = m; else lo = m; }
  const x2 = (lo + hi) / 2, x1 = solve1(x2);
  return { meoh: x1, co: x2, conv: x1 + x2 };
}

function MethanolThermoSection() {
  const [pBar, setPBar] = useState(50);
  const [tC, setTC] = useState(250);
  const [ratio, setRatio] = useState(3);

  const temps = useMemo(() => Array.from({ length: 51 }, (_, i) => 150 + i * 5), []);
  const curve = useMemo(() => temps.map(t => ({ t, ...equilibrium(t + 273.15, pBar, ratio) })), [temps, pBar, ratio]);
  const now = equilibrium(tC + 273.15, pBar, ratio);
  const W = 560, H = 330, pad = { l: 62, r: 22, t: 46, b: 46 };
  const row = (name, eqn, r) => (
    <tr style={{ borderBottom: `1px solid ${tint(T.border, "66")}` }}>
      <td style={{ padding: "8px 10px", fontWeight: 500, color: T.ink }}>{name}</td>
      <td style={{ padding: "8px 10px", color: T.ink, fontFamily: "monospace" }}>{eqn}</td>
      <td style={{ padding: "8px 10px", color: T.muted }}>{minus((Math.round(r.dH * 10 + 1e-6) / 10).toFixed(1))}</td>
      <td style={{ padding: "8px 10px", color: T.muted }}>{minus(r.dS.toFixed(1))}</td>
      <td style={{ padding: "8px 10px", color: P.heat, fontWeight: 500 }}>{minus(((r.dH * 1000 - 298.15 * r.dS) / 1000).toFixed(1))}</td>
    </tr>
  );

  return (
    <div>
      <Card color={P.main} title="Making methanol from CO₂ and hydrogen" formula="CO₂ + 3 H₂ ⇌ CH₃OH + H₂O">
        <Analogy>
          Thermodynamics is the map and kinetics is the vehicle. The map says how far the reaction can go at a given temperature and pressure. The catalyst decides how fast it gets there, and which of two possible destinations it reaches first.
        </Analogy>

        <Prose>
          Hydrogen made with renewable electricity can turn captured CO₂ into methanol, a liquid fuel and a feedstock for chemicals. Two reactions compete. Methanol synthesis releases heat and turns four gas molecules into two. The reverse water–gas shift absorbs heat and makes CO, which is not wanted here. The table gives the reaction enthalpy and entropy from the standard values of the five gases.
        </Prose>
        <div style={{ overflowX: "auto", marginBottom: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${tint(P.main, "40")}` }}>
                {["Reaction", "Equation", "ΔH° (kJ/mol)", "ΔS° (J/(mol K))", "ΔG° at 298 K (kJ/mol)"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", color: P.main, fontWeight: 500, fontSize: 14 }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {row("Methanol synthesis", "CO₂ + 3 H₂ → CH₃OH + H₂O", RXN.meoh)}
              {row("Reverse water–gas shift", "CO₂ + H₂ → CO + H₂O", RXN.rwgs)}
            </tbody>
          </table>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <line x1={98} y1={21} x2={124} y2={21} stroke={P.stone} strokeWidth={1.6} strokeDasharray="5 3" />
          <text x={130} y={25} fontSize={12.5} fill={T.ink}>{sv("CO_2 converted")}</text>
          <line x1={250} y1={21} x2={276} y2={21} stroke={P.ok} strokeWidth={2.6} />
          <text x={282} y={25} fontSize={12.5} fill={T.ink}>to methanol</text>
          <line x1={376} y1={21} x2={402} y2={21} stroke={P.warn} strokeWidth={2} strokeDasharray="2 3" />
          <text x={408} y={25} fontSize={12.5} fill={T.ink}>to CO</text>
          <Axes W={W} H={H} pad={pad} x0={150} x1={400} y0={0} y1={100} xLabel="temperature (°C)" yLabel="CO_2 at equilibrium (%)">
            {({ X, Y }) => (
              <>
                <path d={path(curve.map(c => [X(c.t), Y(c.conv * 100)]))} fill="none" stroke={P.stone} strokeWidth={1.6} strokeDasharray="5 3" />
                <path d={path(curve.map(c => [X(c.t), Y(c.co * 100)]))} fill="none" stroke={P.warn} strokeWidth={2} strokeDasharray="2 3" />
                <path d={path(curve.map(c => [X(c.t), Y(c.meoh * 100)]))} fill="none" stroke={P.ok} strokeWidth={2.6} />
                <line x1={X(tC)} y1={Y(0)} x2={X(tC)} y2={Y(now.conv * 100)} stroke={P.heat} strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={X(tC)} cy={Y(now.meoh * 100)} r={5.5} fill={P.ok} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Pressure" value={pBar} min={1} max={150} step={1} onChange={setPBar} color={P.ac} unit=" bar" format={v => v.toFixed(0)} />
            <SliderRow label="Temperature" value={tC} min={150} max={400} step={5} onChange={setTC} color={P.heat} unit=" °C" format={v => v.toFixed(0)} />
            <SliderRow label="H₂ : CO₂ ratio in the feed" value={ratio} min={1} max={6} step={0.1} onChange={setRatio} color={P.stone} format={v => v.toFixed(1)} />
          </div>
          <div>
            <CalcRow eq="CO₂ converted at equilibrium" result={`${(now.conv * 100).toFixed(1)}%`} color={P.stone} />
            <CalcRow eq="CO₂ converted to methanol" result={`${(now.meoh * 100).toFixed(1)}%`} color={P.ok} />
            <CalcRow eq="CO₂ converted to CO" result={`${(now.co * 100).toFixed(1)}%`} color={P.warn} />
            <CalcRow eq="methanol selectivity" result={`${((now.meoh / now.conv) * 100).toFixed(1)}%`} color={P.main} />
          </div>
        </div>
        <Note>
          High pressure and low temperature favour methanol, because the reaction makes fewer molecules and releases heat. At 1 bar less than 2% of the CO₂ can become methanol even at 150 °C. At 50 bar the CO route overtakes methanol near 290 °C. A catalyst is therefore needed that is fast below 300 °C and makes methanol in preference to CO. The curves assume ideal gases and use the reaction enthalpy and entropy at 298 K at all temperatures.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   12 — Catalysts and pathways for CO₂ hydrogenation
   ════════════════════════════════════════════════════════════════ */
const PATH_NODES = {
  co2:   { x: 70,  y: 150, label: "CO₂*" },
  hcoo:  { x: 190, y: 82,  label: "HCOO*" },
  hcooh: { x: 310, y: 82,  label: "HCOOH*" },
  ch3o2: { x: 430, y: 82,  label: "CH₃O₂*" },
  cooh:  { x: 190, y: 218, label: "COOH*" },
  co:    { x: 310, y: 218, label: "CO*" },
  hco:   { x: 430, y: 218, label: "HCO*" },
  ch2o:  { x: 540, y: 150, label: "CH₂O*" },
  ch3o:  { x: 650, y: 150, label: "CH₃O*" },
  meoh:  { x: 650, y: 252, label: "CH₃OH" },
  cogas: { x: 310, y: 300, label: "CO gas" }
};
const PATH_EDGES = [
  ["co2", "hcoo", "f"], ["hcoo", "hcooh", "f"], ["hcooh", "ch3o2", "f"], ["ch3o2", "ch2o", "f"],
  ["co2", "cooh", "r"], ["cooh", "co", "r"], ["co", "hco", "r"], ["hco", "ch2o", "r"],
  ["ch2o", "ch3o", "b"], ["ch3o", "meoh", "b"], ["co", "cogas", "x"]
];

function MethanolCatalystsSection() {
  const [route, setRoute] = useState("f");
  const W = 720, H = 336, bw = 86, bh = 34;
  const on = k => k === "b" || k === route || (route === "r" && k === "x");
  const edge = (a, b) => {
    const A = PATH_NODES[a], B = PATH_NODES[b];
    const dx = B.x - A.x, dy = B.y - A.y;
    if (Math.abs(dy) < 1) return [A.x + bw / 2, A.y, B.x - bw / 2, B.y];
    if (Math.abs(dx) < 1) return [A.x, A.y + bh / 2, B.x, B.y - bh / 2];
    return [A.x + (bw / 2) * Math.sign(dx), A.y + (bh / 2 - 6) * Math.sign(dy), B.x - (bw / 2) * Math.sign(dx), B.y - (bh / 2 - 6) * Math.sign(dy)];
  };

  return (
    <div>
      <Card color={P.main} title="Catalysts for CO₂ hydrogenation to methanol">
        <Analogy>
          Several cooks can make the same dish with different tools. One uses a tool that has been improved for a century, another has found a new tool that makes fewer mistakes but works more slowly. The catalysts below reach the same product through different active sites.
        </Analogy>
        <InfoRow label="Cu/ZnO/Al₂O₃" value="the industrial catalyst for methanol from synthesis gas, run at 50–100 bar and 200–300 °C; the active site is a copper step decorated with zinc" />
        <InfoRow label="In₂O₃" value="oxygen vacancies surrounded by three indium atoms activate CO₂ and split H₂; high methanol selectivity; water slows the reaction" />
        <InfoRow label="ZnO–ZrO₂ solid solution" value="86–91% methanol selectivity at more than 10% single-pass conversion (5 MPa, 315–320 °C), stable for at least 500 hours" />
        <InfoRow label="Ni₅Ga₃" value="found by a computational search with the oxygen adsorption energy as descriptor; makes methanol at ambient pressure with less CO than Cu/ZnO/Al₂O₃" />
        <Note>
          On indium oxide the measured apparent activation energy is lower for methanol synthesis than for the reverse water–gas shift, 103 against 117 kJ/mol at 5 MPa. A lower temperature therefore favours methanol on both counts, equilibrium and kinetics.
        </Note>
      </Card>

      <Card color={P.plum} title="Two routes from CO₂ to methanol">
        <Prose>
          On copper, methanol can form by two sequences of hydrogen additions. In the formate route the first hydrogen goes to the carbon atom and gives formate, HCOO. The carbon keeps both oxygen atoms until late in the sequence. In the second route the first hydrogen goes to an oxygen atom and gives carboxyl, COOH, which loses OH to become CO. That CO can leave as a gas, which is the reverse water–gas shift, or it can be hydrogenated further. Both routes meet at formaldehyde, CH₂O, and end with the hydrogenation of methoxy, CH₃O, a slow step common to both.
        </Prose>
        <Chips color={P.plum} value={route} onChange={setRoute} options={[{ id: "f", label: "Formate route" }, { id: "r", label: "Carboxyl and CO route" }]} />
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <text x={W / 2} y={26} textAnchor="middle" fontSize={13.5} fill={T.ink} fontWeight={500}>Intermediates on the surface (each arrow adds hydrogen, or removes OH or water)</text>
          {PATH_EDGES.map(([a, b, k], i) => {
            const [x1, y1, x2, y2] = edge(a, b);
            return <Arrow key={i} x1={x1} y1={y1} x2={x2} y2={y2} color={on(k) ? (k === "x" ? P.warn : P.plum) : T.border} width={on(k) ? 2.2 : 1.4} />;
          })}
          {Object.entries(PATH_NODES).map(([id, n]) => {
            const kinds = PATH_EDGES.filter(e => e[0] === id || e[1] === id).map(e => e[2]);
            const lit = kinds.some(on) && !(id === "cogas" && route !== "r");
            const col = id === "meoh" ? P.ok : id === "cogas" ? P.warn : P.plum;
            return (
              <g key={id}>
                <rect x={n.x - bw / 2} y={n.y - bh / 2} width={bw} height={bh} rx={6} fill={lit ? tint(col, "22") : T.panel} stroke={lit ? col : T.border} strokeWidth={lit ? 1.8 : 1} />
                <text x={n.x} y={n.y + 4.5} textAnchor="middle" fontSize={13} fill={lit ? T.ink : T.muted} fontWeight={500}>{n.label}</text>
              </g>
            );
          })}
        </svg>
        <Note>
          A microkinetic model for copper built on these steps finds that, under typical industrial conditions, about two thirds of the methanol comes from CO₂ and the rest from CO. Which route dominates on a given catalyst, and how much CO escapes, depends on how strongly the surface binds formate, carboxyl and CO. These are the binding energies a computational study of a new catalyst looks at first.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   13 — Catalysis from DFT
   ════════════════════════════════════════════════════════════════ */
const CAT_WORKFLOW = [
  { id: "slab", label: "1. Surface model", title: "Build a slab of the catalyst surface", text: "The surface is modelled as a slab a few atomic layers thick, repeated in the plane, with vacuum above it. The bottom layers are held at their bulk positions and the top layers relax. The facet, the termination and any defect such as a step or an oxygen vacancy have to be chosen, and that choice is the model of the active site.", rows: [["Check", "adsorption energies no longer change when layers or vacuum are added"], ["Oxides", "decide the termination and the vacancy concentration for the reaction conditions"]] },
  { id: "ads", label: "2. Adsorption", title: "Place the molecule and relax", text: "Each intermediate is placed on the possible sites, top, bridge and hollow, and relaxed. The lowest energy gives the adsorption energy. The reference is the molecule in the gas phase, computed in a large empty cell with the same settings.", rows: [["Formula", "E_ads = E(slab + molecule) − E(slab) − E(molecule)"], ["Coverage", "set by the size of the surface cell; neighbours repel at high coverage"]] },
  { id: "neb", label: "3. Barriers", title: "Find the transition state of each step", text: "The nudged elastic band method joins the initial and final state of a step by a chain of images and relaxes the chain onto the minimum-energy path. The climbing-image variant moves the highest image to the saddle point. A true transition state has exactly one imaginary vibrational frequency.", rows: [["Output", "barrier E_a = E(transition state) − E(initial state)"], ["Check", "one imaginary mode, pointing along the reaction path"]] },
  { id: "free", label: "4. Free energies", title: "Add zero-point energy and entropy", text: "DFT gives electronic energies at zero temperature. Vibrational frequencies of the adsorbates give the zero-point energy and the vibrational entropy. Gas molecules carry a large translational and rotational entropy, which is taken from tables or from ideal-gas formulas at the reaction pressure.", rows: [["Adsorbed species", "harmonic vibrations of the adsorbate, surface atoms fixed"], ["Gases", "ΔG depends on temperature and on each partial pressure"]] },
  { id: "mkm", label: "5. Microkinetics", title: "Turn energies into rates", text: "Transition state theory gives a rate constant for every step in both directions. The rate equations are solved for the steady-state coverages, which gives the turnover frequency, the selectivity, the reaction orders and the apparent activation energy to compare with experiment.", rows: [["Input", "free energies of all intermediates and transition states"], ["Output", "TOF, selectivity, coverages, degree of rate control"]] },
  { id: "screen", label: "6. Screening", title: "Use descriptors to search for new catalysts", text: "With scaling and Brønsted–Evans–Polanyi relations, the whole model can be written in terms of one or two adsorption energies. Those are then computed for hundreds of candidate surfaces. Machine-learned interatomic potentials trained on large DFT datasets now make this step much cheaper.", rows: [["Descriptor", "an adsorption energy that fixes the position on the volcano"], ["Follow-up", "check the best candidates with full DFT, then stability and cost"]] }
];
// standard entropies of the gases at 298.15 K, J/(mol K), NIST Chemistry WebBook
const GAS_S = { CO: 197.66, "H₂": 130.68, "CO₂": 213.79, "H₂O": 188.84 };

function CatalysisDFTSection() {
  const [step, setStep] = useState("slab");
  const [gas, setGas] = useState("CO");
  const [dE, setDE] = useState(-1.2);
  const [zpe, setZpe] = useState(0.05);
  const [temp, setTemp] = useState(500);
  const [logP, setLogP] = useState(0);

  const S = CAT_WORKFLOW.find(s => s.id === step);
  const sGas = t => (GAS_S[gas] - R_GAS * Math.log(10 ** logP)) / 1000 / EV_KJ;      // eV/K at the chosen pressure
  const dG = t => dE + zpe + t * sGas(t);
  const tDes = -(dE + zpe) / sGas(temp);
  const W = 560, H = 310, pad = { l: 62, r: 22, t: 30, b: 46 };
  const temps = Array.from({ length: 61 }, (_, i) => 200 + i * 20);

  return (
    <div>
      <Card color={P.main} title="How a catalytic reaction is computed">
        <Analogy>
          An architect tests a bridge on a computer before anyone pours concrete. Computational catalysis does the same for a surface reaction. The surface, the molecules and every step between them are built as atomic models, and their energies decide which steps are easy and which are hard.
        </Analogy>
        <Chips color={P.main} value={step} onChange={setStep} options={CAT_WORKFLOW.map(s => ({ id: s.id, label: s.label }))} />
        <div style={{ fontSize: 15.5, fontWeight: 500, color: P.main, margin: "6px 0" }}>{S.title}</div>
        <Prose>{S.text}</Prose>
        {S.rows.map(([a, b]) => <InfoRow key={a} label={a} value={b} />)}
      </Card>

      <Card color={P.heat} title="From an adsorption energy to a free energy" formula="ΔG_ads = ΔE_ads + ΔZPE + T S_gas(T, P)">
        <Prose>
          An adsorption energy from DFT says how strongly a molecule binds at zero temperature. Whether it stays on the surface under reaction conditions depends on the entropy it gives up. In the simplest estimate the adsorbed molecule keeps no entropy, and the gas loses its tabulated standard entropy, corrected for pressure by −R ln(P/P°). The line shows the free energy of adsorption against temperature. Where it crosses zero the molecule starts to leave the surface.
        </Prose>
        <Chips color={P.heat} value={gas} onChange={setGas} options={Object.keys(GAS_S).map(id => ({ id, label: `${id}, ${GAS_S[id]} J/(mol K)` }))} />
        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={200} x1={1400} y0={-2.5} y1={2.5} xLabel="temperature (K)" yLabel="ΔG of adsorption (eV)">
            {({ X, Y }) => (
              <>
                <clipPath id="dg-clip"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
                <rect x={X(200)} y={Y(0)} width={X(1400) - X(200)} height={Y(-2.5) - Y(0)} fill={tint(P.ok, "10")} />
                <text x={X(800)} y={Y(-2.5) - 10} textAnchor="middle" fontSize={12.5} fill={P.ok} fontWeight={500}>molecule stays on the surface</text>
                <text x={X(800)} y={Y(2.5) + 18} textAnchor="middle" fontSize={12.5} fill={P.stone} fontWeight={500}>molecule desorbs</text>
                <line x1={X(200)} y1={Y(0)} x2={X(1400)} y2={Y(0)} stroke={T.ink} strokeWidth={1} />
                <g clipPath="url(#dg-clip)">
                  <path d={path(temps.map(t => [X(t), Y(dG(t))]))} fill="none" stroke={P.heat} strokeWidth={2.4} />
                </g>
                <circle cx={X(temp)} cy={Y(Math.max(-2.5, Math.min(2.5, dG(temp))))} r={5.5} fill={P.op} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>
        <div style={two}>
          <div>
            <SliderRow label="Adsorption energy from DFT, ΔE_ads" value={dE} min={-2.5} max={-0.1} step={0.01} onChange={setDE} color={P.op} unit=" eV" format={v => minus(v.toFixed(2))} />
            <SliderRow label="Zero-point correction ΔZPE" value={zpe} min={0} max={0.3} step={0.01} onChange={setZpe} color={P.stone} unit=" eV" />
            <SliderRow label="Temperature" value={temp} min={200} max={1400} step={10} onChange={setTemp} color={P.heat} unit=" K" format={v => v.toFixed(0)} />
            <SliderRow label="Pressure of the gas" value={logP} min={-9} max={2} step={0.1} onChange={setLogP} color={P.ac} unit=" bar" format={v => (10 ** v).toExponential(1)} />
          </div>
          <div>
            <CalcRow eq="S_gas at this pressure" result={`${(sGas(temp) * 1000).toFixed(2)} meV/K`} color={P.ac} />
            <CalcRow eq="T S_gas" result={`${(temp * sGas(temp)).toFixed(2)} eV`} color={P.heat} />
            <CalcRow eq="ΔG_ads" result={`${minus(dG(temp).toFixed(2))} eV`} color={P.op} />
            <CalcRow eq="ΔG = 0 at" result={`${tDes.toFixed(0)} K`} color={P.plum} />
          </div>
        </div>
        <Note>
          Lowering the pressure raises the entropy of the gas and moves the crossing to lower temperature, which is why a molecule that covers a catalyst at 50 bar can be absent in an ultra-high-vacuum experiment at the same temperature. The estimate uses the entropy at 298 K at all temperatures and neglects the entropy of the adsorbed molecule, so it gives the right trend and an approximate crossing.
        </Note>
      </Card>

      <Card color={P.ac} title="Choices that matter">
        <InfoRow label="Exchange-correlation functional" value="PBE tends to overbind adsorbates; RPBE was built to improve adsorption energies; BEEF-vdW adds dispersion and an error estimate" />
        <InfoRow label="Dispersion" value="needed for weakly bound molecules and for large adsorbates" />
        <InfoRow label="Oxides with localized electrons" value="a Hubbard U or a hybrid functional, as in the DFT chapter" />
        <InfoRow label="Model of the site" value="often the largest uncertainty: facet, step, vacancy, interface, coverage" />
        <Note>
          Absolute rates from DFT are uncertain because an error of 0.1 to 0.2 eV in a barrier changes a rate by orders of magnitude. Differences between similar catalysts are more reliable, since much of the error cancels. For this reason computational catalysis is most often used to explain and predict trends.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   14 — Electrocatalysis and the computational hydrogen electrode
   ════════════════════════════════════════════════════════════════ */
function ElectrocatalysisSection() {
  const [gH, setGH] = useState(0.3);
  const [U, setU] = useState(0);

  // 2 (H+ + e−) → H* + (H+ + e−) → H2, free energies relative to the initial state
  const lv = [0, gH + U, 2 * U];
  const d1 = lv[1] - lv[0], d2 = lv[2] - lv[1];
  const uL = -Math.abs(gH);
  const W = 560, H = 320, pad = { l: 62, r: 22, t: 30, b: 50 };
  const VW = 560, VH = 280, vpad = { l: 62, r: 22, t: 30, b: 46 };
  const xs = [-0.8, 0, 0.8];

  return (
    <div>
      <Card color={P.ac} title="When the driving force is a voltage" formula="H⁺ + e⁻ ⇌ ½ H₂   at U = 0 V (RHE)">
        <Analogy>
          A ball will not roll up a step. Tilt the floor and it rolls up without effort. In an electrochemical cell the applied potential tilts the energy of every step that transfers an electron, by the same amount per electron. The potential needed to make every step go downhill tells how good the catalyst is.
        </Analogy>

        <Prose>
          The computational hydrogen electrode avoids computing a solvated proton. At zero volts on the reversible hydrogen electrode scale, a proton and an electron together have the same free energy as half a hydrogen molecule, which is easy to compute. A potential U changes the free energy of each electron by −eU. For hydrogen evolution there is one intermediate, an adsorbed H atom, and one number describes the catalyst: the free energy of adsorbed hydrogen, ΔG<sub>H</sub>.
        </Prose>

        <svg viewBox={`0 0 ${W} ${H}`} style={figStyle(W)}>
          <Axes W={W} H={H} pad={pad} x0={-0.5} x1={2.5} y0={-2} y1={1.5} xLabel="steps of hydrogen evolution" yLabel="free energy (eV)"
            xTicks={[{ v: 0, label: "2 (H⁺ + e⁻)" }, { v: 1, label: "H* + H⁺ + e⁻" }, { v: 2, label: "H₂" }]}>
            {({ X, Y }) => (
              <>
                <line x1={X(-0.5)} y1={Y(0)} x2={X(2.5)} y2={Y(0)} stroke={T.muted} strokeWidth={0.8} strokeDasharray="3 3" />
                {[0, 1].map(i => <line key={`c${i}`} x1={X(i) + 34} y1={Y(lv[i])} x2={X(i + 1) - 34} y2={Y(lv[i + 1])} stroke={lv[i + 1] - lv[i] > 1e-6 ? P.warn : P.ok} strokeWidth={1.6} strokeDasharray="5 3" />)}
                {lv.map((e, i) => <line key={i} x1={X(i) - 34} y1={Y(e)} x2={X(i) + 34} y2={Y(e)} stroke={T.ink} strokeWidth={3} />)}
                {lv.map((e, i) => <text key={`t${i}`} x={X(i)} y={Y(e) - 9} textAnchor="middle" fontSize={12.5} fill={T.ink} fontWeight={500}>{minus((Math.abs(e) < 0.005 ? 0 : e).toFixed(2))}</text>)}
              </>
            )}
          </Axes>
        </svg>

        <div style={two}>
          <div>
            <SliderRow label="Free energy of adsorbed hydrogen, ΔG_H" value={gH} min={-0.8} max={0.8} step={0.01} onChange={setGH} color={P.ac} unit=" eV" format={v => minus(v.toFixed(2))} />
            <SliderRow label="Electrode potential U (RHE)" value={U} min={-1} max={0.3} step={0.01} onChange={setU} color={P.heat} unit=" V" format={v => minus(v.toFixed(2))} />
          </div>
          <div>
            <CalcRow eq="step 1, H⁺ + e⁻ → H*" result={`${minus(d1.toFixed(2))} eV`} color={d1 > 1e-6 ? P.warn : P.ok} />
            <CalcRow eq="step 2, H* + H⁺ + e⁻ → H₂" result={`${minus(d2.toFixed(2))} eV`} color={d2 > 1e-6 ? P.warn : P.ok} />
            <CalcRow eq="limiting potential, −|ΔG_H| / e" result={`${minus(uL.toFixed(2))} V`} color={P.plum} />
            <CalcRow eq="all steps downhill at this U?" result={d1 <= 1e-6 && d2 <= 1e-6 ? "yes" : "no"} color={d1 <= 1e-6 && d2 <= 1e-6 ? P.ok : P.warn} />
          </div>
        </div>
        <Note>
          If hydrogen binds too weakly, the first step is uphill. If it binds too strongly, the second step is uphill. Either way a potential of −|ΔG<sub>H</sub>|/e is needed before both steps go downhill. The best catalyst has ΔG<sub>H</sub> close to zero.
        </Note>
      </Card>

      <Card color={P.heat} title="The hydrogen volcano">
        <Prose>
          Plotting the limiting potential against ΔG<sub>H</sub> gives a volcano with its top at zero. Measured exchange currents of the metals follow the same shape when plotted against calculated hydrogen adsorption energies, with platinum near the top. The same method, with more intermediates, is used for oxygen reduction, oxygen evolution and the electrochemical reduction of CO₂.
        </Prose>
        <svg viewBox={`0 0 ${VW} ${VH}`} style={figStyle(VW)}>
          <Axes W={VW} H={VH} pad={vpad} x0={-0.8} x1={0.8} y0={-0.9} y1={0.1} xLabel="ΔG_H (eV)" yLabel="limiting potential (V)" yTicksN={5}>
            {({ X, Y }) => (
              <>
                <path d={path(xs.map(x => [X(x), Y(-Math.abs(x))]))} fill="none" stroke={P.heat} strokeWidth={2.4} />
                <text x={X(-0.4) - 12} y={Y(-0.4) - 12} textAnchor="end" fontSize={12.5} fill={P.ac} fontWeight={500}>binds too strongly</text>
                <text x={X(0.4) + 12} y={Y(-0.4) - 12} fontSize={12.5} fill={P.op} fontWeight={500}>binds too weakly</text>
                <circle cx={X(gH)} cy={Y(uL)} r={5.5} fill={P.main} stroke={T.panel} strokeWidth={1.5} />
              </>
            )}
          </Axes>
        </svg>
        <Note>
          The model is thermodynamic: it asks whether each step is downhill and leaves out the barriers of the proton transfers. That is enough to rank materials and has guided the search for catalysts made of abundant elements.
        </Note>
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   15 — Big questions
   ════════════════════════════════════════════════════════════════ */
const CAT_FAQ = [
  { q: "CQ1. Does a catalyst change how far a reaction can go?", a: [
    "No. The equilibrium is fixed by the free energies of the reactants and the products, and the catalyst is neither. It lowers the barrier in both directions by the same amount.",
    "A catalyst can still change what is made. When several products are possible, it decides which one forms fastest, and the reactor is stopped long before the mixture reaches full equilibrium." ] },
  { q: "CQ2. What is the difference between activity, selectivity and stability?", a: [
    "Activity is how fast the catalyst converts the reactant, measured as a turnover frequency or a rate per gram. Selectivity is the fraction of the converted reactant that ends up as the wanted product. Stability is how long both last.",
    "An industrial catalyst needs all three. A material at the top of an activity volcano is of little use if it makes the wrong product or sinters within a day." ] },
  { q: "CQ3. Why do catalysts lose activity over time?", a: [
    "Small particles merge into larger ones at high temperature and lose surface area, which is called sintering. Impurities such as sulfur bind to the active sites and poison them. Carbon can build up and cover the surface. The active phase itself can oxidise, reduce or dissolve into the support.",
    "The two oxide catalysts for CO₂ hydrogenation show how different this can be. Indium oxide sinters when the water pressure is too high. The ZnO–ZrO₂ solid solution was reported stable for at least 500 hours and not affected by 50 ppm of SO₂ or H₂S." ] },
  { q: "CQ4. Why are platinum-group metals such good catalysts?", a: [
    "Their d bands sit at a height where many small molecules bind with intermediate strength, close to the top of the volcano for reactions such as hydrogen evolution.",
    "Metals further left bind too strongly and get covered by intermediates. Copper, silver and gold bind too weakly for most bond-breaking steps. A large part of catalyst research looks for alloys and compounds of abundant elements that imitate the binding of the precious metals." ] },
  { q: "CQ5. What is an active site, and how do we know which one it is?", a: [
    "It is the group of surface atoms where the slowest steps of the cycle take place. It can be a step edge, an interface between metal and oxide, a vacancy, or a single atom.",
    "No single method shows it. Microscopy and spectroscopy under reaction conditions show what the surface looks like, kinetic measurements show how the rate responds to pressure and temperature, and calculations test whether a proposed site reproduces those numbers. For the industrial methanol catalyst this combination pointed to copper steps with zinc atoms at the step." ] },
  { q: "CQ6. How accurate are computed barriers and rates?", a: [
    "Common density functionals have errors of 0.1 to 0.2 eV for adsorption energies and barriers. Through the exponential in the rate constant, 0.1 eV is a factor of about ten in the rate at 500 K.",
    "Absolute turnover frequencies are therefore uncertain by orders of magnitude. Trends between similar surfaces, reaction orders, and the identity of the rate-controlling steps are much more reliable, because the errors are similar for similar systems and largely cancel." ] },
  { q: "CQ7. Can machine-learned potentials replace DFT in catalysis?", a: [
    "They can take over the most repetitive parts: relaxing thousands of adsorbate placements, pre-optimising reaction paths, and running molecular dynamics of a surface under reaction conditions.",
    "Their accuracy depends on how well the training data cover the surface and the intermediates of interest. The usual practice is to screen with the potential and to confirm the important energies and barriers with DFT. The Force Fields and MLFF Pipeline chapters describe how such potentials are built." ] },
  { q: "CQ8. Why make methanol from CO₂ at all?", a: [
    "Methanol is a liquid that is easy to store and ship, a fuel, and a starting material for plastics and other chemicals. Making it from captured CO₂ and hydrogen from renewable electricity stores that electricity in a chemical and reuses the carbon.",
    "The chemistry is limited on two sides. Equilibrium favours methanol only at low temperature and high pressure, and the reverse water–gas shift competes. The catalyst has to be active at low temperature, selective against CO, and tolerant of the water that the reaction itself produces." ] }
];

function CatalysisFAQSection() {
  const [open, setOpen] = useState("CQ1");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {CAT_FAQ.map((item, i) => {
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
const CAT_BLOCKS = [
  { id: "basics", label: "What a Catalyst Does", color: P.main },
  { id: "rates", label: "Rates & Mechanisms", color: P.plum },
  { id: "trends", label: "Trends Across Catalysts", color: P.heat },
  { id: "methanol", label: "CO₂ to Methanol", color: P.ok },
  { id: "compute", label: "Computing Catalysis", color: P.ac },
  { id: "bigq", label: "Big Questions", color: P.stone }
];

const CAT_SECTIONS = [
  { id: "what", block: "basics", label: "What Is Catalysis?", Component: WhatIsCatalysisSection,
    nextReason: "A solid catalyst acts through the atoms at its surface. The next topic looks at what a surface offers to a molecule that lands on it." },
  { id: "surface", block: "basics", label: "Surfaces & Active Sites", Component: SurfacesSection,
    nextReason: "Sites differ in how strongly they hold a molecule. The next topic puts a number on that strength, the adsorption energy, and asks how much of the surface is covered." },
  { id: "ads", block: "basics", label: "Adsorption", Component: AdsorptionSection,
    nextReason: "Once the reactants are on the surface they have to meet and react. There are three classic ways for this to happen." },
  { id: "mech", block: "rates", label: "Reaction Mechanisms", Component: MechanismsSection,
    nextReason: "Each mechanism is a chain of elementary steps, and every step has a barrier. The next topic turns a barrier into a rate constant." },
  { id: "tst", block: "rates", label: "Transition State Theory", Component: TSTSection,
    nextReason: "A catalytic cycle has several steps in a row. Drawing their energies on one diagram shows which part of the cycle holds the reaction back." },
  { id: "diagram", block: "rates", label: "Reaction Energy Diagrams", Component: EnergyDiagramSection,
    nextReason: "The energetic span gives a first estimate of the rate. A microkinetic model also accounts for the coverages and gives the rate at any temperature and pressure." },
  { id: "mkm", block: "rates", label: "Microkinetics & Turnover", Component: MicrokineticsSection,
    nextReason: "The rate of a given catalyst is now in hand. The next topic compares different catalysts and asks which binding strength gives the highest rate." },
  { id: "volcano", block: "trends", label: "Sabatier Principle & Volcano Plots", Component: VolcanoSection,
    nextReason: "The volcano says what binding energy is best. The d-band model explains why one metal binds a molecule more strongly than another." },
  { id: "dband", block: "trends", label: "The d-Band Model", Component: DBandSection,
    nextReason: "A reaction has many intermediates, each with its own binding energy. The next topic shows that these energies are not independent, and neither are the barriers." },
  { id: "scaling", block: "trends", label: "Scaling Relations & BEP", Component: ScalingSection,
    nextReason: "The rest of the chapter applies these ideas to one reaction, the hydrogenation of CO₂ to methanol, starting with what thermodynamics allows." },
  { id: "thermo", block: "methanol", label: "CO₂ to Methanol: Thermodynamics", Component: MethanolThermoSection,
    nextReason: "Equilibrium asks for a low temperature, and a low temperature asks for a good catalyst. The next topic looks at the catalysts in use and the route the reaction takes on them." },
  { id: "cats", block: "methanol", label: "CO₂ to Methanol: Catalysts & Pathways", Component: MethanolCatalystsSection,
    nextReason: "Reaction networks like this one are worked out largely by calculation. The next topic goes through how a catalytic reaction is computed." },
  { id: "dft", block: "compute", label: "Catalysis from DFT", Component: CatalysisDFTSection,
    nextReason: "So far heat and pressure drove the reaction. When the driving force is an electrode potential, the same energies are used in a slightly different way." },
  { id: "electro", block: "compute", label: "Electrocatalysis", Component: ElectrocatalysisSection,
    nextReason: "The last topic collects questions that come up often about catalysts and answers them briefly." },
  { id: "faq", block: "bigq", label: "Big Questions", Component: CatalysisFAQSection }
];

export default function CatalysisModule({ references = [] }) {
  const [active, setActive] = useState(CAT_SECTIONS[0].id);
  const sec = CAT_SECTIONS.find(s => s.id === active) || CAT_SECTIONS[0];
  const { Component } = sec;

  return (
    <ChapterShell blocks={CAT_BLOCKS} sections={CAT_SECTIONS} active={active} onSelect={setActive} references={references}>
      <Component />
    </ChapterShell>
  );
}
