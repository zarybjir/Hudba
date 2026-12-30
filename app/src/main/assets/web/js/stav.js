// Profily a postup hráčů. Vše zůstává v zařízení.
import { den } from './util.js';
import { OSNOVA, VSECHNY_LEKCE, vybava } from './obsah.js';
import * as tr from './trenink.js';
import { HRY, zapisHruP, hvezdyHryP } from './minihry.js';
const KLIC = 'papirova-kapela';
const vychozi = { verze: 1, aktivni: null, profily: [], hlas: true, pruvodce: true, hlasitost: 0.9, nazvy: 'cz', sluchatka: false, posun: 0, vlastni: [], volno: false };
let S;
export function nacti() { try { S = { ...vychozi, ...JSON.parse(localStorage.getItem(KLIC) || '{}') }; } catch { S = { ...vychozi }; } if (!Array.isArray(S.vlastni)) S.vlastni = []; S.vlastni = [...S.vlastni]; S.profily.forEach(p => tr.doplnVetve(p, den())); return S; }
/** Vrací false, když je úložiště plné. */
export const uloz = () => { try { localStorage.setItem(KLIC, JSON.stringify(S)); return true; } catch { return false; } };
export const stav = () => S || nacti();
export const profil = () => stav().profily.find(p => p.id === S.aktivni) || null;
vybava.pedal = () => { const p = S && profil(); return !p || !!p.pedal; };
export const dite = () => profil()?.rezim === 'dite';
export function novyProfil(jmeno, rezim, nastroj, tvar) {
  const p = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), jmeno, rezim, nastroj, tvar, hvezdy: {}, pisne: {}, dny: {}, rekordy: {}, clenove: [], odznaky: [], vyber: {}, techniky: {}, vetve: {}, repertoar: [], zalozen: den() };
  stav().profily.push(p); S.aktivni = p.id; uloz(); return p;
}
export const smazProfil = id => { S.profily = S.profily.filter(p => p.id !== id); if (S.aktivni === id) S.aktivni = S.profily[0]?.id || null; uloz(); };
export const hvezdyLekce = id => profil()?.hvezdy[id] || 0;
export const hvezdCelkem = p => Object.values(p.hvezdy).reduce((a, b) => a + b, 0) + Object.values(p.minihry || {}).reduce((a, b) => a + Math.max(...b.h), 0) + Object.values(p.pisne).reduce((a, b) => a + (b.h || 0), 0);
export const hotovoVKapitole = k => k.lekce.filter(l => hvezdyLekce(l.id) > 0).length;
/** Další kapitola se otevře, až je předchozí větev zvládnutá v tréninku. Vypíná to volný postup v nastavení. */
export function kapitolaOtevrena(n, i) { const ks = OSNOVA[n]; return stav().volno || i === 0 || tr.zvladnuta(profil(), ks[i - 1]) || ks[i].lekce.some(l => hvezdyLekce(l.id) > 0); }
export const lekceOtevrena = (k, i) => !dite() || i === 0 || hvezdyLekce(k.lekce[i - 1].id) > 0 || hvezdyLekce(k.lekce[i].id) > 0;
export function dalsiLekce(n) { for (const k of OSNOVA[n]) for (const l of k.lekce) if (!hvezdyLekce(l.id)) return l; return null; }

