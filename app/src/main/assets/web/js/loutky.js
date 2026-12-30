// Papírové loutky složené z obrázků jednotlivých dílů (vznikají v tools/grafika).
// Díly s třídou „kl“ se kývou v kloubu (--x --y) o úhel --u, když má loutka třídu „hraje“.
import { DILY } from './loutky-data.js';
const STIN = '#0d1430';
export const pa = (d, f, x = '') => `<path d="${d}" transform="translate(1.8 3)" fill="${STIN}" opacity=".26"/><path d="${d}" fill="${f}" stroke="#fff" stroke-opacity=".3" stroke-width="1" ${x}/>`;
export const el = (cx, cy, rx, ry, f, r = 0) => {
  const a = `cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"`, t = r ? `rotate(${r} ${cx} ${cy})` : '';
  return `<ellipse ${a} transform="translate(1.8 3) ${t}" fill="${STIN}" opacity=".26"/><ellipse ${a} transform="${t}" fill="${f}" stroke="#fff" stroke-opacity=".3" stroke-width="1"/>`;
};

export const LOUTKY = {
  straka: { jmeno: 'Straka', nastroj: 'taktovka' },
  krab: { jmeno: 'Krab', nastroj: 'rumba koule' }, racek: { jmeno: 'Racek', nastroj: 'zobcová flétna' }, zelva: { jmeno: 'Želva', nastroj: 'buben' },
  chobotnice: { jmeno: 'Chobotnice', nastroj: 'marimba' }, tulen: { jmeno: 'Tuleň', nastroj: 'tuba' }, plamenak: { jmeno: 'Plameňák', nastroj: 'kontrabas' },
  jezek: { jmeno: 'Ježek', nastroj: 'bubínek' }, liska: { jmeno: 'Liška', nastroj: 'housle' }, medved: { jmeno: 'Medvěd', nastroj: 'harmonika' },
  sova: { jmeno: 'Sova', nastroj: 'klarinet' }, veverka: { jmeno: 'Veverka', nastroj: 'zvonkohra' }, jelen: { jmeno: 'Jelen', nastroj: 'harfa' },
  drak: { jmeno: 'Dráček', nastroj: 'trubka' }, pes: { jmeno: 'Pejsek', nastroj: 'ukulele' }, kocka: { jmeno: 'Kočička', nastroj: 'klávesy' },
  zajic: { jmeno: 'Zajíc', nastroj: 'triangl' }, mys: { jmeno: 'Myška', nastroj: 'tamburína' }, vlk: { jmeno: 'Vlk', nastroj: 'saxofon' },
};

/** Poskládá díly do kloubů: kl je cesta vnořených kloubů, oko má vlastní mrkání. */
function poskladej(id) {
  const { klouby, dily } = DILY[id], koren = [], cil = [{ i: null, deti: koren }];
  for (const [n, d] of dily.entries()) {
    let u = 1; while (u < cil.length && cil[u].i === d.kl[u - 1]) u++; cil.length = u;
    for (; u <= d.kl.length; u++) { const g = { i: d.kl[u - 1], deti: [] }; cil[u - 1].deti.push(g); cil.push(g); }
    const o = `<image href="grafika/loutky/${id}-${n}.webp" x="${d.x}" y="${d.y}" width="${d.w}" height="${d.v}"/>`; cil.at(-1).deti.push(d.oko ? `<g class="oko" style="--x:${d.x + d.w / 2}px;--y:${d.y + d.v / 2}px">${o}</g>` : o);
  }
  const text = a => a.map(x => typeof x === 'string' ? x : `<g class="kl${klouby[x.i].includes('--zobak') ? ' zobak' : ''}" style="${klouby[x.i]}">${text(x.deti)}</g>`).join(''); return text(koren);
}
const slozene = {};
/** Načte obrázky loutek předem, aby se neobjevovaly po částech. */
export const prednacti = () => Promise.all(Object.entries(DILY).filter(([id]) => LOUTKY[id]).flatMap(([id, l]) => l.dily.map((_, n) => { const i = new Image(); i.src = `grafika/loutky/${id}-${n}.webp`; return i.decode().then(() => i, () => null); })));

/** Herci a rekvizity miniher: obrázek oříznutý jen na papír, aby šel přesně postavit. */
const ramy = {};
export const ramHerce = id => ramy[id] ||= (() => { const d = DILY[id].dily, x = Math.min(...d.map(q => q.x)), y = Math.min(...d.map(q => q.y)); return { x, y, w: Math.max(...d.map(q => q.x + q.w)) - x, v: Math.max(...d.map(q => q.y + q.v)) - y }; })();
export const herec = (id, trida = '') => { const r = ramHerce(id); return `<svg class="loutka l-${id} ${trida}" viewBox="${r.x} ${r.y} ${r.w} ${r.v}" aria-hidden="true"><g class="telo">${slozene[id] ||= poskladej(id)}</g></svg>`; };

/** SVG loutky. sedy: ještě nevybarvený papír. tyc: vodicí tyčka divadelní loutky. */
export function loutka(id, { sedy = false, tyc = false, hraje = false, trida = '' } = {}) {
  return `<svg class="loutka l-${id} ${sedy ? 'sedy' : ''} ${hraje ? 'hraje' : ''} ${trida}" viewBox="-10 0 226 ${tyc ? 300 : 240}" aria-hidden="true">` +
    (tyc ? `<rect x="96" y="200" width="7" height="100" fill="#C99A5B"/><rect x="101" y="200" width="2" height="100" fill="#8D5227"/>` : '') +
    `<g class="telo">${slozene[id] ||= poskladej(id)}</g></svg>`;
}
