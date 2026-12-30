// Zvuk: skutečné vzorky klavíru, spočítané ukulele, kytara a nástroje kapely.
import { kmitocet, akordTridy, KLAVIR_AKORDY, STRUNNE, tonyStrun, jeStrunny, midi } from './nauka.js';

const VZORKY = ['A1', 'C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'].map(n => ({ n, m: midi(n.replace('s', '#')) }));
let ctx, hlavni, dozvuk, sbUke, sbKytara, sbKapela, analyza;
const pamet = new Map(), klavir = new Map(), bezi = new Set();

/** vlastni: tóny, které po dotyku hraje sama hra. Mikrofon je slyší z reproduktoru a nesmí je započítat podruhé. */
export const zvuk = { hrajeDo: 0, hlasitost: 0.9, vlastni: [] };
/** Po dotyku mikrofon na chvíli neposlouchá. Telefon zvuk přehraje se zpožděním, proto se přičítá. */
export const poDotyku = () => { zvuk.hrajeDo = Math.max(zvuk.hrajeDo, cas() + 0.35 + Math.min(0.4, ctx?.outputLatency || 0)); };
export const cas = () => ctx ? ctx.currentTime : 0;
export const kontext = () => ctx;
/** Dokdy zní aplikace sama. Mikrofon po tu dobu neposlouchá, aby neslyšel ji místo hráče. */
const hlidej = t => { zvuk.hrajeDo = Math.max(zvuk.hrajeDo, t); };

