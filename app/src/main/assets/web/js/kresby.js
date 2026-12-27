// Názorné obrázky k technice hry, stejný papírový styl jako loutky.
import { pa, el } from './loutky.js';
import { UKE_AKORDY, KLAVIR_AKORDY, JMENA_STRUN, STRUNY, barva, nazev, nazevAkordu, cerna, midi, naHmatnik, prstUke, stupen } from './nauka.js';
import { osnova } from './noty.js';

const T = (x, y, t, v = 22, f = '#1a2138', x2 = '') => `<text x="${x}" y="${y}" font-size="${v}" fill="${f}" text-anchor="middle" class="kt" ${x2}>${t}</text>`;
const L = (d, f, w, x = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const sip = (x1, y1, x2, y2, f = '#E5432D', w = 7) => { const u = Math.atan2(y2 - y1, x2 - x1), q = a => `${x2 - 16 * Math.cos(u + a)} ${y2 - 16 * Math.sin(u + a)}`; return L(`M${x1} ${y1}L${x2} ${y2}M${q(0.6)}L${x2} ${y2}L${q(-0.6)}`, f, w); };
const puntik = (x, y, r, f, t, tf = '#fff') => `<circle cx="${x + 1}" cy="${y + 2.500}" r="${r}" fill="#0d1430" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="#fff" stroke-width="2"/>${t !== undefined ? T(x, y + r * 0.38, t, r * 1.15, tf) : ''}`;
const na = (x, y, m, r, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${m})">${s}</g>`;
const KUZE = '#EDB88E', KUZE2 = '#D99B6E';

/** Ukulele ležící vodorovně, hlava vlevo, střed těla v bodě 0,0. */
export const nastrojUke = () => pa('M-20 -62 Q10 -78 34 -52 Q48 -40 66 -56 Q112 -84 142 -40 Q160 0 142 40 Q112 84 66 56 Q48 40 34 52 Q10 78 -20 62 Q-46 40 -46 0 Q-46 -40 -20 -62Z', '#D98A3D') + pa('M-14 -52 Q10 -64 28 -42 Q46 -28 68 -44 Q106 -68 131 -34 Q146 0 131 34 Q106 68 68 44 Q46 28 28 42 Q10 64 -14 52 Q-36 34 -36 0 Q-36 -34 -14 -52Z', '#E9A65A') + el(38, 0, 21, 21, '#5A3018') + pa('M-190 -15 H28 V15 H-190Z', '#6B3B1F') + pa('M-250 -25 Q-262 0 -250 25 L-190 17 V-17Z', '#8D5227') + pa('M96 -20 H106 V20 H96Z', '#5A3018') +
  [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${-186 + i * 27 - i * i * 0.8} -15V15" stroke="#E9EDF5" stroke-width="2.200"/>`).join('') + [-9, -3, 3, 9].map(y => `<path d="M-190 ${y}H100" stroke="#FBF1DA" stroke-width="1.500"/>`).join('') + [[-238, -31], [-210, -28], [-238, 31], [-210, 28]].map(([x, y]) => el(x, y, 6, 5, '#F4C326')).join('');
/** Neviditelná plocha, aby šlo klepnout na celý prst, nejen na kolečko nad ním. */
const DOTEK = (a, b) => `<path d="M${a}L${b}" stroke="transparent" stroke-width="26" stroke-linecap="round" pointer-events="stroke" class="dotek"/>`;
/** Ruka shora: pět prstů, palec vpravo u levé, vlevo u pravé. */
export function ruka(leva, cisla, zvyr = null, uke = false) {
  const m = leva ? -1 : 1, P = [[-62, 22, -52, 58, 25], [-32, -62, -10, 82, 23], [-6, -76, -1, 94, 24], [20, -68, 8, 86, 23], [44, -42, 18, 66, 21]];
  let s = P.map(([x, y, r, d, w], i) => `<g transform="translate(${x * m} ${y}) rotate(${r * m})">${pa(`M${-w / 2} ${d} V${w / 2 - d * 0.1} Q${-w / 2} ${-w * 0.6} 0 ${-w * 0.6} Q${w / 2} ${-w * 0.6} ${w / 2} ${w / 2 - d * 0.1} V${d}Z`, KUZE)}<path d="M${-w * 0.26} ${-w * 0.2} q${w * 0.26} ${-w * 0.36} ${w * 0.52} 0 v${w * 0.26} h${-w * 0.52}Z" fill="#FBE0CC"/></g>`).join('');
  s += pa(`M${-42 * m} 10 Q0 -8 ${54 * m} 14 Q${62 * m} 60 ${40 * m} 100 L${-34 * m} 100 Q${-56 * m} 60 ${-42 * m} 10Z`, KUZE);
  if (cisla) P.forEach(([x, y, r], i) => { const c = uke ? i : i + 1; if (uke && i === 0) return; const u = r * m * Math.PI / 180, z = zvyr === null || zvyr === c; const bx = q => `${(x * m + Math.sin(u) * q).toFixed(1)} ${(y - Math.cos(u) * q).toFixed(1)}`; s += `<g class="prst" data-prst="${c}">${DOTEK(bx(38), bx(-P[i][3]))}${puntik(x * m + Math.sin(u) * 38, y - Math.cos(u) * 38, 17, z ? ['#E5432D', '#F28A1E', '#58B043', '#3E79DB', '#9A5AD0'][c - 1] : '#B9C0D4', c)}</g>`; });
  return s;
}
export const rukaSvg = (leva, zvyr) => { const s = ruka(leva, true, zvyr); return `<image href="grafika/kresby/dlan${leva ? 'L' : 'P'}.webp" x="-100" y="-160" width="200" height="280"/>${s.slice(s.indexOf('<g class="prst"'))}`; };
/** Klaviatura: zv = {midi: {t, f}}. */
export function klaviatura(od, po, x, y, w, vy, zv = {}, jmena = false) {
  const b = []; for (let m = od; m <= po; m++) if (!cerna(m)) b.push(m);
  const s = w / b.length; let o = `<rect x="${x - 6}" y="${y - 12}" width="${w + 12}" height="${vy + 18}" rx="7" fill="#28304C"/>`, c = '';
  b.forEach((m, i) => { const z = zv[m], X = x + i * s; o += `<rect x="${X + 1}" y="${y}" width="${s - 2}" height="${vy}" rx="5" fill="${z?.plna ? z.f : '#FDFDFA'}" stroke="#C9CFDF" stroke-width="1"/>`; if (z) o += puntik(X + s / 2, y + vy - s * 0.5, s * 0.36, z.f || barva(m), z.t ?? nazev(m)); else if (jmena) o += T(X + s / 2, y + vy - 10, nazev(m), s * 0.4, '#8790AD'); });
  for (let m = od; m <= po; m++) if (cerna(m)) { const i = stupen(m) - stupen(od) + 1, X = x + i * s - s * 0.3, z = zv[m]; c += `<rect x="${X}" y="${y - 2}" width="${s * 0.6}" height="${vy * 0.62}" rx="4" fill="${z?.plna ? z.f : '#1a2138'}"/>`; if (z) c += puntik(X + s * 0.3, y + vy * 0.62 - s * 0.42, s * 0.3, z.f || barva(m), z.t ?? ''); }
  return o + c;
}
/** Svislý diagram akordu na ukulele. */
export function diagram(a, { sirka = 200 } = {}) {
  const u = UKE_AKORDY[a], P = 4, x = i => 40 + i * 40, y = p => 52 + p * 44; if (!u) return '';
  let s = `<rect x="34" y="46" width="132" height="8" rx="3" fill="#1a2138"/>`;
  for (let p = 1; p <= P; p++) s += `<path d="M40 ${y(p)}H160" stroke="#8790AD" stroke-width="3"/>`;
  for (let i = 0; i < 4; i++) s += `<path d="M${x(i)} 52V${y(P)}" stroke="#5B6484" stroke-width="${[2.6, 4, 3.4, 2.6][i]}"/>`;
  const bar = u.prsty.map((p, i) => [p, i]).filter(([p, i], _, v) => p && v.filter(q => q[0] === p && u.hmat[q[1]] === u.hmat[i]).length > 1);
  if (bar.length) { const i = bar.map(q => q[1]), p = u.hmat[i[0]]; s += `<rect x="${x(Math.min(...i)) - 15}" y="${y(p) - 37}" width="${(Math.max(...i) - Math.min(...i)) * 40 + 30}" height="30" rx="15" fill="${barva(STRUNY[i[0]] + p)}" opacity=".6"/>`; }
  u.hmat.forEach((p, i) => { const m = STRUNY[i] + p; if (p) s += puntik(x(i), y(p) - 22, 15.500, barva(m), u.prsty[i]); else s += `<circle cx="${x(i)}" cy="32" r="8" fill="none" stroke="#5B6484" stroke-width="3"/>`; s += T(x(i), y(P) + 24, nazev(m), 17, '#5B6484'); });
  return `<svg class="diagram" viewBox="14 14 172 250" width="${sirka}" aria-hidden="true">${s}</svg>`;
}
const vlozSvg = (svg, x, y, w, hh) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${hh}" `);
/** Část hmatníku vodorovně (hlava vlevo, struna A nahoře jako v tabulatuře). */
function hmatnik(body, prazcu = 5) {
  let s = pa(`M90 80 H590 V280 H90Z`, '#7A4524') + `<rect x="84" y="78" width="10" height="204" rx="3" fill="#FBF1DA"/>`; const w = 490 / prazcu;
  for (let p = 1; p <= prazcu; p++) s += `<rect x="${92 + p * w}" y="80" width="5" height="200" fill="#D9DDE8"/>` + T(94 + p * w - w / 2, 316, p, 22, '#5B6484');
  ['A', 'E', 'C', 'G'].forEach((n, i) => { const y = 106 + i * 50; s += `<path d="M90 ${y}H590" stroke="#FBF1DA" stroke-width="${[2.4, 3.4, 4, 2.6][i]}"/>` + T(56, y + 9, n, 26, barva(STRUNY[3 - i])); });
  for (const b of body) { const y = 106 + (3 - b.struna) * 50; if (b.prazec) s += puntik(94 + b.prazec * w - w * 0.3, y, 24, barva(STRUNY[b.struna] + b.prazec), b.prst ?? ''); else s += `<circle cx="56" cy="${y}" r="24" fill="none" stroke="${barva(STRUNY[b.struna])}" stroke-width="5"/>`; }
  return s;
}
const hlava = (x, y, m = 1, prof = false) => na(x, y, m, 0, el(0, 0, 44, 46, KUZE) + pa('M-46 -4 Q-54 -58 0 -58 Q54 -58 46 -4 Q34 -34 0 -32 Q-34 -34 -46 -4Z', '#5A3018') + (prof ? `<circle cx="22" cy="2" r="4.500" fill="#1a2138"/>` + L('M20 22q10 5 17 -2', '#A8553A', 3.500) : `<circle cx="-15" cy="2" r="4.500" fill="#1a2138"/><circle cx="15" cy="2" r="4.500" fill="#1a2138"/>` + L('M-12 20q12 9 24 0', '#A8553A', 3.500) + `<circle cx="-26" cy="14" r="7" fill="#F27A5E" opacity=".45"/><circle cx="26" cy="14" r="7" fill="#F27A5E" opacity=".45"/>`));
const ukulelista = (extra = '') => `<g transform="translate(640 0) scale(-1 1)">` + pa('M236 330 Q236 196 320 190 Q404 196 404 330Z', '#14A3A6') + pa('M298 180 H342 V206 Q320 220 298 206Z', KUZE2) + hlava(320, 128) + na(338, 270, 0.82, 12, nastrojUke()) + L('M392 214 Q442 258 396 280 Q372 290 358 274', '#0E8285', 27) + el(357, 268, 15, 13, KUZE, 20) + L('M254 216 C250 296 200 304 206 250', '#0E8285', 25) + el(207, 242, 15, 13, KUZE) + '</g>' + extra;
const nota = (x, y, d, f = '#1a2138', m = 1) => na(x, y, m, 0, `<ellipse rx="15" ry="10.500" transform="rotate(-20)" fill="${d >= 2 ? '#fff' : f}" stroke="${f}" stroke-width="${d >= 2 ? 5 : 2}"/>` + (d < 4 ? `<path d="M13 -4V-74" stroke="${f}" stroke-width="5"/>` : '') + (d === 0.5 ? L('M13 -74q4 18 20 26q4 12 -3 20', f, 5) : ''));

const O = {
  drzeni: () => ukulelista(sip(120, 210, 210, 238) + T(88, 206, 'loket', 22) + sip(556, 302, 486, 254) + T(580, 320, 'krk', 22)),
  krk: () => ukulelista(sip(566, 286, 566, 206) + T(566, 192, 'nahoru', 20) + sip(160, 120, 230, 186, '#3E79DB') + T(116, 108, 'volné rameno', 20)),
  palec: () => `<g transform="translate(640 0) scale(-1 1)">${na(370, 200, 1.4, 0, nastrojUke())}</g>` + na(212, 84, 0.86, 168, ruka(true, false)) + sip(282, 132, 282, 270, '#E5432D', 9),
  struny: () => hmatnik([{ struna: 0, prazec: 0 }, { struna: 1, prazec: 0 }, { struna: 2, prazec: 0 }, { struna: 3, prazec: 0 }], 5),
  koliky: () => na(470, 180, 1.9, 0, nastrojUke()) + L('M16 96 A34 34 0 1 1 66 86', '#E5432D', 7) + sip(60, 74, 68, 90, '#E5432D', 7) + T(120, 60, 'povolit / natáhnout', 20, '#1a2138', 'text-anchor="start" style="text-anchor:start"'),
  doba: () => [0, 1, 2, 3].map(i => puntik(125 + i * 130, 160, i ? 42 : 50, i ? '#14A3A6' : '#E5432D', i + 1)).join('') + L('M60 268 H200 l14 -34 l22 66 l18 -32 H330 l14 -34 l22 66 l18 -32 H590', '#E5432D', 6),
  pomlka: () => [0, 1, 3].map(i => puntik(125 + i * 130, 180, 44, '#14A3A6', i + 1)).join('') + `<circle cx="385" cy="180" r="44" fill="none" stroke="#8790AD" stroke-width="6" stroke-dasharray="11 11"/>` + T(385, 262, 'ticho', 24, '#5B6484'),
  delky: () => [[1, 110], [2, 290], [4, 500]].map(([d, x]) => nota(x, 160, d, '#1a2138', 1.35) + T(x + 4, 226, d === 1 ? '1 doba' : d === 2 ? '2 doby' : '4 doby', 25) + `<rect x="${x - d * 21 + 2}" y="252" width="${d * 42}" height="24" rx="8" fill="${['', '#E5432D', '#F4B529', '', '#58B043'][d]}"/>`).join(''),
  vyska: () => [[60, 0], [64, 1], [67, 2], [69, 3]].map(([m, i]) => `<path d="M${120 + i * 130} 60V300" stroke="#C9A26B" stroke-width="${15 - i * 3.500}"/>` + puntik(120 + i * 130, 270 - i * 62, 28, barva(m), nazev(m))).join('') + sip(40, 300, 40, 70, '#3E79DB'),
  vyskaK: () => klaviatura(48, 84, 50, 130, 540, 150) + sip(90, 90, 550, 90, '#3E79DB') + T(80, 62, 'nízko', 24) + T(556, 62, 'vysoko', 24),
  prstyL: () => na(320, 200, 1.42, 0, ruka(true, true, null, true)),
  prstyP: () => na(180, 196, 1.3, 0, ruka(true, true)) + na(460, 196, 1.3, 0, ruka(false, true)) + T(172, 350, 'levá', 24) + T(464, 350, 'pravá', 24),
  prazec: () => pa('M40 180 H600 V262 H40Z', '#7A4524') + [150, 330, 510].map(x => `<rect x="${x}" y="168" width="9" height="94" rx="3" fill="#D9DDE8"/>`).join('') + L('M40 164 L284 164 L300 176 L334 166 L600 164', '#F9D56B', 5) + pa('M262 30 Q246 96 276 158 Q296 182 318 160 Q334 98 322 30Z', KUZE) + pa('M284 148 q14 18 28 0 l-2 -24 q-12 -10 -24 0Z', '#FBE0CC') + L('M440 100 l22 24 l46 -56', '#58B043', 13) + sip(300, 320, 300, 276, '#58B043') + T(300, 350, 'těsně za pražcem', 22) + T(154, 154, '1', 22, '#5B6484') + T(514, 154, '3', 22, '#5B6484'),
  tab: () => hmatnik([{ struna: 1, prazec: 2, prst: 2 }], 4).replace('M90 80 H590', 'M90 80 H590') + `<g transform="translate(400 182)"><rect x="0" y="0" width="70" height="46" rx="9" fill="${barva(62)}" stroke="#fff" stroke-width="2"/>${T(35, 33, 2, 30, '#fff')}</g>` + sip(560, 206, 490, 206, '#fff'),
  vymena: () => vlozSvg(diagram('C'), 30, 50, 210, 290) + vlozSvg(diagram('Am'), 400, 50, 210, 290) + sip(262, 170, 378, 170) + sip(378, 226, 262, 226, '#3E79DB'),
  dolunahoru: () => [0, 1, 2, 3].map(i => i % 2 ? sip(130 + i * 126, 262, 130 + i * 126, 128, '#3E79DB', 15) : sip(130 + i * 126, 128, 130 + i * 126, 262, '#E5432D', 15)).join('') + ['1', 'a', '2', 'a'].map((t, i) => T(130 + i * 126, 318, t, 32)).join(''),
  ostrovni: () => [[0, 1], [1.5, 1], [2, 0], [3.5, 0], [4.5, 1], [5, 0]].map(([p, d]) => { const x = 74 + p * 98; return d ? sip(x, 128, x, 250, '#E5432D', 13) : sip(x, 250, x, 128, '#3E79DB', 13); }).join('') + ['1', '2', 'a', '(3)', 'a', '4', 'a'].map((t, i) => T(74 + [0, 1.5, 2, 3, 3.5, 4.5, 5][i] * 98, 306, t, 28, t === '(3)' ? '#8790AD' : '#1a2138')).join(''),
  durmoll: () => { const o = (x, f, ust, t) => `<circle cx="${x + 3}" cy="166" r="92" fill="#0d1430" opacity=".2"/><circle cx="${x}" cy="160" r="92" fill="${f}" stroke="#fff" stroke-width="3"/><circle cx="${x - 32}" cy="138" r="10" fill="#1a2138"/><circle cx="${x + 32}" cy="138" r="10" fill="#1a2138"/>` + L(ust, '#1a2138', 8) + T(x, 312, t, 32); return o(180, '#F9C94A', 'M136 182 Q180 226 224 182', 'dur') + o(460, '#7FA3E8', 'M420 210 Q460 178 500 210', 'moll'); },
  zpev: () => hlava(230, 170, 1.7) + `<ellipse cx="230" cy="208" rx="17" ry="21" fill="#A8432C"/>` + nota(400, 130, 1, '#E5432D', 1) + nota(478, 190, 0.5, '#3E79DB', 1) + nota(550, 120, 1, '#58B043', 1),
  osminky: () => nota(130, 180, 1, '#1a2138', 1.3) + T(256, 170, '=', 56) + `<ellipse cx="370" cy="180" rx="20" ry="14" transform="rotate(-20 370 180)" fill="#1a2138"/><ellipse cx="480" cy="180" rx="20" ry="14" transform="rotate(-20 480 180)" fill="#1a2138"/><path d="M387 175V84H497V175" fill="none" stroke="#1a2138" stroke-width="7"/><rect x="384" y="80" width="117" height="17" fill="#1a2138"/>` + T(134, 260, '1', 32) + T(374, 260, '1', 32) + T(484, 260, 'a', 32),
  triakordy: () => ['C', 'F', 'G7'].map((a, i) => vlozSvg(diagram(a), 26 + i * 204, 62, 184, 270) + T(118 + i * 204, 46, a, 32)).join(''),
  schody: () => [60, 62, 64, 65, 67, 69, 71, 72].map((m, i) => `<rect x="${34 + i * 72}" y="${276 - i * 26}" width="70" height="${60 + i * 26}" rx="5" fill="${barva(m)}" stroke="#fff" stroke-width="1.500"/>` + T(69 + i * 72, 320, nazev(m), 27, '#fff')).join(''),
  pima: () => na(340, 210, 1.5, 0, nastrojUke()) + [['p', 0, 60], ['p', 1, 118], ['i', 2, 176], ['m', 3, 234]].map(([t, s, x]) => puntik(320 + x, 226 - s * 9 - (s % 2 ? 60 : 96), 25, barva(STRUNY[s]), t) + L(`M${320 + x} ${226 - s * 9 - (s % 2 ? 34 : 70)} V${222 - s * 9}`, barva(STRUNY[s]), 4)).join('') + T(400, 344, 'G   C   E   A', 24),
  houpani: () => L('M40 220 Q140 320 240 220 Q340 120 340 220 M340 220 Q440 320 600 200', '#2C93B6', 0) + [0, 1].map(k => L(`M${50 + k * 280} 210 Q${185 + k * 280} 330 ${310 + k * 280} 210`, '#2C93B6', 9)).join('') + [0, 1, 2, 3, 4, 5].map(i => { const k = i / 3 | 0, q = i % 3, x = 82 + k * 280 + q * 98; return puntik(x, 236 + (q === 1 ? 26 : 0) - 4, q ? 24 : 33, q ? '#14A3A6' : '#E5432D', i + 1); }).join('') + na(320, 100, 0.9, 0, pa('M-70 0 H70 Q50 36 30 36 H-34 Q-58 34 -70 0Z', '#E5432D') + pa('M-4 -8 V-84 L54 -8Z', '#FBFBF7')),
  dynamika: () => pa('M60 190 L580 90 V290Z', '#F4B529') + T(70, 116, 'p', 60, '#3E79DB', 'font-style="italic"') + T(566, 66, 'f', 66, '#E5432D', 'font-style="italic"') + T(120, 330, 'potichu', 24) + T(536, 330, 'hlasitě', 24),
  sezeni: () => pa('M392 160 H600 V198 H392Z', '#28304C') + pa('M560 60 H606 V340 H560Z', '#28304C') + pa('M388 184 H470 V198 H388Z', '#FBFBF7') + L('M420 198 V336', '#28304C', 14) + pa('M150 262 H290 V282 H150Z', '#8D5227') + L('M166 282 V340 M274 282 V340', '#8D5227', 12) + pa('M196 264 Q180 150 222 138 Q270 140 268 264Z', '#E5432D') + hlava(238, 88, 0.92, true) + L('M236 158 Q264 182 306 173 L394 173', '#C4321E', 25) + el(402, 176, 17, 11, KUZE) + L('M230 256 L338 258 L342 330', '#28508A', 32) + pa('M324 322 H380 Q386 344 372 344 H324Z', '#1a2138') + L('M170 250 V76', '#58B043', 6, 'stroke-dasharray="3 14"') + sip(150, 160, 150, 90, '#58B043', 6),
  ruka: () => pa('M60 262 H580 V318 H60Z', '#FDFDFA') + [164, 268, 372, 476].map(x => `<path d="M${x} 262V318" stroke="#C9CFDF" stroke-width="3"/>`).join('') + pa('M590 130 Q470 100 390 112 Q290 104 214 156 Q178 194 176 250 Q190 270 208 252 Q222 212 258 192 L262 250 Q276 270 294 252 L306 190 L330 252 Q346 270 362 250 L360 196 Q420 206 470 204 L590 210Z', KUZE) + `<circle cx="300" cy="236" r="58" fill="none" stroke="#3E79DB" stroke-width="5" stroke-dasharray="8 12" transform="translate(-28 -6)"/>` + T(110, 120, 'jako kolem míčku', 22, '#3E79DB', 'style="text-anchor:start"'),
  cerne: () => klaviatura(60, 83, 40, 130, 560, 180, Object.fromEntries([[61, '#E5432D'], [63, '#E5432D'], [66, '#3E79DB'], [68, '#3E79DB'], [70, '#3E79DB'], [73, '#E5432D'], [75, '#E5432D'], [78, '#3E79DB'], [80, '#3E79DB'], [82, '#3E79DB']].map(([m, f]) => [m, { f, plna: true, t: '' }]))) + T(112, 96, 'dvě', 26, '#E5432D') + T(260, 96, 'tři', 26, '#3E79DB') + T(392, 96, 'dvě', 26, '#E5432D') + T(540, 96, 'tři', 26, '#3E79DB'),
  najdiC: () => klaviatura(60, 76, 60, 130, 520, 190, { 60: {}, 72: {}, 61: { f: '#8790AD', plna: true, t: '' }, 63: { f: '#8790AD', plna: true, t: '' }, 73: { f: '#8790AD', plna: true, t: '' }, 75: { f: '#8790AD', plna: true, t: '' } }) + sip(86, 50, 86, 108),
  padani: () => klaviatura(60, 71, 110, 220, 420, 120) + [[140, 60, 70, 64], [260, 110, 46, 67], [200, 160, 40, 65]].map(([x, y, v, m]) => `<rect x="${x}" y="${y}" width="50" height="${v}" rx="9" fill="${barva(m)}" stroke="#fff" stroke-width="2"/>`).join('') + sip(420, 70, 420, 186),
  petprstu: () => klaviatura(60, 67, 90, 206, 460, 140, { 60: { t: 1 }, 62: { t: 2 }, 64: { t: 3 }, 65: { t: 4 }, 67: { t: 5 } }) + na(330, 108, 1, 180, '') + na(322, 96, 0.92, 0, ''.concat()) + ['C', 'D', 'E', 'F', 'G'].map((t, i) => T(136 + i * 92, 176, t, 34, barva([60, 62, 64, 65, 67][i]))).join(''),
  levaruka: () => klaviatura(48, 55, 90, 206, 460, 140, { 48: { t: 5 }, 50: { t: 4 }, 52: { t: 3 }, 53: { t: 2 }, 55: { t: 1 } }) + ['C', 'D', 'E', 'F', 'G'].map((t, i) => T(136 + i * 92, 176, t, 34, barva([60, 62, 64, 65, 67][i]))).join('') + T(320, 92, 'levá ruka', 28),
  oberuce: () => klaviatura(48, 71, 30, 190, 580, 150, { 48: { t: 5 }, 55: { t: 1 }, 60: { t: 1 }, 67: { t: 5 } }) + na(130, 100, 0.72, 0, ruka(true, false)) + na(440, 100, 0.72, 0, ruka(false, false)),
  legato: () => L('M90 150 Q320 30 550 150', '#1a2138', 6) + [60, 62, 64].map((m, i) => `<rect x="${80 + i * 165}" y="190" width="176" height="60" rx="12" fill="${barva(m)}" stroke="#fff" stroke-width="2"/>` + T(168 + i * 165, 232, nazev(m), 32, '#fff')).join(''),
  staccato: () => [60, 62, 64].map((m, i) => `<rect x="${110 + i * 170}" y="190" width="62" height="60" rx="12" fill="${barva(m)}" stroke="#fff" stroke-width="2"/>` + T(141 + i * 170, 232, nazev(m), 30, '#fff') + `<circle cx="${141 + i * 170}" cy="158" r="8" fill="#1a2138"/>` + (i < 2 ? L(`M${150 + i * 170} 128 Q${226 + i * 170} 50 ${300 + i * 170} 128`, '#8790AD', 4, 'stroke-dasharray="3 12"') : '')).join(''),
  ucho: () => pa('M280 300 Q230 290 232 230 Q190 180 214 116 Q250 40 330 56 Q410 80 396 166 Q388 214 350 236 Q330 300 280 300Z', KUZE) + L('M262 150 Q276 92 328 104 Q366 124 346 170 Q330 194 308 200 Q304 240 280 250', KUZE2, 11) + nota(140, 170, 1, '#E5432D') + nota(490, 150, 0.5, '#3E79DB'),
  rozlozeny: () => klaviatura(60, 71, 90, 220, 460, 120, { 60: { t: 1 }, 64: { t: 3 }, 67: { t: 5 } }) + [[60, 116, 60], [64, 248, 110], [67, 378, 160]].map(([m, x, y]) => `<g transform="translate(${x} ${y}) rotate(${y / 3 - 30})">${pa('M0 -30 Q26 -12 18 14 Q10 28 0 30 Q-10 28 -18 14 Q-26 -12 0 -30Z', barva(m))}</g>`).join(''),
  palecpod: () => klaviatura(60, 72, 60, 200, 520, 140, { 60: { t: 1 }, 62: { t: 2 }, 64: { t: 3 }, 65: { t: 1 }, 67: { t: 2 }, 69: { t: 3 }, 71: { t: 4 }, 72: { t: 5 } }) + L('M224 168 Q256 90 292 168', '#E5432D', 8) + sip(286, 150, 293, 172, '#E5432D', 8) + T(258, 80, 'palec pod dlaní', 25),
  krizek: () => klaviatura(60, 71, 230, 120, 370, 180, { 65: {}, 66: { t: 'Fis' } }) + T(116, 240, '♯', 150, '#2FA673') + L('M424 92 Q440 60 462 92', '#E5432D', 6),
  becko: () => klaviatura(60, 71, 230, 120, 370, 180, { 71: {}, 70: { t: 'B' } }) + T(116, 240, '♭', 150, '#6A64D6') + L('M572 92 Q556 60 538 92', '#E5432D', 6),
  pedal: () => pa('M40 90 H600 V130 H40Z', '#28304C') + [220, 320, 420].map((x, i) => L(`M${x} 130 V250`, '#28304C', 14) + pa(`M${x - 24} 250 H${x + 24} L${x + 30} 300 Q${x} 322 ${x - 30} 300Z`, i === 2 ? '#F4B529' : '#C9A26B')).join('') + pa('M404 214 Q442 210 446 262 L452 322 Q440 338 410 330 Q396 280 404 214Z', '#1F6FB8') + sip(520, 200, 520, 284) + T(520, 180, 'pravý', 24),
};
export const souborKresby = k => k.replace(/[^\w-]+/g, '-');
/** Tvary jsou vyrenderované z papíru (tools/grafika/kresby.py), v SVG zůstávají jen popisky a čárkované čáry. */
const jenText = s => s.replace(/<(path|circle|ellipse|rect|line)\b[^>]*?\/>/g, t => t.includes('dasharray') ? t : '');
export const kresba = k => `<svg class="kresba" viewBox="0 0 640 360" aria-hidden="true"><image href="grafika/kresby/${souborKresby(k)}.webp" width="640" height="360"/>${jenText(obsahKresby(k))}</svg>`;
/** Plochá předloha pro Blender. */
export function obsahKresby(k) {
  const [jm, arg] = k.split(':'); let s;
  if (jm === 'akordObr') s = `<g>${vlozSvg(diagram(arg), 200, 34, 240, 316)}</g>` + T(110, 180, nazevAkordu(arg), 72, '#E5432D');
  else if (jm === 'akordK') { const a = KLAVIR_AKORDY[arg]; s = klaviatura(Math.min(59, a.tony[0]), 72, 60, 130, 520, 190, Object.fromEntries(a.tony.map((m, i) => [m, { t: a.prsty[i] }]))) + T(320, 92, nazevAkordu(arg), 58, '#E5432D'); }
  else if (jm === 'hmat') { const h = naHmatnik(midi(arg)); s = hmatnik([{ ...h, prst: h.prazec > 4 ? 3 : prstUke(h.prazec) }], Math.max(5, h.prazec)) + T(340, 52, nazev(midi(arg)), 42, barva(midi(arg))); }
  else if (jm === 'osnova' || jm === 'osnovaF') s = vlozSvg(osnova(arg.split(' ').map(n => ({ m: midi(n), d: 1 })), { klic: jm === 'osnova' ? 'G' : 'F', jmena: true, sirka: 380 }), 20, 70, 600, 220);
  else s = O[jm]?.();
  if (!s) throw new Error('Chybí kresba ' + k);
  return s;
}
