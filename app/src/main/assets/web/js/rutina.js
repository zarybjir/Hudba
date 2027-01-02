// Trénink na obrazovce: větev s listy, dnešní plán, přechody mezi cvičeními a závěr. Co se trénuje, určuje trenink.js.
import { stopky, h, $, cekej, sklon, vazba } from './util.js';
import { OSNOVA } from './obsah.js';
import { TECHNIKY, VSECHNY_TECHNIKY, CIL, uroven, odemcena, vetev, vseZvladnuto, minut, druhy, sestav, naSlabinu } from './trenink.js';
import * as st from './stav.js';
import { ZPET, obr, lista, pozadi, klik, domov, mapa, priprav, odehraj, zacni, pokrok, JM, HVEZDY } from './obrazovky.js';
import { loutka } from './loutky.js';
import { ikona, IKONA_TYPU } from './ikony.js';
import { cink, fanfara, papir } from './zvuk.js';
import { mlc } from './hlas.js';
import { RECI } from './reci.js';
import { bublina, mluvi, poprve } from './pruvodce.js';
import { AKTIVITY } from './aktivity.js';
import { Hrani } from './hrani.js';
import { minihra } from './arena.js';

const app = () => $('#app');
const CASTI = { zaklady: ['Základy', 'znovu'], slabina: ['Doladit', 'lupa'], technika: ['Techniky', 'uke'], teorie: ['Teorie', 'kniha'], lekce: ['Nové', 'hvezda'], pisen: ['Písnička', 'nota'], hra: ['Hra', 'hra'] };
/** Konce větviček v procentech obrázku a směr listu. Vypisuje je tools/grafika/predmety.py. */
const MISTA = [[13.2, 36.3, 1], [27.5, 81, 0], [41.8, 34.4, 1], [56.8, 66.4, 0], [71.8, 23.1, 1], [86.8, 70.4, 0]];
const kdy = p => p === null ? 'první trénink' : p === 0 ? 'hrálo se dnes' : p === 1 ? 'naposledy včera' : p === 2 ? 'naposledy předevčírem' : `naposledy před ${p} dny`;
export const popisPauzy = kdy;

/** Papírová větev: každá technika má list, který roste a nakonec vykvete. */
export function vetevHtml(k, p = st.profil(), zmeny = {}) {
  return `<div class="vetevO"><img src="grafika/veci/vetev.webp" alt="">${TECHNIKY[k.id].map((q, i) => { const [x, y, na] = MISTA[i], u = p.vetve?.[k.id] ? CIL : uroven(p, q.id), ot = odemcena(p, q); return `<button class="listT ${na ? 'na' : 'dolu'} ${ot ? '' : 'spi'} ${zmeny[q.id] ? 'roste' : ''}" style="left:${x}%;top:${y}%" data-a="t:${q.id}" aria-label="${q.nazev}: ${u} ze ${CIL}"><img src="grafika/veci/list${u}.webp" alt=""><span class="popisT"><b>${q.nazev}</b><i class="kapky">${ot ? Array.from({ length: CIL }, (_, j) => `<u class="${j < u ? 'ma' : ''}"></u>`).join('') : ikona('zamek')}</i></span></button>`; }).join('')}</div>`;
}
const skupiny = t => Object.keys(CASTI).map(c => ({ c, k: t.kroky.map((x, i) => ({ x, i })).filter(q => q.x.cast === c) })).filter(g => g.k.length);
const jmena = g => { const v = [...new Set(g.k.map(q => q.x.tech && g.c !== 'teorie' ? VSECHNY_TECHNIKY[q.x.tech].nazev : q.x.l.nazev.replace('Koncert: ', '')))]; return v.join(', '); };