export async function spustZvuk() {
  if (ctx) { if (ctx.state !== 'running') await ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  hlavni = ctx.createGain(); hlavni.gain.value = zvuk.hlasitost;
  const kom = ctx.createDynamicsCompressor(); kom.threshold.value = -14; kom.ratio.value = 4;
  analyza = ctx.createAnalyser(); analyza.fftSize = 512;
  hlavni.connect(kom); kom.connect(analyza); kom.connect(ctx.destination);
  dozvuk = ctx.createConvolver(); dozvuk.buffer = ozvenaMistnosti();
  const dg = ctx.createGain(); dg.gain.value = 0.16; dozvuk.connect(dg); dg.connect(hlavni);
  // Rezonance dřevěného těla: vzduch v otvoru a deska. Kytara je větší, proto rezonuje níž.
  const telo = R => { const v = ctx.createGain(); let z = v; for (const [f, q, g] of R) { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = q; b.gain.value = g; z.connect(b); z = b; } z.connect(hlavni); z.connect(dozvuk); return v; };
  sbUke = telo([[390, 2.4, 5], [720, 2.8, 3.5], [3400, 0.8, -7]]); sbKytara = telo([[104, 2.2, 4], [206, 2.4, 4.5], [430, 2, 2], [4200, 0.7, -8]]);
  sbKapela = ctx.createGain(); sbKapela.gain.value = 0.5; sbKapela.connect(hlavni); sbKapela.connect(dozvuk);
  if (ctx.state !== 'running') await ctx.resume();
  Promise.all(VZORKY.map(async v => { try { const r = await fetch(`klavir/${v.n}.ogg`); klavir.set(v.m, await ctx.decodeAudioData(await r.arrayBuffer())); } catch { /* náhradní zvuk je v tonu() */ } }));
}
export const nastavHlasitost = h => { zvuk.hlasitost = h; if (hlavni) hlavni.gain.value = h; };

function ozvenaMistnosti() {
  const n = ctx.sampleRate * 1.3 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * 0.45; d[i] = y * Math.exp(-5.2 * i / n) * 0.5; } }
  return b;
}
function buf(klic, sek, fn) {
  if (!pamet.has(klic)) { const sr = ctx.sampleRate, b = ctx.createBuffer(1, sr * sek | 0, sr); fn(b.getChannelData(0), sr); pamet.set(klic, b); }
  return pamet.get(klic);
}
/** Struna podle Karpluse a Stronga: šumové drnknutí obíhá ve zpožďovací smyčce. */
export function struna(d, sr, f, { jas = 0.5, utlum = 0.996, misto = 0.22, sila = 0.8 } = {}) {
  const N = sr / f - 0.5, n = Math.ceil(N), fr = n - N, lin = new Float32Array(n + 2);
  let y = 0;
  for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * jas; lin[i] = y; }
  const vyb = lin.slice(), kus = Math.max(1, n * misto | 0);
  for (let i = 0; i < n; i++) lin[i] = vyb[i] - 0.85 * vyb[(i + n - kus) % n];
  let st = 0; for (let i = 0; i < n; i++) st += lin[i]; st /= n;
  let p = 0, pred = 0, max = 0;
  for (let i = 0; i < n; i++) lin[i] -= st;
  // Náhodný šum občas skoro nemá základní tón a struna by zněla o oktávu výš. Základní tón se proto doplní.
  let re = 0, im = 0, en = 0; for (let i = 0; i < n; i++) { const u = 2 * Math.PI * i / n; re += lin[i] * Math.cos(u); im += lin[i] * Math.sin(u); en += lin[i] * lin[i]; }
  const a1 = 2 * Math.hypot(re, im) / n, chybi = Math.max(0, 1.1 * Math.sqrt(en / n) - a1), faze = Math.atan2(im, re);
  if (chybi) for (let i = 0; i < n; i++) lin[i] += chybi * Math.cos(2 * Math.PI * i / n - faze);
  for (let i = 0; i < d.length; i++) {
    const a = lin[p], b = lin[(p + 1) % n], v = a * (1 - fr) + b * fr;
    d[i] = v; const nov = (v + pred) * 0.5 * utlum; pred = v; lin[p] = nov; p = (p + 1) % n;
    if (Math.abs(v) > max) max = Math.abs(v);
  }
  const k = sila / (max || 1), konec = d.length * 0.25;
  for (let i = 0; i < d.length; i++) d[i] *= k * Math.min(1, i / 40) * Math.min(1, (d.length - i) / konec);
}
const aditiv = (f, harm, { vib = 0, nabeh = 0.05, sum = 0, roz = 0 }) => (d, sr) => {
  let faz = 0, y = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr; faz += 2 * Math.PI * f * (1 + vib * Math.min(1, t * 2) * Math.sin(2 * Math.PI * 5.4 * t)) / sr;
    let v = 0; for (let h = 0; h < harm.length; h++) if (harm[h]) v += harm[h] * (Math.sin(faz * (h + 1)) + (roz ? Math.sin(faz * (h + 1) * (1 + roz)) : 0));
    if (sum) { y += ((Math.random() * 2 - 1) - y) * 0.3; v += y * sum; }
    d[i] = v * Math.min(1, t / nabeh) * 0.3;
  }
};
const palicka = (f, casti) => (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; let v = 0; for (const [p, a, u] of casti) v += a * Math.sin(2 * Math.PI * f * p * t) * Math.exp(-t * u); d[i] = v * Math.min(1, i / 30) * 0.6; } };
const HLASY = {
  racek: m => buf('ra' + m, 2.4, aditiv(kmitocet(m), [1, 0.16, 0.08], { vib: 0.004, nabeh: 0.05, sum: 0.16 })),
  liska: m => buf('li' + m, 2.4, aditiv(kmitocet(m), [0.7, 0.45, 0.4, 0.28, 0.2, 0.16, 0.1, 0.07], { vib: 0.006, nabeh: 0.09 })),
  sova: m => buf('so' + m, 2.4, aditiv(kmitocet(m), [0.9, 0.05, 0.45, 0.04, 0.22, 0.02, 0.1], { vib: 0.001, nabeh: 0.05 })),
  medved: m => buf('me' + m, 2.4, aditiv(kmitocet(m), [0.4, 0.3, 0.28, 0.2, 0.16, 0.1, 0.08], { nabeh: 0.06, roz: 0.006 })),
  tulen: m => buf('tu' + m, 2.4, aditiv(kmitocet(m), [0.9, 0.7, 0.4, 0.22, 0.1], { nabeh: 0.05 })),
  chobotnice: m => buf('ch' + m, 1.2, palicka(kmitocet(m), [[1, 0.9, 5], [3.98, 0.22, 14], [9.1, 0.07, 40]])),
  veverka: m => buf('ve' + m, 1.8, palicka(kmitocet(m), [[1, 0.7, 3], [2.76, 0.3, 5], [5.4, 0.16, 9]])),
  pes: m => buf('pe' + m, 1.8, (d, sr) => struna(d, sr, kmitocet(m), { jas: 0.45, utlum: 0.994, misto: 0.2 })),
  kocka: m => buf('ko' + m, 1.4, aditiv(kmitocet(m), [0.8, 0.3, 0.36, 0.12, 0.16, 0.05, 0.08], { nabeh: 0.012 })),
  drak: m => buf('dr' + m, 2.4, aditiv(kmitocet(m), [0.5, 0.55, 0.5, 0.42, 0.32, 0.22, 0.15, 0.1], { vib: 0.004, nabeh: 0.045 })),
  vlk: m => buf('vl' + m, 2.4, aditiv(kmitocet(m), [0.7, 0.3, 0.5, 0.18, 0.3, 0.1, 0.14, 0.06], { vib: 0.007, nabeh: 0.06, sum: 0.12 })),
  plamenak: m => buf('pl' + m, 1.6, (d, sr) => struna(d, sr, kmitocet(m), { jas: 0.16, utlum: 0.99, misto: 0.3 })),
  jelen: m => buf('je' + m, 2.4, (d, sr) => struna(d, sr, kmitocet(m), { jas: 0.35, utlum: 0.997, misto: 0.45, sila: 0.7 })),
};
const DRZENE = new Set(['racek', 'liska', 'sova', 'medved', 'tulen', 'kocka', 'drak', 'vlk']);
const BICI = {
  krab: () => buf('b-krab', 0.12, (d, sr) => { let y = 0; for (let i = 0; i < d.length; i++) { const s = Math.random() * 2 - 1; const v = s - y; y = s; const t = i / sr; d[i] = v * 0.32 * Math.min(1, t / 0.012) * Math.exp(-t * 46); } }),
  zelva: () => buf('b-zelva', 0.5, (d, sr) => { let f = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; f += 2 * Math.PI * (92 + 90 * Math.exp(-t * 36)) / sr; d[i] = Math.sin(f) * Math.exp(-t * 9) * 0.9 + (Math.random() - 0.5) * 0.2 * Math.exp(-t * 90); } }),
  jezek: () => buf('b-jezek', 0.22, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * 0.34 * Math.exp(-t * 26) + Math.sin(2 * Math.PI * 188 * t) * 0.4 * Math.exp(-t * 30); } }),
  zajic: () => buf('b-zajic', 1.4, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; let v = 0; for (const [f, a, u] of [[2480, 0.3, 3], [4170, 0.26, 4], [6650, 0.18, 6], [9100, 0.1, 9]]) v += a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * u); d[i] = v * 0.4 * Math.min(1, i / 20); } }),
  mys: () => buf('b-mys', 0.3, (d, sr) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, s = Math.random() * 2 - 1, v = s - y; y = s; let c = 0; for (const [f, a] of [[5230, 0.12], [6890, 0.1], [8410, 0.08]]) c += a * Math.sin(2 * Math.PI * f * t); d[i] = (v * 0.16 + c) * Math.exp(-t * 17) * (0.7 + 0.3 * Math.sin(t * 260)) + Math.sin(2 * Math.PI * 240 * t) * 0.18 * Math.exp(-t * 45); } }),
  drevo: () => buf('b-drevo', 0.1, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.sin(2 * Math.PI * 1180 * t) + 0.5 * Math.sin(2 * Math.PI * 1930 * t)) * Math.exp(-t * 70) * 0.5; } }),
  papir: () => buf('b-papir', 0.16, (d, sr) => { let y = 0; for (let i = 0; i < d.length; i++) { y += ((Math.random() * 2 - 1) - y) * 0.5; const t = i / sr; d[i] = y * 0.3 * Math.exp(-t * 30) * (0.5 + 0.5 * Math.sin(t * 420)); } }),
};
function pust(b, kam, t, { sila = 1, delka = 0, rychlost = 1, dozniva = 0.08, pan = 0 } = {}) {
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rychlost; g.gain.setValueAtTime(sila, t);
  if (delka) { g.gain.setValueAtTime(sila, t + delka); g.gain.exponentialRampToValueAtTime(0.0008, t + delka + dozniva); }
  s.connect(g);
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(kam); } else g.connect(kam);
  s.start(t); if (delka) s.stop(t + delka + dozniva + 0.02); bezi.add(s); s.onended = () => bezi.delete(s);
  return { stop: (k = 0.06) => { try { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, k); s.stop(n + k * 6); } catch { /* už dozněl */ } } };
}
/** Jeden tón hraného nástroje. ticho: tón spustil hráč na obrazovce, mikrofon se kvůli němu nehlídá. */
export function ton(nastroj, m, t = cas(), delka = 1.4, sila = 0.8, hrac = false) {
  if (!ctx) return null;
  t = Math.max(t, ctx.currentTime);
  if (!hrac) hlidej(t + Math.min(delka, 2.2) + 0.15); else { zvuk.vlastni = zvuk.vlastni.filter(v => v.do > ctx.currentTime); zvuk.vlastni.push({ m, do: t + Math.min(delka, 2.2) + 0.7 }); }
  if (nastroj === 'uke') return pust(buf('uk' + m, 2.2, (d, sr) => struna(d, sr, kmitocet(m), { jas: 0.42, utlum: 0.9945, misto: 0.2 })), sbUke, t, { sila: sila * 0.75, delka: Math.min(delka + 0.25, 2), dozniva: 0.16 });
  if (nastroj === 'kytara') return pust(buf('ky' + m, 3.2, (d, sr) => struna(d, sr, kmitocet(m), { jas: m < 52 ? 0.3 : 0.4, utlum: m < 52 ? 0.9985 : 0.997, misto: 0.17 })), sbKytara, t, { sila: sila * (m < 52 ? 0.95 : 0.8), delka: Math.min(delka + 0.4, 2.9), dozniva: 0.2 });
  let nej = null; for (const k of klavir.keys()) if (nej === null || Math.abs(k - m) < Math.abs(nej - m)) nej = k;
  if (nej === null) return pust(buf('kn' + m, 2, palicka(kmitocet(m), [[1, 0.8, 2.4], [2, 0.4, 3.4], [3, 0.2, 5]])), hlavni, t, { sila, delka });
  return pust(klavir.get(nej), hlavni, t, { sila: sila * 1.25, delka: Math.min(delka, 4), rychlost: 2 ** ((m - nej) / 12), dozniva: 0.22 });
}
export const hmatAkordu = (nastroj, a) => jeStrunny(nastroj) ? (STRUNNE[nastroj].akordy[a] ? tonyStrun(nastroj, a).filter(m => m !== null) : akordTridy(a).map(x => 60 + x)) : (KLAVIR_AKORDY[a]?.tony || akordTridy(a).map(x => 60 + x));
export function akord(nastroj, a, t = cas(), delka = 1.6, { nahoru = false, sila = 0.6, hrac = false } = {}) {
  const ts = hmatAkordu(nastroj, a), r = nahoru ? [...ts].reverse() : ts;
  r.forEach((m, i) => ton(nastroj, m, t + i * (STRUNNE[nastroj]?.rozestup || 0), delka, sila * (nahoru ? 0.8 : 1), hrac));
}
export const bici = (k, t = cas(), sila = 0.8) => { if (ctx) pust(BICI[k](), sbKapela, Math.max(t, ctx.currentTime), { sila }); };
/** Klepnutí metronomu: bez výšky v rozsahu nástrojů, takže neplete rozpoznávání. */
export const tik = (t, prizvuk = false) => bici('drevo', t, prizvuk ? 0.9 : 0.5);
/** Tichý bas k minihrám. Neohlašuje se mikrofonu, proto se pouští jen bez něj nebo do sluchátek. */
export const basHry = (m, t, d) => { if (ctx) pust(HLASY.plamenak(m), sbKapela, Math.max(t, ctx.currentTime), { sila: 0.42, delka: d }); };
export const papir = () => { if (ctx) bici('papir', ctx.currentTime, 0.8); };
export function cink(n = 1) { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < n; i++) pust(HLASY.veverka([84, 88, 91, 96][i % 4]), sbKapela, t + i * 0.13, { sila: 0.5 }); hlidej(t + n * 0.13 + 0.7); }
export function fanfara() { if (!ctx) return; const t = ctx.currentTime; [[60, 0], [64, 0.14], [67, 0.28], [72, 0.42]].forEach(([m, d]) => { pust(HLASY.tulen(m), sbKapela, t + d, { sila: 0.5, delka: d === 0.42 ? 0.7 : 0.13 }); pust(HLASY.veverka(m + 24), sbKapela, t + d, { sila: 0.35 }); }); bici('zelva', t + 0.42, 1); hlidej(t + 1.8); }
export function ticho() { for (const s of bezi) { try { s.stop(); } catch { /* nehrál */ } } bezi.clear(); if (ctx) zvuk.hrajeDo = ctx.currentTime; }

