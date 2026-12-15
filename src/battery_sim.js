// Small models for the Batteries & Ion Diffusion chapter and its movie.
// Everything here is either an exact formula (capacity, regular-solution voltage, convex hull,
// channel blocking) or a short stochastic simulation (hop counting for MD, lattice gas).

export const KB = 8.617333e-5;                       // Boltzmann constant, eV/K
export const NU = 1e13;                              // attempt frequency, 1/s
export const FMAH = 96485.33 / 3.6;                  // Faraday constant in mAh per mol of electrons
export const rate = (ea, T, nu = NU) => nu * Math.exp(-ea / (KB * T));

// Seeded random numbers (mulberry32), so runs can be repeated
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
function poisson(R, lam) {
  if (lam <= 0) return 0;
  if (lam > 40) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss(R)));
  const L = Math.exp(-lam);
  let k = 0, p = 1;
  do { k++; p *= R(); } while (p > L);
  return k - 1;
}

/* ─── Capacity: Q = n F / (3.6 M), in mAh per gram ─── */
const AM = { Li: 6.94, C: 12.011, O: 15.999, P: 30.974, Si: 28.085, Mn: 54.938, Fe: 55.845, Co: 58.933 };
export const molarMass = f => Object.entries(f).reduce((s, [el, n]) => s + AM[el] * n, 0);
// mass: the formula whose mass the capacity is quoted per; nLi: Li (electrons) per formula
export const ELECTRODES = [
  { id: "lco", label: "LiCoO_2", side: "cathode", mass: { Li: 1, Co: 1, O: 2 }, nLi: 1, note: "layered oxide" },
  { id: "lmo", label: "LiMn_{2}O_4", side: "cathode", mass: { Li: 1, Mn: 2, O: 4 }, nLi: 1, note: "spinel" },
  { id: "lfp", label: "LiFePO_4", side: "cathode", mass: { Li: 1, Fe: 1, P: 1, O: 4 }, nLi: 1, note: "olivine" },
  { id: "gr", label: "graphite, LiC_6", side: "anode", mass: { C: 6 }, nLi: 1, note: "per gram of carbon" },
  { id: "si", label: "silicon, Li_{15}Si_4", side: "anode", mass: { Si: 1 }, nLi: 3.75, note: "per gram of silicon" },
  { id: "li", label: "lithium metal", side: "anode", mass: { Li: 1 }, nLi: 1, note: "per gram of lithium" }
];
export const capacity = e => (e.nLi * FMAH) / molarMass(e.mass);

/* ─── Regular solution: chemical potential and voltage of an intercalation electrode ─── */
// mu(x) relative to the value at x = 1/2, in eV; x is the Li fraction of the sites
export const rsMu = (x, omega, T) => omega * (1 - 2 * x) + KB * T * Math.log(x / (1 - x));
export const rsG = (x, omega, T) => omega * x * (1 - x) + KB * T * (x * Math.log(x) + (1 - x) * Math.log(1 - x));
// Li fraction where the two-phase region starts (the other end is 1 - x1), or null for one phase
export function binodal(omega, T) {
  if (omega <= 2 * KB * T) return null;
  let lo = 1e-12, hi = 0.5 - 1e-7;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (rsMu(mid, omega, T) < 0) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
// Equilibrium voltage at Li fraction x: V = V0 - mu / e, flat across the two-phase region
export function rsVoltage(x, omega, T, V0) {
  const x1 = binodal(omega, T);
  if (x1 != null && x > x1 && x < 1 - x1) return V0;
  return V0 - rsMu(x, omega, T);
}

/* ─── Convex hull of formation energies and the stepped voltage profile ─── */
// pts: [{x, e}] sorted by x, including x = 0 and x = 1. Returns the points on the lower hull.
export function lowerHull(pts) {
  const h = [];
  for (const p of pts) {
    while (h.length >= 2) {
      const a = h[h.length - 2], b = h[h.length - 1];
      if ((b.x - a.x) * (p.e - a.e) - (b.e - a.e) * (p.x - a.x) <= 0) h.pop(); else break;
    }
    h.push(p);
  }
  return h;
}
// Each hull segment gives one voltage step: V = Vavg - slope of the hull
export const hullSteps = (hull, vAvg) => hull.slice(1).map((b, i) => {
  const a = hull[i];
  return { x0: a.x, x1: b.x, v: vAvg - (b.e - a.e) / (b.x - a.x) };
});

/* ─── Diffusion from a short molecular-dynamics run, mimicked by counting hops ─── */
// nIon independent ions on a simple cubic lattice (jump a = 1), each hopping to one of 6
// neighbours at rate Gamma = nu exp(-Ea/kT). The true D is Gamma a^2. The estimate is MSD/(6t).
export function mdRun({ ea, temps, tps, nIon, seed }) {
  const R = rng(seed), t = tps * 1e-12;
  return temps.map(T => {
    const G = rate(ea, T);
    let hops = 0, sq = 0;
    for (let i = 0; i < nIon; i++) {
      const n = poisson(R, 6 * G * t);
      hops += n;
      let dx = 0, dy = 0, dz = 0;
      if (n <= 3000) {
        for (let k = 0; k < n; k++) {
          const s = R() < 0.5 ? -1 : 1, ax = Math.floor(R() * 3);
          if (ax === 0) dx += s; else if (ax === 1) dy += s; else dz += s;
        }
      } else {
        const sd = Math.sqrt(n / 3);
        dx = sd * gauss(R); dy = sd * gauss(R); dz = sd * gauss(R);
      }
      sq += dx * dx + dy * dy + dz * dz;
    }
    return { T, hops, D: sq / nIon / (6 * t), Dtrue: G };
  });
}
// Straight-line fit of ln D against 1/T; points without hops are left out
export function arrheniusFit(runs) {
  const p = runs.filter(r => r.D > 0).map(r => [1 / r.T, Math.log(r.D)]);
  if (p.length < 2) return null;
  const n = p.length, mx = p.reduce((s, q) => s + q[0], 0) / n, my = p.reduce((s, q) => s + q[1], 0) / n;
  let sxy = 0, sxx = 0;
  p.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; });
  const slope = sxy / sxx;
  return { ea: -slope * KB, lnD: T => my + slope * (1 / T - mx), used: n };
}