/** Úvodní obrazovka tréninku. mluv: straka řekne, jak dlouho se nehrálo. */
export function trenink(mluv = true, znovu = false) {
  const p = st.profil(), n = p.nastroj, t = st.dnesniTrenink(n, znovu), i = vetev(p, n), k = OSNOVA[n][i], hot = t.i >= t.kroky.length, kv = TECHNIKY[k.id].filter(q => uroven(p, q.id) >= CIL).length, zbyva = t.kroky.slice(t.i), lekci = k.lekce.filter(l => st.hvezdyLekce(l.id)).length;
  if (hot) return zaver(t, {}, false);
  const e = obr(`<canvas class="svet"></canvas><div class="zastin"></div>${lista(`<small>${JM[n]} · ${i + 1}. kapitola</small>${k.nazev}`, `<div class="stavV"><span>${ikona('kniha')}${lekci} ze 7 lekcí</span><span>${ikona('hvezda')}${kv} z ${TECHNIKY[k.id].length} technik</span></div><span class="stitek">${kdy(t.pauza)}</span>`)}
    ${vetevHtml(k, p)}
    <div class="planT"><div class="karta plan"><h2>${t.i ? 'Zbývá z dnešního tréninku' : 'Dnešní trénink'}<small>asi ${sklon(minut(zbyva), 'minuta', 'minuty', 'minut')}</small></h2><ol>${skupiny(t).map(g => `<li class="${g.k.every(q => q.i < t.i) ? 'ma' : g.k.some(q => q.i === t.i) ? 'ted' : ''}"><div><span>${ikona(g.k.every(q => q.i < t.i) ? 'fajfka' : CASTI[g.c][1])}</span>${g.k.length > 1 ? `<em>${g.k.length}×</em>` : ''}</div><b>${CASTI[g.c][0]}</b><small>${jmena(g)}</small></li>`).join('')}</ol></div>
    <button class="tl hlavni obri" data-a="hrat">${ikona('hraj')}<b>${t.i ? 'Pokračovat' : 'Začít'}</b></button></div>
    <button class="domstraka strakaT" data-a="straka" aria-label="Straka vypráví">${loutka('straka', { tyc: true })}</button>`, 'treninkO');
  pozadi(e, k.scena); $('.zpet', e).onclick = () => domov();
  const S = $('.strakaT', e), rec = t.i ? RECI.trenink.pokracovat : t.pauza === null ? RECI.trenink.prvni : t.pauza === 0 ? RECI.trenink.dnes : t.pauza === 1 ? RECI.trenink.vcera : t.pauza < 7 ? RECI.trenink.dny : t.pauza < 21 ? RECI.trenink.tyden : RECI.trenink.dlouho;
  klik(e, a => { const [q, x] = a.split(':'); if (q === 'hrat') hraj(t); else if (q === 'straka') bublina(S, RECI.trenink.vetev, 'nadp', true); else if (q === 't') odemcena(p, VSECHNY_TECHNIKY[x]) ? jedno(x) : bublina(S, RECI.listZamek, 'nadp', true); });
  if (mluv) (async () => { await bublina(S, rec, 'nadp'); if (e.isConnected && mluvi() && poprve('vetev')) bublina(S, RECI.trenink.vetev, 'nadp'); })();
}

