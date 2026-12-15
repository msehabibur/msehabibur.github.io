// Optical data, the solar spectrum and the device models used by the Silicon Solar Cells chapter and its movie.
// Optical constants of silicon at 300 K, every 10 nm from 300 to 1200 nm: absorption coefficient (1/cm) and
// refractive index n, from Green & Keevers 1995 as tabulated by PVEducation.
export const SI_WL = Array.from({ length: 91 }, (_, i) => 300 + 10 * i);
export const SI_ALPHA = [1.73e+06, 1.44e+06, 1.28e+06, 1.17e+06, 1.09e+06, 1.04e+06, 1.02e+06, 6.97e+05, 2.93e+05, 1.5e+05, 9.52e+04, 6.74e+04, 5e+04, 3.92e+04, 3.11e+04, 2.55e+04, 2.1e+04, 1.72e+04, 1.48e+04, 1.27e+04, 1.11e+04, 9.7e+03, 8.8e+03, 7.85e+03, 7.05e+03, 6.39e+03, 5.78e+03, 5.32e+03, 4.88e+03, 4.49e+03, 4.14e+03, 3.81e+03, 3.52e+03, 3.27e+03, 3.04e+03, 2.81e+03, 2.58e+03, 2.38e+03, 2.21e+03, 2.05e+03, 1.9e+03, 1.77e+03, 1.66e+03, 1.54e+03, 1.42e+03, 1.3e+03, 1.19e+03, 1.1e+03, 1.01e+03, 928, 850, 775, 707, 647, 591, 535, 480, 432, 383, 343, 306, 272, 240, 210, 183, 157, 134, 114, 95.9, 79.2, 64, 51.1, 39.9, 30.2, 22.6, 16.3, 11.1, 8, 6.2, 4.7, 3.5, 2.7, 2, 1.5, 1, 0.68, 0.42, 0.22, 0.065, 0.036, 0.022];
export const SI_N = [5.055, 5.074, 5.102, 5.179, 5.293, 5.483, 6.014, 6.863, 6.548, 5.976, 5.587, 5.305, 5.091, 4.925, 4.793, 4.676, 4.577, 4.491, 4.416, 4.348, 4.293, 4.239, 4.192, 4.150, 4.110, 4.077, 4.044, 4.015, 3.986, 3.962, 3.939, 3.916, 3.895, 3.879, 3.861, 3.844, 3.830, 3.815, 3.800, 3.787, 3.774, 3.762, 3.751, 3.741, 3.732, 3.723, 3.714, 3.705, 3.696, 3.688, 3.681, 3.674, 3.668, 3.662, 3.656, 3.650, 3.644, 3.638, 3.632, 3.626, 3.620, 3.614, 3.608, 3.602, 3.597, 3.592, 3.587, 3.582, 3.578, 3.574, 3.570, 3.566, 3.563, 3.560, 3.557, 3.554, 3.551, 3.548, 3.546, 3.544, 3.541, 3.539, 3.537, 3.534, 3.532, 3.530, 3.528, 3.526, 3.524, 3.522, 3.520];
// AM1.5G photon current density, mA/cm² per nm, averaged over each 10 nm step (ASTM G173-03 global tilt).
export const AM15_J = [0.0001, 0.0016, 0.0053, 0.0109, 0.0124, 0.0146, 0.0156, 0.0200, 0.0203, 0.0212, 0.0321, 0.0385, 0.0414, 0.0391, 0.0478, 0.0544, 0.0580, 0.0589, 0.0619, 0.0597, 0.0622, 0.0641, 0.0625, 0.0655, 0.0668, 0.0684, 0.0683, 0.0686, 0.0704, 0.0688, 0.0710, 0.0724, 0.0722, 0.0716, 0.0747, 0.0735, 0.0721, 0.0764, 0.0765, 0.0672, 0.0729, 0.0748, 0.0638, 0.0658, 0.0728, 0.0749, 0.0481, 0.0672, 0.0734, 0.0711, 0.0699, 0.0676, 0.0580, 0.0623, 0.0678, 0.0659, 0.0682, 0.0660, 0.0665, 0.0649, 0.0512, 0.0496, 0.0521, 0.0348, 0.0231, 0.0257, 0.0321, 0.0478, 0.0515, 0.0593, 0.0593, 0.0585, 0.0576, 0.0572, 0.0564, 0.0554, 0.0541, 0.0528, 0.0519, 0.0495, 0.0443, 0.0347, 0.0131, 0.0118, 0.0193, 0.0175, 0.0323, 0.0397, 0.0409, 0.0424, 0.0413];
// Above a band gap Eg = 0.5, 0.52, … 3.0 eV: AM1.5G photon current (mA/cm²) and absorbed power (W/m²). Total power 1000.4 W/m².
export const SQ_JSC = [66.73, 66.17, 65.35, 64.27, 63.20, 62.19, 61.48, 61.09, 61.08, 61.08, 60.68, 59.55, 58.31, 57.02, 55.72, 54.43, 53.22, 52.47, 52.14, 52.06, 52.06, 52.05, 51.43, 50.42, 49.34, 48.18, 47.09, 46.11, 45.17, 44.56, 44.23, 43.81, 42.89, 41.91, 40.93, 39.97, 39.00, 38.00, 37.11, 36.30, 35.80, 35.43, 35.02, 34.30, 33.65, 32.84, 32.04, 31.24, 30.45, 29.63, 28.94, 28.29, 27.62, 26.85, 26.14, 25.40, 24.80, 24.40, 23.65, 23.06, 22.44, 21.86, 21.32, 20.73, 20.14, 19.60, 19.09, 18.48, 17.95, 17.42, 16.93, 16.41, 15.97, 15.45, 15.02, 14.52, 14.09, 13.65, 13.22, 12.87, 12.45, 12.04, 11.68, 11.34, 10.92, 10.58, 10.24, 9.90, 9.55, 9.22, 8.95, 8.62, 8.28, 8.03, 7.70, 7.47, 7.21, 6.96, 6.70, 6.39, 6.14, 5.95, 5.71, 5.48, 5.23, 4.99, 4.80, 4.57, 4.39, 4.16, 3.99, 3.76, 3.59, 3.42, 3.21, 3.06, 2.92, 2.78, 2.65, 2.54, 2.43, 2.30, 2.17, 2.05, 1.97, 1.85];
export const SQ_PABS = [992.4, 989.6, 985.2, 979.2, 973.1, 967.2, 962.8, 960.4, 960.3, 960.3, 957.5, 949.5, 940.5, 930.8, 920.8, 910.6, 900.7, 894.5, 891.8, 891.1, 891.1, 891.0, 885.2, 875.6, 865.1, 853.6, 842.6, 832.6, 822.6, 816.1, 812.5, 807.8, 797.5, 786.1, 774.7, 763.3, 751.5, 739.2, 728.1, 717.8, 711.3, 706.5, 701.0, 691.4, 682.4, 671.1, 659.9, 648.4, 636.9, 624.9, 614.6, 604.8, 594.5, 582.6, 571.3, 559.7, 550.0, 543.4, 531.0, 521.2, 510.7, 500.9, 491.5, 481.0, 470.7, 460.9, 451.8, 440.6, 430.7, 420.9, 411.5, 401.7, 393.1, 383.0, 374.6, 364.5, 355.9, 347.0, 338.2, 330.8, 322.2, 313.4, 305.8, 298.4, 289.4, 281.9, 274.4, 266.7, 259.0, 251.3, 245.3, 237.5, 229.7, 223.7, 216.0, 210.4, 204.3, 198.0, 191.7, 184.1, 177.8, 173.1, 167.0, 161.1, 154.7, 148.3, 143.6, 137.4, 132.7, 126.5, 121.8, 115.5, 111.0, 106.3, 100.6, 96.3, 92.3, 88.4, 84.7, 81.5, 78.2, 74.6, 70.9, 67.3, 64.8, 61.2];

