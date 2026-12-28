// Přepis zvuku do not: z nahrávky najde melodii, doby, takty a akordy. Čisté výpočty bez DOM, zvuk neopouští zařízení.
import { akordTridy, trida } from './nauka.js';
export const SR = 22050;
const N = 4096, HOP = 256, FPS = SR / HOP, B = 3, OD = 45, PO = 90, NB = (PO - OD) * B + 1, ALIKVOT = 8, KN = 1024, KP = 224;
const mez = (x, a, b) => Math.max(a, Math.min(b, x));
const median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

/** Rychlá Fourierova transformace dvou reálných rámců najednou: jeden jde do reálné, druhý do imaginární části. */
function fft(n) {
  const c = new Float64Array(n / 2), s = new Float64Array(n / 2), r = new Uint32Array(n), b = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = -Math.sin(2 * Math.PI * i / n); }
  for (let i = 0; i < n; i++) { let j = 0; for (let k = 0; k < b; k++) j |= (i >> k & 1) << (b - 1 - k); r[i] = j; }
  const R = new Float64Array(n), I = new Float64Array(n);
  return (x, y, A, C) => {
    for (let i = 0; i < n; i++) { R[r[i]] = x[i]; I[r[i]] = y[i]; }
    for (let h = 1; h < n; h <<= 1) {
      const kr = n / (2 * h);
      for (let i = 0; i < n; i += 2 * h) for (let j = 0, k = 0; j < h; j++, k += kr) { const p = i + j, q = p + h, a = R[q] * c[k] - I[q] * s[k], d = R[q] * s[k] + I[q] * c[k]; R[q] = R[p] - a; I[q] = I[p] - d; R[p] += a; I[p] += d; }
    }
    for (let i = 0; i < A.length; i++) { const j = (n - i) % n, a = (R[i] + R[j]) / 2, b2 = (I[i] - I[j]) / 2, d = (I[i] + I[j]) / 2, e = (R[j] - R[i]) / 2; A[i] = Math.hypot(a, b2); C[i] = Math.hypot(d, e); }
  };
}
const hann = n => Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / n));