/** Odehraje jeden krok. Vrací hvězdy a růst listu, nebo null po odchodu. */
async function odehrajKrok(kr, n, posledni = false) {
  const l = { ...kr.l }; zacni(n);
  if (kr.cast === 'lekce') { const o = await odehraj(l, { dal: posledni ? 'Hotovo' : 'Pokračovat' }); return o && { odznaky: [], hv: o.hv, vetev: o.z.vetev, lekce: true, odchod: o.odchod }; }
  const cas = stopky(); let hv, odchod = false;
  if (kr.cast === 'hra') { const r = await minihra(app(), kr.hra, n, { uroven: kr.u, plan: true }); if (r) { odchod = !!r.odchod; hv = r.hvezdy; } }
  else if (l.typ === 'pisen') { const r = await new Hrani(app(), { pisen: l.pisen, nastroj: n, uprava: l.uprava, scena: OSNOVA[n].find(k => k.id === l.vetev).scena }).slib; if (r) { odchod = !!r.odchod; hv = Math.max(1, r.hvezdy); st.zapisPisen(kr.klic, r.hvezdy, r.presnost); } }
  else hv = await AKTIVITY[l.typ](app(), l, n);
  st.pridejCas(cas()); if (!hv) return null; return { hv, ...st.zapisKrok(kr, hv), odchod };
}
/** Celý trénink od místa, kde skončil. */
async function hraj(t) {
  if (!await priprav()) return; const n = t.nastroj, rust = {}, odz = []; zacni(n); let posl = null, cast = null, vet = null; st.profil().nastroj = n;
  while (t.i < t.kroky.length) {
    const kr = t.kroky[t.i], jde = await predel(t, kr, posl, kr.cast !== cast); if (!jde) return trenink(false); cast = kr.cast;
    if (jde === 'preskocit') { posl = null; odz.push(...st.posunTrenink(t)); continue; }
    posl = await odehrajKrok(kr, n, t.i === t.kroky.length - 1); if (!posl) return trenink(false);
    posl.kr = kr; if (posl.po > posl.pred) rust[kr.tech] = 1; vet ||= posl.vetev; odz.push(...(posl.odznaky || []), ...st.posunTrenink(t));
    if (posl.odchod && t.i < t.kroky.length) return posl.vetev ? oslava(posl.vetev, n) : trenink(false); // krok se započítal, dál se teď nejde
  }
  zaver(t, { rust, vetev: vet, posl, odz }, true);
}
/** Cvičení na slabé místo z obrazovky Pokrok. */
export async function procvic(n, k) { if (!await priprav()) return; await odehrajKrok(naSlabinu(st.profil(), n, k), n); pokrok(); }
/** Klepnutí na list: jedno cvičení té techniky mimo plán. */
async function jedno(id) {
  if (!await priprav()) return; const p = st.profil(), q = VSECHNY_TECHNIKY[id], cv = druhy(p, q, 1)[0], kr = { cast: 'technika', tech: id, cv: cv.id, l: sestav(p, q, cv) };
  const v = await odehrajKrok(kr, q.nastroj); if (!v) return trenink(false); if (!v.odchod) await vysledek({ ...v, kr }); if (v.vetev) return oslava(v.vetev, q.nastroj); trenink(false);
}