/* ─── Physical constants and silicon parameters (300 K unless noted) ─── */
export const Q = 1.602177e-19;          // C
export const KB_EV = 8.617333e-5;       // eV/K
export const VT = KB_EV * 300;          // thermal voltage at 300 K, V
export const VT25 = KB_EV * 298.15;     // at 25 °C, the standard test temperature
export const EPS0 = 8.854188e-14;       // F/cm
export const EPS_SI = 11.7;             // Ioffe
export const NI = 9.65e9;               // cm⁻³, Altermatt et al. 2003
export const NC = 3.2e19, NV = 1.8e19;  // cm⁻³, Ioffe
export const EG = 1.12;                 // eV, Ioffe
export const B_RAD = 1.1e-14;           // cm³/s, Ioffe
export const C_N = 1.1e-30, C_P = 3e-31;// cm⁶/s, Ioffe
export const VTH_N = 2.3e7, VTH_P = 1.65e7;   // cm/s, Ioffe
export const D_N = 36;                  // cm²/s, electrons, Ioffe (upper value)
export const HC = 1239.84;              // eV nm

export const alphaAt = wl => {          // absorption coefficient at a wavelength, log-interpolated in the table
  if (wl <= SI_WL[0]) return SI_ALPHA[0];
  if (wl >= SI_WL[SI_WL.length - 1]) return SI_ALPHA[SI_ALPHA.length - 1];
  const i = Math.floor((wl - 300) / 10), f = (wl - SI_WL[i]) / 10;
  return Math.exp(Math.log(SI_ALPHA[i]) * (1 - f) + Math.log(SI_ALPHA[i + 1]) * f);
};

