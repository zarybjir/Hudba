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
export function jeAkord(sp, tridy, ostatni = [], fmin = 110) {
  const chr = chroma(vrcholy(sp, fmin)), s = shoda(chr, tridy);
  // Při pomalém brnknutí zní nejdřív jen část strun: dokud některý tón chybí, akord to není.
  const uplny = tridy.every(t => chr[t] > 0.1);
  let nej = 0;
  for (const o of ostatni) {
    const stejne = o.length === tridy.length && o.every(x => tridy.includes(x));
    if (!stejne) nej = Math.max(nej, shoda(chr, o));
  }
  return { ano: uplny && s >= 0.56 && s >= nej - 0.04, shoda: s, nej };
}

/**
 * Proč akord na strunách nesedí? tony = tóny hmatu od první struny, null u struny, která se nehraje.
 * Vrací { nezni: struna } když jedna struna mlčí, { jiny: true } když zní tón mimo akord, jinak null (radši nic než špatná rada).
 */
export function radaAkordu(sp, vsechny, fmin = 110) {
  const kde = vsechny.map((m, i) => i).filter(i => vsechny[i] !== null), tony = kde.map(i => vsechny[i]), v = vrcholy(sp, fmin), sila = m => { let a = 0; for (const x of v) if (Math.abs(x.m - m) < 0.42) a = Math.max(a, x.a); return a; }, L = tony.map(sila), max = Math.max(...L); if (!max) return null;
  const tridy = tony.map(trida), alikvota = x => v.some(y => { const p = x.f / y.f, h = Math.round(p); return h > 1 && h < 9 && y.a > x.a * 0.12 && Math.abs(12 * Math.log2(p / h)) < 0.35; });
  if (v.some(x => x.m > 54.5 && x.m < 77.5 && x.a > max * 0.3 && Math.abs(x.m - Math.round(x.m)) < 0.4 && !tridy.includes(trida(Math.round(x.m))) && !alikvota(x))) return { jiny: true };
  const zni = L.map(a => a > max * 0.16), ne = L.map((a, i) => i).filter(i => L[i] < max * 0.035);
  return ne.length === 1 && zni.every((z, i) => z || i === ne[0]) && !tony.some((m, i) => i !== ne[0] && m === tony[ne[0]]) ? { nezni: kde[ne[0]] } : null;
}

// ── Nový tón přes doznívající struny ─────────────────────
/** Složka zvuku na kmitočtu f v úseku x[od, od + n), s Hannovým oknem. Vrací [re, im]. */
function slozka(x, od, n, f, sr) {
  const w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w), o = okno(n); let c = 1, s = 0, re = 0, im = 0;
  for (let i = 0; i < n; i++) { const v = x[od + i] * o[i]; re += v * c; im -= v * s; const q = c * cw - s * sw; s = s * cw + c * sw; c = q; }
  return [re / n * 4, im / n * 4];
}
/** Přesný kmitočet složky poblíž f0. Bez vlastního vrcholu (jen přesah sousedního tónu) vrací null. */
function vrchol(x, od, n, f0, sr) {
  const k = 0.012 * f0, a = [-2, -1, 0, 1, 2].map(i => Math.hypot(...slozka(x, od, n, f0 + i * k, sr))); let j = 0; for (let i = 1; i < 5; i++) if (a[i] > a[j]) j = i;
  if (j === 0 || j === 4) return null; const l = a[j - 1], c = a[j], p = a[j + 1], f = f0 + (j - 2 + (l - p) / (2 * (l - 2 * c + p) || 1)) * k; return { f, a: c };
}
/**
 * Drží tón m výšku? Struna i klávesa kmitají na setinu půltónu stejně a jen slábnou, hlas pořád klouže.
 * Porovnají se silné složky ve dvou úsecích o n vzorcích, posunutých o d.
 */