/** Rozbor po rámcích: síla každé výšky (salience), barva souzvuku (chroma) a nárazy (začátky tónů). */
async function rozbor(x, hlas) {
  const T = Math.max(2, Math.floor(x.length / HOP)), S = new Float32Array(T * NB), Ch = new Float32Array(T * 12), Bas = new Float32Array(T * 12), naraz = new Float32Array(T), sila = new Float32Array(T), Kr = new Float32Array(T * KP);
  const F = fft(N), w = hann(N), a = new Float64Array(N), b = new Float64Array(N), M1 = new Float64Array(N / 2), M2 = new Float64Array(N / 2);
  const n = KN, f = fft(n), v = hann(n), c = new Float64Array(n), d = new Float64Array(n), K1 = new Float64Array(n / 2), K2 = new Float64Array(n / 2); let pred = new Float64Array(n / 2);
  const vaha = Array.from({ length: ALIKVOT }, (_, h) => 0.82 ** h), posun = Array.from({ length: ALIKVOT }, (_, h) => 12 * Math.log2(h + 1));
  const ram = (t, z, okno, kam) => { const o = t * HOP + (HOP >> 1) - (z >> 1); let e = 0; for (let i = 0; i < z; i++) { const q = x[o + i] || 0; kam[i] = q * okno[i]; e += q * q; } return Math.sqrt(e / z); };
  const od = Math.ceil(75 * N / SR), po = Math.floor(5200 * N / SR);
  const vyhodnot = (t, m) => {
    let max = 0, sum = 0; for (let i = od; i < po; i++) { sum += m[i]; if (m[i] > max) max = m[i]; } if (max < 1e-6) return;
    const prah = Math.max(max * 0.006, sum / (po - od) * 0.6), z = t * NB;
    for (let i = od; i < po; i++) {
      if (m[i] < prah || m[i] <= m[i - 1] || m[i] < m[i + 1]) continue;
      const A = Math.log(m[i - 1] + 1e-12), C = Math.log(m[i]), D = Math.log(m[i + 1] + 1e-12), fr = (i + (A - D) / (2 * (A - 2 * C + D) || 1)) * SR / N, mm = 69 + 12 * Math.log2(fr / 440), sl = Math.sqrt(m[i]);
      for (let h = 0; h < ALIKVOT; h++) {
        const q = (mm - posun[h] - OD) * B, r = Math.round(q); if (r < -1) break;
        for (let j = Math.max(0, r - 1); j <= Math.min(NB - 1, r + 1); j++) { const u = Math.cos((j - q) * Math.PI / 4); if (u > 0) S[z + j] += vaha[h] * sl * u * u; }
      }
      if (fr < 1400) { const k = Math.round(mm), u = 1 - Math.abs(mm - k) * 1.4; if (u > 0) { Ch[t * 12 + trida(k)] += sl * u * (fr > 700 ? 0.5 : 1); if (fr < 260) Bas[t * 12 + trida(k)] += sl * u; } }
    }
  };
  const narazy = (t, m) => { let s = 0; for (let i = 6; i < n / 2; i++) { const l = Math.log(1 + 60 * m[i]); const q = l - pred[i]; if (q > 0) s += q; pred[i] = l; } naraz[t] = t ? s : 0; for (let i = 0; i < KP; i++) Kr[t * KP + i] = m[i]; };
  let cas = Date.now();
  for (let t = 0; t < T; t += 2) {
    ram(t, N, w, a); ram(t + 1, N, w, b); F(a, b, M1, M2); vyhodnot(t, M1); if (t + 1 < T) vyhodnot(t + 1, M2);
    sila[t] = ram(t, n, v, c); const e = ram(t + 1, n, v, d); f(c, d, K1, K2); narazy(t, K1); if (t + 1 < T) { sila[t + 1] = e; narazy(t + 1, K2); }
    if (Date.now() - cas > 24) { if (hlas && await hlas(t / T) === false) return null; await new Promise(r => setTimeout(r)); cas = Date.now(); }
  }
  // Nárazy bez pomalého pozadí.
  const cisty = new Float32Array(T), W = Math.round(FPS * 0.35); let okraj = 0; for (let t = 0; t < T; t++) { okraj = 0; let k = 0; for (let j = Math.max(0, t - W); j < Math.min(T, t + W); j += 2) { okraj += naraz[j]; k++; } cisty[t] = Math.max(0, naraz[t] - okraj / k); }
  let e = 0; for (const q of cisty) e += q * q; e = Math.sqrt(e / T) || 1; for (let t = 0; t < T; t++) cisty[t] /= e;
  return { T, S, Ch, Bas, naraz: cisty, sila, Kr };
}

/** Nejpravděpodobnější cesta melodie: v každém rámci výška, nebo ticho (-1). */
function cesta({ T, S, sila }, stredni = null) {
  const E = new Float32Array(T); for (let t = 0; t < T; t++) for (let i = 0; i < NB; i++) E[t] = Math.max(E[t], S[t * NB + i]);
  const kl = [...E].sort((p, q) => p - q), stred = kl[Math.floor(T * 0.75)] || 1, hlasite = [...sila].sort((p, q) => p - q)[Math.floor(T * 0.85)] || 1;
  // Zpěv i nástroj hrají melodii nejčastěji mezi g a c3, hlubší tóny patří spíš doprovodu.
  const chut = Float32Array.from({ length: NB }, (_, i) => { const m = OD + i / B, d = stredni === null ? 0 : Math.abs(m - stredni); return (m < 55 ? -0.06 * (55 - m) : m > 79 ? -0.04 * (m - 79) : 0) - (d > 8 ? 0.06 * (d - 8) : 0); });
  const SK = 12 * B, kr = Float32Array.from({ length: SK + 1 }, (_, d) => d === 0 ? 0 : Math.min(0.5, 0.05 + d * 0.022)), Z = NB, zp = new Int16Array(T * (NB + 1));
  let D = new Float64Array(NB + 1), G = new Float64Array(NB + 1);
  for (let t = 0; t < T; t++) {
    const z = t * NB, lok = Math.max(E[t], stred * 0.25), tis = E[t] < stred * 0.22 || sila[t] < hlasite * 0.06; let bA = -1e9, bi = 0; for (let i = 0; i < NB; i++) if (D[i] > bA) { bA = D[i]; bi = i; }
    for (let i = 0; i < NB; i++) {
      let nej = D[Z] - 0.7, k = Z;
      for (let j = Math.max(0, i - SK); j <= Math.min(NB - 1, i + SK); j++) { const q = D[j] - kr[Math.abs(i - j)]; if (q > nej) { nej = q; k = j; } }
      if (bA - 0.9 > nej) { nej = bA - 0.9; k = bi; }
      G[i] = nej + S[z + i] / lok + chut[i] - (tis ? 1 : 0.42); zp[t * (NB + 1) + i] = k;
    }
    const a = bA - 0.5; if (a > D[Z]) { G[Z] = a; zp[t * (NB + 1) + Z] = bi; } else { G[Z] = D[Z]; zp[t * (NB + 1) + Z] = Z; }
    [D, G] = [G, D];
  }
  let s = 0; for (let i = 0; i <= NB; i++) if (D[i] > D[s]) s = i;
  const v = new Float32Array(T).fill(-1);
  for (let t = T - 1; t >= 0; t--) {
    if (s !== Z) { const z = t * NB, a = S[z + Math.max(0, s - 1)], b = S[z + s], c = S[z + Math.min(NB - 1, s + 1)]; v[t] = OD + (s + mez((a - c) / (2 * (a - 2 * b + c) || 1), -0.5, 0.5)) / B; }
    s = zp[t * (NB + 1) + s];
  }
  return v;
}