export function zapisLekci(id, h) {
  const p = profil(), k = Object.values(OSNOVA).flat().find(x => x.lekce.some(l => l.id === id)), bylo = p.hvezdy[id] || 0;
  p.hvezdy[id] = Math.max(bylo, h);
  let clen = null;
  if (VSECHNY_LEKCE[id].koncert && !p.clenove.includes(k.clen)) { p.clenove.push(k.clen); clen = k.clen; }
  zapisDen('lekce'); const vetev = tr.dokonci(p, VSECHNY_LEKCE[id].nastroj, den()), odznaky = noveOdznaky(); uloz();
  return { vetev, prvni: !bylo, zisk: Math.max(0, h - bylo), clen, odznaky };
}
export function zapisPisen(klic, h, presnost) { const p = profil(), s = p.pisne[klic] || { h: 0, n: 0, p: 0 }; p.pisne[klic] = { h: Math.max(s.h, h), n: s.n + 1, p: Math.max(s.p, presnost) }; p.repertoar = [...(p.repertoar || []), klic].slice(-30); zapisDen('pisne'); const o = noveOdznaky(); uloz(); return o; }
export function zapisDen(co, kolik = 1) { const p = profil(); if (!p) return; const d = p.dny[den()] ||= { s: 0 }; d[co] = (d[co] || 0) + kolik; }
export function pridejCas(s) { zapisDen('s', s); uloz(); }
/** Zapíše minihru. Hvězdy se počítají zvlášť pro každou obtížnost. */
export function zapisHru(n, id, u, h) { const p = profil(), z = zapisHruP(p, n, id, u, h, den()); zapisDen('cviceni'); const odznaky = noveOdznaky(); uloz(); return { ...z, odznaky }; }
export const rekord = (klic, v) => { const p = profil(), byl = p.rekordy[klic] || 0; if (v > byl) p.rekordy[klic] = v; uloz(); return { novy: v > byl && byl > 0, byl }; };

/** Lampiony týdne: který den od pondělí se hrálo. */
export function tyden(p = profil(), ted = new Date()) { const po = new Date(ted); po.setDate(po.getDate() - (po.getDay() + 6) % 7); return Array.from({ length: 7 }, (_, i) => { const d = new Date(po); d.setDate(po.getDate() + i); const z = p.dny[den(d)]; return { den: den(d), sviti: !!z && (z.lekce || z.pisne || z.cviceni >= 3 || z.s >= 180) > 0, dnes: den(d) === den(ted), budouci: den(d) > den(ted) }; }); }

// ── Trénink ──────────────────────────────────────────────
/** Dnešní plán pro nástroj, rozehraný nebo nový. znovu = další kolo. */
export function dnesniTrenink(n, znovu = false) {
  const p = profil(), d = den(), t = p.trenink?.[n]; if (t && !vybava.pedal()) t.kroky = t.kroky.filter((x, i) => i < t.i || !x.l?.pedal); const k = OSNOVA[n][tr.vetev(p, n)].id; if (!znovu && t?.den === d && (t.i || t.vetev === k)) return t;
  (p.trenink ||= {})[n] = tr.naplanuj(p, n, d, { deti: dite() }); uloz(); return p.trenink[n];
}
/** Zapíše krok tréninku a vrátí, co na větvi povyrostlo. */
export function zapisKrok(kr, h) { const p = profil(); zapisDen('cviceni'); const o = kr.tech ? tr.zapis(p, kr, h, den()) : null, od = noveOdznaky(); uloz(); return { ...o, odznaky: od }; }
/** Slabá místa z hraní, viz trenink.js. */
export function zapisSlabiny(n, o) { const p = profil(); if (p) { tr.pripisSlabiny(p, n, o); uloz(); } }
/** Posune plán o krok. První celý trénink dne přinese odměnu: dětem bonbon, v dospělém režimu pivo. */
export const posunTrenink = t => { t.i++; if (t.i >= t.kroky.length) { const p = profil(); p.treninku = (p.treninku || 0) + 1; if (!treninkDnes()) { const c = dite() ? 'bonbon' : 'pivo', o = p.odmeny ||= {}; o[c] = (o[c] || 0) + 1; t.odmena = c + ((o[c] - 1) % DRUHU[c] + 1); } zapisDen('trenink'); } const o = noveOdznaky(); uloz(); return o; };
const DRUHU = { bonbon: 4, pivo: 3 };
/** Kolik odměn hráč nasbíral, všech nebo jednoho druhu. */
export const odmeny = c => c ? profil().odmeny?.[c] || 0 : Object.values(profil().odmeny || {}).reduce((a, b) => a + b, 0);
export const treninkDnes = () => (profil()?.dny[den()]?.trenink || 0) > 0;

