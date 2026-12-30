// Papírové vystřihovánky pro domov, zpěvník a pódium.
import { loutka } from './loutky.js';

export function nastroj(id) {
  const uke = id === 'uke', klavir = id === 'klavir';
  const obsah = klavir ? `
    <rect x="4" y="12" width="92" height="57" rx="6" fill="#293150" stroke="#fff4d8" stroke-width="4"/>
    <path d="M10 28H90" stroke="#ee5840" stroke-width="4"/>
    ${Array.from({ length: 8 }, (_, i) => `<rect x="${10 + i * 10}" y="30" width="9" height="32" rx="1" fill="#fff7df"/>`).join('')}
    ${[1,2,4,5,6].map(i => `<rect x="${6 + i * 10}" y="30" width="7" height="19" rx="1" fill="#17172d"/>`).join('')}` : `
    <g transform="rotate(-37 50 40)">
      <path d="M35 32H84V28H100V52H84V48H35Z" fill="#653333" stroke="#fff4d8" stroke-width="4"/>
      <path d="M8 16C25 12 27 26 40 20C66 10 66 70 40 60C27 54 25 68 8 64C-14 60-14 20 8 16Z" stroke="#fff4d8" stroke-width="4" fill="${uke ? '#f3a12f' : '#c94525'}"/>
      <circle cx="35" cy="40" r="11" fill="#43262d" stroke="#ffe0a2" stroke-width="3"/>
      <path d="M12 30V50" stroke="#532f24" stroke-width="5"/>
      ${Array.from({ length: uke ? 4 : 6 }, (_, i) => `<path d="M12 ${35 + i * (uke ? 3.3 : 2)}H95" stroke="#ffedc7" stroke-width="1"/>`).join('')}
    </g>`;
  return `<svg class="vystrizek" aria-hidden="true" viewBox="-8 -10 116 100">${obsah}</svg>`;
}

export function muzikanti(kapitoly, clenove) {
  return `<span class="soubor" aria-hidden="true">${kapitoly.filter(k => clenove.includes(k.clen)).map(k => loutka(k.clen)).join('')}</span>`;
}

export function vybavaPodia(pocet) {
  const svetla = Math.min(6, Math.ceil(pocet / 3));
  return `<div class="rampa" aria-hidden="true">${Array.from({ length: svetla }, () => '<i></i>').join('')}</div>
    ${pocet >= 3 ? '<div class="publikum" aria-hidden="true"></div>' : ''}
    ${pocet >= 6 ? '<div class="vlajky" aria-hidden="true"></div>' : ''}`;
}

export const bezHacku = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const ilustrace = new Map([['kocka', 'kocka'], ['skakal', 'pes'], ['liskatabor', 'liska']]);

export function zalozky(seznam, profil, uloz, stav) {
  const panel = document.createElement('div');
  panel.className = 'zalozky';
  panel.innerHTML = `<input type="search" aria-label="Hledat písničku" placeholder="Hledat písničku">
    <select aria-label="Obtížnost"><option value="">Všechny úrovně</option>${[1,2,3,4,5].map(i => `<option value="${i}">Úroveň ${i} z 5</option>`).join('')}</select>
    <button type="button" class="oblibene">♥ Oblíbené</button>`;
  const filtr = seznam.querySelector('.filtr');
  if (filtr) panel.append(filtr);
  seznam.before(panel);
  const zprava = document.createElement('p');
  zprava.className = 'bezVysledku';
  zprava.textContent = 'Nic tu není. Zkus změnit výběr nebo hledaný název.';
  seznam.append(zprava);
  const hledat = panel.querySelector('input'), uroven = panel.querySelector('select'), jen = panel.querySelector('.oblibene');
  hledat.value = stav.text || '';
  uroven.value = stav.uroven || '';
  const ma = id => profil.oblibene?.includes(id) || false;
  const karty = [...seznam.querySelectorAll('article')].map(el => {
    const nazev = el.querySelector('.hlp b').textContent;
    const id = el.dataset.pisen;
    if (ilustrace.has(id)) el.querySelector('.hlp small').insertAdjacentHTML('afterbegin', loutka(ilustrace.get(id)));
    const b = document.createElement('button');
    b.className = 'zalozka';
    b.textContent = '♥';
    b.setAttribute('aria-label', 'Oblíbená písnička ' + nazev);
    b.setAttribute('aria-pressed', ma(id));
    el.prepend(b);
    b.onclick = () => {
      profil.oblibene = ma(id) ? profil.oblibene.filter(x => x !== id) : [...(profil.oblibene || []), id];
      uloz();
      b.setAttribute('aria-pressed', ma(id));
      obnov();
    };
    return { el, id, klic: bezHacku(nazev) };
  });
  function obnov() {
    jen.setAttribute('aria-pressed', !!stav.srdce);
    const dotaz = bezHacku(hledat.value);
    let kolik = 0;
    for (const { el, id, klic } of karty) {
      el.hidden = !klic.includes(dotaz) || (!!uroven.value && !el.classList.contains('u' + uroven.value)) || (!!stav.srdce && !ma(id));
      if (!el.hidden) kolik++;
    }
    zprava.hidden = kolik > 0;
  }
  hledat.oninput = () => { stav.text = hledat.value; obnov(); seznam.scrollTop = 0; };
  uroven.onchange = () => { stav.uroven = uroven.value; obnov(); seznam.scrollTop = 0; };
  jen.onclick = () => { stav.srdce = !stav.srdce; obnov(); seznam.scrollTop = 0; };
  obnov();
}