// All photons of AM1.5G sunlight from 300 to 1100 nm, as a current (mA/cm²)
export const J_ALL = SI_WL.reduce((s, x, i) => s + (x <= 1100 ? AM15_J[i] * 10 : 0), 0);

// Photon current (mA/cm²) absorbed in a wafer of thickness w (cm) between 300 and 1100 nm, no front reflection.
// mode: "single" one pass, "double" a perfect rear mirror, "lambert" the randomising limit of Tiedje et al.
export function jAbs(w, mode) {
  let s = 0;
  for (let i = 0; i < SI_WL.length && SI_WL[i] <= 1100; i++) {
    const a = SI_ALPHA[i], n = SI_N[i];
    const A = mode === "single" ? 1 - Math.exp(-a * w)
      : mode === "double" ? 1 - Math.exp(-2 * a * w)
      : a / (a + 1 / (4 * n * n * w));
    s += AM15_J[i] * 10 * A;
  }
  return s;
}

// Complex numbers as [re, im]
export const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
export const cabs2 = a => a[0] * a[0] + a[1] * a[1];

// Normal-incidence reflectance of silicon from air, bare (d = 0) or under one layer of index n1 and thickness d (nm)
export function reflect(wl, n1, d) {
  const i = Math.min(SI_WL.length - 1, Math.max(0, Math.round((wl - 300) / 10)));
  const k = (SI_ALPHA[i] * wl * 1e-7) / (4 * Math.PI);
  const n2 = [SI_N[i], -k];
  if (!d) return cabs2(cdiv([1 - n2[0], -n2[1]], [1 + n2[0], n2[1]]));
  const r01 = [(1 - n1) / (1 + n1), 0];
  const r12 = cdiv([n1 - n2[0], -n2[1]], [n1 + n2[0], n2[1]]);
  const ph = (4 * Math.PI * n1 * d) / wl;
  const e = [Math.cos(ph), -Math.sin(ph)];
  const r12e = cmul(r12, e);
  return cabs2(cdiv(cadd(r01, r12e), cadd([1, 0], cmul(r01, r12e))));
}
// Reflection weighted by the photon current of sunlight, 400–1100 nm
export function weightedR(n1, d) {
  let s = 0, w = 0;
  for (let i = 0; i < SI_WL.length; i++) {
    if (SI_WL[i] < 400 || SI_WL[i] > 1100) continue;
    s += AM15_J[i] * reflect(SI_WL[i], n1, d); w += AM15_J[i];
  }
  return s / w;
}

// Lifetimes (s) in a p-type wafer of acceptor density na at excess density dn (cm⁻³)
export const tauRad = (na, dn) => 1 / (B_RAD * (na + dn));
export const tauAug = (na, dn) => 1 / ((C_N * dn + C_P * (na + dn)) * (na + dn));
// Shockley–Read–Hall with a level at et (eV above the valence band edge)
export function tauSRH(na, dn, tn0, tp0, et = EG / 2) {
  const n0 = (NI * NI) / na, p0 = na;
  const n1 = NC * Math.exp(-(EG - et) / VT), p1 = NV * Math.exp(-et / VT);
  return (tp0 * (n0 + n1 + dn) + tn0 * (p0 + p1 + dn)) / (n0 + p0 + dn);
}
// Surface lifetime of a wafer of thickness w (cm) with the same S (cm/s) on both faces (Sproul 1994)
export const tauSurf = (w, s, d = D_N) => w / (2 * Math.max(s, 1e-9)) + (w * w) / (d * Math.PI * Math.PI);

