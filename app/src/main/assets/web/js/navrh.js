// Vlastní písničky: návrh (noty a akordy v čase) a jeho převod na píseň, kterou umí hra zahrát.
import { akordTridy, UKE_AKORDY, KLAVIR_AKORDY, trida, cerna } from './nauka.js';
import { tonina, zharmonizuj } from './prepis.js';
import { PISNE } from './pisne.js';
const JM = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'], E = 1e-6;
export const TAKTY = [[4, 4], [3, 4], [2, 4], [6, 8]], DELKY = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
/** Akordy, na které má hra hmat na obou nástrojích. */
export const HRATELNE = Object.keys(UKE_AKORDY).filter(a => KLAVIR_AKORDY[a]);
export const vTaktu = n => n.takt[0] * 4 / n.takt[1];
export const konec = n => n.noty.reduce((s, x) => Math.max(s, x.t + x.d), 0);
/** Nový návrh. Do zpěvníku patří, až když ho hráč potvrdí (koncept). tempoZ říká, odkud je tempo: odhad, noty, nahravka, rucne. */
export const prazdny = () => ({ id: 'v' + Date.now().toString(36), nazev: '', takt: [4, 4], bpm: 90, noty: [], akordy: [], koncept: true, tempoZ: 'odhad' });
export const potvrd = ({ koncept: _, tempoZ: __, ...n }) => n;
/** Obvyklé tempo podle hustoty tónů: písnička z dlouhých tónů mívá rychlejší doby než písnička z osminek. */
export function odhadTempa(n) { if (!n.noty.length) return 90; const hust = n.noty.length / Math.max(1, konec(n) - n.noty[0].t); return Math.max(60, Math.min(168, Math.round(59 / hust ** 0.55) * 2)); }
export const kopie = n => JSON.parse(JSON.stringify(n));