const listek = (u, x = '') => `<div class="listV ${x}"><img src="grafika/veci/list${u}.webp" alt=""></div>`;
/** Kartička s výsledkem cvičení: hvězdy a list. Klepnutím se přeskočí. Vrací true po klepnutí na Zpět. */
function vysledek(v) {
  const q = v.kr.tech && VSECHNY_TECHNIKY[v.kr.tech]; if (!q) return Promise.resolve(); const roste = v.po > v.pred, e = h(`<section class="obr predel">${ZPET}<div class="karta vysl"><div class="listy">${listek(v.pred, roste ? 'stary' : '')}${roste ? listek(v.po, 'novy') : ''}</div><div><small>${q.nazev}</small><h2>${v.kr.l.nazev}</h2><div class="hvezdy">${HVEZDY(v.hv)}</div><p>${roste ? (v.po >= CIL ? 'Technika je zvládnutá.' : `Povedlo se ${v.po} ze ${CIL} různých cvičení.`) : v.hv < 2 ? 'List poroste od dvou hvězd.' : v.po >= CIL ? 'Technika je zvládnutá, tohle bylo opakování.' : 'Tohle cvičení už se povedlo dřív.'}</p></div></div><div class="strakaV">${loutka('straka', { hraje: roste })}</div></section>`);
  app().replaceChildren(e); if (roste) setTimeout(() => cink(v.po + 1), 500); const rec = roste ? (v.po >= CIL ? RECI.kvet : v.po === 1 || Math.random() < 0.4 ? RECI.list : null) : v.hv < 2 ? RECI.jeste : null;
  return new Promise(r => { let hot = false; const k = pryc => { if (hot) return; hot = true; mlc(); r(pryc); }; e.onclick = x => k(!!x.target.closest('.zpet')); (async () => { const c = cekej(2300); await cekej(600); if (rec && !hot) await bublina($('.strakaV', e), rec, 'nad'); await c; k(false); })(); });
}
/** Přechod na další krok. Sám se spustí, aby ruce mohly zůstat na nástroji. Vrací false po odchodu. */
async function predel(t, kr, posl, novaCast) {
  if (posl?.kr && await vysledek(posl)) return false;
  const q = kr.tech && VSECHNY_TECHNIKY[kr.tech], [jm, ik] = CASTI[kr.cast];
  const e = h(`<section class="obr predel"><header class="lista"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button><div class="cestaT">${t.kroky.map((x, i) => `<i class="${i < t.i ? 'ma' : i === t.i ? 'ted' : ''}">${ikona(CASTI[x.cast][1])}</i>`).join('')}</div></header>
    <div class="karta dalsiT c-${kr.cast}"><span class="pecet">${ikona(q ? q.ikona : IKONA_TYPU[kr.l.typ] || ik)}</span><small>${jm}${q && q.nazev !== jm ? ' · ' + q.nazev : ''}</small><h2>${vazba(kr.l.nazev.replace('Koncert: ', ''))}</h2><div class="volby radek">${kr.cast === 'hra' ? `<button class="tl" data-r="preskocit">${ikona('dal')}Přeskočit</button>` : ''}<button class="tl" data-r="cekat">${ikona('pauza')}Počkat</button><button class="tl hlavni" data-r="hrat"><i class="odpocet"></i>${ikona('hraj')}<b>Hrát</b></button></div></div><div class="strakaV">${loutka('straka')}</div></section>`);
  app().replaceChildren(e); papir();
  return new Promise(r => {
    let hot = false, stoji = false; const k = v => { if (hot) return; hot = true; mlc(); r(v); };
    $('.zpet', e).onclick = () => k(false); $('[data-r=hrat]', e).onclick = () => k(true); const pr = $('[data-r=preskocit]', e); if (pr) pr.onclick = () => k('preskocit'); $('[data-r=cekat]', e).onclick = ev => { stoji = true; ev.currentTarget.disabled = true; e.classList.add('stoji'); };
    (async () => { await cekej(350); if (novaCast && !hot) await bublina($('.strakaV', e), RECI.cast[kr.cast], 'nad'); if (hot || stoji) return; e.classList.add('bezi'); await cekej(3000); if (!stoji && e.isConnected) k(true); })();
  });
}

const druhOdmeny = o => o.replace(/\d+$/, ''), JMENO_ODMENY = { bonbon: 'Bonbon', pivo: 'Pivo' }, SKLON_ODMENY = { bonbon: ['bonbon', 'bonbony', 'bonbonů'], pivo: ['pivo', 'piva', 'piv'] };
/** Odměna za celý trénink. Klepnutím se přeskočí. */
function odmena(o) {
  const c = druhOdmeny(o), e = h(`<section class="obr predel odmenaO"><div class="paprsky"></div>${ZPET}<img class="odmenaV" src="grafika/veci/${o}.webp" alt=""><h2>${JMENO_ODMENY[c]} za poctivý trénink</h2><p>${ikona('fajfka')}V zásobě: ${sklon(st.odmeny(c), ...SKLON_ODMENY[c])}</p><div class="strakaV">${loutka('straka', { hraje: true })}</div></section>`);
  app().replaceChildren(e); fanfara();
  return new Promise(r => { let hot = false; const k = () => { if (hot) return; hot = true; mlc(); r(); }; e.onclick = k; (async () => { const c2 = cekej(4200); await cekej(900); if (!hot) await bublina($('.strakaV', e), RECI.odmena[c], 'nad'); await c2; k(); })(); });
}

