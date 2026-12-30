// Minihry bez obrazovky: seznam, místo v plánu a skládání úloh. Kreslí je hry.js na jevišti z arena.js.
import { KYTARA_STRUNY, STRUNY, akordyNastroje } from './nauka.js';

export const UROVNE = ['Snadná', 'Střední', 'Těžká'];
/**
 * vstup: uder = cokoliv ve správnou chvíli, ton = správný tón, akord = správný akord. tezke: 1–5.
 * herec a scena jsou na kartičce hry i na jevišti, co = která dovednost se trénuje, pokyn říká i straka.
 */
export const HRY = [
  { id: 'zajic', nazev: 'Zajíc na cestě', vstup: 'uder', tezke: 1, herec: 'zajicB', scena: 'louka', co: 'Rytmus', pokyn: 'Zahrát cokoliv ve chvíli, kdy překážka doběhne k čáře. Zajíc ji přeskočí.' },
  { id: 'leknin', nazev: 'Přes rybník', vstup: 'ton', tezke: 1, herec: 'zaba', scena: 'rybnik', co: 'Hledání tónů', pokyn: 'Každý leknín má svůj tón. Když zazní, žabka na něj skočí.' },
  { id: 'vez', nazev: 'Dům z papíru', vstup: 'uder', tezke: 2, herec: 'patro3', scena: 'vesnice', co: 'Přesná doba', pokyn: 'Zahrát cokoliv ve chvíli, kdy je patro přesně nad domem.' },
  { id: 'racek', nazev: 'Racek a obruče', vstup: 'ton', tezke: 2, herec: 'racekL', scena: 'molo', co: 'Výška tónů', pokyn: 'Vysoký tón racka zvedne, hluboký ho spustí. Cílem je proletět obručí.' },
  { id: 'jablka', nazev: 'Medvěd a jablka', vstup: 'ton', tezke: 2, herec: 'medvedK', scena: 'podzim', co: 'Tóny v rytmu', pokyn: 'Zahrát tón jablka ve chvíli, kdy doletí ke koši. Shnilá jablka nechat spadnout.' },
  { id: 'vlak', nazev: 'Vláček a mosty', vstup: 'akord', tezke: 3, herec: 'vlacek', scena: 'statek', co: 'Výměna akordů', pokyn: 'Akord u semaforu spustí most. Zahrát ho dřív, než vláček dojede.' },
  { id: 'straz', nazev: 'Noční hlídka', vstup: 'ton', tezke: 3, herec: 'duch', scena: 'tabor', co: 'Rychlé čtení', pokyn: 'Každý duch má svůj tón. Zahraný tón ho zažene dřív, než sfoukne oheň.' },
  { id: 'sane', nazev: 'Závod na saních', vstup: 'ton', tezke: 4, herec: 'vlkS', scena: 'hory', co: 'Plynulé běhy', pokyn: 'Tóny na vlajkách zahrát jeden po druhém. Sněhová koule je v patách.' },
  { id: 'ozvena', nazev: 'Soví lampiony', vstup: 'ton', tezke: 4, herec: 'sova', scena: 'haj', co: 'Hudební paměť', pokyn: 'Sova rozsvítí řadu lampionů. Potom celou řadu zahrát po ní.' },
  { id: 'drak', nazev: 'Dračí hrad', vstup: 'ton', tezke: 5, herec: 'drakV', scena: 'hrad', co: 'Velké finále', pokyn: 'Ohnivou kouli odrazí její tón, zahraný přesně u štítu.' },
];
export const HRA = Object.fromEntries(HRY.map(h => [h.id, h]));

/** Zastávky na mapě: po kolikáté lekci se hra objeví a v jaké obtížnosti. Kapitolu neblokují, jsou navíc. */
const strunne = [[['zajic', 0], ['vez', 0]], [['leknin', 0], ['racek', 0]], [['vlak', 0], ['jablka', 0]], [['straz', 1], ['ozvena', 1]], [['zajic', 2], ['sane', 1]], [['vez', 2], ['drak', 2]]];
const klaves = [[['zajic', 0], ['leknin', 0]], [['racek', 0], ['vez', 0]], [['jablka', 0], ['straz', 0]], [['vlak', 0], ['ozvena', 1]], [['sane', 1], ['racek', 2]], [['drak', 2], ['zajic', 2]]];
export const PLAN = {};
for (const [p, r] of [['u', strunne], ['g', strunne], ['k', klaves]]) r.forEach((x, i) => { PLAN[p + (i + 1)] = x.map(([hra, u], j) => ({ hra, u, po: j ? 5 : 3 })); });