/** O kolik je nahrávka rozladěná proti 440 Hz (v půltónech). Zpěvák se smí během písně pomalu posouvat. */
function rozladeni(v) {
  const T = v.length, kc = new Float64Array(T + 1), ks = new Float64Array(T + 1), W = Math.round(FPS * 5), o = new Float32Array(T); for (let t = 0; t < T; t++) { kc[t + 1] = kc[t] + (v[t] > 0 ? Math.cos(2 * Math.PI * v[t]) : 0); ks[t + 1] = ks[t] + (v[t] > 0 ? Math.sin(2 * Math.PI * v[t]) : 0); }
  let c = kc[T], s = ks[T]; const sm = 0.35; let pr = Math.atan2(s, c) / 2 / Math.PI;
  for (let t = 0; t < T; t++) { const a = Math.max(0, t - W), b = Math.min(T, t + W); c = kc[b] - kc[a] + sm * kc[T] / T * 2 * W; s = ks[b] - ks[a] + sm * ks[T] / T * 2 * W; let u = Math.atan2(s, c) / 2 / Math.PI; u += Math.round(pr - u); o[t] = pr += mez(u - pr, -0.004, 0.004); }
  return o;
}

/** Z průběhu výšky udělá tóny: druhý průchod hledá nejklidnější rozdělení na půltóny a dělí opakované slabiky. */
const MEZERA = 0.5, SKOK = 1.9;
function tony(v, { T, naraz, sila, Kr }, lad, cizi) {
  const m0 = OD, K = PO - OD, C = 0.36, zp = new Uint8Array(T * (K + 1)); let D = new Float64Array(K + 1).fill(0), G = new Float64Array(K + 1);
  for (let t = 0; t < T; t++) {
    let bi = 0; for (let i = 1; i <= K; i++) if (D[i] > D[bi]) bi = i;
    const x = v[t] < 0 ? null : v[t] - lad[t] - m0, zm = 5 / (1 + 0.5 * Math.min(4, naraz[t]));
    for (let i = 0; i <= K; i++) { const zu = D[i], jd = D[bi] - zm; if (zu >= jd) { G[i] = zu; zp[t * (K + 1) + i] = i; } else { G[i] = jd; zp[t * (K + 1) + i] = bi; } if (i === K) G[i] -= x === null ? 0 : 1; else if (x === null) G[i] -= 0.7; else { const d = Math.abs(x - i); G[i] -= Math.min(1.5, (d / C) ** 2 * 0.22) + cizi[(i + m0) % 12]; } }
    [D, G] = [G, D];
  }
  let s = 0; for (let i = 1; i <= K; i++) if (D[i] > D[s]) s = i; const q = new Int16Array(T); for (let t = T - 1; t >= 0; t--) { q[t] = s === K ? -1 : s + m0; s = zp[t * (K + 1) + s]; }
  const o = []; let z = 0;
  const vrch = (a, b) => { let i = a; for (let t = a; t < b; t++) if (naraz[t] > naraz[i]) i = t; return i; };
  // Síla složek tónu v krátkém okně a síla mezi nimi: nová slabika změní jen složky, buben obojí.
  const slozky = (z, k, m) => {
    const f = 440 * 2 ** ((m + lad[z] - 69) / 12) * KN / SR, h0 = Math.max(1, Math.ceil(330 * KN / SR / f)), H = new Float32Array(k - z), O = new Float32Array(k - z);
    for (let t = z; t < k; t++) { let a = 0, b = 0; for (let h = h0; h < h0 + 6 && (h + 0.5) * f < KP - 1; h++) { const u = Math.round(h * f), w = Math.round((h + 0.5) * f); a += Math.max(Kr[t * KP + u], Kr[t * KP + u - 1], Kr[t * KP + u + 1]) ; b += Kr[t * KP + w]; } H[t - z] = a + 1e-9; O[t - z] = b + 1e-9; }
    return [H, O];
  };
  for (let t = 1; t <= T; t++) if (t === T || q[t] !== q[z]) {
    if (q[z] > 0) {
      let a = z; const m = q[z], min = Math.round(FPS * 0.13), [H, O] = slozky(z, t, m), kus = (A, x, y) => A.subarray(Math.max(0, x - z), Math.max(1, y - z));
      for (let k = z + min; k < t - min * 0.7; k++) {
        if (naraz[k] < 0.8 || vrch(Math.max(z, k - 5), Math.min(t, k + 6)) !== k || k - a < min) continue;
        const pr = median(kus(H, Math.max(a, k - 16), k - 5)), dno = Math.min(...kus(H, k - 7, k + 3)), za = Math.max(...kus(H, k, k + 10)), prO = median(kus(O, Math.max(a, k - 16), k - 5)), zaO = Math.max(...kus(O, k, k + 10));
        if ((dno < pr * MEZERA && za > dno * 1.7) || (za > pr * SKOK && za / pr > zaO / prO * 0.75)) { o.push({ m, a, b: k }); a = k; }
      }
      o.push({ m, a, b: t });
    }
    z = t;
  }
  // Příliš krátké úlomky (klouzání mezi tóny) se připojí k sousedovi.
  const kr = FPS * 0.075, w = [];
  for (const n of o) { const p = w[w.length - 1]; if (n.b - n.a < kr) { if (p && n.a - p.b < 4 && Math.abs(p.m - n.m) <= 2) p.b = n.b; continue; } if (p && p.m === n.m && n.a - p.b < 4 && p.b - p.a < kr * 1.4) { p.b = n.b; continue; } w.push(n); }
  // Začátek tónu se přitáhne na nejbližší náraz.
  for (const n of w) { const k = vrch(Math.max(0, n.a - 7), Math.min(T, n.a + 5)); if (naraz[k] > 1.2) n.a = k; let e = 0; for (let t = n.a; t < n.b; t++) e = Math.max(e, sila[t]); n.e = e; }
  const max = [...w].map(n => n.e).sort((a, b) => a - b)[Math.floor(w.length * 0.8)] || 1;
  // Slabý krátký tón daleko od obou sousedů je ozvěna nebo šum, ne melodie.
  const u = w.filter(n => n.e > max * 0.09 && n.b > n.a);
  return u.filter((n, i) => { const p = u[i - 1], k = u[i + 1], sk = Math.min(p ? Math.abs(p.m - n.m) : 99, k ? Math.abs(k.m - n.m) : 99); return !(sk >= 8 && (n.b - n.a < FPS * 0.28 || n.e < max * 0.4)); });
}