// Steady state under one sun: G = Jsc / (q w), Δn = G τeff(Δn). Bisection on log Δn.
export function steady(na, w, tauOf, jsc = 0.040) {
  const g = jsc / (Q * w);
  let lo = 6, hi = 19;
  for (let k = 0; k < 80; k++) {
    const m = (lo + hi) / 2, dn = 10 ** m;
    if (dn / tauOf(dn) > g) hi = m; else lo = m;
  }
  const dn = 10 ** ((lo + hi) / 2), tau = tauOf(dn);
  return { dn, tau, g, ivoc: VT * Math.log((dn * (na + dn)) / (NI * NI) + 1) };
}

// Solar cell J–V (single diode). jsc, j0 in A/cm², rs and rsh in Ω cm². Returns J (A/cm²) at voltage v.
export function diodeJ(v, jsc, j0, n, rs, rsh, j02 = 0) {   // j02: second diode, ideality 2
  const f = j => jsc - j0 * Math.expm1((v + j * rs) / (n * VT25)) - j02 * Math.expm1((v + j * rs) / (2 * VT25)) - (v + j * rs) / rsh - j;
  let lo = -2 * jsc - 1, hi = jsc + 0.01;
  for (let k = 0; k < 70; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export function cellCurve(jsc, j0, n, rs, rsh, j02 = 0) {
  let voc = n * VT25 * Math.log(jsc / j0 + 1);
  // Voc where J = 0
  let lo = 0, hi = voc + 0.05;
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (diodeJ(m, jsc, j0, n, rs, rsh, j02) > 0) lo = m; else hi = m; }
  voc = (lo + hi) / 2;
  const pts = [];
  let best = { p: 0, v: 0, j: 0 };
  for (let k = 0; k <= 160; k++) {
    const v = (voc * k) / 160, j = diodeJ(v, jsc, j0, n, rs, rsh, j02);
    pts.push([v, j]);
    if (v * j > best.p) best = { p: v * j, v, j };
  }
  // refine the maximum power point
  let a = Math.max(0, best.v - voc / 160), b = Math.min(voc, best.v + voc / 160);
  for (let k = 0; k < 50; k++) {
    const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3;
    if (m1 * diodeJ(m1, jsc, j0, n, rs, rsh, j02) < m2 * diodeJ(m2, jsc, j0, n, rs, rsh, j02)) a = m1; else b = m2;
  }
  const vmp = (a + b) / 2, jmp = diodeJ(vmp, jsc, j0, n, rs, rsh, j02);
  return { pts, voc, vmp, jmp, jsc0: pts[0][1], pmax: vmp * jmp, ff: (vmp * jmp) / (voc * pts[0][1]) };
}

// Detailed balance (Shockley–Queisser) at 25 °C for a gap eg (eV), with the AM1.5G tables above
export const SQ_C = 1.583e8;   // 2π q⁴ / (h³ c²), A m⁻² eV⁻³
export function j0Rad(eg) {     // A/m²
  const kt = VT25; let s = 0; const de = 0.002;
  for (let e = eg; e < eg + 40 * kt; e += de) s += (e * e) / Math.expm1(e / kt) * de;
  return SQ_C * s;
}
export function sqAt(eg) {
  const x = (eg - 0.5) / 0.02, i = Math.min(124, Math.max(0, Math.floor(x))), f = x - i;
  const jsc = (SQ_JSC[i] * (1 - f) + SQ_JSC[i + 1] * f) * 10;        // A/m²
  const pabs = SQ_PABS[i] * (1 - f) + SQ_PABS[i + 1] * f;           // W/m²
  const j0 = j0Rad(eg), kt = VT25;
  const voc = kt * Math.log(jsc / j0 + 1);
  let a = 0, b = voc;
  const pw = v => v * (jsc - j0 * Math.expm1(v / kt));
  for (let k = 0; k < 60; k++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (pw(m1) < pw(m2)) a = m1; else b = m2; }
  const vmp = (a + b) / 2, pmax = pw(vmp);
  return { jsc, pabs, voc, vmp, pmax, eta: pmax / 1000.37, ff: pmax / (voc * jsc) };
}

// p–n junction in the depletion approximation; na, nd in cm⁻³, v the forward bias (V)
export function junction(na, nd, v = 0) {
  const vbi = VT * Math.log((na * nd) / (NI * NI));
  const w = Math.sqrt((2 * EPS_SI * EPS0 * Math.max(vbi - v, 1e-3) * (na + nd)) / (Q * na * nd));
  const xn = (w * na) / (na + nd), xp = (w * nd) / (na + nd);
  return { vbi, w, xn, xp, emax: (Q * nd * xn) / (EPS_SI * EPS0) };
}
