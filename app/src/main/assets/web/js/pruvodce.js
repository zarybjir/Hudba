// Průvodkyně straka: bublina u loutky a řeč. Věty jsou v reci.js, hlas přehrává hlas.js.
import { h, $, cekej, vazba, den, zamichej } from './util.js';
import { loutka } from './loutky.js';
import { rekni, mlc } from './hlas.js';
import { RECI } from './reci.js';
import { stav, profil, uloz, tyden } from './stav.js';

const kupky = new Map(); let poradi = 0;
export const mluvi = () => stav().pruvodce !== false;
/** Další obměna: všechny se vystřídají, teprve potom se opakují. */
export function obmena(pole, klic = pole[0]) {
  if (typeof pole === 'string') return pole; let k = kupky.get(klic);
  if (!k?.zbyva.length) { const z = zamichej(pole); if (z.length > 1 && z[0] === k?.posl) z.push(z.shift()); k = { zbyva: z }; kupky.set(klic, k); }
  return (k.posl = k.zbyva.shift());
}
/** Poprvé v profilu vrátí true a zapamatuje si to. */
export function poprve(klic) { const p = profil(); if (!p || p.vyber['r:' + klic]) return false; p.vyber['r:' + klic] = 1; uloz(); return true; }

/** Bublina u loutky v prvku kotva. smer: kam od loutky ukazuje bublina (vlevo, vpravo, nad, nadp = nad a doleva, pod). */
export async function bublina(kotva, text, smer = 'vlevo', vzdy = false) {
  if (!kotva || (!vzdy && !mluvi())) return; const me = ++poradi, t = obmena(text), t0 = performance.now(); document.querySelectorAll('.bublina').forEach(b => b.remove());
  const b = h(`<div class="bublina b-${smer}" role="status"><p>${vazba(t)}</p></div>`); kotva.append(b);
  await rekni(t); const zbyva = 1200 + t.length * 55 - (performance.now() - t0); await cekej(Math.max(500, zbyva));
  if (me !== poradi) return; b.classList.add('pryc'); await cekej(250); b.remove();
}
/** Pás se strakou pod obsahem: obrazovka se o něj zmenší, takže nic nezakryje. Klepnutím nebo po domluvení zmizí. */
export async function pas(text, kam = $('#app > .obr')) {
  if (!mluvi() || !kam) return; $('.pasStraky', kam)?.remove(); const t = obmena(text), e = h(`<button class="pasStraky" aria-label="Zavřít radu">${loutka('straka')}<p role="status">${vazba(t)}</p></button>`), me = ++poradi; kam.append(e);
  let pryc = false; const zavri = () => { if (pryc) return; pryc = true; e.remove(); }; e.onclick = () => { mlc(); zavri(); };
  const t0 = performance.now(); await cekej(250); if (pryc || me !== poradi) return zavri(); await rekni(t); await cekej(Math.max(900, 2200 + t.length * 60 - (performance.now() - t0))); zavri();
}
/** Straka vykoukne zdola na obrazovku, která ji sama nemá. Klepnutím odejde. */
export async function vykoukni(text, { kam = $('#app > .obr'), smer = 'vpravo', zustan = false } = {}) {
  if (!mluvi() || !kam) return; $('.pruvodce', kam)?.remove(); const e = h(`<div class="pruvodce p-${smer}"><button aria-label="Zavřít radu">${loutka('straka')}</button></div>`); kam.append(e);
  const pryc = async () => { if (e.dataset.pryc) return; e.dataset.pryc = 1; e.classList.add('pryc'); await cekej(320); e.remove(); }; $('button', e).onclick = ev => { ev.stopPropagation(); mlc(); $('.bublina', e)?.remove(); pryc(); };
  await cekej(320); if (!e.isConnected || e.dataset.pryc) return; await bublina(e, text, smer); if (!zustan) pryc();
}
export const vykoukniPoprve = klic => { if (mluvi() && poprve(klic)) pas(RECI[klic]); };

/** Přivítání podle toho, kdy se hrálo naposled, kolik je hodin a co svítí. */
export function uvitani(p = profil(), ted = new Date(), vseHotovo = false) {
  const dnes = den(ted), hrane = Object.keys(p.dny).filter(d => d < dnes).sort(), posl = hrane.at(-1), v = [], ho = ted.getHours();
  if (posl && !p.dny[dnes] && (new Date(dnes) - new Date(posl)) / 864e5 >= 4) return obmena(RECI.navrat);
  if (vseHotovo) v.push(RECI.vseHotovo); if (tyden(p, ted).filter(d => d.sviti).length >= 3) v.push(RECI.lampiony); if (ho >= 5 && ho < 10) v.push(RECI.rano); if (ho >= 20) v.push(RECI.vecer);
  return obmena(v.length && Math.random() < 0.5 ? v : RECI.domov);
}
/** Rada po klepnutí: střídá obecné a ty pro zvolený nástroj. */
export const rada = n => obmena([...RECI.rady, ...{ uke: RECI.radyUke, kytara: RECI.radyKytara, klavir: RECI.radyKlavir }[n]], 'rada:' + n);