/** Doby: tempo z opakování nárazů a začátků tónů, potom nejlepší cesta po jednotlivých dobách (tempo se smí vlnit). */
function doby(tn, { T, naraz }) {
  const o = new Float32Array(T); for (let t = 0; t < T; t++) o[t] = Math.min(3, naraz[t]) * 0.35;
  for (const n of tn) { const d = Math.min(1.6, (n.b - n.a) / FPS * 1.8 + 0.5); for (let j = -3; j <= 3; j++) if (n.a + j >= 0 && n.a + j < T) o[n.a + j] += 2 * d * Math.exp(-j * j / 5); }
  const Lmin = Math.round(FPS * 60 / 190), Lmax = Math.round(FPS * 60 / 46), r = new Float64Array(Lmax * 4 + 8);
  for (let L = Lmin >> 1; L < r.length && L < T; L++) { let s = 0; for (let t = L; t < T; t++) s += o[t] * o[t - L]; r[L] = s / (T - L * 0.6); }
  const kolem = L => { let m = 0; for (let j = Math.max(1, Math.round(L * 0.97)); j <= Math.min(r.length - 1, Math.round(L * 1.03)); j++) m = Math.max(m, r[j]); return m; };
  let L = Lmin, nej = -1; const jak = [];
  for (let l = Lmin; l <= Lmax; l++) { const q = (r[l] + 0.5 * kolem(2 * l) + 0.33 * Math.max(kolem(3 * l), kolem(4 * l)) + 0.25 * kolem(l / 2)) * Math.exp(-0.5 * (Math.log2(l / FPS / 0.58) / 0.75) ** 2); jak.push([l, q]); if (q > nej) { nej = q; L = l; } }
  // Houpavý takt (na tři) se snadno splete s rovným: rozhodne, do které mřížky začátky tónů lépe sedí.
  const zaklad = sleduj(o, L, T), ch0 = nesoulad(tn, zaklad); let vyber = { d: zaklad, c: ch0 };
  for (const k of [2 / 3, 3 / 2, 4 / 3, 3 / 4]) { const l = Math.round(L * k); if (l < Lmin || l > Lmax) continue; const d = sleduj(o, l, T), c = nesoulad(tn, d); if (c < ch0 * 0.62 && c < vyber.c) vyber = { d, c }; }
  return vyber;
}
/** Průměrná vzdálenost začátků tónů od nejbližší půldoby. */
const nesoulad = (tn, d) => tn.reduce((s, n) => { const z = naDobu(d, n.a) * 2; return s + Math.min(Math.abs(z - Math.round(z)), 0.2 + Math.abs(2 * z - Math.round(2 * z)) * 0.5); }, 0) / tn.length + 0.01;
/** Nejlepší řada dob s rozestupem kolem L rámců. */
function sleduj(o, L, T) {
  const D = new Float64Array(T), zp = new Int32Array(T).fill(-1);
  for (let t = 0; t < T; t++) { let b = 0, k = -1; for (let p = Math.max(0, t - Math.round(L * 1.7)); p <= t - Math.round(L * 0.6); p++) { const u = Math.log((t - p) / L), q = D[p] - 26 * u * u; if (q > b) { b = q; k = p; } } D[t] = o[t] + b; zp[t] = k; }
  let t = T - 1; for (let i = Math.max(0, T - L); i < T; i++) if (D[i] > D[t]) t = i; const d = []; while (t >= 0) { d.unshift(t); t = zp[t]; }
  while (d[0] > L * 0.6) d.unshift(d[0] - L); while (d[d.length - 1] < T) d.push(d[d.length - 1] + L);
  return d;
}
const naDobu = (d, t) => { let i = 0, j = d.length - 2; while (i < j) { const k = (i + j + 1) >> 1; if (d[k] <= t) i = k; else j = k - 1; } return i + (t - d[i]) / (d[i + 1] - d[i]); };

