// Názorné obrázky k technice hry: 3D scéna z Blenderu (tools/grafika/vyklad.py) a nad ní ostré popisky.
// Místa pro popisky počítá Blender ze scény, takže sedí na struny, klávesy i prsty.
import { MISTA } from './kresby-data.js';
import { KLAVIR_AKORDY, STRUNNE, akordTridy, barva, nazev, nazevAkordu, cerna, midi, stupen } from './nauka.js';
import { osnova } from './noty.js';

const T = (x, y, t, v = 22, f = '#1a2138', x2 = '') => `<text x="${x}" y="${y}" font-size="${v}" fill="${f}" text-anchor="middle" class="kt" ${x2}>${t}</text>`;
const L = (d, f, w, x = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const puntik = (x, y, r, f, t, tf = '#fff') => `<circle cx="${x + 1}" cy="${y + 2.500}" r="${r}" fill="#0d1430" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="#fff" stroke-width="2"/>${t !== undefined ? T(x, y + r * 0.38, t, r * 1.15, tf) : ''}`;
/** Klaviatura: zv = {midi: {t, f}}. */
export function klaviatura(od, po, x, y, w, vy, zv = {}, jmena = false) {
  const b = []; for (let m = od; m <= po; m++) if (!cerna(m)) b.push(m);
  const s = w / b.length; let o = `<rect x="${x - 6}" y="${y - 12}" width="${w + 12}" height="${vy + 18}" rx="7" fill="#28304C"/>`, c = '';
  b.forEach((m, i) => { const z = zv[m], X = x + i * s; o += `<rect x="${X + 1}" y="${y}" width="${s - 2}" height="${vy}" rx="5" fill="${z?.plna ? z.f : '#FDFDFA'}" stroke="#C9CFDF" stroke-width="1"/>`; if (z) o += puntik(X + s / 2, y + vy - s * 0.5, s * 0.36, z.f || barva(m), z.t ?? nazev(m)); else if (jmena) o += T(X + s / 2, y + vy - 10, nazev(m), s * 0.4, '#8790AD'); });
  for (let m = od; m <= po; m++) if (cerna(m)) { const i = stupen(m) - stupen(od) + 1, X = x + i * s - s * 0.3, z = zv[m]; c += `<rect x="${X}" y="${y - 2}" width="${s * 0.6}" height="${vy * 0.62}" rx="4" fill="${z?.plna ? z.f : '#1a2138'}"/>`; if (z) c += puntik(X + s * 0.3, y + vy * 0.62 - s * 0.42, s * 0.3, z.f || barva(m), z.t ?? ''); }
  return o + c;
}
/** Svislý diagram akordu na strunném nástroji. Křížek nad strunou: nehraje se. */
export function diagram(a, n = 'uke', { sirka = 200 } = {}) {
  const { struny: STRUNY, jmena: JMENA_STRUN, akordy, sily } = STRUNNE[n], u = akordy[a], N = STRUNY.length, d = N > 4 ? 27 : 40, w = (N - 1) * d, R = N > 4 ? 12.8 : 15.5, P = 4, x = i => 40 + i * d, y = p => 52 + p * 44; if (!u) return '';
  let s = `<rect x="34" y="46" width="${w + 12}" height="8" rx="3" fill="#1a2138"/>`;
  for (let p = 1; p <= P; p++) s += `<path d="M40 ${y(p)}H${40 + w}" stroke="#8790AD" stroke-width="3"/>`;
  for (let i = 0; i < N; i++) s += `<path d="M${x(i)} 52V${y(P)}" stroke="#5B6484" stroke-width="${N > 4 ? sily[i] : [2.6, 4, 3.4, 2.6][i]}"/>`;
  const bar = u.prsty.map((p, i) => [p, i]).filter(([p, i], _, v) => p && v.filter(q => q[0] === p && u.hmat[q[1]] === u.hmat[i]).length > 1);
  if (bar.length) { const i = bar.map(q => q[1]), p = u.hmat[i[0]]; s += `<rect x="${x(Math.min(...i)) - 15}" y="${y(p) - 37}" width="${(Math.max(...i) - Math.min(...i)) * d + 30}" height="30" rx="15" fill="${barva(STRUNY[i[0]] + p)}" opacity=".6"/>`; }
  u.hmat.forEach((p, i) => { const m = STRUNY[i] + p; if (p > 0) s += puntik(x(i), y(p) - 22, R, barva(m), u.prsty[i]); else if (p < 0) s += `<path d="M${x(i) - 7} 25l14 14m0-14l-14 14" stroke="#C4402B" stroke-width="3.500" stroke-linecap="round"/>`; else s += `<circle cx="${x(i)}" cy="32" r="${N > 4 ? 7 : 8}" fill="none" stroke="#5B6484" stroke-width="3"/>`; s += T(x(i), y(P) + 24, JMENA_STRUN[i], 17, '#5B6484'); });
  return `<svg class="diagram" viewBox="14 14 ${w + 52} 250" width="${sirka}" aria-hidden="true">${s}</svg>`;
}
const vlozSvg = (svg, x, y, w, hh) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${hh}" `);
/** Štítek s textem. Šířka se odhaduje z počtu znaků, nadpisové písmo je široké. */
const stit = (x, y, t, { f = '#fffdf6', c = '#1a2138', v = 21 } = {}) => { const w = Math.max(v * 1.8, [...String(t)].length * v * 0.56 + v * 1.1), h = v * 1.75; return `<rect x="${x - w / 2}" y="${y - h / 2 + 3}" width="${w}" height="${h}" rx="${h / 2}" fill="#1a2138" opacity=".22"/><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>` + T(x, y + v * 0.35, t, v, c); };
/** Vodicí čára od štítku k místu v obrázku. */
const vede = (x, y, [a, b], f = '#fffdf6') => L(`M${x} ${y}L${a} ${b}`, '#1a2138', 7, 'opacity=".22" transform="translate(0 2)"') + L(`M${x} ${y}L${a} ${b}`, f, 4) + `<circle cx="${a}" cy="${b}" r="8" fill="${f}" stroke="#1a2138" stroke-width="3"/>`;
/** Výrazná šipka s bílým lemem. */
const sipka = (d, konec, uhel, f = '#E5432D', w = 9) => { const q = a => `${konec[0] - w * 2.1 * Math.cos(uhel + a)} ${konec[1] - w * 2.1 * Math.sin(uhel + a)}`, h = `M${q(0.62)}L${konec[0]} ${konec[1]}L${q(-0.62)}`; return L(d + h, '#fffdf6', w + 7) + L(d + h, f, w); };
const rovna = (x1, y1, x2, y2, f, w) => sipka(`M${x1} ${y1}L${x2} ${y2}`, [x2, y2], Math.atan2(y2 - y1, x2 - x1), f, w);
const kol = ([x, y], t, f, r = 19) => puntik(x, y, r, f, t);
/** Struny s písmeny vějířem vpravo. */
const pismena = (M, x, y0, krok, n = 'uke') => STRUNNE[n].jmena.map((j, i) => vede(x, y0 + i * krok, M['st' + i], barva(STRUNNE[n].struny[i])) + kol([x, y0 + i * krok], j, barva(STRUNNE[n].struny[i]), n === 'uke' ? 22 : 19)).join(''), S = STRUNNE.uke.struny, SK = STRUNNE.kytara.struny;
/** Názvy tónů nahoře na klávesách, aby je nezakryla ruka. */
const nahore = (M, noty, y = 32) => noty.map(m => kol([320 + (M[m][0] - 320) * 0.965, y], nazev(m), barva(m), 18)).join('');
const klavesy = (M, noty, dy = 0) => noty.map(m => kol([M[m][0], M[m][1] + dy], nazev(m), barva(m), 18)).join('');
const prsty = (M, p, dvoj) => Object.entries(dvoj).map(([i, m]) => kol(M[p + i], i, barva(m), 16)).join('');
const PET = { 1: 60, 2: 62, 3: 64, 4: 65, 5: 67 }, PETL = { 5: 48, 4: 50, 3: 52, 2: 53, 1: 55 };
export const BARVY_PRSTU = ['', '#E5432D', '#F28A1E', '#58B043', '#3E79DB', '#9A5AD0'];

const O = {
  drzeni: M => vede(92, 250, M.loket) + stit(92, 250, 'loket') + vede(470, 132, M.krk) + stit(478, 118, 'krk'),
  krk: M => vede(128, 104, M.rameno) + stit(122, 92, 'volné rameno') + sipka(`M${M.telo[0] + 120} ${M.telo[1] + 30}Q${M.hlava[0] + 40} ${M.hlava[1] + 40} ${M.hlava[0] + 34} ${M.hlava[1] - 34}`, [M.hlava[0] + 34, M.hlava[1] - 34], -1.65) + stit(M.hlava[0] + 14, M.hlava[1] - 72, 'nahoru'),
  palec: M => rovna(M.kam[0] + 44, M.odkud[1] - 34, M.kam[0] + 44, M.kam[1] + 34) + vede(M.misto[0] + 90, 318, [M.kam[0] + 14, M.kam[1] + 12]) + stit(M.misto[0] + 104, 318, 'nejlepší místo'),
  struny: M => pismena(M, 566, 88, 60),
  koliky: M => { const [x, y] = M.kolik; return sipka(`M${x - 66} ${y + 26}A60 46 0 0 1 ${x - 28} ${y - 46}`, [x - 28, y - 46], -0.35, '#58B043', 8) + vede(150, 92, [x - 74, y - 6]) + stit(150, 92, 'po malých kouscích'); },
  pima: M => vede(418, 96, M.p) + kol([418, 96], 'p', barva(S[1]), 23) + vede(352, 300, M.i) + kol([352, 300], 'i', barva(S[2]), 23) + vede(262, 312, M.m) + kol([262, 312], 'm', barva(S[3]), 23) + pismena(M, 572, 84, 56),
  doba: M => [1, 2, 3, 4].map(i => T(M['d' + i][0], M['d' + i][1] + 15, i, 44, '#fff')).join(''),
  pomlka: M => [1, 2, 4].map(i => T(M['d' + i][0], M['d' + i][1] + 17, i, 50, '#fff')).join('') + stit(M.d3[0], M.d3[1] + 92, 'ticho', { v: 24 }),
  delky: M => [[1, '1 doba'], [2, '2 doby'], [4, '4 doby']].map(([d, t]) => stit(M['n' + d][0], M['n' + d][1] + 48, t, { v: 23 })).join(''),
  osminky: M => [['a', '1'], ['b', '1'], ['c', 'a']].map(([k, t]) => stit(M[k][0], M[k][1] + 72, t, { v: 28 })).join(''),
  vyska: M => [60, 64, 67, 69].map((m, i) => T(M['n' + i][0], M['n' + i][1] + 11, nazev(m), 31, '#fff')).join(''),
  vyskaK: M => L('M150 62H470', '#fffdf6', 16) + rovna(150, 62, 478, 62, '#3E79DB', 9) + stit(92, 62, 'nízko', { v: 24 }) + stit(552, 62, 'vysoko', { v: 24 }),
  prstyL: M => [1, 2, 3, 4].map(i => kol(M['s' + (i + 1)], i, BARVY_PRSTU[i], 19)).join(''),
  prstyP: M => ['L', 'P'].map(r => [1, 2, 3, 4, 5].map(i => kol(M[r + 's' + i], i, BARVY_PRSTU[i], 17)).join('')).join('') + stit(82, 316, 'levá') + stit(558, 316, 'pravá'),
  prazec: M => stit(M.pr1[0], M.pr1[1] - 8, 1) + stit(M.pr2[0], M.pr2[1] - 8, 2, { f: '#58B043', c: '#fff' }) + stit(M.pr3[0], M.pr3[1] - 8, 3) + vede(190, 312, [M.prst2[0] - 26, M.prst2[1] + 2]) + stit(190, 312, 'těsně za pražcem', { f: '#58B043', c: '#fff' }),
  tab: M => tabulka(M, 'uke'), kyTab: M => tabulka(M, 'kytara'),
  vymena: () => stit(160, 44, 'C', { v: 30, f: barva(60), c: '#fff' }) + stit(480, 44, nazevAkordu('Am'), { v: 30, f: barva(69), c: '#fff' }) + rovna(262, 292, 380, 292, '#E5432D', 9) + rovna(380, 326, 262, 326, '#3E79DB', 9),
  dolunahoru: M => ['1', 'a', '2', 'a'].map((t, i) => stit(M['s' + i][0], M['s' + i][1] + 14, t, { v: 27 })).join(''),
  ostrovni: M => ['1', '2', 'a', '3', 'a', '4', 'a'].map((t, i) => stit(M['s' + i][0], M['s' + i][1] + 14, t, { v: 24, ...(i === 3 ? { f: '#b9dedb', c: '#4a7f80' } : {}) })).join('') + `<path d="M${M.s3[0]} 100V244" stroke="#fffdf6" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 20"/>`,
  durmoll: M => stit(M.dur[0], M.dur[1], 'dur', { v: 30 }) + stit(M.moll[0], M.moll[1], 'moll', { v: 30 }),
  zpev: () => '', ucho: () => '',
  triakordy: () => tri(['C', 'F', 'G7'], 'uke'), kyTriakordy: () => tri(['D', 'G', 'A7'], 'kytara'),
  schody: M => [60, 62, 64, 65, 67, 69, 71, 72].map(m => T(M[m][0], M[m][1] - 3, nazev(m), 29, '#fff')).join(''),
  houpani: M => [1, 2, 3, 4, 5, 6].map(i => T(M['d' + i][0], M['d' + i][1] + (i % 3 === 1 ? 12 : 9), i, i % 3 === 1 ? 33 : 26, i % 3 === 1 ? '#fff' : '#1a2138')).join(''),
  dynamika: M => stit(M.p[0], M.p[1] - 14, 'p', { v: 34, c: '#3E79DB' }) + stit(M.f[0] - 100, M.f[1] + 26, 'f', { v: 40, c: '#E5432D' }) + stit(M.p[0] + 14, 316, 'potichu', { v: 23 }) + stit(M.f[0] - 30, 332, 'hlasitě', { v: 23 }),
  sezeni: M => rovna(M.zada0[0] - 22, M.zada0[1], M.zada1[0] - 22, M.zada1[1], '#58B043', 9) + vede(120, 326, M.nohy) + stit(120, 326, 'nohy na zemi') + stit(M.zada1[0] - 14, M.zada1[1] - 30, 'rovná záda') + vede(404, 104, M.loket) + stit(420, 104, 'loket'),
  ruka: M => vede(450, 306, [M.micek[0] + 12, M.micek[1] + 14]) + stit(450, 306, 'jako kolem míčku'),
  cerne: M => [['d1', 2, '#E5432D'], ['t1', 3, '#3E79DB'], ['d2', 2, '#E5432D'], ['t2', 3, '#3E79DB']].map(([k, t, f]) => kol([M[k][0], M[k][1] - 36], t, f, 23)).join(''),
  najdiC: M => klavesy(M, [60, 72]) + rovna(M[60][0], 20, M[60][0], 62) + rovna(M[72][0], 20, M[72][0], 62),
  padani: M => [60, 64, 67, 69].map(m => T(M['b' + m][0], M['b' + m][1] + 10, nazev(m), 25, '#fff')).join(''),
  petprstu: M => nahore(M, Object.values(PET)) + prsty(M, 'P', PET),
  levaruka: M => nahore(M, Object.values(PETL)) + prsty(M, 'L', PETL) + stit(110, 322, 'levá ruka'),
  oberuce: M => prsty(M, 'L', PETL) + prsty(M, 'P', PET) + stit(70, 322, 'levá') + stit(570, 322, 'pravá'),
  legato: M => prsty(M, 'P', { 1: 60, 2: 62, 3: 64 }) + L(`M${M.P1[0]} ${M.P1[1] - 34}Q${M.P2[0] - 30} ${M.P2[1] - 74} ${M.P3[0]} ${M.P3[1] - 30}`, '#fffdf6', 13) + L(`M${M.P1[0]} ${M.P1[1] - 34}Q${M.P2[0] - 30} ${M.P2[1] - 74} ${M.P3[0]} ${M.P3[1] - 30}`, '#1a2138', 6),
  staccato: M => prsty(M, 'p', { 1: 60, 2: 62, 3: 64 }) + rovna(500, 250, 500, 130, '#E5432D', 10) + stit(500, 292, 'odskok'),
  rozlozeny: M => nahore(M, [60, 64, 67]) + prsty(M, 'P', { 1: 60, 3: 64, 5: 67 }),
  palecpod: M => prsty(M, 'p', { 2: 62, 3: 64 }) + sipka(`M${M[60][0] - 40} ${M[60][1] + 30}Q${M[62][0]} ${M[62][1] + 86} ${M[65][0] - 6} ${M[65][1] + 22}`, [M[65][0] - 6, M[65][1] + 22], -0.75) + `<circle cx="${M[65][0]}" cy="${M[65][1] - 6}" r="22" fill="none" stroke="#fffdf6" stroke-width="4" stroke-dasharray="7 6"/>` + kol([M[65][0], M[65][1] - 6], 1, barva(65), 17),
  krizek: M => posuvka(M, 65, 66, '♯', '#2FA673', 'Fis'),
  becko: M => posuvka(M, 71, 70, '♭', '#6A64D6', 'B'),
  kyDrzeni: M => vede(92, 262, M.loket) + stit(92, 262, 'loket') + vede(M.krk[0] - 6, M.krk[1] - 74, M.krk) + stit(M.krk[0] - 2, M.krk[1] - 88, 'krk') + vede(96, 334, [208, 338]) + stit(96, 334, 'pravé stehno'),
  kyKrk: M => vede(128, 104, M.rameno) + stit(122, 92, 'volné rameno') + sipka(`M${M.hlava[0] - 40} ${M.hlava[1] + 96}Q${M.hlava[0] + 34} ${M.hlava[1] + 60} ${M.hlava[0] + 30} ${M.hlava[1] - 30}`, [M.hlava[0] + 30, M.hlava[1] - 30], -1.65) + stit(M.hlava[0] - 6, M.hlava[1] - 64, 'nahoru'),
  kyPalec: M => rovna(M.kam[0] + 52, M.odkud[1] - 34, M.kam[0] + 52, M.kam[1] + 34) + vede(M.misto[0] + 90, 324, [M.kam[0] + 14, M.kam[1] + 12]) + stit(M.misto[0] + 104, 324, 'nejlepší místo'),
  kyStruny: M => pismena(M, 572, 62, 47, 'kytara'),
  kyKoliky: M => { const [x, y] = M.kolik; return sipka(`M${x - 66} ${y + 26}A60 46 0 0 1 ${x - 28} ${y - 46}`, [x - 28, y - 46], -0.35, '#58B043', 8) + vede(150, 92, [x - 74, y - 6]) + stit(150, 92, 'po malých kouscích'); },
  kyPima: M => ['p', 'i', 'm', 'a'].map((j, i) => { const [x, y] = [[452, 78], [372, 318], [288, 326], [204, 318]][i], f = barva(SK[[1, 3, 4, 5][i]]); return vede(x, y, M[j], f) + kol([x, y], j, f, 22); }).join('') + pismena(M, 584, 66, 46, 'kytara'),
  kyPrazec: M => stit(M.pr1[0], M.pr1[1] - 8, 1) + stit(M.pr2[0], M.pr2[1] - 8, 2, { f: '#58B043', c: '#fff' }) + stit(M.pr3[0], M.pr3[1] - 8, 3) + vede(190, 312, [M.prst2[0] - 26, M.prst2[1] + 2]) + stit(190, 312, 'těsně za pražcem', { f: '#58B043', c: '#fff' }),
  kyVymena: () => stit(160, 44, nazevAkordu('Em'), { v: 28, f: barva(64), c: '#fff' }) + stit(480, 44, nazevAkordu('Am'), { v: 28, f: barva(69), c: '#fff' }) + rovna(262, 292, 380, 292, '#E5432D', 9) + rovna(380, 326, 262, 326, '#3E79DB', 9),
  pedal: M => rovna(M.p2[0] + 78, 120, M.p2[0] + 78, 214) + stit(M.p2[0] + 78, 88, 'pravý'),
};
const tabulka = (M, n) => ['t0', 't1', 't2', 't3'].map(k => T(M[k][0], M[k][1] + (n === 'uke' ? 12 : 10), M[k][2], n === 'uke' ? 34 : 28, '#fff')).join('') + rovna(560, 316, 430, 316, '#E5432D', 9) + STRUNNE[n].jmena.map((j, i) => kol([M['st' + i][0] - 8, M['st' + i][1]], j, barva(STRUNNE[n].struny[i]), n === 'uke' ? 17 : 15)).join('');
const tri = (as, n) => as.map((a, i) => { const x = 130 + i * 190; return T(x, 72, nazevAkordu(a), 36, barva(60 + akordTridy(a)[0])) + vlozSvg(diagram(a, n), x - 80, 84, 160, 226); }).join('');
function posuvka(M, b, c, z, f, t) { const x = M.b, y = M.c, s = b === 65 ? 1 : -1; return kol([x[0], x[1]], nazev(b), barva(b), 21) + kol([y[0], y[1] + 10], t, barva(c), t.length > 1 ? 24 : 21) + sipka(`M${x[0]} ${x[1] - 30}Q${x[0] - s * 10} ${y[1] + 70} ${y[0] - s * 14} ${y[1] + 46}`, [y[0] - s * 14, y[1] + 46], s > 0 ? -0.7 : -2.4, '#E5432D', 8) + (s > 0 ? stit(556, 96, z, { v: 62, c: f }) : stit(84, 96, z, { v: 62, c: f })); }
const souborKresby = k => k.replace(/[^\w-]+/g, '-');
const obraz = k => `<image href="grafika/kresby/${k}.webp" width="640" height="360" preserveAspectRatio="xMidYMid slice"/>`;
/** Obrázek vyplní celou plochu, okraje se podle poměru stran oříznou. */
export function kresba(k) {
  const [jm, arg] = k.split(':'), id = souborKresby(k), M = MISTA[id] || {}; let s;
  if (jm === 'akordObr' || jm === 'akordKy') { const n = jm === 'akordObr' ? 'uke' : 'kytara', A = STRUNNE[n].akordy[arg]; s = T(500, 80, nazevAkordu(arg), 46, '#E5432D') + vlozSvg(diagram(arg, n), n === 'uke' ? 418 : 408, 88, n === 'uke' ? 164 : 184, 236) + A.prsty.map((p, i) => [p, STRUNNE[n].struny[i] + A.hmat[i], i]).filter(([p], i, v) => p && v.findIndex(q => q[0] === p) === i).map(([p, m]) => kol(M['prst' + p], p, barva(m), 13)).join(''); }
  else if (jm === 'akordK') { const a = KLAVIR_AKORDY[arg]; s = nahore(M, a.tony) + prsty(M, 'P', Object.fromEntries(a.prsty.map((p, i) => [p, a.tony[i]]))) + stit(560, 316, nazevAkordu(arg), { v: 34, c: '#E5432D' }); }
  else if (jm === 'hmat' || jm === 'hmatKy') { const m = midi(arg), p = Object.keys(M).find(x => x.startsWith('prst')), n = jm === 'hmat' ? { D4: 2, G4: 3, E5: 7 }[arg] : { C4: 1, D4: 3, G4: 3, C3: 3, A4: 5 }[arg]; s = Array.from({ length: n }, (_, i) => stit(M['pr' + (i + 1)][0], M['pr' + (i + 1)][1] - 20, i + 1, { v: n > 5 ? 14 : 18, ...(i + 1 === n ? { f: barva(m), c: '#fff' } : {}) })).join('') + kol(M[p], p.slice(4), barva(m), 15) + stit(112, 306, `tón ${nazev(m)}`, { v: 28, f: barva(m), c: '#fff' }); }
  else if (jm === 'osnova' || jm === 'osnovaF') return `<svg class="kresba" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${obraz('list')}${vlozSvg(osnova(arg.split(' ').map(n => ({ m: midi(n), d: 1 })), { klic: jm === 'osnova' ? 'G' : 'F', jmena: true, sirka: 330 }), 62, 76, 516, 210)}</svg>`;
  else s = O[jm]?.(M);
  if (s === undefined) throw new Error('Chybí kresba ' + k);
  return `<svg class="kresba" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${obraz(id)}${s}</svg>`;
}
/** Ruka k procvičení čísel prstů. Klepnout jde na celý prst, kolečko je jen popisek. */
/** S číslem jen u jednoho prstu: jen = {prst: popisek}. */
export function rukaSvg(leva, jen = null) {
  const id = leva ? 'dlanL' : 'dlanP', M = MISTA[id], m = 0.95, x = q => ((q[0] - 320) * m).toFixed(1), y = q => ((q[1] - 232) * m).toFixed(1);
  return `<image href="grafika/kresby/${id}.webp" x="${-320 * m}" y="${-232 * m}" width="${640 * m}" height="${360 * m}" pointer-events="none"/>` + [1, 2, 3, 4, 5].map(i => `<g class="prst" data-prst="${i}"><path d="M${x(M['s' + i])} ${y(M['s' + i])}L${x(M['k' + i])} ${y(M['k' + i])}" stroke="transparent" stroke-width="30" stroke-linecap="round" pointer-events="stroke" class="dotek"/>${jen && !(i in jen) ? '' : puntik(+x(M['s' + i]), +y(M['s' + i]), jen ? 24 : 16, BARVY_PRSTU[i], jen ? jen[i] : i)}</g>`).join('');
}