function hlas(id, m, t, d, sila, pan) { pust(HLASY[id](m), sbKapela, t, DRZENE.has(id) ? { sila, delka: Math.max(0.08, d - 0.05), dozniva: 0.09, pan } : { sila, pan }); }
export const PAN = { krab: 0.5, racek: -0.35, zelva: 0.1, chobotnice: 0.4, tulen: -0.2, plamenak: 0.15, jezek: -0.1, liska: -0.45, medved: 0.35, sova: 0.25, veverka: -0.5, jelen: -0.3, pes: 0.3, kocka: -0.25, drak: -0.4, zajic: 0.45, mys: -0.15, vlk: 0.2 };

/** Co který hudebník hraje: vrací události [doba, tón nebo null, délka, síla]. */
export function part(id, p) {
  const out = [], tri = p.vTaktu === 3 && p.takt[1] === 4, sest = p.takt[1] === 8, krok = sest ? 0.5 : 1, tk = p.vTaktu;
  const nizko = (a, okt) => { const z = akordTridy(a)[0]; return okt * 12 + z; };
  for (let t0 = 0; t0 < p.delka - 1e-6; t0 += tk) {
    const ak = p.akordy.filter(a => a.t < t0 + tk - 1e-6 && a.t + a.d > t0 + 1e-6);
    const na = t => (ak.find(a => t >= a.t - 1e-6 && t < a.t + a.d - 1e-6) || ak[0])?.a;
    if (id === 'krab') for (let t = 0; t < tk - 1e-6; t += 0.5) out.push([t0 + t, null, 0, t % 1 ? 0.45 : 0.75]);
    if (id === 'zelva') { out.push([t0, null, 0, 1]); if (!tri && !sest && tk > 2) out.push([t0 + 2, null, 0, 0.8], [t0 + 3.5, null, 0, 0.45]); if (sest) out.push([t0 + 1.5, null, 0, 0.7]); }
    if (id === 'jezek') { if (tri) out.push([t0 + 1, null, 0, 0.5], [t0 + 2, null, 0, 0.5]); else if (sest) out.push([t0 + 1.5, null, 0, 0.7]); else for (let t = 1; t < tk; t += 2) out.push([t0 + t, null, 0, 0.8]); }
    if (id === 'zajic') { out.push([t0, null, 0, 0.55]); if (tk > 3) out.push([t0 + 2, null, 0, 0.3]); }
    if (id === 'mys') for (let t = sest ? 1.5 : 1; t < tk - 1e-6; t += tri || sest ? krok : 2) out.push([t0 + t, null, 0, 0.6], ...(tri || sest ? [] : [[t0 + t + 0.5, null, 0, 0.28]]));
    if (!ak.length) continue;
    if (id === 'pes') for (let t = 0; t < tk - 1e-6; t += krok) { const s = akordTridy(na(t0 + t)).slice(0, 3); s.forEach((x, i) => out.push([t0 + t + i * 0.03, 60 + x, 0.5, t ? 0.2 : 0.28])); }
    if (id === 'kocka') for (const a of ak) akordTridy(a.a).slice(0, 3).forEach(x => out.push([Math.max(t0, a.t), 60 + x, Math.min(a.t + a.d, t0 + tk) - Math.max(t0, a.t), 0.13]));
    if (id === 'drak') for (const a of ak) if (a.t >= t0 - 1e-6 && Math.floor(t0 / tk) % 2 === 0) { const s = akordTridy(a.a); out.push([a.t, 60 + s[0], 0.45, 0.26], [a.t + 0.5, 60 + s[2], 0.45, 0.22]); }
    if (id === 'plamenak') for (const a of ak) { out.push([Math.max(t0, a.t), nizko(a.a, 3), 1, 0.95]); if (a.d >= 2) out.push([a.t + (tri ? 2 : sest ? 1.5 : 2), nizko(a.a, 3) + (tri || sest || a.d > 3 ? 7 : 0), 1, 0.7]); }
    if (id === 'tulen') for (const a of ak) out.push([Math.max(t0, a.t), nizko(a.a, 3), Math.min(1, a.d), 0.55]);
    if (id === 'medved') for (let t = krok; t < tk - 1e-6; t += (tri || sest ? krok : 2)) { if (sest && t === 1.5) continue; const a = na(t0 + t); akordTridy(a).slice(0, 3).forEach(x => out.push([t0 + t, 60 + x, 0.4, 0.2])); }
    if (id === 'chobotnice') { let i = 0; for (let t = 0; t < tk - 1e-6; t += 0.5) { const s = akordTridy(na(t0 + t)); out.push([t0 + t, 60 + s[[0, 1, 2, 1][i++ % 4]], 0.4, 0.42]); } }
    if (id === 'jelen') { let i = 0; const v = [0, 1, 2, 3, 4, 3, 2, 1]; for (let t = 0; t < tk - 1e-6; t += 0.5) { const s = akordTridy(na(t0 + t)); const k = v[i++ % 8]; out.push([t0 + t, 48 + s[k % 3] + (k > 2 ? 12 : 0), 1, 0.4]); } }
    if (id === 'sova') for (const a of ak) out.push([Math.max(t0, a.t), 60 + akordTridy(a.a)[1], a.d, 0.26]);
  }
  if (id === 'racek') p.noty.forEach(n => out.push([n.t, n.m + 12 > 88 ? n.m : n.m + 12, n.d, 0.34]));
  if (id === 'vlk') { const pauzy = p.noty.map((n, i) => [n, p.noty[i + 1]]); for (const [n, d] of pauzy) if (n.d >= 1.5 || !d) { const a = p.akordy.find(x => n.t >= x.t - 1e-6 && n.t < x.t + x.d); if (a) { const s = akordTridy(a.a); out.push([n.t + n.d / 2, 48 + s[1], n.d / 4, 0.3], [n.t + n.d * 0.75, 48 + s[2], n.d / 4, 0.32]); } } }
  if (id === 'liska') p.noty.forEach(n => { const a = p.akordy.find(x => n.t >= x.t - 1e-6 && n.t < x.t + x.d); let m = n.m - 3; if (a) { const s = akordTridy(a.a); while (!s.includes(((m % 12) + 12) % 12)) m--; } out.push([n.t, m, n.d, 0.24]); });
  if (id === 'veverka') p.noty.forEach(n => { if (Math.abs(n.t % 1) < 1e-6) out.push([n.t, (n.m > 71 ? n.m : n.m + 12) + 12, 0.6, 0.26]); });
  return out;
}