/** Jméno akordu z cizího zápisu (Cmaj7, Db, G/H, Asus4) na tvar, který hra zná. */
export function akordZ(s) {
  const m = /^\s*([A-GH])(#|♯|b|♭|is|es|s(?!u))?\s*(.*)$/.exec(s || ''); if (!m) return null; let z = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 }[m[1]], k = m[3].split('/')[0];
  if (m[2]) { if (m[2] === 's' && !'EA'.includes(m[1])) k = m[2] + k; else z += /#|♯|is/.test(m[2]) ? 1 : -1; } z = trida(z);
  const moll = /^(m(?!aj)|mi|min|-|dim|°|o|ø)/i.test(k) && !/^M/.test(k), sed = /(7|9|11|13)/.test(k) && !/maj|M7|Δ|add|dim|°/.test(k);
  return JM[z] + (moll ? 'm' : sed ? '7' : '');
}
/** Posune melodii i akordy o půltóny. */
export const posun = (n, o) => ({ ...n, noty: n.noty.map(x => ({ ...x, m: x.m + o })), akordy: n.akordy.map(x => ({ ...x, a: JM[(akordTridy(x.a)[0] + o + 120) % 12] + x.a.replace(/^[A-G][#b]?/, '') })) });
/** O kolik půltónů píseň posunout, aby šla hrát: známé akordy, málo černých kláves, od c1 nahoru. */
export function hratelnyPosun(n) {
  if (!n.noty.length) return 0; const ms = n.noty.map(x => x.m), a = Math.min(...ms), b = Math.max(...ms); let nej = 0, cena = 1e9;
  for (let o = 60 - a - 7; o <= 84 - a; o++) {
    const p = posun(n, o); let c = Math.max(0, 60 - a - o) * 3 + Math.max(0, b + o - 76) * 0.6 + p.noty.filter(x => cerna(x.m)).length / ms.length * 9 + Math.abs(o) * 0.04;
    if (p.akordy.length) c += p.akordy.filter(x => !HRATELNE.includes(x.a)).length / p.akordy.length * 14; if (c < cena - E) { cena = c; nej = o; }
  }
  return nej;
}
/** Akordy k melodii podle její tóniny. */
export function doplnAkordy(n) {
  if (!n.noty.length) return { ...n, akordy: [] }; const h = new Float64Array(12); n.noty.forEach(x => { h[trida(x.m)] += Math.min(2, x.d); }); const v = vTaktu(n), t = tonina([...h]);
  return { ...n, akordy: slouc(zharmonizuj(n.noty, v, Math.ceil(konec(n) / v - E) * v, t).map((a, i) => ({ a, t: i * v }))) };
}
/** Stejný akord po sobě se zapisuje jen jednou. */
export const slouc = a => a.slice().sort((x, y) => x.t - y.t).filter((x, i, v) => !i || v[i - 1].a !== x.a);
/** Melodie je jednohlasá: tóny se seřadí, zkrátí před dalším tónem a zaokrouhlí. */
export function uklid(n) {
  const g = x => Math.round(x * 24) / 24, o = n.noty.map(x => ({ ...x, t: g(x.t), d: Math.max(0.125, g(x.d)) })).filter(x => x.t >= -E && Number.isFinite(x.m)).sort((a, b) => a.t - b.t || b.m - a.m), r = [];
  for (const x of o) { const p = r[r.length - 1]; if (p && x.t < p.t + 0.12) continue; if (p) p.d = Math.min(p.d, x.t - p.t); r.push(x); }
  return { ...n, noty: r, akordy: slouc(n.akordy) };
}
/** Celé prázdné takty na začátku se vynechají. */
export function odZacatku(n) { if (!n.noty.length) return n; const v = vTaktu(n), o = Math.floor(n.noty[0].t / v + E) * v; return o ? { ...n, noty: n.noty.map(x => ({ ...x, t: x.t - o })), akordy: slouc([...n.akordy].map(x => ({ ...x, t: Math.max(0, x.t - o) })).sort((a, b) => a.t - b.t).filter((x, i, a) => a[i + 1]?.t !== x.t)) } : n; }

// ── Text ─────────────────────────────────────────────────
const SAM = 'aeiouyáéíóúůýěöüä', SKUP = /^(st[rřvl]?|sk[rlv]?|sp[rl]?|š[tklpn]|[tdkpbghvc][rlř]|ch[rlvř]?|[szš][lnmvt]|[dtk]v)$/;
/** Rozdělí slovo na slabiky. Ručně zapsaný spojovník má přednost. */
export function slabikySlova(w) {
  if (w.includes('-')) return w.split('-').filter(Boolean);
  const l = w.toLowerCase(), jadra = []; let i = 0;
  while (i < l.length) {
    if (SAM.includes(l[i])) { const dva = /^(ou|au|eu)/.test(l.slice(i)) ? 2 : 1; jadra.push([i, i + dva]); i += dva; }
    else { if ('rl'.includes(l[i]) && i > 0 && !SAM.includes(l[i - 1]) && (i + 1 === l.length || !SAM.includes(l[i + 1])) && /\p{L}/u.test(l[i - 1])) jadra.push([i, i + 1]); i++; }
  }
  if (jadra.length < 2) return [w]; const rez = [0];
  for (let k = 1; k < jadra.length; k++) { const a = jadra[k - 1][1], b = jadra[k][0], s = l.slice(a, b); let r = a; if (s.length > 1) { r = b - 1; if (l.slice(b - 2, b) === 'ch') r = b - 2; for (let q = 3; q >= 2; q--) if (s.length > q - 1 && SKUP.test(s.slice(-q)) && (s.length > q || a > 0)) { r = b - q; break; } if (s === 'ch') r = a; } rez.push(r); }
  rez.push(w.length); return rez.slice(1).map((r, k) => w.slice(rez[k], r)).filter(Boolean);
}
/** Text písně na slabiky pro noty: neúplná slova končí spojovníkem, předložka bez samohlásky patří k dalšímu slovu. */
export function slabiky(text) {
  const o = []; let pred = '';
  for (const w of text.trim().split(/\s+/).filter(Boolean)) {
    if (w === '_') { o.push(''); continue; } if (/^[kvszKVSZ]$/.test(w)) { pred += w + '\u00a0'; continue; }
    if (/^[^\p{L}]+$/u.test(w) && o.length) { o[o.length - 1] += w; continue; }
    const s = slabikySlova(w), dal = /-$/.test(w); s.forEach((x, i) => o.push((i ? '' : pred) + x + (i < s.length - 1 || dal ? '-' : ''))); pred = '';
  }
  return o;
}
export const nastavText = (n, text) => { const s = slabiky(text); return { ...n, noty: n.noty.map(({ s: _, ...x }, i) => s[i] ? { ...x, s: s[i] } : x) }; };
/** Zpátky na souvislý text k úpravám. */
export const dejText = n => { const s = n.noty.map(x => x.s || '_'); while (s[s.length - 1] === '_') s.pop(); return s.join(' ').replaceAll('\u00a0', ' '); };

// ── Převod na píseň ──────────────────────────────────────
export function obtiznost(n) {
  const ms = n.noty.map(x => x.m), rozsah = Math.max(...ms) - Math.min(...ms), rychle = n.noty.filter(x => x.d * 60 / n.bpm < 0.4).length / ms.length, cerne = new Set(ms.filter(cerna)).size;
  return Math.max(1, Math.min(5, Math.round(1 + (rozsah > 7) + (rozsah > 12) + Math.min(1, cerne * 0.5) + rychle * 1.6 + (ms.length > 60 ? 0.5 : 0))));
}
const html = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
/** Názvy a slabiky mohou pocházet z cizího souboru, proto se do hry předávají už ošetřené pro HTML. */
export function naPisen(n) {
  const v = vTaktu(n), z = n.noty[0]?.t || 0, delka = Math.max(v, Math.ceil(konec(n) / v - E) * v), ak = slouc(n.akordy).filter(x => x.t < delka - E), min = Math.min(...n.noty.map(x => x.m));
  return { id: n.id, nazev: html(n.nazev || 'Bez názvu'), puvod: 'vlastní písnička', vlastni: true, takt: n.takt, bpm: n.bpm, uroven: obtiznost(n), uke: min < 60 ? Math.ceil((60 - min) / 12) * 12 : 0, vTaktu: v, pred: z > E ? v - z : 0, delka,
    noty: n.noty.map(x => ({ m: x.m, t: x.t, d: x.d, slabika: x.s && html(x.s) })), akordy: ak.map((x, i) => ({ a: x.a, t: x.t, d: (ak[i + 1]?.t ?? delka) - x.t })), slabik: n.noty.filter(x => x.s).length };
}
/** Zaregistruje uložené písničky do hry. */
export function pripojVlastni(seznam) { for (const k of Object.keys(PISNE)) if (PISNE[k].vlastni) delete PISNE[k]; for (const n of seznam) if (n.noty.length && !n.koncept) PISNE[n.id] = naPisen(n); }

// ── Soubor s písničkou ───────────────────────────────────
export const doSouboru = n => JSON.stringify({ format: 'papirova-kapela-pisnicka', verze: 1, nazev: n.nazev, takt: n.takt, bpm: n.bpm, noty: n.noty, akordy: n.akordy });
export function zeSouboru(o) {
  const c = (x, a, b) => typeof x === 'number' && x >= a && x <= b; if (o?.format !== 'papirova-kapela-pisnicka' || !Array.isArray(o.noty) || !Array.isArray(o.akordy)) throw new Error('format');
  const takt = TAKTY.find(t => t.join() === String(o.takt)) || [4, 4];
  return uklid({ ...prazdny(), nazev: String(o.nazev || '').slice(0, 60), takt, ...(c(o.bpm, 30, 240) ? { bpm: Math.round(o.bpm), tempoZ: 'noty' } : {}), noty: o.noty.filter(x => c(x?.m, 24, 108) && c(x.t, 0, 4000) && c(x.d, 0.05, 64)).slice(0, 3000).map(x => ({ m: Math.round(x.m), t: x.t, d: x.d, ...(typeof x.s === 'string' && x.s ? { s: x.s.slice(0, 20) } : {}) })), akordy: o.akordy.filter(x => c(x?.t, 0, 4000) && akordZ(x.a)).slice(0, 1500).map(x => ({ a: akordZ(x.a), t: x.t })) });
}