// Stupnice podle Krumhansla: jak často která třída v tónině zní.
const DUR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MOLL = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
export function tonina(h) {
  const kor = (p, k) => { const a = h.reduce((x, y) => x + y) / 12, b = p.reduce((x, y) => x + y) / 12; let s = 0, q = 0, r = 0; for (let i = 0; i < 12; i++) { const u = h[(i + k) % 12] - a, v = p[i] - b; s += u * v; q += u * u; r += v * v; } return s / Math.sqrt(q * r || 1); };
  let nej = { s: -2 }; for (let k = 0; k < 12; k++) for (const moll of [false, true]) { const s = kor(moll ? MOLL : DUR, k) - (moll ? 0.03 : 0); if (s > nej.s) nej = { s, zaklad: k, moll }; } return nej;
}
const JM = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
/** Akordy, které k tónině patří: [název, váha]. */
export function akordyToniny({ zaklad: z, moll }) { const a = (k, t, v) => [JM[(z + k) % 12] + t, v]; return moll ? [a(0, 'm', 1), a(5, 'm', 0.95), a(7, '7', 0.95), a(3, '', 0.92), a(8, '', 0.9), a(10, '', 0.9)] : [a(0, '', 1), a(5, '', 0.97), a(7, '7', 0.97), a(9, 'm', 0.88), a(2, 'm', 0.86), a(4, 'm', 0.8)]; }
/** Akordy k melodii: na každý úsek nejlépe padnoucí akord tóniny, s malou odměnou za setrvání a zakončení. */
export function zharmonizuj(noty, vTaktu, delka, ton, chroma) {
  const A = akordyToniny(ton), U = Math.max(1, Math.round(delka / vTaktu)), Q = [], tr = A.map(([a]) => akordTridy(a));
  for (let u = 0; u < U; u++) {
    const h = new Float64Array(12); let sum = 0;
    for (const n of noty) { const p = Math.max(n.t, u * vTaktu), k = Math.min(n.t + n.d, (u + 1) * vTaktu); if (k > p) { const v = (k - p) * (n.t >= u * vTaktu - 1e-6 && n.t < u * vTaktu + 0.01 ? 1.6 : 1); h[trida(n.m)] += v; sum += v; } }
    if (sum) for (let i = 0; i < 12; i++) h[i] /= sum; const c = chroma?.(u);
    Q.push(A.map(([, v], i) => { let q = 0; for (let k = 0; k < 12; k++) if (tr[i].includes(k)) q += h[k] * (k === tr[i][3] ? 0.75 : 1) + (c ? c[k] * 1.3 : 0); if (c) q += c[tr[i][0]] * 0.35; return q * v; }));
  }
  const n = A.length; let D = Q[0].map((q, i) => q + (i === 0 ? 0.12 : 0)); const zp = [];
  for (let u = 1; u < U; u++) { const E = [], z = []; for (let i = 0; i < n; i++) { let b = -1, k = 0; for (let j = 0; j < n; j++) { const q = D[j] + (i === j ? 0.06 : 0) + (j === 2 && i === 0 ? 0.05 : 0); if (q > b) { b = q; k = j; } } E.push(b + Q[u][i] + (u === U - 1 && i === 0 ? 0.35 : 0)); z.push(k); } zp.push(z); D = E; }
  let s = D.indexOf(Math.max(...D)); const o = [s]; for (let u = U - 2; u >= 0; u--) { s = zp[u][s]; o.unshift(s); } return o.map(i => A[i][0]);
}