/** Zahraje píseň s kapelou. Vrací řízení se začátkem v čase Web Audio. */
export function hrajPisen(p, { clenove = [], bpm = p.bpm, nastroj = null, melodie = true, doprovod = false, akordy = null, odpocet = 0, bas = false, hlidat = true, naKonec } = {}) {
  const doba = 60 / bpm, uk = p.takt[1] === 8 ? 1.5 : 1, z = ctx.currentTime + 0.12 + odpocet * uk * doba, ud = []; // v osminových taktech se odpočítává po čtvrťové s tečkou
  for (let i = 0; i < odpocet; i++) ud.push([-(odpocet - i) * uk, () => tik(z - (odpocet - i) * uk * doba, i === 0)]);
  if (nastroj && melodie) p.noty.forEach(n => ud.push([n.t, () => ton(nastroj, n.m, z + n.t * doba, n.d * doba, 0.85, !hlidat)]));
  if (nastroj && bas) p.akordy.forEach(a => ud.push([a.t, () => ton(nastroj, 48 + akordTridy(a.a)[0], z + a.t * doba, a.d * doba, 0.6, !hlidat)]));
  if (nastroj && doprovod) p.akordy.forEach(a => { for (let t = 0; t < a.d - 1e-6; t += p.takt[1] === 8 ? 1.5 : 1) ud.push([a.t + t, () => akord(nastroj, a.a, z + (a.t + t) * doba, doba * 0.95, { sila: 0.42, hrac: !hlidat })]); });
  // Akordy přesně tak, jak je ukazují papírky na dráze.
  if (nastroj && akordy) for (const s of akordy) ud.push([s.t, () => akord(nastroj, s.akord, z + s.t * doba, Math.max(doba, s.d * doba) * 0.95, { sila: 0.42, hrac: !hlidat, nahoru: !!s.nahoru })]);
  for (const c of clenove) for (const [t, m, d, s] of part(c, p)) ud.push([t, m === null ? () => bici(c, z + t * doba, s) : () => hlas(c, m, z + t * doba, d * doba, s, PAN[c])]);
  ud.sort((a, b) => a[0] - b[0]);
  if (hlidat && (clenove.length || nastroj)) hlidej(z + p.delka * doba + 0.3);
  let i = 0, hotovo = false;
  const krok = () => { const h = ctx.currentTime + 0.45; while (i < ud.length && z + ud[i][0] * doba < h) ud[i++][1](); if (!hotovo && ctx.currentTime > z + p.delka * doba + 0.25) { hotovo = true; clearInterval(iv); naKonec?.(); } };
  const iv = setInterval(krok, 90); krok();
  return { zacatek: z, doba, pozice: () => (ctx.currentTime - z) / doba, stop: () => { hotovo = true; clearInterval(iv); ticho(); } };
}
export { analyza };

/** Nepravidelné krátké údery několika dlaní. Stejná hlasitost a zastavení jako u kapely. */
export function potlesk() {
  if (!ctx) return;
  const b = buf('publikum', 1.15, (d, sr) => {
    for (let i = 0; i < 38; i++) {
      const od = Math.floor(Math.random() * sr * .96);
      const sila = (.14 + Math.random() * .18) * (1 - od / sr * .65);
      let pred = 0;
      for (let j = 0; j < sr * .09; j++) {
        const vzorek = Math.random() * 2 - 1;
        d[od + j] += (vzorek - pred * .65) * sila * Math.exp(-j * 54 / sr);
        pred = vzorek;
      }
    }
  });
  const hlas = pust(b, sbKapela, ctx.currentTime, { sila: .48 });
  return () => hlas.stop(.01);
}