export const ODZNAKY = [
  { id: 'prvni', nazev: 'První tón', popis: 'Dokončená první lekce', ma: p => Object.keys(p.hvezdy).length >= 1 },
  { id: 'deset', nazev: 'Deset lekcí', popis: 'Deset dokončených lekcí', ma: p => Object.keys(p.hvezdy).length >= 10 },
  { id: 'trojice', nazev: 'Malá kapela', popis: 'Tři hudebníci v kapele', ma: p => p.clenove.length >= 3 },
  { id: 'orchestr', nazev: 'Celá kapela', popis: 'Dvanáct hudebníků', ma: p => p.clenove.length >= 12 },
  { id: 'velkyorchestr', nazev: 'Velký orchestr', popis: 'Všech osmnáct hudebníků', ma: p => p.clenove.length >= 18 },
  { id: 'lampiony', nazev: 'Rozsvícený týden', popis: 'Pět lampionů v jednom týdnu', ma: p => tyden(p).filter(d => d.sviti).length >= 5 },
  { id: 'hodina', nazev: 'Hodina hudby', popis: 'Šedesát minut hraní', ma: p => minut(p) >= 60 },
  { id: 'vymeny', nazev: 'Rychlé prsty', popis: 'Dvacet výměn akordů za minutu', ma: p => Object.entries(p.rekordy).some(([k, v]) => k.startsWith('vymeny') && v >= 20) },
  { id: 'cista', nazev: 'Bez jediné chyby', popis: 'Písnička zahraná na 100 %', ma: p => Object.values(p.pisne).some(s => s.p >= 1) },
  { id: 'zpevnik', nazev: 'Zpěvník', popis: 'Osm různých písniček', ma: p => Object.keys(p.pisne).length >= 8 },
  { id: 'obojzivelnik', nazev: 'Dva nástroje', popis: 'Lekce na dvou různých nástrojích', ma: p => new Set(Object.keys(p.hvezdy).map(i => i[0]).filter(x => 'ugk'.includes(x))).size > 1 },
  { id: 'hvezdy', nazev: 'Sto hvězd', popis: 'Straka má sto hvězd', ma: p => hvezdCelkem(p) >= 100 },
  { id: 'trenink', nazev: 'Pilné prsty', popis: 'Deset dokončených tréninků', ma: p => (p.treninku || 0) >= 10 },
  { id: 'kvet', nazev: 'Rozkvetlá větev', popis: 'Všechny techniky jedné kapitoly zvládnuté', ma: p => Object.entries(tr.TECHNIKY).some(([, ts]) => ts.every(q => tr.uroven(p, q.id) >= tr.CIL)) },
  { id: 'hravy', nazev: 'Hravé prsty', popis: 'Všech deset miniher vyzkoušených', ma: p => HRY.every(q => ['uke', 'kytara', 'klavir'].some(n => Math.max(...hvezdyHryP(p, n, q.id)) > 0)) },
  { id: 'mistr', nazev: 'Mistr miniher', popis: 'Tři hvězdy v pěti těžkých minihrách', ma: p => HRY.filter(q => ['uke', 'kytara', 'klavir'].some(n => hvezdyHryP(p, n, q.id)[2] >= 3)).length >= 5 },
  { id: 'ucho', nazev: 'Dobré ucho', popis: 'Tři hvězdy ve sluchové hře', ma: p => Object.entries(p.hvezdy).some(([i, h]) => h >= 3 && VSECHNY_LEKCE[i]?.typ === 'sluch') },
];
export const minut = p => Object.values(p.dny).reduce((a, d) => a + (d.s || 0), 0) / 60;
function noveOdznaky() { const p = profil(), n = ODZNAKY.filter(o => !p.odznaky.includes(o.id) && o.ma(p)); n.forEach(o => p.odznaky.push(o.id)); return n; }