/** Závěr: co na větvi povyrostlo. */
async function zaver(t, { rust = {}, vetev: vet, posl, odz = [] } = {}, slavit) {
  if (posl?.kr) await vysledek(posl); if (slavit && t.odmena) await odmena(t.odmena); if (vet) return oslava(vet, t.nastroj);
  const p = st.profil(), n = t.nastroj, i = vetev(p, n), k = OSNOVA[n][i], zb = TECHNIKY[k.id].filter(q => uroven(p, q.id) < CIL).length, dal = k.lekce.find(l => !st.hvezdyLekce(l.id)), pocet = Object.keys(rust).length;
  const e = obr(`<canvas class="svet"></canvas><div class="zastin"></div>${lista(`<small>${JM[n]} · ${i + 1}. kapitola</small>${k.nazev}`)}${vetevHtml(k, p, rust)}
    <div class="planT"><div class="karta plan hotovoT ${t.odmena ? 'sodmenou' : ''}">${t.odmena ? `<span class="odmenaT"><img src="grafika/veci/${t.odmena}.webp" alt="Odměna: ${druhOdmeny(t.odmena)}"></span>` : ''}<h2>Trénink je hotový</h2><p>${pocet ? `${sklon(pocet, 'list povyrostl', 'listy povyrostly', 'listů povyrostlo')}. ` : ''}${vseZvladnuto(p, n) ? 'Všechny kapitoly kvetou.' : zb || dal ? `Do další kapitoly zbývá: ${[zb && sklon(zb, 'technika', 'techniky', 'technik'), dal && sklon(k.lekce.filter(l => !st.hvezdyLekce(l.id)).length, 'lekce', 'lekce', 'lekcí')].filter(Boolean).join(' a ')}.` : ''}${odz.length ? ` <b>Nový odznak: ${odz.map(o => o.nazev).join(', ')}.</b>` : ''}</p></div><button class="tl" data-a="znovu">${ikona('znovu')}Další kolo</button><button class="tl hlavni obri" data-a="domu">Domů${ikona('dal')}</button></div>
    <button class="domstraka strakaT" data-a="straka" aria-label="Straka vypráví">${loutka('straka', { tyc: true, hraje: true })}</button>`, 'treninkO');
  pozadi(e, k.scena); $('.zpet', e).onclick = () => domov(); klik(e, a => { const [q, x] = a.split(':'); if (q === 'domu') domov(); else if (q === 'znovu') trenink(true, true); else if (q === 'straka') bublina($('.strakaT', e), RECI.trenink.vetev, 'nadp', true); else if (q === 't') odemcena(p, VSECHNY_TECHNIKY[x]) ? jedno(x) : bublina($('.strakaT', e), RECI.listZamek, 'nadp', true); });
  if (slavit) { cink(4); bublina($('.strakaT', e), RECI.treninkHotov, 'nadp'); }
}
/** Celá větev je zvládnutá: všechny listy kvetou a otevře se další kapitola. */
export function oslava(k, n) {
  const i = OSNOVA[n].findIndex(x => x.id === k.id), dal = OSNOVA[n][i + 1], zm = Object.fromEntries(TECHNIKY[k.id].map(q => [q.id, 1]));
  const e = obr(`<canvas class="svet"></canvas><div class="paprsky slabe"></div>${lista(`<small>${JM[n]} · ${i + 1}. kapitola</small>${k.nazev}`)}${vetevHtml(k, st.profil(), zm)}<div class="planT"><div class="karta plan hotovoT"><h2>Kapitola je zvládnutá</h2><p>${dal ? `Otevřela se další: ${dal.nazev}.` : 'Všechny kapitoly jsou hotové.'}</p></div>${dal ? `<button class="tl hlavni obri" data-a="dal">Další kapitola${ikona('dal')}</button>` : `<button class="tl hlavni obri" data-a="domu">Domů${ikona('dal')}</button>`}</div><button class="domstraka strakaT" data-a="straka" aria-label="Straka vypráví">${loutka('straka', { tyc: true, hraje: true })}</button>`, 'treninkO slavnost');
  pozadi(e, k.scena); fanfara(); $('.zpet', e).onclick = () => domov(); klik(e, a => { if (a === 'dal') mapa(n, i + 1); else if (a === 'domu') domov(); }); setTimeout(() => e.isConnected && bublina($('.strakaT', e), RECI.vetevHotova, 'nadp'), 900);
}
