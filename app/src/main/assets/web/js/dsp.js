// Rozpoznávání tónů a akordů. Čisté výpočty nad vzorky, bez Web Audio.
import { kmitocet, zKmitoctu, trida } from './nauka.js';

export function rms(b, od = 0, po = b.length) {
  let s = 0;
  for (let i = od; i < po; i++) s += b[i] * b[i];
  return Math.sqrt(s / (po - od));
}

/** Výška jednoho tónu metodou MPM (normovaná rozdílová funkce). */
export function vyska(b, sr, fmin = 120, fmax = 1400) {
  const n = b.length, maxL = Math.min(n >> 1, Math.ceil(sr / fmin)), minL = Math.max(2, Math.floor(sr / fmax));
  const w = n - maxL;
  let e0 = 0, eL = 0;
  for (let i = 0; i < w; i++) e0 += b[i] * b[i];
  if (e0 / w < 1e-8) return null;
  eL = e0;
  const d = new Float32Array(maxL + 1);
  for (let L = 1; L <= maxL; L++) {
    eL += b[w + L - 1] * b[w + L - 1] - b[L - 1] * b[L - 1];
    if (L < minL - 1) { d[L] = 1; continue; }
    let r = 0;
    for (let i = 0; i < w; i++) r += b[i] * b[i + L];
    d[L] = 2 * r / (e0 + eL + 1e-12);
  }
  // Vrcholy až za prvním průchodem nulou, aby se nevzalo nulté maximum.
  let L = minL;
  while (L < maxL && d[L] > 0) L++;
  const vrcholy = [];
  let nej = 0;
  while (L < maxL) {
    while (L < maxL && d[L] <= 0) L++;
    let v = L;
    while (L < maxL && d[L] > 0) { if (d[L] > d[v]) v = L; L++; }
    if (v > 1 && v < maxL && d[v] > 0) { vrcholy.push(v); nej = Math.max(nej, d[v]); }
  }
  if (nej < 0.5) return null;
  const v = vrcholy.find(x => d[x] >= nej * 0.9);
  const a = d[v - 1], c = d[v], z = d[v + 1], p = (a - z) / (2 * (a - 2 * c + z) || 1);
  const f = sr / (v + p);
  return { f, midi: zKmitoctu(f), jistota: c };
}

// ── Spektrum ─────────────────────────────────────────────
const okna = new Map();
function okno(n) {
  if (!okna.has(n)) okna.set(n, Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)));
  return okna.get(n);
}
export function spektrum(b, sr) {
  const n = b.length, re = new Float32Array(n), im = new Float32Array(n), w = okno(n);
  for (let i = 0, j = 0; i < n; i++) {
    re[j] = b[i] * w[i];
    let m = n >> 1;
    while (m >= 1 && j & m) { j ^= m; m >>= 1; }
    j |= m;
  }
  for (let s = 2; s <= n; s <<= 1) {
    const h = s >> 1, uhel = -2 * Math.PI / s;
    for (let k = 0; k < h; k++) {
      const c = Math.cos(uhel * k), q = Math.sin(uhel * k);
      for (let i = k; i < n; i += s) {
        const x = re[i + h] * c - im[i + h] * q, y = re[i + h] * q + im[i + h] * c;
        re[i + h] = re[i] - x; im[i + h] = im[i] - y; re[i] += x; im[i] += y;
      }
    }
  }
  const mag = new Float32Array(n >> 1);
  for (let i = 0; i < mag.length; i++) mag[i] = Math.hypot(re[i], im[i]);
  return { mag, sr, n };
}

/** Spektrální vrcholy mezi fmin a fmax: [{f, m, a}], a = amplituda vůči nejsilnějšímu. */
export function vrcholy(sp, fmin = 110, fmax = 2200) {
  const { mag, sr, n } = sp, k = n / sr, out = [];
  let max = 0;
  const od = Math.max(2, Math.floor(fmin * k)), po = Math.min(mag.length - 2, Math.ceil(fmax * k));
  for (let i = od; i < po; i++) if (mag[i] > max) max = mag[i];
  if (!max) return out;
  for (let i = od; i < po; i++) {
    if (mag[i] < max * 0.012 || mag[i] <= mag[i - 1] || mag[i] < mag[i + 1]) continue;
    const a = Math.log(mag[i - 1] + 1e-9), c = Math.log(mag[i] + 1e-9), z = Math.log(mag[i + 1] + 1e-9);
    const f = (i + (a - z) / (2 * (a - 2 * c + z) || 1)) / k;
    out.push({ f, m: zKmitoctu(f), a: mag[i] / max });
  }
  return out;
}

/** Zní v daném spektru tón m? Vrací 0 až 1 podle základního tónu a prvních alikvót. */
export function zni(vrch, m) {
  let s = 0;
  const vahy = [0.6, 0.25, 0.15];
  for (let h = 1; h <= 3; h++) {
    const cil = m + 12 * Math.log2(h);
    let a = 0;
    for (const v of vrch) if (Math.abs(v.m - cil) < 0.45) a = Math.max(a, v.a);
    s += vahy[h - 1] * Math.min(1, a / 0.12);
  }
  return s;
}

/** Chroma: síla 12 tónových tříd po odečtení alikvót silnějších hlubších tónů. */
export function chroma(vrch) {
  const c = new Float32Array(12);
  const v = vrch.map(x => ({ ...x, e: Math.sqrt(x.a) })).sort((a, b) => a.f - b.f);
  for (let i = 0; i < v.length; i++) {
    let odecet = 0;
    for (let j = 0; j < i; j++) {
      const p = v[i].f / v[j].f, h = Math.round(p);
      if (h >= 3 && h <= 6 && h !== 4 && Math.abs(12 * Math.log2(p / h)) < 0.35) odecet = Math.max(odecet, v[j].e * (h === 3 ? 0.55 : 0.4));
    }
    const e = Math.max(0, v[i].e - odecet) * (v[i].f > 1100 ? 0.5 : 1);
    const blizko = Math.round(v[i].m);
    if (Math.abs(v[i].m - blizko) < 0.42) c[trida(blizko)] += e;
  }
  let s = 0;
  for (const x of c) s += x * x;
  s = Math.sqrt(s) || 1;
  return c.map(x => x / s);
}

/** Shoda chroma s množinou tónových tříd: podíl energie v akordu a přítomnost každého tónu. */
export function shoda(chr, tridy) {
  let uvnitr = 0, vse = 0, min = 1;
  for (let i = 0; i < 12; i++) { vse += chr[i]; if (tridy.includes(i)) uvnitr += chr[i]; }
  for (const t of tridy) min = Math.min(min, chr[t]);
  return (uvnitr / (vse || 1)) * (0.55 + 0.45 * Math.min(1, min / 0.22));
}

/**
 * Zahrál se očekávaný akord? Porovná se s ostatními akordy, se kterými se dá splést,
 * proto stačí být nejlepší nebo těsně za nejlepším a mít dost energie uvnitř akordu.
 */
export function jeAkord(sp, tridy, ostatni = []) {
  const chr = chroma(vrcholy(sp)), s = shoda(chr, tridy);
  // Při pomalém brnknutí zní nejdřív jen část strun: dokud některý tón chybí, akord to není.
  const uplny = tridy.every(t => chr[t] > 0.1);
  let nej = 0;
  for (const o of ostatni) {
    const stejne = o.length === tridy.length && o.every(x => tridy.includes(x));
    if (!stejne) nej = Math.max(nej, shoda(chr, o));
  }
  return { ano: uplny && s >= 0.56 && s >= nej - 0.04, shoda: s, nej };
}
export { kmitocet };