export function drziVysku(x, po, n, d, m, sr, hlubina = false) {
  const f0 = kmitocet(m), S = []; for (let h = 1; h <= 4; h++) { const a = vrchol(x, po, n, f0 * h, sr), b = a && vrchol(x, po - d, n, f0 * h, sr); S.push(b ? { c: Math.abs(1200 * Math.log2(a.f / b.f)), a: a.a, k: a.a / b.a } : null); }
  const max = Math.max(0, ...S.map(s => s?.a || 0)), z = S[0] || (hlubina ? S[1] : null); return !!z && z.c < 6 && z.k > 0.45 && z.k < 1.2 && S.every(s => !s || s.a < max * 0.15 || s.c < 12);
}
/** Jaká část silných složek zvuku drží výšku? Nástroje skoro všechny, i když jich zní víc přes sebe, řeč skoro žádné. Hluboké struny spolu dělají rázy a vrcholy se trochu hýbou, proto mají větší toleranci. */
export function ustalenost(x, po, n, d, sr, fmin = 110) {
  const A = vrcholy(spektrum(x.slice(po, po + n), sr), fmin), B = vrcholy(spektrum(x.slice(po - d, po - d + n), sr), fmin); let e = 0, s = 0;
  for (const v of A) if (v.a > 0.15) { e += v.a; if (B.some(w => Math.abs(w.m - v.m) < 0.08 || (fmin < 100 && v.f < 400 && Math.abs(w.f - v.f) < 1.5))) s += v.a; } return e ? s / e : 0;
}
/**
 * Kolik z tónu m přibylo mezi úsekem před úderem a po něm. Znějící struna kmitá dál ve stejné fázi, takže její
 * pokračování jde předpovědět a odečíst. Znovu rozeznělá struna začne v jiné fázi, i když není hlasitější.
 * pred, po: začátky úseků o n vzorcích ve společné historii x, pred může chybět (null). Vrací { sila, podil, zaklad, a, rust } (a = síla základního tónu, rust = kolikrát tón po úderu zesílil, rustS = totéž u složky, která zesílila nejvíc) nebo null, když tón nezní.
 * hlubina: hluboká struna, jejíž základní tón mikrofon telefonu skoro neslyší. Stačí pak druhá a třetí složka.
 */
export function novyTon(x, pred, po, n, m, sr, hlubina = false) {
  const f0 = kmitocet(m), mam = [], zes = []; let E = 0, R = 0, E0 = 0, sl = 0, nov = 0, a1 = 0, r1 = 0, max = 0;
  for (let h = 1; h <= 5 && f0 * h < 4200; h++) {
    const t = vrchol(x, po, n, f0 * h, sr); if (!t) { if (h === 1 && !hlubina) return null; continue; } mam[h] = t.a;
    const p = pred === null ? null : vrchol(x, pred, n, f0 * h, sr); let r = t.a;
    if (p) {
      E0 += p.a * p.a; zes[h] = t.a / p.a; const [a, b] = slozka(x, pred, n, p.f, sr), [c, d] = slozka(x, po, n, p.f, sr), u = 2 * Math.PI * p.f * (po - pred) / sr, cu = Math.cos(u), su = Math.sin(u), P = a * cu - b * su, Q = a * su + b * cu;
      const k = Math.max(0, Math.min(1, (c * P + d * Q) / (P * P + Q * Q + 1e-20))); r = Math.min(t.a, Math.hypot(c - k * P, d - k * Q));
    }
    if (h === 1) { a1 = t.a; r1 = r; } max = Math.max(max, t.a); E += t.a * t.a; R += r * r; if (t.a > 0.05 * max) { sl++; if (r > 0.35 * t.a) nov++; }
  }
  return { rust: Math.sqrt(E / (E0 || 1e-12)), rustS: Math.max(0, ...zes.filter((q, h) => mam[h] > 0.08 * max)), sila: Math.sqrt(R), podil: Math.sqrt(R / (E || 1)), nove: nov / (sl || 1), zaklad: a1 / (max || 1), zakladNovy: r1 / (a1 || 1), a: a1, slozky: hlubina && mam[2] > 0.06 * max && mam[3] > 0.06 * max };
}
export { kmitocet };
