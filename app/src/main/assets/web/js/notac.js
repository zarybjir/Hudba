// Čtení not z obrazu stránky: osnovy, hlavičky, nožky, trámce, pomlky, posuvky. Bez obrazovky, běží ve workeru i v Node.
// Vstup je šedý obraz s mezerou osnovy kolem 20 px (viz zmer), výstup jsou takty jednotlivých osnov.
import { ZNACKY, HLAVY, TROJKY } from './notac-predlohy.js';
export const MEZERA = 20;
const nej = (a, f) => { let o = null, m = -Infinity; for (const x of a) { const v = f(x); if (v > m) { m = v; o = x; } } return o; };
const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

/** Černobílý obraz (1 = inkoust). Práh se řídí jasem okolí, aby nevadil stín na skenu. */
export function cernobile(g, w, h) {
  const B = 48, bw = Math.ceil(w / B), bh = Math.ceil(h / B), P = new Float32Array(bw * bh), H = new Uint32Array(256);
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
    H.fill(0); let n = 0; for (let y = j * B; y < Math.min(h, j * B + B); y += 2) for (let x = i * B; x < Math.min(w, i * B + B); x += 2) { H[g[y * w + x]]++; n++; }
    let k = 255, c = 0; while (k > 0 && (c += H[k]) < n * 0.25) k--; P[j * bw + i] = Math.max(90, k) * 0.66;
  }
  const o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const fy = Math.max(0, Math.min(bh - 1, y / B - 0.5)), j = Math.min(bh - 2, fy | 0), v = bh > 1 ? fy - j : 0, a = Math.max(0, j) * bw, b = bh > 1 ? a + bw : a; for (let x = 0; x < w; x++) { const fx = Math.max(0, Math.min(bw - 1, x / B - 0.5)), i = Math.max(0, Math.min(bw - 2, fx | 0)), u = bw > 1 ? fx - i : 0, i2 = bw > 1 ? i + 1 : i; if (g[y * w + x] < (P[a + i] * (1 - u) + P[a + i2] * u) * (1 - v) + (P[b + i] * (1 - u) + P[b + i2] * u) * v) o[y * w + x] = 1; } }
  return o;
}
/** Tloušťka linky a mezera osnovy podle nejčastějších svislých běhů. */
export function zmer(b, w, h) {
  const C = new Float64Array(80), S = new Float64Array(200);
  for (let x = 2; x < w; x += 3) { let y = 0, pc = 0; while (y < h) { let z = y; while (y < h && b[y * w + x]) y++; const c = y - z; if (c && c < 80) C[c]++; z = y; while (y < h && !b[y * w + x]) y++; const l = y - z; if (c && l + c < 200 && y < h) S[c + l] += c <= 12 ? 1 : 0; pc = c; } }
  const spic = (H, od) => { let m = od; for (let i = od; i < H.length - 1; i++) if (H[i - 1] + H[i] + H[i + 1] > H[m - 1] + H[m] + H[m + 1]) m = i; const c = H[m - 1] + H[m] + H[m + 1]; return c ? (H[m - 1] * (m - 1) + H[m] * m + H[m + 1] * (m + 1)) / c : 0; };
  return { t: spic(C, 2), s: spic(S, 6) };
}
/** Sklon stránky z linek osnovy (tangens). */
export function sklon(b, w, h, t) {
  const px = []; for (let y = 2; y < h - 2; y += 1) for (let x = 0; x < w; x += 7) if (b[y * w + x] && !b[(y - 1) * w + x]) { let k = 1; while (k < 9 && y + k < h && b[(y + k) * w + x]) k++; if (k <= t * 1.6 + 1) px.push(x, y); }
  const R = new Float64Array(h + 400), E = a => { R.fill(0); for (let i = 0; i < px.length; i += 2) R[Math.round(px[i + 1] - (px[i] - w / 2) * a) + 200]++; let s = 0; for (const v of R) s += v * v; return s; };
  let m = 0, e = E(0) * 1.01; for (let a = -0.06; a <= 0.0601; a += 0.002) { const v = E(a); if (v > e) { e = v; m = a; } } for (let a = m - 0.002; a <= m + 0.002; a += 0.0004) { const v = E(a); if (v > e) { e = v; m = a; } } return m;
}
/** Otočí šedý obraz tak, aby linky byly vodorovné. */
export function narovnej(g, w, h, a) {
  const o = new Uint8Array(w * h).fill(255), c = Math.cos(Math.atan(a)), s = Math.sin(Math.atan(a)), X = w / 2, Y = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x - X) * c - (y - Y) * s + X, v = (x - X) * s + (y - Y) * c + Y, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) continue; const p = u - i, q = v - j, k = j * w + i; o[y * w + x] = (g[k] * (1 - p) + g[k + 1] * p) * (1 - q) + (g[k + w] * (1 - p) + g[k + w + 1] * p) * q; }
  return o;
}