// ── Tóny a akordy ────────────────────────────────────────
const ZE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, m = s => s.split(' ').map(x => ZE[x[0]] + 12 * (+x[1] + 1));
const TONY = {
  uke: [m('C4 E4 A4'), m('C4 D4 E4 F4 G4'), m('C4 D4 E4 F4 G4 A4')], kytara: [m('G3 B3 E4'), m('C4 D4 E4 F4 G4'), m('G3 A3 B3 C4 D4 E4 F4 G4')], klavir: [m('C4 D4 E4'), m('C4 D4 E4 F4 G4'), m('C4 D4 E4 F4 G4 A4 B4 C5')],
};
/**
 * Tóny hry podle obtížnosti. umi = rozsah, který hráč zná z lekcí: ve snadné hře se drží jeho tónů,
 * jinak by začátečník na pražcích hledal něco, co ještě neviděl. leva = levá ruka na klavíru.
 */
export function tonyHry(n, u, { umi = null, leva = false } = {}) {
  const t = TONY[n][u]; if (n === 'klavir' && leva) return m('C3 D3 E3 F3 G3').slice(0, u ? 5 : 3);
  if (n !== 'klavir' && u === 0 && umi && umi[1] >= 67) return m('C4 D4 E4 F4 G4').slice(0, 4); // prázdné struny už jsou moc lehké
  return t;
}
/** Je sada z prázdných strun? Podle toho hmatník ukáže G na prázdné struně ukulele. */
export const prazdne = (n, t) => n !== 'klavir' && t.every(x => (n === 'uke' ? STRUNY : KYTARA_STRUNY).includes(x));
const AKORDY = { uke: ['C', 'Am', 'F', 'G7'], kytara: ['Em', 'Am', 'D', 'G'], klavir: ['C', 'F', 'G7', 'Am'] };
/** Akordy hry: nejdřív ty, které hráč zná, a doplní se základními. */
export function akordyHry(n, u, znam = []) { const jde = akordyNastroje(n), a = [...new Set([...AKORDY[n].filter(x => znam.includes(x)), ...AKORDY[n]])].filter(x => jde[x]); return a.slice(0, 2 + u); }

// ── Skládání úloh ────────────────────────────────────────
const vyb = (r, a) => a[Math.floor(r() * a.length)];
/** Melodie po malých krocích: skoky jen občas, stejný tón nikdy dvakrát za sebou. */
export function melodie(t, n, r = Math.random, skok = 0.25) {
  let i = Math.floor(r() * t.length); const o = [];
  for (let k = 0; k < n; k++) { o.push(t[i]); let j; do j = r() < skok ? Math.floor(r() * t.length) : i + (r() < 0.5 ? 1 : -1); while (j < 0 || j >= t.length || j === i); i = j; } return o;
}
/** Běhy nahoru a dolů, jaké se cvičí na stupnicích. */
export function behy(t, n, r = Math.random) {
  const o = []; let i = 0, s = 1;
  while (o.length < n) { const d = Math.min(t.length, 3 + Math.floor(r() * 3)); for (let k = 0; k < d && o.length < n; k++) { if (o.at(-1) !== t[i]) o.push(t[i]); if (i + s < 0 || i + s >= t.length) s = -s; i += s; } if (r() < 0.35) s = -s; if (i + s < 0 || i + s >= t.length) s = -s; } return o;
}
/** Doby úderů v taktech. Těžší úroveň má kratší mezery a noty mezi dobami. */
const TAKTY = { rytmus: [[[0, 2], [0, 2], [0, 1, 2]], [[0, 1, 2], [0, 2, 3], [0, 1, 3], [0, 2]], [[0, 1, 1.5, 2], [0, 0.5, 1, 2], [0, 1.5, 2, 3], [0, 1, 2, 2.5], [0, 1.5, 3]]], tony: [[[0, 2]], [[0, 2], [0, 1, 2], [0, 2, 3]], [[0, 1, 2], [0, 1, 2, 3], [0, 2, 2.5], [0, 1, 3]]] };
export function doby(druh, u, taktu, r = Math.random) { return Array.from({ length: taktu }, (_, i) => vyb(r, i ? TAKTY[druh][u] : TAKTY[druh][u].slice(0, 1)).map(d => i * 4 + d)).flat(); }

/** Kolik se čeká, na dítě o něco déle. */
const volneji = (x, deti) => x * (deti ? 1.2 : 1);
/**
 * Celá úloha hry. Vrací { bpm, okno, kroky } a k tomu, co potřebuje konkrétní hra. Kroky mají t (doba) a podle hry m (tón) nebo a (akord).
 * okno = o kolik sekund se smí úder minout.
 */
