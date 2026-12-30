// Výběr miniher, které jdou hrát kdykoli. Stejné hry jsou i na mapě kapitol a v tréninku.
import { stopky, $ } from './util.js';
import { HRY, PLAN, hvezdyHryP, klicHry } from './minihry.js';
import { minihra, prednactiHerce } from './arena.js';
import { herec } from './loutky.js';
import { ikona } from './ikony.js';
import { NASTROJE } from './nauka.js';
import * as st from './stav.js';
import { obr, lista, pozadi, klik, domov, priprav, zacni, HVEZDY, JM } from './obrazovky.js';
import { vykoukniPoprve } from './pruvodce.js';

/** Otevře hru a po ní se vrátí tam, odkud se přišlo. */
export async function zahrajHru(id, n, zpet, o = {}) { if (!await priprav()) return; zacni(n); st.profil().nastroj = n; const c = stopky(); await minihra($('#app'), id, n, o); st.pridejCas(c()); zpet(); }
const obrazek = q => `<span class="obrH" style="background-image:url(grafika/sceny/${q.scena}.webp)">${herec(q.herec)}</span>`;
export function herna() {
  const p = st.profil(), n = p.nastroj;
  const e = obr(`<canvas class="svet"></canvas>${lista('Minihry', `<div class="prepinac">${NASTROJE.map(x => `<button data-a="n:${x}" class="${x === n ? 'je' : ''}" aria-label="${JM[x]}">${ikona(x)}<span>${JM[x]}</span></button>`).join('')}</div>`)}
    <div class="mrizkaH">${HRY.map(q => `<button class="hraK" data-a="h:${q.id}">${obrazek(q)}<span class="tezH" title="Obtížnost ${q.tezke} z 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= q.tezke ? 'ma' : ''}"></i>`).join('')}</span><b>${q.nazev}</b><span class="radH"><small>${q.co}</small>${HVEZDY(Math.max(...hvezdyHryP(p, n, q.id)))}</span></button>`).join('')}</div>`, 'hernaO');
  pozadi(e, 'jeviste'); $('.zpet', e).onclick = () => domov(); HRY.forEach(q => prednactiHerce(q.herec)); vykoukniPoprve('herna');
  klik(e, a => { const [q, x] = a.split(':'); if (q === 'n') { p.nastroj = x; st.uloz(); herna(); } else if (q === 'h') zahrajHru(x, n, herna); });
}
/** Hry na mapě kapitoly: jsou navíc, cestu dál neblokují. Dětem se otevřou po dané lekci, dospělým s kapitolou. */
export function hryNaMape(k, n, cesta, otevrena, straka = -1) {
  return PLAN[k.id].map(({ hra, po }) => { const q = HRY.find(x => x.id === hra), j = k.lekce.findIndex(l => l.id === `${k.id}-${po}`), i = j < 0 ? po - 1 : j, o = otevrena && (!st.dite() || st.hvezdyLekce(k.lekce[i].id) > 0 || !!st.profil().minihry?.[klicHry(n, hra)]); return `<button class="hraZ ${i === straka ? 'vys' : ''}" style="left:${cesta[i][0] * 100}%;top:42%" data-a="hra:${hra}" ${o ? '' : 'disabled'}><span style="${o ? `background-image:url(grafika/sceny/${q.scena}.webp)` : ''}">${o ? herec(q.herec) : ikona('hra')}</span>${HVEZDY(Math.max(...hvezdyHryP(st.profil(), n, hra)))}<b>${q.nazev}</b></button>`; }).join('');
}