// ── Osnovy ───────────────────────────────────────────────
function osnovy(b, w, h, t, s) {
  const P = new Float64Array(h), L = new Uint8Array(w * h), max = t * 1.7 + 1.5, del = Math.round(s * 3);
  // Kousky linek: tenké svisle a dlouhé vodorovně.
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (b[y * w + x]) { const z = y; while (y < h && b[y * w + x]) y++; if (y - z <= max) for (let k = z; k < y; k++) L[k * w + x] = 1; }
  for (let y = 1; y < h - 1; y++) { let z = -1, m = 0; for (let x = 0; x <= w; x++) { if (x < w && (L[y * w + x] || L[(y - 1) * w + x] || L[(y + 1) * w + x])) { if (z < 0) z = x; m = 0; } else if (z >= 0 && (++m > 4 || x === w)) { const k = x - m + 1 - z; if (k >= del) P[y] += k; z = -1; m = 0; } } }
  const K = []; for (let y = 2; y < h - 4 * s - 3; y++) {
    let m = Infinity, sou = 0; const ys = []; for (let i = 0; i < 5; i++) { let v = 0, yy = 0; for (let q = -2; q <= 2; q++) { const Y = Math.round(y + i * s) + q; if (P[Y] - Math.abs(q) * 0.01 > v) { v = P[Y]; yy = Y; } } m = Math.min(m, v); sou += v; ys.push(yy); } if (m > s * 8) K.push({ y, m, sou, ys }); }
  K.sort((a, c) => c.m * 5 + c.sou - a.m * 5 - a.sou); const V = []; for (const k of K) if (V.every(q => Math.abs(q.y - k.y) > s * 4.6)) V.push(k); V.sort((a, c) => a.y - c.y);
  return V.map(k => {
    const linka = (x, y) => { let v = 0; for (let q = -1; q <= 1; q++) v += L[(Math.round(y) + q) * w + x] ? 1 : 0; return v > 0; };
    let y0 = k.ys.reduce((a, c, i) => a + c - i * s, 0) / 5; const kr = 16, n = Math.ceil(w / kr), Y = new Float32Array(n + 1), J = new Uint8Array(n);
    // Kousek osnovy v pruhu: posun, při kterém sedí nejvíc linek.
    const st = i => { let m = 0, my = y0; for (let q = -3; q <= 3; q++) { let v = 0; for (let x = i * kr; x < Math.min(w, i * kr + kr); x += 2) for (let l = 0; l < 5; l++) { const Z = Math.round(y0 + q + l * s) * w + x; v += L[Z] ? 1 : 0; } v -= Math.abs(q) * 0.3; if (v > m) { m = v; my = y0 + q; } } return [m, my]; };
    const v0 = nej([...Array(n).keys()], i => st(i)[0]), z0 = y0; for (const [od, kr2] of [[v0, 1], [v0 - 1, -1]]) { y0 = z0; for (let i = od; i >= 0 && i < n; i += kr2) { const [m, my] = st(i); if (m > 20) { y0 = y0 * 0.6 + my * 0.4; J[i] = 1; } Y[i] = y0; } }
    let a = n, c = 0; for (let i = 0; i < n; i++) if (J[i]) { a = Math.min(a, i); c = Math.max(c, i); }
    const y = (x, l = 0) => { const f = Math.max(0, Math.min(n - 1, x / kr - 0.5)), i = Math.min(n - 2, f | 0); return Y[i] + (Y[i + 1] - Y[i]) * (f - i) + l * s; };
    let x0 = Math.max(0, (a - 1) * kr), x1 = Math.min(w - 1, (c + 2) * kr); const pln = x => { let v = 0; for (let l = 0; l < 5; l++) v += linka(x, y(x, l)) || b[Math.round(y(x, l)) * w + x] ? 1 : 0; return v >= 4; };
    while (x0 < x1 && !(pln(x0) && pln(x0 + 2) && pln(x0 + 4))) x0++; while (x1 > x0 && !(pln(x1) && pln(x1 - 2) && pln(x1 - 4))) x1--;
    return { x0, x1, y, s };
  }).filter(o => o.x1 - o.x0 > s * 8);
}

// ── Předlohy ─────────────────────────────────────────────
const PH = HLAVY.map(([typ, W, H, r]) => { const R = r.split('|'); return { typ, W, H, par: [0, 1].map(p => {
  // p = 0: hlavička na lince, 1: v mezeře. Řádky s linkou se neporovnávají.
  const ink = [], bil = [], dira = []; R.forEach((q, j) => { const y = j - H, l = p ? Math.min(Math.abs(y - MEZERA / 2), Math.abs(y + MEZERA / 2)) : Math.min(Math.abs(y), Math.abs(Math.abs(y) - MEZERA)); if (l <= 2) return; const a = q.indexOf('#'), z = q.lastIndexOf('#'); [...q].forEach((c, i) => { if (c === '#') ink.push(i - W, y); else if (i > a && i < z && a >= 0) dira.push(i - W, y); else bil.push(i - W, y); }); }); return { ink, bil, dira }; }) }; });
const PZ = {}; for (const [j, w, h, oy, d] of ZNACKY) { const B = atob(d), P = []; for (let i = 0; i < w * h; i++) P.push(i % w, ((i / w) | 0) - oy, B.charCodeAt(i >> 3) >> (7 - (i & 7)) & 1); const I = []; for (let k = 0; k < P.length; k += 3) if (P[k + 2]) I.push(P[k], P[k + 1]); (PZ[j] ||= []).push({ w, P: Int16Array.from(P), I: Int16Array.from(I.filter((_, k) => ((k >> 1) % Math.max(1, Math.round(I.length / 60))) === 0)) }); }
const PT = TROJKY.map(([w, h, m]) => ({ w, h, m: Float32Array.from(m, c => parseInt(c, 16) / 15) }));
/** Podobá se kousek obrazu trojce trioly? */
const trojka = o => Math.min(...PT.map(p => { const rw = Math.log(o.w / p.w), rh = Math.log(o.h / p.h); if (Math.abs(rw) > 0.5 || Math.abs(rh) > 0.45) return 9; let d = 0; for (let i = 0; i < 160; i++) d += Math.abs(o.m[i] - p.m[i]); return d / 160 + Math.abs(rw) * 0.1 + Math.abs(rh) * 0.1; })) < 0.26;
/** Shoda značky s obrazem na daném místě osnovy. Řádky s linkou se přeskakují, o pixel vedle se počítá napůl. */
function shoda(o, b, w, h, T, x, y) {
  let n = 0, I = T.I; for (let k = 0; k < I.length; k += 2) { const X = x + I[k], Y = y + I[k + 1]; if (X > 0 && Y > 0 && X < w - 1 && Y < h - 1 && (b[Y * w + X] || b[Y * w + X + 1] || b[Y * w + X - 1])) n++; } if (n < I.length * 0.36) return 0;
  const P = T.P; let ink = 0, ni = 0, bil = 0, nb = 0, my = null, lin = false; const xs = x + T.w / 2;
  for (let k = 0; k < P.length; k += 3) { const X = x + P[k], Y = y + P[k + 1]; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) return 0; if (Y !== my) { my = Y; const l = (Y - o.y(xs)) / o.s, r = Math.round(l); lin = r >= 0 && r <= 4 && Math.abs(l - r) * o.s <= o.t / 2 + 1; } if (lin) continue; const j = Y * w + X;
    if (P[k + 2]) { ni++; if (b[j]) ink++; else if (b[j + 1] || b[j - 1] || b[j + w] || b[j - w]) ink += 0.6; } else { nb++; if (!b[j]) bil++; else if (!b[j + 1] || !b[j - 1] || !b[j + w] || !b[j - w]) bil += 0.6; } }
  return ink / ni * 0.55 + bil / nb * 0.45 - Math.max(0, 0.7 - ink / ni);
}
/** Nejlepší značka z výběru v úseku x0..x1 na stupni p. */
function hledej(o, b, w, h, co, x0, x1, p, dy = [0, -1, 1, 2, -2]) {
  let m = { v: 0 }; for (const j of co) for (const T of PZ[j]) for (let x = Math.round(x0); x <= x1; x++) for (const d of dy) { const v = shoda(o, b, w, h, T, x, Math.round(o.y(x + T.w / 2, 4) - p * o.s / 2) + d); if (v > m.v) m = { v, j, x0: x + 1, x1: x + T.w - 2, x: x + T.w / 2, p }; } return m;
}

