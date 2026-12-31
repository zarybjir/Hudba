// Výprava: nástroj na lístku, pódium s publikem a hledání ve zpěvníku.
import { herec } from './loutky.js';
import { ikona } from './ikony.js';
import { h, $, $$ } from './util.js';

/** Papírový nástroj na lístek, aby ho poznal i ten, kdo ještě nečte. */
export const vystrizek = n => `<span class="vystrizek" aria-hidden="true">${herec({ uke: 'nastrojU', kytara: 'nastrojK', klavir: 'nastrojP' }[n])}</span>`;
/** Výzdoba přibývá s kapelou: od tří hudebníků přijde publikum, od šesti visí vlaječky. */
export const vybavaPodia = pocet => `${pocet >= 6 ? '<div class="vlajkyP" aria-hidden="true"></div>' : ''}${pocet >= 3 ? '<div class="publikumP" aria-hidden="true"></div>' : ''}`;

/** Zadní řady stojí na stupínku. Vloží se před prvního hudebníka řady, aby byl za ním a před řadou nad ním. */
export const stupinek = (q, pred) => String(q.z)[0] === '1' || q.z === pred?.z ? '' : `<div class="stupinekP z${q.z}" aria-hidden="true"></div>`;

export const bezHacku = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** Hledání, obtížnost a oblíbené ve zpěvníku. vyber si pamatuje nastavení i po návratu z písničky. */
export function zalozky(seznam, profil, uloz, vyber) {
  const panel = h(`<div class="hledani"><label class="hledej">${ikona('lupa')}<input type="search" aria-label="Hledat písničku" placeholder="Hledat písničku"></label><select aria-label="Obtížnost"><option value="">Obtížnost</option>${[1, 2, 3, 4, 5].map(i => `<option value="${i}">Obtížnost ${i} z 5</option>`).join('')}</select><button type="button" class="obl">${ikona('srdce')}<span>Oblíbené</span></button></div>`);
  const filtr = $('.filtr', seznam); if (filtr) panel.append(filtr); seznam.before(panel);
  const nic = h('<p class="nicNeni karta">Nic takového tu není. Pomůže jiný název nebo jiná obtížnost.</p>'); seznam.append(nic);
  const I = $('input', panel), U = $('select', panel), O = $('.obl', panel), ma = id => !!profil.oblibene?.includes(id); I.value = vyber.text || ''; U.value = vyber.uroven || '';
  const karty = $$('.pisnicka:not(.koncept)', seznam).map(el => {
    const id = el.dataset.pisen, jm = $('.hlp b', el).textContent, b = h(`<button type="button" class="srdceB">${ikona('srdce')}</button>`); b.setAttribute('aria-label', `Oblíbená písnička ${jm}`); b.setAttribute('aria-pressed', ma(id)); $('.hlp', el).append(b);
    b.onclick = () => { profil.oblibene = ma(id) ? profil.oblibene.filter(x => x !== id) : [...(profil.oblibene || []), id]; uloz(); b.setAttribute('aria-pressed', ma(id)); obnov(); }; return { el, id, jm: bezHacku(jm) };
  });
  function obnov() {
    const q = bezHacku(I.value); let n = 0; O.setAttribute('aria-pressed', !!vyber.srdce);
    for (const { el, id, jm } of karty) { el.hidden = !jm.includes(q) || (!!U.value && !el.classList.contains('u' + U.value)) || (!!vyber.srdce && !ma(id)); if (!el.hidden) n++; } nic.hidden = n > 0;
  }
  const zmena = () => { vyber.text = I.value; vyber.uroven = U.value; obnov(); seznam.scrollTop = 0; }; I.oninput = zmena; U.onchange = zmena; O.onclick = () => { vyber.srdce = !vyber.srdce; zmena(); }; obnov();
}