export function uloha(id, n, u, { r = Math.random, deti = false, umi = null, akordy = [], leva = false } = {}) {
  const t = tonyHry(n, u, { umi, leva }), okno = [0.36, 0.3, 0.25][u] + (deti ? 0.05 : 0), bpm = b => Math.round(b / (deti ? 1.15 : 1)), spolu = { tony: t, okno };
  const casovane = (druh, taktu) => { const d = doby(druh, u, taktu, r), mel = melodie(t, d.length, r); return d.map((x, i) => ({ t: x, m: mel[i] })); };
  if (id === 'zajic') return { okno, bpm: bpm([80, 88, 96][u]), kroky: doby('rytmus', u, [8, 9, 9][u], r).map(x => ({ t: x })) };
  if (id === 'leknin') return { ...spolu, kroky: melodie(t, [10, 13, 16][u], r).map(x => ({ m: x })), cas: u ? volneji([0, 7, 4.5][u], deti) : 0 };
  if (id === 'vez') return { okno, bpm: bpm([84, 88, 92][u]), pulka: [2, 2, 1][u], kroky: Array.from({ length: [8, 10, 12][u] }, () => ({})) };
  if (id === 'racek') { const mel = melodie(t, [10, 13, 16][u], r, 0.4), d = [4, 3, 2][u]; return { ...spolu, bpm: bpm([84, 88, 84][u]), kroky: mel.map((x, i) => ({ t: 2 + i * d, m: x })) }; }
  if (id === 'jablka') { const k = casovane('tony', [7, 7, 8][u]); if (u) k.forEach((x, i) => { if (i > 2 && r() < 0.17 && !k[i - 1].shnile) x.shnile = true; }); return { ...spolu, bpm: bpm([72, 76, 84][u]), kroky: k }; }
  if (id === 'vlak') { const a = akordyHry(n, u, akordy); let p = null; return { akordy: a, cas: volneji([8, 6.5, 5][u], deti), kroky: Array.from({ length: [6, 8, 10][u] }, () => { let x; do x = vyb(r, a); while (x === p); return { a: (p = x) }; }) }; }
  if (id === 'straz') { const N = [12, 16, 22][u], d = volneji([3.2, 2.5, 1.8][u], deti); return { ...spolu, let: volneji([9, 8, 7][u], deti), kroky: melodie(t, N, r, 0.6).map((x, i) => ({ s: i * d * (1 - 0.25 * i / N), m: x })) }; }
  if (id === 'sane') return { ...spolu, rychlost: [0.42, 0.62, 0.9][u] / (deti ? 1.3 : 1), kroky: behy(t, [20, 28, 36][u], r).map(x => ({ m: x })) };
  if (id === 'ozvena') return { ...spolu, od: 2, po: [5, 6, 8][u], potme: u === 2, kroky: melodie(t.slice(0, 5), [5, 6, 8][u], r, 0.5).map(x => ({ m: x })) };
  if (id === 'drak') return { ...spolu, bpm: bpm([72, 80, 88][u]), srdci: 5, kroky: casovane('tony', [7, 7, 8][u]) };
  throw new Error('neznámá hra ' + id);
}
/** Hvězdy podle podílu povedených kroků. Zahrát něco navíc se počítá jen málo. */
export function hvezdyHry(dobre, celkem, navic = 0, deti = false) { const p = (dobre - Math.max(0, navic - celkem * 0.1) * 0.25) / (celkem || 1); return p >= (deti ? 0.84 : 0.9) ? 3 : p >= (deti ? 0.55 : 0.65) ? 2 : 1; }

// ── Postup hráče ─────────────────────────────────────────
// p.minihry['uke:zajic'] = { h: [hvězdy podle obtížnosti], n: kolikrát, posl: den }
export const klicHry = (n, id) => `${n}:${id}`;
export const zapisHruP = (p, n, id, u, h, dnes) => { const s = (p.minihry ||= {})[klicHry(n, id)] ||= { h: [0, 0, 0], n: 0 }, bylo = s.h[u]; s.h[u] = Math.max(bylo, h); s.n++; s.posl = dnes; return { zlepseni: s.h[u] > bylo, prvni: s.n === 1 }; };
export const hvezdyHryP = (p, n, id) => p?.minihry?.[klicHry(n, id)]?.h || [0, 0, 0];
/** Doporučená obtížnost: první, která ještě nemá aspoň dvě hvězdy. */
export const doporucena = (p, n, id) => { const i = hvezdyHryP(p, n, id).findIndex(x => x < 2); return i < 0 ? 2 : i; };
/** Hra do tréninku: z už otevřených zastávek ta nejdéle nehraná. */
export function hraDoTreninku(p, n, kapitoly, { r = Math.random } = {}) {
  const k = kapitoly.flatMap(q => PLAN[q.id].filter(x => (p.hvezdy[`${q.id}-${x.po}`] || 0) > 0)); if (!k.length) return null; const vid = new Map(); k.forEach(x => vid.set(x.hra, Math.max(x.u, vid.get(x.hra) ?? 0)));
  const s = [...vid].map(([hra, u]) => ({ hra, u: Math.min(u, Math.max(doporucena(p, n, hra), u - 1)), kdy: p.minihry?.[klicHry(n, hra)]?.posl || '', x: r() })).sort((a, b) => a.kdy < b.kdy ? -1 : a.kdy > b.kdy ? 1 : a.x - b.x)[0]; return { hra: s.hra, u: s.u };
}