// ── Stránka ──────────────────────────────────────────────
/** Přečte stránku. b: černobílý obraz, t: tloušťka linky, s: mezera. Vrací soustavy s takty každé osnovy. */
export function stranka(b, w, h, t, s) {
  const O = osnovy(b, w, h, t, s); if (!O.length) return [];
  O.forEach((o, i) => { const pr = O[i - 1], da = O[i + 1]; o.nad = pr ? Math.max(o.y(o.x0) - s * 6, (pr.y(pr.x0, 4) + o.y(o.x0)) / 2) : Math.max(0, o.y(o.x0) - s * 6); o.pod = da ? Math.min(o.y(o.x0, 4) + s * 6, (o.y(o.x0, 4) + da.y(da.x0)) / 2) : Math.min(h - 1, o.y(o.x0, 4) + s * 6); });
  const R = bezLinek(b, w, h, O, t), T = tyce(b, w, h, s), S = soustavy(b, w, O, s);
  O.forEach(o => ctiOsnovu(o, b, R, w, h, t, s, T));
  return S.map(os => { spolecneCary(os, s); return { osnovy: os.map(o => ({ ...takty(o, s), y0: o.y(o.x0), y1: o.y(o.x0, 4), x0: o.x0, x1: o.x1, nad: o.nad, pod: o.pod, cary: o.cary.map(c => c.x) })) }; });
}
function bezLinek(b, w, h, O, t) {
  const R = b.slice(), max = Math.round(t * 1.5) + 2; for (const o of O) for (let x = Math.max(0, o.x0 - 2); x <= Math.min(w - 1, o.x1 + 2); x++) for (let l = 0; l < 5; l++) {
    const y = Math.round(o.y(x, l)); let k = -1; for (const q of [0, 1, -1, 2, -2]) if (b[(y + q) * w + x]) { k = y + q; break; } if (k < 0) continue; let a = k, c = k; while (a > 0 && b[(a - 1) * w + x]) a--; while (c < h - 1 && b[(c + 1) * w + x]) c++; if (c - a + 1 <= max) for (let q = a; q <= c; q++) R[q * w + x] = 0; }
  return R;
}
/** Svislé tyče: nožky, taktové čáry a svislice posuvek. */
function tyce(b, w, h, s) {
  const min = s * 2.2, o = []; let ziv = [];
  for (let x = 0; x < w; x++) {
    const n = []; for (let y = 0; y < h; y++) if (b[y * w + x]) { const z = y; while (y < h && (b[y * w + x] || (y + 1 < h && b[(y + 1) * w + x]))) y++; if (y - z >= min) n.push([z, y - 1]); }
    const dal = []; for (const [a, c] of n) { const q = ziv.find(q => !q.vz && Math.min(q.b, c) - Math.max(q.a, a) > 0.6 * Math.min(q.b - q.a, c - a)); if (q) { q.vz = 1; q.x1 = x; q.R.push([a, c]); q.a = a; q.b = c; dal.push(q); } else { const k = { x0: x, x1: x, a, b: c, R: [[a, c]], vz: 1 }; dal.push(k); o.push(k); } } ziv = dal; for (const q of ziv) q.vz = 0;
  }
  return o.map(q => { const d = q.R.map(r => r[1] - r[0]), m = Math.max(...d), v = q.R.filter(r => r[1] - r[0] > m * 0.8); return { x0: q.x0, x1: q.x1, x: (q.x0 + q.x1) / 2, w: q.x1 - q.x0 + 1, a: median(v.map(r => r[0])), b: median(v.map(r => r[1])) }; });
}
function soustavy(b, w, O, s) {
  const S = []; O.forEach((o, i) => {
    const p = O[i - 1]; let spoj = false; if (p && Math.abs(p.x0 - o.x0) < s * 2) for (let x = Math.max(0, Math.round(Math.min(o.x0, p.x0) - s * 0.6)); x < o.x0 + s && !spoj; x++) { const a = Math.round(p.y(p.x0, 4)) + 2, c = Math.round(o.y(o.x0)) - 2; let n = 0; for (let y = a; y < c; y++) n += b[y * w + x]; spoj = n >= (c - a) * 0.95; }
    if (spoj) S[S.length - 1].push(o); else S.push([o]);
  }); return S;
}
function hlavicky(o, b, w, h, s) {
  const N = []; const f = (P, x, y) => { let i = 0; for (let k = 0; k < P.length; k += 2) { const X = x + P[k], Y = y + P[k + 1]; if (X >= 0 && Y >= 0 && X < w && Y < h) i += b[Y * w + X]; } return P.length ? i / (P.length / 2) : 0; };
  const p0 = Math.floor((o.y(o.x0, 4) - o.pod) / (s / 2)), p1 = Math.ceil((o.y(o.x0, 4) - o.nad) / (s / 2));
  // Mimo osnovu musí mít nota pomocné linky, jinak jde o písmeno nebo jinou značku.
  const pomocne = v => { const sir = s * (v.typ === 'cela' ? 1.02 : 0.8), ma = l => { const y = Math.round(o.y(v.x, 4) - l * s / 2); let n = 0; for (const x of [-sir, sir]) { let q = false; for (let dy = -3; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) { const Y = y + dy; if (Y > 0 && Y < h && b[Y * w + Math.round(v.x + x) + dx]) q = true; } n += q; } return n === 2; }; for (let l = 10; l <= v.p; l += 2) if (!ma(l)) return false; for (let l = -2; l >= v.p; l -= 2) if (!ma(l)) return false; return true; };
  for (let p = p0; p <= p1; p++) for (let x = o.x0 + Math.round(s); x < o.x1 - s * 0.4; x++) {
    const y0 = Math.round(o.y(x, 4) - p * s / 2); if (y0 < 8 || y0 > h - 9) continue; const par = p & 1, B = (dx, dy) => b[(y0 + dy) * w + x + dx];
    const pl = B(0, 4) && B(0, -4) && B(-5, 3) && B(5, -3), k = [-6, -4, 4, 6].reduce((a, q) => a + B(q > 0 ? 9 : -9, q), 0); if (!pl && k < 2) continue;
    for (const H of PH) { if ((H.typ === 'plna') !== !!pl) continue; const M = H.par[par]; let v = null;
      for (const dy of [0, 1, -1, 2, -2]) { const i = f(M.ink, x, y0 + dy); if (i < 0.74) { if (!dy && i < 0.5) break; continue; } const z = 1 - f(M.bil, x, y0 + dy), d = M.dira.length ? 1 - f(M.dira, x, y0 + dy) : 1, sc = i * 0.5 + z * 0.3 + d * 0.2 - Math.abs(dy) * 0.004; if (z > (H.typ === 'plna' ? 0.62 : 0.5) && d > 0.7 && (!v || sc > v.v)) v = { v: sc, x, y: y0 + dy, p, typ: H.typ, i, z, d }; }
      if (v && v.v > (v.i > 0.9 && v.d > 0.9 ? 0.8 : 0.84) && pomocne(v)) N.push(v); }
  }
  N.sort((a, c) => c.v - a.v); const V = []; for (const n of N) if (V.every(q => Math.abs(q.x - n.x) > s * 0.8 || Math.abs(q.y - n.y) > s * 0.62)) V.push(n); return V;
}
/** Kolik praporků nebo trámců je na konci nožky. */
function praporky(R, w, st, hlY, nahoru, s) {
  const kon = nahoru ? st.a : st.b, dir = nahoru ? 1 : -1, delka = Math.abs(hlY - kon) - s * 0.75; let nejv = 0;
  for (const str of [-1, 1]) { const P = []; for (const q of [0.22, 0.3, 0.38, 0.46]) {
    const x = Math.round(str > 0 ? st.x1 + q * s : st.x0 - q * s); let n = 0, k = 0, me = 0; const beh = []; for (let i = -Math.round(s * 0.3); i <= delka; i++) { const y = Math.round(kon + dir * i), c = y >= 0 && R[y * w + x]; if (c) { k += 1 + me; me = 0; } if ((!c && k && ++me > 1) || (i + 1 > delka && k)) { beh.push([k, i - me - k]); k = 0; me = 0; } }
    let kon0 = s * 1.4; for (const [l, z] of beh) { if (l < s * 0.14) continue; if (z > kon0) break; kon0 = z + l + s * 0.62; n += l > s * 1.95 ? 3 : l > s * 1.05 ? 2 : 1; } P.push(n); }
    P.sort(); nejv = Math.max(nejv, P[1] === P[2] ? P[1] : P[1]); }
  return nejv;
}
function casti(R, w, h, x0, y0, x1, y1, s) {
  const V = new Uint8Array((x1 - x0) * (y1 - y0)), W = x1 - x0, H = y1 - y0, o = [], st = [];
  for (let i = 0; i < V.length; i++) { const X = i % W, Y = (i / W) | 0; if (V[i] || !R[(Y + y0) * w + X + x0]) continue; let a = X, b = Y, c = X, d = Y, n = 0; const px = []; st.push(i); V[i] = 1; while (st.length) { const k = st.pop(), x = k % W, y = (k / W) | 0; n++; px.push(k); if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const X2 = x + r, Y2 = y + q; if (X2 < 0 || Y2 < 0 || X2 >= W || Y2 >= H) continue; const j = Y2 * W + X2; if (!V[j] && R[(Y2 + y0) * w + X2 + x0]) { V[j] = 1; st.push(j); } } }
    if (n < s * s * 0.03) continue; o.push({ x0: a + x0, y0: b + y0, x1: c + x0, y1: d + y0, n, px, W, ox: x0, oy: y0 }); }
  return o;
}
/** Mřížka 10 × 16 z několika částí značky dohromady. */
function mrizka(C, s) {
  const x0 = Math.min(...C.map(c => c.x0)), x1 = Math.max(...C.map(c => c.x1)), y0 = Math.min(...C.map(c => c.y0)), y1 = Math.max(...C.map(c => c.y1)), W = x1 - x0 + 1, H = y1 - y0 + 1, m = new Float32Array(160), M = new Uint8Array(W * H); for (const c of C) for (const k of c.px) M[(((k / c.W) | 0) + c.oy - y0) * W + (k % c.W) + c.ox - x0] = 1;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 10; i++) { let v = 0, n = 0; for (let q = 0; q < 3; q++) for (let r = 0; r < 3; r++) { v += M[Math.min(H - 1, ((j + (q + 0.5) / 3) * H / 16) | 0) * W + Math.min(W - 1, ((i + (r + 0.5) / 3) * W / 10) | 0)]; n++; } m[j * 10 + i] = v / n; }
  return { x0, x1, y0, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: W / s, h: H / s, n: C.reduce((a, c) => a + c.n, 0), m };
}

