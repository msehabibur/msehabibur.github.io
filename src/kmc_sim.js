// Kinetic Monte Carlo engines for the KMC chapter and its movie.
// Every engine is rejection-free (BKL / Gillespie): pick an event with probability k_i / K,
// then advance the clock by -ln(u) / K. The ZGB model is the one exception: it follows the
// original trial-based rules and counts time in Monte Carlo steps per site.

export const KB = 8.617333e-5;                       // Boltzmann constant, eV/K
export const NU = 1e13;                              // attempt frequency used throughout, 1/s
export const rate = (ea, T, nu = NU) => nu * Math.exp(-ea / (KB * T));

// Small seeded random number generator (mulberry32), so runs can be repeated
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
export const waitTime = (R, K) => -Math.log(1 - R()) / K;   // 1 - u lies in (0, 1]

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/* ─── Diffusion: particles hop to empty neighbour sites on a square lattice ─── */
export function makeDiffusion({ L = 40, n = 30, seed = 3 } = {}) {
  const R = rng(seed), occ = new Int32Array(L * L).fill(-1);
  const x = new Int32Array(n), y = new Int32Array(n), ux = new Float64Array(n), uy = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s;
    do { s = Math.floor(R() * L * L); } while (occ[s] >= 0);
    occ[s] = i; x[i] = s % L; y[i] = Math.floor(s / L);
  }
  return { L, n, occ, x, y, ux, uy, t: 0, hops: 0, R };
}
// k: hop rate to one neighbour (1/s). Runs nSteps events, returns nothing (state is updated).
export function stepDiffusion(s, k, nSteps) {
  const { L, n, occ, x, y, ux, uy, R } = s;
  const moves = new Int32Array(4 * n);
  for (let m = 0; m < nSteps; m++) {
    let c = 0;
    for (let i = 0; i < n; i++) {
      for (let d = 0; d < 4; d++) {
        const nx = (x[i] + DIRS[d][0] + L) % L, ny = (y[i] + DIRS[d][1] + L) % L;
        if (occ[ny * L + nx] < 0) moves[c++] = i * 4 + d;
      }
    }
    if (!c) return;
    s.t += waitTime(R, k * c);
    const mv = moves[Math.floor(R() * c)], i = mv >> 2, d = mv & 3;
    occ[y[i] * L + x[i]] = -1;
    x[i] = (x[i] + DIRS[d][0] + L) % L; y[i] = (y[i] + DIRS[d][1] + L) % L;
    occ[y[i] * L + x[i]] = i;
    ux[i] += DIRS[d][0]; uy[i] += DIRS[d][1];
    s.hops++;
    if (s.onHop) s.onHop(i);
  }
}
export const msd = s => { let a = 0; for (let i = 0; i < s.n; i++) a += s.ux[i] ** 2 + s.uy[i] ** 2; return a / s.n; };

/* ─── Lattice gas: adsorption on empty sites, desorption slowed by occupied neighbours ─── */
// classes: 0 = empty, 1 + m = occupied with m occupied neighbours
export function makeLatticeGas({ L = 32, seed = 5 } = {}) {
  const N = L * L, occ = new Uint8Array(N), cls = new Int8Array(N), pos = new Int32Array(N);
  const lists = Array.from({ length: 6 }, () => new Int32Array(N)), cnt = new Int32Array(6);
  for (let i = 0; i < N; i++) { cls[i] = 0; pos[i] = cnt[0]; lists[0][cnt[0]++] = i; }
  return { L, N, occ, cls, pos, lists, cnt, t: 0, events: 0, R: rng(seed) };
}
function nbrs(L, i) {
  const x = i % L, y = (i - x) / L;
  return [y * L + (x + 1) % L, y * L + (x + L - 1) % L, ((y + 1) % L) * L + x, ((y + L - 1) % L) * L + x];
}
function setClass(s, i, c) {
  const o = s.cls[i];
  if (o === c) return;
  const lo = s.lists[o], last = lo[--s.cnt[o]];
  lo[s.pos[i]] = last; s.pos[last] = s.pos[i];
  s.cls[i] = c; s.pos[i] = s.cnt[c]; s.lists[c][s.cnt[c]++] = i;
}
const classOf = (s, i) => {
  if (!s.occ[i]) return 0;
  let m = 0; for (const j of nbrs(s.L, i)) m += s.occ[j];
  return 1 + m;
};
// ka: adsorption rate per empty site; kd: desorption rate of a lone adsorbate; eps: attraction per neighbour (eV)
export function stepLatticeGas(s, ka, kd, eps, T, nSteps) {
  const rc = [ka, ...[0, 1, 2, 3, 4].map(m => kd * Math.exp(-m * eps / (KB * T)))];
  for (let n = 0; n < nSteps; n++) {
    let K = 0; for (let c = 0; c < 6; c++) K += s.cnt[c] * rc[c];
    if (K <= 0) return;
    s.t += waitTime(s.R, K);
    let r = s.R() * K, c = 0;
    while (c < 5 && r >= s.cnt[c] * rc[c]) { r -= s.cnt[c] * rc[c]; c++; }
    if (!s.cnt[c]) continue;
    const i = s.lists[c][Math.floor(s.R() * s.cnt[c])];
    s.occ[i] = s.occ[i] ? 0 : 1;
    setClass(s, i, classOf(s, i));
    for (const j of nbrs(s.L, i)) setClass(s, j, classOf(s, j));
    s.events++;
  }
}
export const coverage = s => (s.N - s.cnt[0]) / s.N;