/* ─── Lattice gas on a square lattice: tracer and collective diffusion ─── */
// Every ion tries each of its 4 hops at rate 1; a hop into an occupied site is refused.
// One attempt therefore takes 1/(4n) of time on average. Lengths in lattice spacings.
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export function makeLG({ L = 30, x = 0.5, seed = 1 } = {}) {
  const R = rng(seed), N = L * L, n = Math.max(1, Math.round(x * N));
  const occ = new Int32Array(N).fill(-1), px = new Int32Array(n), py = new Int32Array(n);
  const ux = new Float64Array(n), uy = new Float64Array(n);
  const order = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (let i = 0; i < n; i++) { const s = order[i]; occ[s] = i; px[i] = s % L; py[i] = (s - (s % L)) / L; }
  return { L, N, n, occ, px, py, ux, uy, cx: 0, cy: 0, t: 0, R };
}
export function stepLG(s, tEnd) {
  const { L, n, occ, px, py, ux, uy, R } = s, dt = 1 / (4 * n);
  while (s.t < tEnd) {
    s.t += dt;
    const i = Math.floor(R() * n), d = Math.floor(R() * 4);
    const nx = (px[i] + DIRS[d][0] + L) % L, ny = (py[i] + DIRS[d][1] + L) % L;
    if (occ[ny * L + nx] >= 0) continue;
    occ[py[i] * L + px[i]] = -1; occ[ny * L + nx] = i;
    px[i] = nx; py[i] = ny;
    ux[i] += DIRS[d][0]; uy[i] += DIRS[d][1];
    s.cx += DIRS[d][0]; s.cy += DIRS[d][1];
  }
}
export const lgMSD = s => { let a = 0; for (let i = 0; i < s.n; i++) a += s.ux[i] ** 2 + s.uy[i] ** 2; return a / s.n; };
// Tracer D*/D0 from single-ion displacements over blocks of 40 time units,
// jump D_J/D0 from blocks of centre-of-mass motion over 4 time units
export function lgMeasure({ L = 30, x, seed = 1, blocks = 300, blockT = 4, tracerEvery = 10 }) {
  const s = makeLG({ L, x, seed });
  let acc = 0, accT = 0, nT = 0, ux0 = Float64Array.from(s.ux), uy0 = Float64Array.from(s.uy);
  for (let b = 0; b < blocks; b++) {
    const cx = s.cx, cy = s.cy;
    stepLG(s, (b + 1) * blockT);
    acc += (s.cx - cx) ** 2 + (s.cy - cy) ** 2;
    if ((b + 1) % tracerEvery === 0) {
      let a = 0;
      for (let i = 0; i < s.n; i++) a += (s.ux[i] - ux0[i]) ** 2 + (s.uy[i] - uy0[i]) ** 2;
      accT += a / s.n; nT++;
      ux0 = Float64Array.from(s.ux); uy0 = Float64Array.from(s.uy);
    }
  }
  return { x: s.n / s.N, tracer: accT / nT / (4 * blockT * tracerEvery), jump: acc / blocks / (4 * s.n * blockT) };
}

/* ─── One-dimensional channels blocked by defects (olivine LiFePO4) ─── */
// Each site holds a blocking defect with probability p. Li enters a channel only at its two ends,
// so it reaches the sites before the first defect and after the last one.
export function makeChannels({ nCh, N, p, seed }) {
  const R = rng(seed);
  return Array.from({ length: nCh }, () => {
    const c = new Uint8Array(N);                     // 0 reachable, 1 cut off, 2 defect
    for (let i = 0; i < N; i++) if (R() < p) c[i] = 2;
    const first = c.indexOf(2), last = c.lastIndexOf(2);
    if (first >= 0) for (let i = first + 1; i < last; i++) if (c[i] !== 2) c[i] = 1;
    return c;
  });
}
// Expected share of the sites that can be reached, exact
export function reachable(N, p) {
  if (p <= 0) return 1;
  const q = 1 - p;
  return (2 * q * (1 - q ** N) / (1 - q) - N * q ** N) / N;
}

/* ─── Layered oxides: hops through a tetrahedral site need a second vacancy ─── */
// Simple estimate on the triangular Li lattice: a Li ion next to a vacancy hops through a tetrahedral
// site (barrier eT) if one of the two sites shared by start and end is also empty (chance 1 - x^2),
// otherwise straight through the oxygen dumbbell (barrier eO). D in units of a^2 nu.
export function layeredD(x, eT, eO, T) {
  const kT = Math.exp(-eT / (KB * T)), kO = Math.exp(-eO / (KB * T));
  return 1.5 * (1 - x) * ((1 - x * x) * kT + x * x * kO);
}
