// Rozbor zahrané písničky: který takt drhne, spěchá se, nebo zpožďuje. Bez obrazovky, jde zkoušet v Node.
/** Kolik taktů se procvičuje najednou: asi šest až osm dob. */
export const kolikTaktu = p => p.vTaktu >= 3 ? 2 : p.vTaktu >= 2 ? 3 : 4;
/** Úsek k procvičení od taktu od. Má aspoň osm dob, šest tónů a pár různých, jinak se protáhne o další takty, u konce písničky o předchozí. */
export function usek(p, g, od) {
  const n = Math.max(1, Math.round(p.delka / p.vTaktu)), klic = s => s.akord || s.tony.join(), ruz = Math.min(g.some(s => s.akord) ? 2 : 3, new Set(g.map(klic)).size), nejmin = Math.min(6, g.length); let kolik = Math.min(n, kolikTaktu(p)); od = Math.max(0, Math.min(od, n - kolik));
  const staci = () => { const v = g.filter(s => s.t >= od * p.vTaktu - 1e-6 && s.t < (od + kolik) * p.vTaktu - 1e-6); return kolik * p.vTaktu >= 8 - 1e-6 && v.length >= nejmin && new Set(v.map(klic)).size >= ruz; };
  while (kolik < n && !staci()) { if (od + kolik >= n) od--; kolik++; }
  return { od, kolik };
}
/** Známka jednoho místa 0–1. s.om = omyly, s.cek = sekundy čekání navíc, s.odch = odchylka v sekundách, s.ok = trefeno. */
export function potize(s, rezim, deti) {
  if (rezim === 'ceka') return Math.min(1, (s.om || 0) * 0.7 + (s.cek > (deti ? 6 : 4) ? 0.5 : 0));
  return s.ok !== true ? 1 : Math.abs(s.odch || 0) > (deti ? 0.2 : 0.13) ? 0.3 : 0;
}
/** Takty s podílem potíží. Takt bez not má podil null. */
export function takty(p, g, rezim, deti) {
  const o = Array.from({ length: Math.round(p.delka / p.vTaktu) }, (_, i) => ({ i, n: 0, s: 0 }));
  for (const s of g) { const t = o[Math.min(o.length - 1, Math.floor(s.t / p.vTaktu + 1e-6))]; t.n++; t.s += potize(s, rezim, deti); }
  return o.map(t => ({ i: t.i, podil: t.n ? t.s / t.n : null, s: t.s }));
}
export const znamka = podil => podil === null ? 'nic' : podil < 0.13 ? 'dobre' : podil < 0.42 ? 'stredne' : 'spatne';
/** Začátek nejtěžšího úseku, null když nic nedrhne. */
export function tezke(p, ts) {
  const k = Math.min(kolikTaktu(p), ts.length); let nej = null;
  for (let i = 0; i + k <= ts.length; i++) { const u = ts.slice(i, i + k), s = u.reduce((a, t) => a + t.s, 0); if (ts[i].podil !== null && s > (nej?.s || 0) + 1e-9) nej = { i, s }; }
  return nej && nej.s >= 0.65 ? nej.i : null;
}
/** Hraje se dřív, nebo později než tikání? Rozhoduje prostřední odchylka, pár přehmatů ji neovlivní. */
export function tendence(odchylky, deti) {
  if (odchylky.length < 6) return null; const s = [...odchylky].sort((a, b) => a - b), m = s[s.length >> 1], mez = deti ? 0.09 : 0.06;
  return m < -mez ? 'spech' : m > mez ? 'zpozdeni' : null;
}
/** Vyřízne z písničky takty od–od+kolik, časy začínají od nuly. */
export function vyrez(p, g, od, kolik) {
  const a = od * p.vTaktu, b = Math.min(p.delka, a + kolik * p.vTaktu), v = x => x.t >= a - 1e-6 && x.t < b - 1e-6, pos = x => ({ ...x, t: x.t - a, d: Math.min(x.d, b - x.t) });
  const ak = p.akordy.filter(x => x.t < b - 1e-6 && x.t + x.d > a + 1e-6).map(x => { const t = Math.max(x.t, a); return { ...x, t: t - a, d: Math.min(b, x.t + x.d) - t }; });
  return { p: { ...p, noty: p.noty.filter(v).map(pos), akordy: ak, delka: b - a, pred: 0, usek: true }, g: g.filter(v).map(pos) };
}
/** Tempa úseku: nejdřív se čeká na každý tón, potom třikrát rychleji až k cíli. */
export const TEMPA = [null, 0.7, 0.85, 1];
/** Víckrát se úsek za sebou nehraje, ať se daří, nebo ne. */
export const NEJVYS = 6;
/** Povedl se průchod úsekem? Po neúspěšném pokusu se mírně uleví. */
export function cisty({ n, chyb, trefy, rezim, spatne = 0 }) { const smi = Math.floor(n * (spatne >= 1 ? 0.25 : 0.12)); return rezim === 'ceka' ? chyb <= (spatne >= 1 ? 1 : 0) : n - trefy <= smi; }

/** Rytmy doprovodu. Číslo je místo v taktu v dobách, mezi dobami se brnká nahoru. */
export const RYTMY = { dolu: 'Dolů', houpave: 'Dolů a nahoru', ostrov: 'Ostrovní' };
export function rytmy(p) { const o = ['dolu', 'houpave']; if (p.vTaktu === 4) o.push('ostrov'); return o; }
export function vzorRytmu(id, p) {
  if (id === 'ostrov' && p.vTaktu === 4) return [0, 1, 1.5, 2.5, 3, 3.5];
  if (id !== 'houpave' && id !== 'ostrov') return null;
  if (p.takt[1] === 8) return p.vTaktu === 3 ? [0, 1, 1.5, 2.5] : [0, 1];
  return { 4: [0, 1, 1.5, 2, 3, 3.5], 3: [0, 1, 1.5, 2, 2.5], 2: [0, 1, 1.5] }[p.vTaktu] || null;
}
/** Údery doprovodu v rytmu: každý dostane akord, který v tu chvíli platí, a směr. */
export function udery(p, id) {
  const v = vzorRytmu(id, p), o = []; if (!v || !p.akordy.length) return o; const osm = p.takt[1] === 8, od = p.akordy[0].t, konec = Math.max(...p.akordy.map(a => a.t + a.d));
  for (let k = Math.floor(od / p.vTaktu + 1e-6); k * p.vTaktu < konec - 1e-6; k++) for (const x of v) { const t = k * p.vTaktu + x, a = p.akordy.find(q => q.t <= t + 1e-6 && q.t + q.d > t + 1e-6); if (a) o.push({ t, akord: a.a, nahoru: osm ? x % 1.5 !== 0 : x % 1 !== 0 }); }
  for (const a of p.akordy) if (!o.some(u => u.t >= a.t - 1e-6 && u.t < a.t + a.d - 1e-6)) o.push({ t: a.t, akord: a.a, nahoru: false }); // krátký akord mezi údery nesmí zmizet
  o.sort((a, b) => a.t - b.t); return o.map((u, i) => ({ ...u, d: Math.min((o[i + 1]?.t ?? konec) - u.t, 1) }));
}