function ctiOsnovu(o, b, R0, w, h, t, s, T) {
  const y4 = x => o.y(x, 4), krok = (x, y) => (y4(x) - y) / (s / 2), hl = hlavicky(o, b, w, h, s), R = R0.slice(Math.max(0, Math.round(o.nad) - 2) * w, Math.min(h, Math.round(o.pod) + 3) * w), off = Math.max(0, Math.round(o.nad) - 2), rh = R.length / w;
  const tu = T.filter(q => q.x > o.x0 - s && q.x < o.x1 + s && q.b > o.nad - s && q.a < o.pod + s);
  // Nožky: tyč, která se dotýká hlavičky na okraji.
  const nozky = []; for (const q of tu) { if (q.w > s * 0.36) continue; let N = hl.filter(n => n.typ !== 'cela' && Math.abs(Math.abs(n.x - q.x) - s * 0.56) < s * 0.24 && n.y > q.a - s * 0.75 && n.y < q.b + s * 0.75); if (!N.length) continue;
    // Hlavičky na obou koncích nožky: jedna je jen kousek trámce, platí ta zřetelnější.
    { const a = N.filter(n => n.y - q.a < s * 1.6), c = N.filter(n => q.b - n.y < s * 1.6); if (a.length && c.length && q.b - q.a > s * 2.4) { const v = P => Math.max(...P.map(n => n.v)); N = v(a) > v(c) ? N.filter(n => !c.includes(n)) : N.filter(n => !a.includes(n)); } }
    const vr = Math.min(...N.map(n => n.y)), sp = Math.max(...N.map(n => n.y)), na = vr - q.a, dol = q.b - sp; if (Math.max(na, dol) < s * 1.6) continue; const nahoru = na > dol; q.noz = 1; nozky.push({ q, N, nahoru, x: q.x, kon: nahoru ? q.a : q.b, hy: nahoru ? vr : sp }); }
  for (const n of nozky) for (const k of n.N) (k.st ||= []).push(n);
  const noty = []; for (const n of nozky) { n.N = n.N.filter(k => { if (k.st.length === 1) return true; const d = m => m.nahoru === (k.x < m.x) ? 0 : 1; return k.st.slice().sort((a, c) => d(a) - d(c) || Math.abs(a.x - k.x) - Math.abs(c.x - k.x))[0] === n; }); if (!n.N.length) continue; const typ = n.N.filter(k => k.typ === 'pul').length > n.N.length / 2 ? 'pul' : 'plna'; n.N = n.N.filter(k => k.typ === typ); noty.push({ x: median(n.N.map(k => k.x)), hl: n.N, typ, nahoru: n.nahoru, pr: typ === 'plna' ? praporky(R0, w, n.q, n.hy, n.nahoru, s) : 0, st: n }); }
  for (const k of hl.filter(k => k.typ === 'cela' && !tu.some(q => q.w < s * 0.36 && Math.abs(q.x - k.x) < s * 1.1 && q.a < k.y + s * 0.4 && q.b > k.y - s * 0.4))) { const q = noty.find(n => n.typ === 'cela' && Math.abs(n.x - k.x) < s * 0.5); if (q) q.hl.push(k); else noty.push({ x: k.x, hl: [k], typ: 'cela', nahoru: k.p >= 4, pr: 0 }); }
  // Taktové čáry: přesně přes osnovu a bez hlavičky.
  o.cary = []; for (const q of tu) { if (q.noz || q.x < o.x0 + s * 1.5) continue; const a = o.y(q.x), c = o.y(q.x, 4); if (q.a > a + s * 0.3 || q.b < c - s * 0.3 || (q.a < a - s * 0.45 && q.b < c + s * 0.45 && q.a > a - s * 5) || (q.b > c + s * 0.45 && q.a > a - s * 0.45 && q.b < c + s * 5 && !o.dolSpoj)) { if (!(q.a <= a + s * 0.3 && q.b >= c - s * 0.3 && q.b - q.a > s * 6)) continue; } if (q.w > s * 0.9) continue; o.cary.push({ x: q.x, x0: q.x0, x1: q.x1, tl: q.w > s * 0.3 }); }
  // Zbytek obrazu bez not: značky.
  const maz = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.round(y0) - off); y <= Math.min(rh - 1, Math.round(y1) - off); y++) R.fill(0, y * w + Math.max(0, Math.round(x0)), y * w + Math.min(w - 1, Math.round(x1)) + 1); };
  for (const n of noty) { for (const k of n.hl) maz(k.x - s * (k.typ === 'cela' ? 0.95 : 0.72), k.y - s * 0.56, k.x + s * (k.typ === 'cela' ? 0.95 : 0.72), k.y + s * 0.56); if (n.st) maz(n.st.q.x0 - 1, n.st.q.a - 1, n.st.q.x1 + 1, n.st.q.b + 1); } for (const c of o.cary) maz(c.x0 - 1, o.y(c.x) - s, c.x1 + 1, y4(c.x) + s);
  const C = casti(R, w, rh, Math.max(0, o.x0 - 2), 0, Math.min(w, o.x1 + 3), rh, s); for (const c of C) { c.y0 += off; c.y1 += off; c.oy = off; }
  o.noty = noty; o.t = t; hlava(o, s, b, w, h); const vol = C.filter(c => c.x0 > o.konHl - s * 0.5); o.znaky = [];
  // Obraz bez hlaviček, nožek a taktových čar pro pomlky.
  const bN = b.slice(), mazN = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.round(y0)); y <= Math.min(h - 1, y1); y++) bN.fill(0, y * w + Math.max(0, Math.round(x0)), y * w + Math.min(w - 1, Math.round(x1)) + 1); }; for (const n of noty) { for (const k of n.hl) mazN(k.x - s * 0.66, k.y - s * 0.56, k.x + s * 0.7, k.y + s * 0.56); if (n.st) mazN(n.st.q.x0 - 1, n.st.q.a - 1, n.st.q.x1 + 1, n.st.q.b + 1); } for (const c of o.cary) mazN(c.x0 - 1, o.y(c.x) - 2, c.x1 + 1, y4(c.x) + 2);
  // Trámce mezi sousedními nožkami, jinak by jejich kousky vypadaly jako pauzy.
  { const st = noty.filter(n => n.st).sort((a, c) => a.st.q.x0 - c.st.q.x0).map(n => { const q = n.st.q, hy = n.hl.reduce((a, k) => a + k.y, 0) / n.hl.length, nah = hy > (q.a + q.b) / 2; return { x: (q.x0 + q.x1) / 2, y: nah ? q.a : q.b, d: nah ? 1 : -1 }; });
    for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length && st[j].x - st[i].x < s * 7; j++) { const A = st[i], B = st[j]; if (B.d !== A.d || B.x - A.x < s * 0.6) continue; const usek = u => { let n = 0, m = 0; for (let x = Math.round(A.x) + 3; x < B.x - 2; x++) { const y = Math.round(A.y + (B.y - A.y) * (x - A.x) / (B.x - A.x) + A.d * u * s); m++; if (b[y * w + x]) n++; } return n / Math.max(1, m); };
      if (usek(0.17) < 0.93 || usek(0.33) < 0.93) continue; for (const u of [0, 0.75]) { const kus = u && usek(u + 0.25) < 0.45; for (let x = Math.round(A.x) - 2; x < B.x + 2; x++) { if (kus && x - A.x > s * 1.25 && B.x - x > s * 1.25) continue; const y = A.y + (B.y - A.y) * (x - A.x) / (B.x - A.x) + A.d * u * s, z = y + A.d * s * 0.62; for (let Y = Math.round(Math.min(y, z)) - 2; Y <= Math.max(y, z) + 2; Y++) if (Y >= 0 && Y < h) bN[Y * w + x] = 0; } } break; } }
  const Pz = []; for (const j of ['r4', 'r8', 'r16']) for (const T of PZ[j]) for (let x = Math.round(o.konHl); x < o.x1 - s * 0.6; x++) for (const p of [4, 6, 2]) { const y = Math.round(o.y(x + T.w / 2, 4) - p * s / 2); let v = shoda(o, bN, w, h, T, x, y); if (v > 0.6) for (const d of [1, -1, 2, -2]) v = Math.max(v, shoda(o, bN, w, h, T, x, y + d)); if (v > 0.8) Pz.push({ j, v: v - (p === 4 ? 0 : 0.02), x: x + T.w / 2, y, w: T.w / s, p }); }
  Pz.sort((a, c) => c.v - a.v); for (const q of Pz) if (o.znaky.every(z => Math.abs(z.x - q.x) > s * 0.9)) o.znaky.push(q);
  // Posuvky těsně vlevo od hlaviček.
  for (const n of noty) if (n.x > o.konHl) for (const k of n.hl) { const kr = k.x - s * (k.typ === 'cela' ? 0.8 : 0.55), z = hledej(o, bN, w, h, ['#', 'b', 'n'], Math.max(o.konHl - 2, kr - s * 2.4), kr - s * 0.7, k.p); if (z.v > 0.8 && !noty.some(m => m !== n && m.hl.some(q => q.x > z.x - s * 0.8 && q.x < k.x - s * 0.9 && Math.abs(q.y - k.y) < s))) { k.zn = z.j === '#' ? 1 : z.j === 'b' ? -1 : 0; k.zx = z.x; } }
  // Tečka stojí sama: v okolí je nanejvýš linka osnovy.
  const osamely = c => { let n = 0; for (let y = c.y0 - 3; y <= c.y1 + 3; y++) { if ([0, 1, 2, 3, 4].some(l => Math.abs(o.y(c.x0, l) - y) <= t / 2 + 1.5)) continue; for (let x = c.x0 - 3; x <= c.x1 + 3; x++) if ((y < c.y0 - 1 || y > c.y1 + 1 || x < c.x0 - 1 || x > c.x1 + 1) && b[y * w + x]) n++; } return n < 3; };
  const zbylo = c => { let n = 0; for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) n += bN[y * w + x]; return n > c.n * 0.7; };
  for (const c of vol) { const g = mrizka([c], s), p = krok(g.x, g.y), pln = c.n / ((c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1));
    if (g.w < 0.62 && g.h < 0.62 && g.w > 0.2 && g.h > 0.2 && pln > 0.55 && Math.abs(Math.log(g.w / g.h)) < 0.5) { if (!osamely(c)) continue; o.znaky.push({ j: '.', ...g, p }); continue; }
    if (g.w > 0.85 && g.w < 1.75 && g.h > 0.3 && g.h < 0.78 && pln > 0.8 && p > 2.5 && p < 7.5 && zbylo(c)) { const L1 = o.y(g.x, 1), L2 = o.y(g.x, 2), kr = Math.abs(g.y0 - L1) < Math.abs(g.y1 - L2) ? 'r1' : 'r2'; if (Math.min(Math.abs(g.y0 - L1), Math.abs(g.y1 - L2)) < s * 0.3) { o.znaky.push({ j: kr, ...g, p }); continue; } }
    if (g.h > 0.9 && g.h < 2.2 && g.w > 0.5 && g.w < 1.7 && (p > 8.4 || p < -0.4) && trojka(g)) o.znaky.push({ j: 't', ...g, p }); }
  o.R = R0; o.b = b; o.w = w; o.h = h; o.t = t;
}
const RAD = { '#': [3, 0, 4, 1, 5, 2, 6], b: [6, 2, 5, 1, 4, 0, 3] }, MIS = { '#': [8, 5, 9, 6, 3, 7, 4], b: [4, 7, 3, 6, 2, 5, 1] }, KLICE = [['G', 2, 30, 0], ['F', 6, 18, -2], ['C', 4, 24, -1], ['C', 6, 22, 1]];
/** Předznamenání od místa x: posuvky na pevně daných stupních. */
function predznam(o, b, w, h, x, s) {
  let nejl = { n: 0, x }; for (const j of ['#', 'b']) { let k = x, n = 0; for (; n < 7; n++) { let p = MIS[j][n] + o.posKl; if (j === '#' && o.klic === 'C' && o.posKl === 1 && (n === 0 || n === 2)) p -= 7; const z = hledej(o, b, w, h, [j], k - 2, k + s * (n ? 0.55 : 1.9), p); if (z.v < 0.8) break; k = z.x1; } if (n > Math.abs(nejl.n)) nejl = { n: j === '#' ? n : -n, x: k }; } return nejl;
}
/** Takt od místa x: číslice nad sebou, nebo C. */
function znTaktu(o, b, w, h, x, s, sir = 2.6) {
  const C = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], c = hledej(o, b, w, h, ['c', 'k'], x - 1, x + s * sir, 4), cti = p => { const a = hledej(o, b, w, h, C, x - 1, x + s * sir, p); if (a.v < 0.78) return null; const d = hledej(o, b, w, h, C, a.x1 - 2, a.x1 + s * 0.4, p); return d.v > 0.8 && [10, 12, 15, 16].includes(+(a.j + d.j)) ? { n: +(a.j + d.j), x1: d.x1, v: a.v } : { n: +a.j, x1: a.x1, v: a.v }; }, u = cti(6), d = cti(2);
  if (u && d && [2, 4, 8, 16].includes(d.n) && u.n > 0 && u.n < 13 && (u.v + d.v) / 2 > c.v - 0.04) return { takt: [u.n, d.n], x1: Math.max(u.x1, d.x1) }; return c.v > 0.84 ? { takt: c.j === 'c' ? [4, 4] : [2, 2], x1: c.x1 } : null;
}
/** Klíč, předznamenání a takt na začátku osnovy. */
function hlava(o, s, b, w, h) {
  let m = { v: 0 }; for (const [j, p, z, k] of KLICE) { const q = hledej(o, b, w, h, [j], o.x0 + s * 0.1, o.x0 + s * 2.2, p); if (q.v > m.v) m = { ...q, z, k }; }
  if (m.v < 0.62) m = { j: 'G', z: 30, k: 0, x1: o.x0 + s * 3.2, v: 0 }; o.klic = m.j; o.zaklad = m.z; o.posKl = m.k; o.konHl = m.x1; const pr = predznam(o, b, w, h, m.x1, s); o.predz = pr.n; const t = znTaktu(o, b, w, h, pr.x, s); if (t) o.takt = t.takt; o.konHl = t ? t.x1 : pr.x;
}
/** Taktové čáry musí být ve všech osnovách soustavy. */
function spolecneCary(os, s) {
  for (const o of os) { o.cary.sort((a, c) => a.x - c.x); }
  if (os.length > 1) for (const o of os) o.cary = o.cary.filter(c => os.every(q => q.cary.some(d => Math.abs(d.x - c.x) < s * 0.6)));
}
/** Je mezi dvěma hlavičkami oblouk? */
function oblouk(o, a, c, s, zleva, bez) {
  const { b, w, h } = o, x0 = Math.round(zleva ? Math.max(o.konHl + 2, a.x - s * 2.6) : a.x + s * 0.75), x1 = Math.round(zleva ? a.x - s * 0.7 : c ? c.x - s * 0.75 : Math.min(o.x1 - s * 0.4, a.x + s * 4)); if (x1 - x0 < s * 0.5) return false;
  for (const str of [1, -1]) { if (str === bez) continue; let n = 0, v = 0, tl = 0, pos = null, skoky = 0; for (let x = x0; x <= x1; x++) { n++; let naj = false, linka = false; for (let q = Math.round(s * 0.2); q <= s * (pos === null ? 1.7 : 3.4); q++) { const y = Math.round(a.y + str * q); if (y < 1 || y >= h - 1) break; const lr = (y - o.y(x)) / s, li = Math.round(lr), nl = Math.abs(lr - li) * s <= o.t / 2 + 1.2 && ((li >= 0 && li <= 4) || x < x0 + s * 0.35 || x > x1 - s * 0.35); if (b[y * w + x]) { if (nl) { linka = true; continue; } let k = 0; while (k < s && b[(y + str * k) * w + x]) k++; if (k <= s * 0.42 && (pos === null || Math.abs(pos - y) <= 5 + (x - pos0) * 1.2)) { naj = true; if (pos === null || Math.abs(pos - y) > 4) skoky += pos !== null; pos = y; var pos0 = x; tl += k; } if (naj) break; q += k; } } if (naj) v++; else if (linka) v += 0.35; }
    if (v / n > 0.72 && skoky < 3 && tl > s * 0.4) return true; }
  return false;
}
/** Události osnovy rozdělené do taktů: {d, x, noty: [{m, p}]}; výška už obsahuje předznamenání a posuvky v taktu. */
function takty(o, s) {
  const zn = o.znaky.sort((a, c) => a.x - c.x), ud = [], STUP = [0, 2, 4, 5, 7, 9, 11], tecka = (x, y, sir) => { let n = 0, k = x; for (const z of zn) if (z.j === '.' && z.x > k + s * 0.3 && z.x < k + s * (n ? 0.9 : sir) && Math.abs(z.y - y) < s * 0.72 && !z.uz) { n++; z.uz = 1; k = z.x; } return n; };
  const opak = o.cary.map(c => { const D = str => zn.filter(z => z.j === '.' && (z.x - c.x) * str > 0 && Math.abs(z.x - c.x) < s * 1.5 && Math.abs(Math.abs(z.p - 4) - 1) < 0.45); const l = D(-1), p = D(1); if (l.length >= 2) l.forEach(z => { z.uz = 1; }); if (p.length >= 2) p.forEach(z => { z.uz = 1; }); return { x: c.x, zpet: l.length >= 2, od: p.length >= 2 }; });
  for (const n of o.noty.sort((a, c) => a.x - c.x)) { if (n.x < o.konHl) continue; const xm = Math.max(...n.hl.map(k => k.x)); let te = 0; for (const k of n.hl) te = Math.max(te, tecka(xm, k.y, n.typ === 'cela' ? 2.4 : n.pr && n.nahoru ? 2.6 : 2.0)); ud.push({ x: n.x, n, d: (n.typ === 'cela' ? 4 : n.typ === 'pul' ? 2 : 1 / 2 ** n.pr) * (te ? te > 1 ? 1.75 : 1.5 : 1), noty: n.hl.map(k => ({ k, p: k.p, zn: k.zn })), nahoru: n.nahoru }); }
  for (const z of zn) if (/^r/.test(z.j) && z.x > o.konHl && !o.noty.some(n => n.hl.some(k => k.zx !== undefined && z.x > k.zx - s * 0.9 && z.x < k.x - s * 0.5)) && !o.noty.some(n => Math.abs(n.x - z.x) < s * 0.5 && z.j !== 'r1' && z.j !== 'r2' && n.hl.some(k => Math.abs(k.y - z.y) < s))) { const te = tecka(z.x + z.w * s / 2 - s * 0.55, z.y, 1.5) || (z.j === 'r8' || z.j === 'r4' ? tecka(z.x + s * 0.2, o.y(z.x, 1.5), 1.4) : 0); ud.push({ x: z.x, pauza: z.j, d: { r1: 4, r2: 2, r4: 1, r8: 0.5, r16: 0.25 }[z.j] * (te ? 1.5 : 1), noty: [], nahoru: z.p >= 3 }); }
  ud.sort((a, c) => a.x - c.x);
  const T = [], hr = [o.konHl - s * 0.2]; const cary = []; opak.forEach(c => { const p = cary[cary.length - 1]; if (p && c.x - p.x1 < s * 1.3) { p.x1 = c.x; p.zpet ||= c.zpet; p.od ||= c.od; } else cary.push({ x: c.x, x1: c.x, zpet: c.zpet, od: c.od }); });
  const zac = cary.length && cary[0].x < o.konHl + s * 2.2 && !ud.some(u => u.x < cary[0].x) ? cary.shift() : null; let od = !!zac?.od, a = zac ? zac.x1 : hr[0];
  const pred = {}; if (o.predz) for (let i = 0; i < Math.abs(o.predz); i++) pred[RAD[o.predz > 0 ? '#' : 'b'][i]] = Math.sign(o.predz);
  for (const c of [...cary, { x: o.x1 + s, x1: o.x1 + s, kon: 1 }]) { const u = ud.filter(q => q.x > a && q.x < c.x); if (c.kon && !u.length) break; const alt = {}; for (const q of u) for (const n of q.noty) { const st = o.zaklad + n.p, kl = (st % 7 + 7) % 7; if (n.zn !== undefined) alt[st] = n.zn; n.m = 12 * (Math.floor(st / 7) + 1) + STUP[kl] + (alt[st] ?? pred[kl] ?? 0); } T.push({ x0: a, x1: c.x, od, zpet: c.zpet, ud: u, tri: zn.filter(z => z.j === 't' && z.x > a && z.x < c.x && (z.p > 8.5 || z.p < -0.5 || true)).map(z => z.x) }); od = c.od; a = c.x1; }
  // Ligatury: sousední noty stejné výšky spojené obloukem, i přes konec řádku.
  const N = ud.filter(u => u.noty.length); N.forEach((u, i) => { const v = N[i + 1], mezi = v && ud.some(q => q.pauza && q.x > u.x && q.x < v.x); /* praporek visí na straně nožky a vypadá jako oblouk */ const bez = u.n?.pr ? (u.nahoru ? -1 : 1) : 0; for (const n of u.noty) { const q = v?.noty.find(z => z.p === n.p && z.m === n.m) || (v?.noty.find(z => z.p === n.p && z.zn === undefined)); if (v ? q && !mezi && oblouk(o, n.k, q.k, s, false, bez) : oblouk(o, n.k, null, s, false, bez)) { n.dal = 1; if (q) { q.navaz = 1; q.m = n.m; } } } });
  if (N[0] && !o.takt && !(T[0].ud[0].pauza)) for (const n of N[0].noty) if (n.zn === undefined && oblouk(o, n.k, null, s, true)) n.navaz = 1;
  return { klic: o.klic, predz: o.predz, takt: o.takt, takty: T.map(q => ({ ...q, ud: q.ud.map(u => ({ x: u.x, d: u.d, pauza: u.pauza, nahoru: u.nahoru, noty: u.noty.map(n => ({ m: n.m, dal: n.dal, navaz: n.navaz })) })) })) };
}
/** Mezera osnovy v obraze, 0 když tu žádné linky nejsou. */
export function zmerObraz(g, w, h) { const b = cernobile(g, w, h), z = zmer(b, w, h); return z.s >= 5 && z.t < z.s * 0.45 ? z.s : 0; }
/** Celé čtení jedné stránky z šedého obrazu s mezerou osnovy kolem 20 px. */
export function precti(g, w, h, pismo) {
  let b = cernobile(g, w, h); const a = sklon(b, w, h, zmer(b, w, h).t); if (Math.abs(a) > 0.0012) { g = narovnej(g, w, h, a); b = cernobile(g, w, h); }
  const soustavy = stranka(b, w, h, zmer(b, w, h).t, MEZERA); return { sklon: a, soustavy, ...(pismo ? { pismo: jenPismo(g, b, w, h, soustavy) } : {}) };
}
/** Obraz bez osnov a všeho, co je s nimi spojené: zůstanou slova, akordy a název. */
function jenPismo(g, b, w, h, soustavy) {
  const L = new Uint8Array(w * h), st = [], o = Uint8Array.from(g), S = [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]; for (const s of soustavy) for (const q of s.osnovy) for (let y = Math.max(0, Math.round(q.y0) - 2); y <= Math.min(h - 1, q.y1 + 2); y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (b[i] && !L[i]) { L[i] = 1; st.push(i); } }
  while (st.length) { const i = st.pop(); for (const d of S) { const j = i + d; if (j >= 0 && j < L.length && b[j] && !L[j]) { L[j] = 1; st.push(j); } } }
  for (let i = 0; i < L.length; i++) if (L[i]) for (const d of [0, 1, -1, 2, -2, w, -w, 2 * w, -2 * w]) if (i + d >= 0 && i + d < o.length) o[i + d] = 255; return o;
}