/* ─── Temperature-programmed desorption, first order, rate nu exp(-E/kT), T = T0 + beta t ─── */
export function tpdGrid(E, beta, nu = NU, T0 = 100, T1 = 1200, dT = 0.25) {
  const n = Math.round((T1 - T0) / dT) + 1, Ts = new Float64Array(n), I = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    Ts[i] = T0 + i * dT;
    if (i) I[i] = I[i - 1] + 0.5 * dT * (rate(E, Ts[i - 1], nu) + rate(E, Ts[i], nu)) / beta;
  }
  return { Ts, I };
}
// KMC with a rising temperature: with n molecules left, the next event comes when
// n × [I(T_new) − I(T_old)] = −ln u, where I(T) = ∫ k(T′)/β dT′.
export function tpdRun(grid, N0, seed = 7) {
  const R = rng(seed), { Ts, I } = grid, out = new Float64Array(N0);
  let J = 0, j = 0;
  for (let n = N0; n > 0; n--) {
    J += -Math.log(1 - R()) / n;
    while (j < I.length - 1 && I[j + 1] < J) j++;
    if (j >= I.length - 1) { out[N0 - n] = Ts[Ts.length - 1]; continue; }
    const f = (J - I[j]) / Math.max(1e-300, I[j + 1] - I[j]);
    out[N0 - n] = Ts[j] + Math.min(1, Math.max(0, f)) * (Ts[j + 1] - Ts[j]);
  }
  return out;
}
// Peak temperature from the first-order condition E/(k Tp²) = (nu/beta) exp(−E/(k Tp))
export function tpdPeak(E, beta, nu = NU) {
  let a = 50, b = 3000;
  const f = T => E / (KB * T * T) - (nu / beta) * Math.exp(-E / (KB * T));
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
  return (a + b) / 2;
}

/* ─── Ziff–Gulari–Barshad model of CO oxidation ─── */
// 0 empty, 1 CO, 2 O. Each trial: with probability y a CO tries one site, otherwise O2 tries a pair.
export function makeZGB({ L = 48, seed = 11 } = {}) {
  return { L, N: L * L, st: new Uint8Array(L * L), trials: 0, co2: 0, R: rng(seed), nCO: 0, nO: 0 };
}
function zgbReact(s, i, partner) {    // i holds a fresh species; look for a partner among its neighbours
  const cand = nbrs(s.L, i).filter(j => s.st[j] === partner);
  if (!cand.length) return;
  const j = cand[Math.floor(s.R() * cand.length)];
  if (s.st[i] === 1) s.nCO--; else s.nO--;
  if (s.st[j] === 1) s.nCO--; else s.nO--;
  s.st[i] = 0; s.st[j] = 0; s.co2++;
}
export function stepZGB(s, y, nTrials) {
  const { N, st, R } = s;
  for (let n = 0; n < nTrials; n++) {
    s.trials++;
    const i = Math.floor(R() * N);
    if (R() < y) {
      if (st[i]) continue;
      st[i] = 1; s.nCO++;
      zgbReact(s, i, 2);
    } else {
      const j = nbrs(s.L, i)[Math.floor(R() * 4)];
      if (st[i] || st[j]) continue;
      st[i] = 2; st[j] = 2; s.nO += 2;
      zgbReact(s, i, 1);
      if (st[j] === 2) zgbReact(s, j, 1);
    }
  }
}

/* ─── Submonolayer growth: deposition F, monomer hopping D, a pair is already stable (i = 1) ─── */
export function makeGrowth({ L = 80, seed = 13 } = {}) {
  const N = L * L;
  return { L, N, occ: new Uint8Array(N), mono: new Int32Array(N), mpos: new Int32Array(N).fill(-1), n1: 0, dep: 0, hops: 0, t: 0, R: rng(seed) };
}
function addMono(s, i) { s.mpos[i] = s.n1; s.mono[s.n1++] = i; }
function delMono(s, i) {
  const p = s.mpos[i]; if (p < 0) return;
  const last = s.mono[--s.n1]; s.mono[p] = last; s.mpos[last] = p; s.mpos[i] = -1;
}
function settle(s, i) {       // atom just arrived at i: it and any lone neighbours become part of an island
  let touch = false;
  for (const j of nbrs(s.L, i)) if (s.occ[j]) { touch = true; delMono(s, j); }
  if (!touch) addMono(s, i);
}
// R = D/F; one unit of time deposits one atom per site, so coverage = dep / N
export function stepGrowth(s, ratio, nEvents, thetaMax = 0.1) {
  const { N, R } = s;
  for (let e = 0; e < nEvents; e++) {
    if (s.dep >= thetaMax * N) return true;
    const K = N + 4 * ratio * s.n1;
    s.t += waitTime(R, K);
    if (R() * K < N) {
      let i; do { i = Math.floor(R() * N); } while (s.occ[i]);
      s.occ[i] = 1; s.dep++;
      settle(s, i);
    } else {
      const i = s.mono[Math.floor(R() * s.n1)], j = nbrs(s.L, i)[Math.floor(R() * 4)];
      delMono(s, i); s.occ[i] = 0; s.occ[j] = 1; s.hops++;
      settle(s, j);
    }
  }
  return s.dep >= thetaMax * N;
}
export function islands(s) {     // clusters of two or more atoms
  const seen = new Uint8Array(s.N); let count = 0;
  for (let i = 0; i < s.N; i++) {
    if (!s.occ[i] || seen[i]) continue;
    let size = 0; const stack = [i]; seen[i] = 1;
    while (stack.length) { const a = stack.pop(); size++; for (const b of nbrs(s.L, a)) if (s.occ[b] && !seen[b]) { seen[b] = 1; stack.push(b); } }
    if (size > 1) count++;
  }
  return count;
}