/**
 * Přepíše nahrávku (mono, 22 050 Hz) na návrh písně. hlas(0 až 1) hlásí postup, vrátí-li false, přepis skončí.
 * Vrací { bpm, takt, noty: [{m, t, d}], akordy: [{a, t}], delka } nebo null, když se melodie nenajde.
 */
export async function prepis(x, hlas) {
  let max = 0; for (let i = 0; i < x.length; i += 7) max = Math.max(max, Math.abs(x[i])); if (max < 0.003) return null;
  const R = await rozbor(x, hlas && (p => hlas(p * 0.85))); if (!R) return null; if (hlas) await hlas(0.86);
  // První průchod zjistí polohu hlasu a tóninu, druhý se jich drží.
  const sl = cesta(R).filter(m => m > 0); if (sl.length < 20) return null; const v = cesta(R, median(sl)), lad = rozladeni(v), his = new Float64Array(12); v.forEach((m, t) => { if (m > 0) his[trida(Math.round(m - lad[t]))]++; });
  const T0 = tonina([...his]), stup = (T0.moll ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11]).map(k => (k + T0.zaklad) % 12), tn = tony(v, R, lad, Array.from({ length: 12 }, (_, k) => stup.includes(k) ? 0 : 0.16)); if (tn.length < 3) return null; if (hlas) await hlas(0.95);
  const { d } = doby(tn, R);
  // Zaokrouhlení začátků na půldoby, čtvrtky doby jen když tam tón jednoznačně patří.
  const syr = tn.map(n => ({ ...n, z: naDobu(d, n.a), k: naDobu(d, n.b) })), q = [];
  for (const n of syr) { const p = Math.round(n.z * 2) / 2, c = Math.round(n.z * 4) / 4; let t = Math.abs(n.z - c) + 0.1 < Math.abs(n.z - p) ? c : p; const pr = q[q.length - 1]; if (pr && t <= pr.t) { t = pr.t + (n.z - pr.z > 0.36 ? 0.5 : 0.25); if (n.k - n.z < 0.2 && n.e < pr.e) continue; } q.push({ m: n.m, t, z: n.z, k: n.k, e: n.e }); }
  q.forEach((n, i) => { const dal = q[i + 1]?.t ?? Math.max(n.t + 1, Math.round(n.k)), mezera = dal - n.k; n.d = mezera < 0.8 || dal - n.t <= 1 ? dal - n.t : Math.max(0.5, Math.round((n.k - n.t) * 2) / 2); n.d = Math.min(n.d, dal - n.t); });
  // Barva souzvuku v každé době.
  const DB = Math.ceil(q[q.length - 1].t + q[q.length - 1].d) + 1, barvy = [];
  for (let i = 0; i < DB; i++) { const c = new Float64Array(12), b = new Float64Array(12), a = Math.max(0, Math.round(d[i] ?? 1e9)), e = Math.round(d[i + 1] ?? 1e9); for (let t = a; t < Math.min(R.T, e); t++) for (let k = 0; k < 12; k++) { c[k] += R.Ch[t * 12 + k] + R.Bas[t * 12 + k]; b[k] += R.Bas[t * 12 + k]; } const s = Math.hypot(...c) || 1, w = Math.hypot(...b) || 1; barvy.push({ c: c.map(y => y / s), b: b.map(y => y / w) }); }
  const zmena = i => i > 0 && i < DB ? 1 - barvy[i].c.reduce((s, y, k) => s + y * barvy[i - 1].c[k], 0) : 0, zb = i => i > 0 && i < DB ? 1 - barvy[i].b.reduce((s, y, k) => s + y * barvy[i - 1].b[k], 0) : 0;
  // Takt a první doba: těžká doba mívá začátek dlouhého tónu a změnu harmonie.
  const duraz = new Float64Array(DB + 1); q.forEach(n => { if (Number.isInteger(n.t) && n.t < DB) duraz[n.t] += 0.5 + Math.min(2, n.d) * 0.5; }); let nej = { s: -1e9 };
  const st = median([...duraz]) || 0.5;
  for (const P of [4, 3]) for (let f = 0; f < P; f++) { let s = 0, k = 0; for (let i = f; i < DB; i += P) { s += duraz[i] / st * 0.5 + 1.5 * zmena(i) + zb(i); k++; } let c = 0; for (let i = 0; i < DB; i++) c += duraz[i] / st * 0.5 + 1.5 * zmena(i) + zb(i); s = s / k - c / DB + (P === 4 ? 0.06 : 0); if (f === 0 && P === 4) s += 0.03; if (s > nej.s) nej = { s, P, f }; }
  // Píseň začne taktem s prvním tónem, předtaktí zůstane na jeho konci.
  const P = nej.P, prv = q[0].t, zac = nej.f + Math.floor((prv - nej.f + 1e-6) / P) * P, noty = q.map(n => ({ m: n.m, t: n.t - zac, d: n.d })), delka = Math.ceil((noty[noty.length - 1].t + noty[noty.length - 1].d) / P - 1e-6) * P;
  const h = new Float64Array(12); noty.forEach(n => { h[trida(n.m)] += Math.min(2, n.d); }); const sH = h.reduce((a, b) => a + b), ch = new Float64Array(12); barvy.forEach(b => b.c.forEach((y, k) => { ch[k] += y; })); const sC = ch.reduce((a, b) => a + b) || 1;
  const ton = tonina([...h].map((y, k) => y / sH + 0.5 * ch[k] / sC)); const posl = trida(noty[noty.length - 1].m);
  const akordy = zharmonizuj(noty, P, delka, ton, u => { const c = new Float64Array(12); for (let i = 0; i < P; i++) { const b = barvy[zac + u * P + i]; if (b) b.c.forEach((y, k) => { c[k] += y; }); } const s = c.reduce((a, b) => a + b) || 1; return c.map(y => y / s); }).map((a, i) => ({ a, t: i * P }));
  const roz = []; for (let i = 1; i < d.length; i++) roz.push(d[i] - d[i - 1]); if (hlas) await hlas(1);
  return { bpm: Math.round(mez(60 * FPS / median(roz), 40, 200)), takt: [P, 4], noty, akordy, delka, tonina: ton, _posledni: posl };
}
