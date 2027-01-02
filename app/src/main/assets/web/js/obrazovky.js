// Obrazovky mimo samotné hraní: úvod, domov, mapa, zpěvník, kapela, dílna, pokrok, nastavení.
import * as VY from './vystrihovanky.js';
import { stopky, h, $, $$, cekej, mezi, sklon, den } from './util.js';
import { OSNOVA, VSECHNY_LEKCE, POKYNY } from './obsah.js';
import { PISNE, pisen as dejPisen } from './pisne.js';
import { LOUTKY, loutka } from './loutky.js';
import { vystrizek, vybavaPodia, stupinek, zalozky } from './divadlo.js';
import { ODEZVA, odezva } from './odezva.js';
import { obrazSceny, malujSvet } from './svet.js';
import { ikona, pik, IKONA_TYPU } from './ikony.js';
import * as st from './stav.js';
import { spustZvuk, papir, cink, fanfara, hrajPisen, tik, cas, akord, ton, ticho, nastavHlasitost } from './zvuk.js';
import { rekni, mlc } from './hlas.js';
import { RECI } from './reci.js';
import { bublina, pas, vykoukni, vykoukniPoprve, poprve, obmena, uvitani, rada, mluvi } from './pruvodce.js';
import { mik, zapniMikrofon, vypniMikrofon } from './mikrofon.js';
import { Hrani } from './hrani.js';
import { karty, AKTIVITY } from './aktivity.js';
import { diagram, klaviatura } from './kresby.js';
import { KLAVIR_AKORDY, nazevAkordu, barva, nastaveniNazvu, akordTridy, STRUNNE, NASTROJE, jeStrunny, akordyNastroje } from './nauka.js';
import { vytvorNastroj } from './nastroj.js';
import { bus } from './util.js';
import { pridat, editor } from './editor.js';
import { kopie } from './navrh.js';
import { trenink, popisPauzy, oslava, procvic } from './rutina.js';
import { herna, hryNaMape, zahrajHru } from './herna.js';
import { PLAN } from './minihry.js';
import { VSECHNY_TECHNIKY, TECHNIKY, CIL, uroven, vetev, pauza, zvladnuta, umi, zvladne, slabiny, jistoty } from './trenink.js';

const app = () => $('#app');
let uklid = [];
/** Nejnižší tón nástroje, hlubší nálezy jsou jen souzvuk strun. */
const DOLNI = { uke: STRUNNE.uke.dolni, kytara: STRUNNE.kytara.dolni, klavir: 21 };
export const JM = { uke: 'Ukulele', kytara: 'Kytara', klavir: 'Piano' };
export const aktualizace = { stav: 'neni', verze: '' };

/** Vymění obrazovku. */
export function obr(html, trida = '') { uklid.forEach(f => f()); uklid = []; $('.oznam')?.remove(); mlc(); ticho(); const e = h(`<section class="obr ${trida}">${html}</section>`); app().replaceChildren(e); return e; }
/** Samotné tlačítko Zpět pro obrazovky bez záhlaví. */
export const ZPET = `<header class="lista jenZpet"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button></header>`;
/** Co se má stát při odchodu z obrazovky. */
export const priOdchodu = f => { uklid.push(f); };
export const lista = (t, x = '') => `<header class="lista"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button><h1>${t}</h1>${x}</header>`;
export const pozadi = async (el, id, b = true) => { const c = $('.svet', el), o = await obrazSceny(id, b); if (!c.isConnected) return; const f = () => { const w = c.width = Math.min(1600, innerWidth * 1.5), v = c.height = w * innerHeight / innerWidth, k = Math.max(w / 1600, v / 900); c.getContext('2d').drawImage(o, (w - 1600 * k) / 2, (v - 900 * k) / 2, 1600 * k, 900 * k); }; f(); addEventListener('resize', f); uklid.push(() => removeEventListener('resize', f)); };
export const klik = (el, fn) => { el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { papir(); fn(b.dataset.a, b, e); } }); };
export const HVEZDY = (n, z = 3) => `<span class="hv">${Array.from({ length: z }, (_, i) => `<i class="${i < n ? 'ma' : ''}">${ikona('hvezda')}</i>`).join('')}</span>`;

// ── Úvod a nový hráč ─────────────────────────────────────
export function uvod() {
  const e = obr(`<canvas class="svet"></canvas><div class="opona L"></div><div class="opona P"></div><div class="uvod"><h1 class="logo"><img src="grafika/veci/logo.webp" alt="Papírová kapela"></h1><div class="uvodnici">${['jezek', 'straka', 'liska'].map(x => loutka(x, { hraje: true })).join('')}</div><button class="tl hlavni obri" data-a="zacit">Vstoupit${ikona('dal')}</button></div>`, 'uvodni');
  pozadi(e, 'jeviste'); klik(e, async () => { await spustZvuk(); $$('.opona', e).forEach(o => o.classList.add('pryc')); $('.uvod', e).classList.add('pryc'); await cekej(750); vstup(); });
}
/** Po otevření i po změně hráče: rozehraný nebo dnešní trénink, jinak domov. */
function vstup() { const p = st.profil(); if (!p) return novyHrac(true); if (Object.keys(p.hvezdy).length && !st.treninkDnes()) trenink(); else domov(true); }
export const novyHrac = (prvni = false, zpet = hraci) => formularHrace(null, prvni ? uvod : zpet, prvni);
/** Založení hráče, nebo úprava už založeného: jméno, loutka, režim a nástroj. Postup se úpravou nemění. zpet = kam se vrátit. */
function formularHrace(p, zpet, prvni = false) {
  const v = p ? { jmeno: p.jmeno, rezim: p.rezim, nastroj: p.nastroj, tvar: p.tvar } : { jmeno: '', rezim: 'dite', nastroj: 'uke', tvar: 'liska' }, je = (k, x) => v[k] === x ? 'je' : '';
  const e = obr(`<canvas class="svet"></canvas>${lista(p ? 'Upravit hráče' : 'Nový hráč')}<form class="karta hrac"><div class="tvare">${Object.keys(LOUTKY).filter(k => k !== 'straka').map(k => `<button type="button" class="tvar ${je('tvar', k)}" data-a="t:${k}" aria-label="${LOUTKY[k].jmeno}">${loutka(k)}</button>`).join('')}</div>
    <div class="pole2"><label>Jméno hráče<input maxlength="14" autocomplete="off" placeholder="Jméno"></label>
    <fieldset><legend>Pro koho</legend><button type="button" class="vyb ${je('rezim', 'dite')}" data-a="r:dite"><b>Dítě</b><small>mluvené pokyny, volnější tempo</small></button><button type="button" class="vyb ${je('rezim', 'dospely')}" data-a="r:dospely"><b>Dospělý</b><small>podrobnosti, noty, delší úkoly</small></button></fieldset>
    <fieldset><legend>${p ? 'Nástroj' : 'Začít s nástrojem'}</legend>${NASTROJE.map(x => `<button type="button" class="vyb ${je('nastroj', x)}" data-a="n:${x}">${ikona(x)}<b>${JM[x]}</b></button>`).join('')}</fieldset>
    <button type="submit" class="tl hlavni">${p ? `Uložit${ikona('fajfka')}` : `Hotovo${ikona('dal')}`}</button></div></form>`, 'novy');
  pozadi(e, 'jeviste'); const z = $('.zpet', e); z.onclick = () => zpet(); if (p) $('input', e).value = p.jmeno; if (!prvni) { /* jen při prvním spuštění */ } else if (innerHeight > 520) pas(RECI.novy, e); else if (mluvi()) rekni(RECI.novy); // na telefonu by zakryla formulář
  klik(e, (a, b) => { const [k, x] = a.split(':'); if (!x) return; const g = { t: 'tvar', r: 'rezim', n: 'nastroj' }[k]; v[g] = x; $$(k === 't' ? '.tvar' : 'button', k === 't' ? e : b.parentElement).forEach(q => q.classList.toggle('je', q === b)); });
  $('form', e).onsubmit = async ev => { ev.preventDefault(); v.jmeno = $('input', e).value.trim() || LOUTKY[v.tvar].jmeno; if (p) { Object.assign(p, v); st.uloz(); return zpet(); } st.novyProfil(v.jmeno, v.rezim, v.nastroj, v.tvar); if (mik.zapnuty || !prvni) return domov(); mikrofonDotaz(); };
}
function mikrofonDotaz() {
  const e = obr(`<canvas class="svet"></canvas>${ZPET}<div class="karta dotaz"><div class="velkaIk">${ikona('mikrofon')}</div><h2>Hra poslouchá skutečný nástroj</h2><p>Mikrofon pozná, který tón nebo akord zazněl. Zvuk se zpracuje jen v zařízení, nikam se neposílá ani neukládá.</p><div class="volby radek"><button class="tl" data-a="ne">Zatím bez mikrofonu</button><button class="tl hlavni" data-a="ano">Povolit mikrofon</button></div></div>`, 'stred');
  pozadi(e, 'jeviste'); if (innerHeight > 520) vykoukni(RECI.mikrofon); else if (mluvi()) rekni(RECI.mikrofon); $('.zpet', e).onclick = () => $('[data-a=ne]', e).click(); klik(e, async a => { if (e.dataset.ceka) return; e.dataset.ceka = 1; $$('button', e).forEach(b => { b.disabled = true; }); if (a === 'ano') { const ok = await zapniMikrofon(); st.stav().mikrofon = ok; st.uloz(); } else { st.stav().mikrofon = false; st.uloz(); } domov(POKYNY.vitej); });
}

// ── Domov ────────────────────────────────────────────────
/** vitat: true přivítá podle situace, text ho rovnou řekne. */
export function domov(vitat = false) {
  const p = st.profil(); if (!p) return novyHrac(true); const n = p.nastroj, dal = st.dalsiLekce(n), k = dal && OSNOVA[n].find(x => x.id === dal.kapitola), ty = st.tyden(p), hotT = st.treninkDnes(), roz = p.trenink?.[n], rozehrany = roz?.den === den() && roz.i > 0 && roz.i < roz.kroky.length, ve = OSNOVA[n][vetev(p, n)];
  const html = `<canvas class="svet"></canvas><div class="valanc">${ty.map((d, i) => `<span class="lampion ${d.sviti || d.dnes && hotT ? 'sviti' : ''} ${d.dnes ? 'dnes' : ''}" title="${['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'][i]}"><b>${['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'][i]}</b></span>`).join('')}</div>
    <header class="domlista"><button class="hracBtn" data-a="hraci"><span>${loutka(p.tvar)}</span><b>${esc(p.jmeno)}</b></button><div class="mezera"></div><span class="pocitadloH">${ikona('hvezda')}<b>${st.hvezdCelkem(p)}</b></span><button class="kulate" data-a="nastaveni" aria-label="Nastavení">${pik('nastaveni')}</button></header>
    <div class="domstred"><div class="svety">${NASTROJE.map(x => { const hot = OSNOVA[x].reduce((a, q) => a + st.hotovoVKapitole(q), 0), vse = OSNOVA[x].reduce((a, q) => a + q.lekce.length, 0); return `<button class="listek ${x} ${x === n ? 'je' : ''}" data-a="svet:${x}" aria-current="${x === n}"><canvas data-s="${(st.dalsiLekce(x) ? OSNOVA[x].find(q => q.id === st.dalsiLekce(x).kapitola) : OSNOVA[x][5]).scena}"></canvas>${vystrizek(x)}<span class="popis"><b>${JM[x]}</b><small>${hot} z ${vse} lekcí</small></span><i class="prouzek"><u style="width:${hot / vse * 100}%"></u></i></button>`; }).join('')}</div>
    <div class="domhlavni"><button class="tl hlavni obri" data-a="trenink">${ikona('hraj')}<span><b>${rozehrany ? 'Dokončit trénink' : hotT ? 'Další trénink' : 'Dnešní trénink'}</b><small>${ve.nazev}, ${popisPauzy(pauza(p, den()))}</small></span></button>
    ${dal ? `<button class="dnes" data-a="dal">${pik('kniha')}<span><small>${Object.keys(p.hvezdy).length ? 'Další lekce' : 'První lekce'}</small>${dal.nazev}</span></button>` : `<button class="dnes" data-a="kapela">${pik('kapela')}<span><small>Všechny lekce hotové</small>Kapela čeká na pódiu</span></button>`}</div></div>
    <div class="aktual" hidden></div>
    <button class="domstraka" data-a="rada" aria-label="Rada od straky">${loutka('straka', { tyc: true, hraje: true })}</button>
    <nav class="spodni">${[['zpevnik', 'zpevnik', 'Zpěvník'], ['herna', 'minihry', 'Minihry'], ['kapela', 'kapela', 'Kapela'], ['dilna', 'dilna', 'Dílna'], ['vystrihovanky', 'vystrihovanky', 'Vystřihovánky'], ['pokrok', 'pokrok', 'Pokrok']].map(([a, i, t]) => `<button data-a="${a}">${pik(i)}<b>${t}</b></button>`).join('')}</nav>`;
  const e = obr(html, 'domov');
  pozadi(e, 'jeviste'); $$('.listek canvas', e).forEach(async c => { const o = await obrazSceny(c.dataset.s, true); c.width = 480; c.height = 270; c.getContext('2d').drawImage(o, 0, 0, 480, 270); });
  klik(e, a => { const [q, x] = a.split(':'); if (q === 'svet') { p.nastroj = x; st.uloz(); const d = st.dalsiLekce(x); mapa(x, d ? OSNOVA[x].findIndex(z => z.id === d.kapitola) : 0); } else if (q === 'rada') bublina($('.domstraka', e), rada(n), 'nadp', true); else if (q === 'dal') st.kapitolaOtevrena(n, OSNOVA[n].indexOf(k)) ? spustLekci(dal) : trenink(); else if (q === 'trenink') trenink(); else if (q === 'instaluj') window.Android?.instaluj?.(); else ({ zpevnik, herna, kapela, dilna, vystrihovanky, pokrok, nastaveni, hraci })[q]?.(); });
  ukazAktualizaci(); if (vitat) bublina($('.domstraka', e), vitat === true ? uvitani(p, new Date(), !dal) : vitat, 'nadp');
}
export const esc = s => s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
export function ukazAktualizaci() { const b = $('.aktual'); if (!b) return; if (aktualizace.stav === 'pripravena') { b.hidden = false; b.innerHTML = `<button data-a="instaluj">${ikona('stazeni')}<span>Nová verze ${esc(aktualizace.verze)} je připravená</span><b>Nainstalovat</b></button>`; } else b.hidden = true; }
function hraci() {
  const e = obr(`<canvas class="svet"></canvas>${lista('Kdo hraje')}<div class="hraci">${st.stav().profily.map(p => `<div class="hracO"><button class="hracK ${p.id === st.profil()?.id ? 'je' : ''}" data-a="p:${p.id}">${loutka(p.tvar)}<b>${esc(p.jmeno)}</b><small>${ikona('hvezda')} ${st.hvezdCelkem(p)}</small></button><button class="tuzka" data-a="u:${p.id}" aria-label="Upravit hráče ${esc(p.jmeno)}">${ikona('tuzka')}</button></div>`).join('')}<button class="hracK novyH" data-a="novy">${ikona('plus')}<b>Nový hráč</b></button></div>`, 'vyberHr');
  pozadi(e, 'jeviste'); pas(RECI.hraci, e); $('.zpet', e).onclick = () => domov(); klik(e, a => { if (a === 'novy') return novyHrac(); if (a.startsWith('u:')) return formularHrace(st.stav().profily.find(p => p.id === a.slice(2)), hraci); st.stav().aktivni = a.slice(2); st.uloz(); vstup(); });
}

// ── Mapa kapitoly ────────────────────────────────────────
/** Zastávky na mapě podle počtu lekcí v kapitole. */
const DRAHY = { 7: [[0.1, 0.72], [0.225, 0.6], [0.35, 0.74], [0.475, 0.61], [0.6, 0.75], [0.725, 0.62], [0.87, 0.71]], 6: [[0.1, 0.72], [0.25, 0.6], [0.41, 0.74], [0.565, 0.61], [0.72, 0.75], [0.87, 0.66]] };
export function mapa(n, i, novaZast = null) {
  const k = OSNOVA[n][i], CESTA = DRAHY[k.lekce.length], konec = CESTA.length - 1, dalK = OSNOVA[n][i + 1], otv = st.kapitolaOtevrena(n, i), ma = st.profil().clenove.includes(k.clen), hot = st.hotovoVKapitole(k);
  const nyni = k.lekce.findIndex(l => !st.hvezdyLekce(l.id)), kde = novaZast !== null ? novaZast : nyni < 0 ? konec : nyni;
  const e = obr(`<canvas class="svet"></canvas>${lista(`<small>${JM[n]} · ${i + 1}. kapitola</small>${k.nazev}`, `<div class="kapitoly">${OSNOVA[n].map((q, j) => `<button class="${j === i ? 'je' : ''} ${st.hotovoVKapitole(q) === q.lekce.length ? 'cela' : ''}" data-a="k:${j}" aria-label="${j + 1}. kapitola">${st.kapitolaOtevrena(n, j) ? j + 1 : ikona('zamek')}</button>`).join('')}</div>`)}
    <svg class="stezka" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${CESTA.map(([x, y], j) => j ? `C${(CESTA[j - 1][0] + x) * 50} ${CESTA[j - 1][1] * 100} ${(CESTA[j - 1][0] + x) * 50} ${y * 100} ${x * 100} ${y * 100}` : `M${x * 100} ${y * 100}`).join(' ')}" vector-effect="non-scaling-stroke"/></svg>
    ${k.lekce.map((l, j) => { const hv = st.hvezdyLekce(l.id), o = otv && st.lekceOtevrena(k, j); return `<button class="zastavka ${hv ? 'hotova' : ''} ${j === nyni && o ? 'ted' : ''} ${l.koncert ? 'koncert' : ''}" style="left:${CESTA[j][0] * 100}%;top:${CESTA[j][1] * 100}%" data-a="l:${j}" ${o ? '' : 'disabled'}><span>${ikona(o ? (l.koncert ? 'opona' : IKONA_TYPU[l.typ]) : 'zamek')}</span>${HVEZDY(hv)}<b>${l.nazev.replace('Koncert: ', '')}</b></button>`; }).join('')}${hryNaMape(k, n, CESTA, otv, novaZast === null ? kde : Math.min(konec, nyni < 0 ? konec : novaZast + 1))}
    <div class="clen ${ma ? '' : 'cekajici'}">${loutka(k.clen, { sedy: !ma, hraje: ma })}</div><button class="poutnik" data-a="straka" aria-label="Straka vypráví" style="left:${CESTA[novaZast !== null ? Math.max(0, novaZast) : kde][0] * 100}%;top:${CESTA[novaZast !== null ? Math.max(0, novaZast) : kde][1] * 100}%">${loutka('straka')}</button>
    ${i ? `<button class="kulate sipka vlevo" data-a="k:${i - 1}" aria-label="Předchozí kapitola">${ikona('zpet')}</button>` : ''}${dalK ? `<button class="kulate sipka vpravo" data-a="k:${i + 1}" aria-label="Další kapitola">${ikona('dal')}</button>` : ''}
    ${otv ? '' : '<button class="zavreno" data-a="trenink">Kapitola se otevře, až bude předchozí kapitola zvládnutá v tréninku.</button>'}`, 'mapa');
  $('.zpet', e).onclick = () => domov(); klik(e, a => { const [q, x] = a.split(':'); if (q === 'trenink') { st.profil().nastroj = n; trenink(); } if (q === 'k') mapa(n, +x); if (q === 'straka') povidej(true); if (q === 'hra') { const z = PLAN[k.id].find(y => y.hra === x); zahrajHru(x, n, () => mapa(n, i), { uroven: z.u, leva: k.id === 'k3' }); } if (q === 'l') spustLekci({ ...VSECHNY_LEKCE[k.lekce[+x].id] }); });
  // Bublina míří do volného místa: vpravo od straky, v pravé půlce mapy vlevo.
  const stoji = novaZast === null ? kde : Math.min(konec, nyni < 0 ? konec : novaZast + 1), povidej = (vzdy, t = otv ? RECI.kapitola[k.id] : RECI.zavreno) => bublina($('.poutnik', e), t, stoji < 4 ? 'vpravo' : 'vlevo', vzdy);
  if (novaZast !== null) setTimeout(() => e.isConnected && povidej(false, cela ? RECI.kapitolaHotova : RECI.hotovo), 2000); else if (otv && mluvi() && poprve('k:' + k.id)) povidej(false); else if (!otv) povidej(false);
  const body = k.lekce.map((l, j) => ({ x: CESTA[j][0], y: CESTA[j][1], ma: st.hvezdyLekce(l.id) > 0, vse: false })).filter(b => b.ma), cela = hot === k.lekce.length, C = $('.svet', e); e.classList.toggle('premiera', cela && novaZast !== null);
  const nova = novaZast !== null ? body.find(b => b.x === CESTA[novaZast][0]) : null; if (cela) { const z = { x: 0.5, y: 0.6, vse: true }; malujSvet(C, k.scena, nova ? [...body, z] : [z], nova ? z : null); } else malujSvet(C, k.scena, body, nova);
  const naR = () => malujSvet(C, k.scena, cela ? [{ x: 0.5, y: 0.6, vse: true }] : body); addEventListener('resize', naR); uklid.push(() => removeEventListener('resize', naR));
  if (nova) { const po = $('.poutnik', e), c = Math.min(konec, nyni < 0 ? konec : novaZast + 1); setTimeout(() => { po.classList.add('jde'); po.style.left = CESTA[c][0] * 100 + '%'; po.style.top = CESTA[c][1] * 100 + '%'; }, 900); }
  // Všechny lekce hotové, ale techniky ještě ne: dál vede cesta přes trénink.
  if (cela) { const zb = zvladnuta(st.profil(), k) ? 0 : TECHNIKY[k.id].filter(q => uroven(st.profil(), q.id) < CIL).length; setTimeout(() => e.isConnected && (zb || nova && dalK) && e.append(h(zb ? `<button class="zavreno ma" data-a="trenink">${ikona('hraj')}Zbývá dopilovat ${sklon(zb, 'techniku', 'techniky', 'technik')}</button>` : `<div class="zavreno ma">Celá kapitola má barvy. Další: ${dalK.nazev}</div>`)), nova ? 1600 : 0); }
}

// ── Průběh lekce ─────────────────────────────────────────
let spousti = false;
/** Připraví zvuk a mikrofon před hraním. Vrací false, když už se jiná lekce spouští. */
export async function priprav() {
  if (spousti) return false; spousti = true;
  try { await spustZvuk(); if (st.stav().mikrofon && !mik.zapnuty && !await zapniMikrofon()) oznam(duvodMikrofonu() + ' Hraje se na obrazovce.'); } finally { spousti = false; }
  return true;
}
export function oznam(t) { $('.oznam')?.remove(); const o = h(`<div class="oznam">${t}</div>`); document.body.append(o); setTimeout(() => o.remove(), 5000); }
const duvodMikrofonu = () => mik.stav === 'zakazany' ? 'Přístup k mikrofonu není povolený. Povolit ho lze v nastavení telefonu.' : mik.stav === 'chybi' ? 'Mikrofon nejde použít, možná ho používá jiná aplikace.' : '';
/** Uklidí předchozí obrazovku a nastaví poslech pro nástroj. */
export const zacni = n => { uklid.forEach(f => f()); uklid = []; mlc(); app().replaceChildren(); mik.dolni = DOLNI[n]; };
export async function spustLekci(l) {
  if (!await priprav()) return; const n = l.nastroj || VSECHNY_LEKCE[l.id].nastroj, i = OSNOVA[n].findIndex(k => k.id === VSECHNY_LEKCE[l.id].kapitola), poradi = OSNOVA[n][i].lekce.findIndex(x => x.id === l.id), byla = st.hvezdyLekce(l.id) > 0;
  const o = await odehraj(l); if (o?.z.vetev) return oslava(o.z.vetev, n); mapa(n, i, !o || byla ? null : poradi);
}
/** Odehraje lekci i s koncertem a odměnou. Vrací hvězdy a zápis, nebo null po odchodu. */
export async function odehraj(l, { dal = 'Vybarvit krajinu', znovu = false } = {}) {
  l = { ...VSECHNY_LEKCE[l.id] }; zacni(l.nastroj); const n = l.nastroj, k = OSNOVA[n].find(x => x.id === l.kapitola), cas0 = stopky(); st.profil().nastroj = n;
  const zpet = () => { st.pridejCas(cas0()); return null; };
  if (!znovu && await karty(app(), l, n) === null) return zpet();
  let hv = 3, presnost = null, odchod = false;
  if (l.typ === 'pisen') { const r = await new Hrani(app(), { pisen: l.pisen, nastroj: n, uprava: l.uprava, rytmus: l.rytmus, koncert: l.koncert, scena: k.scena, nadpis: l.nazev.replace('Koncert: ', '') }).slib; if (!r) return zpet(); hv = Math.max(1, r.hvezdy); presnost = r.presnost; odchod = !!r.odchod; st.zapisPisen(`${n}:${l.pisen}:${l.uprava || 'melodie'}`, r.hvezdy, presnost); }
  else if (l.typ !== 'karty') { hv = await AKTIVITY[l.typ](app(), l, n); if (hv === null) return zpet(); }
  st.pridejCas(cas0()); const z = st.zapisLekci(l.id, hv);
  if (l.koncert && !odchod) { odchod = await podium({ pisen: l.pisen, nastroj: n, uprava: l.uprava, novy: z.clen }); if (z.clen) setTimeout(() => oznam(`Mezi vystřihovánkami přibyla nová: ${LOUTKY[z.clen].jmeno}.`), 900); }
  if (!odchod) odchod = await odmena(l, hv, z, dal);
  // Opakování hned po lekci: co přineslo první hraní (otevřená větev), zůstává.
  if (odchod === 'znovu') { const o = await odehraj(l, { dal, znovu: true }); return o ? { ...o, hv: Math.max(hv, o.hv), z: { ...o.z, vetev: z.vetev || o.z.vetev } } : { hv, z, odchod: true }; }
  return { hv, z, odchod };
}
/** Věty pro konec lekce. Ty, které vybízejí k dalšímu hraní, patří jen na konec písničky, kde je z čeho vybírat. */
const poLekci = hv => hv === 1 ? RECI.hvezdy[1].filter(t => !t.includes('to samé')) : hv === 2 ? RECI.hvezdy[2].filter(t => !t.includes('Ještě')) : RECI.hvezdy[hv];
/** Vrací true, když se odchází tlačítkem Zpět, a 'znovu', když se má cvičení zopakovat. */
function odmena(l, hv, z, dal) {
  return new Promise(r => {
    const e = h(`<section class="obr odmena"><div class="paprsky"></div>${ZPET}<div class="karta"><h2>${l.nazev.replace('Koncert: ', '')}</h2><div class="hvezdy">${[1, 2, 3].map(i => `<span class="${i <= hv ? 'ma' : ''}" style="--i:${i}">${ikona('hvezda')}</span>`).join('')}</div><div class="odznakyN">${z.odznaky.slice(0, 4).map(o => `<p class="odznak">${ikona('hvezda')}<span><b>${o.nazev}</b><small>${o.popis}</small></span></p>`).join('')}</div><div class="volbyO"><button class="tl hlavni">${dal}${ikona('dal')}</button>${hv < 3 && !['pisen', 'karty'].includes(l.typ) ? `<button class="tl" data-a="znovu">${ikona('znovu')}Znovu</button>` : ''}</div></div><div class="strakaV">${loutka('straka', { hraje: true })}</div></section>`);
    app().replaceChildren(e); cink(hv + 1); const rec = z.odznaky.length ? RECI.odznak : l.typ === 'pisen' ? null : poLekci(hv); if (rec) setTimeout(() => e.isConnected && bublina($('.strakaV', e), rec, 'nad'), 900);
    let hot = false; const k = pryc => { if (hot) return; hot = true; papir(); mlc(); e.remove(); r(pryc); }; $('.karta .tl', e).onclick = () => k(false); const zn = $('[data-a=znovu]', e); if (zn) zn.onclick = () => k('znovu'); $('.zpet', e).onclick = () => k(true);
  });
}

// ── Pódium ───────────────────────────────────────────────
/** Rozestaví kapelu: do pěti jedna řada, do dvanácti dvě, potom tři. z: 0 vzadu, 1 vpředu, m uprostřed. */
function rozestav(cl) {
  const N = cl.length, R = N > 12 ? 3 : N > 5 ? 2 : 1, zaklad = Math.floor(N / R), navic = N % R, out = []; let i = 0;
  for (let r = 0; r < R; r++) { const vr = zaklad + (r < navic ? 1 : 0), z = r === R - 1 ? 1 : r ? 'm' : 0; for (let j = 0; j < vr; j++) out.push({ c: cl[i++], x: 50 + (j - (vr - 1) / 2) * Math.min(R > 2 ? 14 : 17, 76 / vr) + (r < R - 1 ? R > 2 ? r ? 4 : -3 : 3 : -2 * (R > 2)), z: `${z}${R > 2 ? ' tri' : ''}` }); }
  return out;
}
function podium({ pisen, nastroj, uprava, novy = null }) {
  return new Promise(async r => {
    const cl = st.profil().clenove, p = dejPisen(pisen, nastroj, uprava), e = h(`<section class="obr podium"><canvas class="svet"></canvas><div class="reflektory"><i></i><i></i><i></i></div>${vybavaPodia(cl.length)}<div class="scenaP">${rozestav(cl).map((q, i, R) => `${stupinek(q, R[i - 1])}<div class="hudebnik z${q.z} ${q.c === novy ? 'novacek' : ''}" style="left:${q.x}%" data-c="${q.c}">${loutka(q.c)}</div>`).join('')}<div class="dirigent">${loutka('straka')}</div></div><div class="opona L"></div><div class="opona P"></div><div class="plakat"><h2>${p.nazev}</h2></div>${ZPET}<button class="tl preskoc">Pokračovat${ikona('dal')}</button></section>`);
    app().replaceChildren(e); pozadi(e, 'jeviste').catch(() => {}); let ko = false, b = null; const konec = (pryc = false) => { if (ko) return; ko = true; mlc(); b?.stop(); ticho(); e.remove(); r(pryc); }; $('.preskoc', e).onclick = () => konec(); $('.zpet', e).onclick = () => konec(true);
    await cekej(300); $$('.opona', e).forEach(x => x.classList.add('pryc')); await cekej(900); if (ko) return;
    if (novy) { fanfara(); const N = $('.novacek', e); N.classList.add('spadl'); $('.plakat', e).innerHTML = `<h2>${LOUTKY[novy].jmeno}</h2><p>nástroj: ${LOUTKY[novy].nastroj}</p>`; await cekej(1300); if (ko) return; await Promise.all([cekej(1500), bublina($('.dirigent', e), RECI.prisel[novy], 'nad')]); if (ko) return; $('.plakat', e).innerHTML = `<h2>${p.nazev}</h2>`; }
    e.style.setProperty('--doba', 60 / p.bpm + 's'); $$('.loutka', e).forEach(x => x.classList.add('hraje')); e.classList.add('hrajeK');
    b = hrajPisen(p, { clenove: cl, nastroj, melodie: uprava !== 'doprovod' || !cl.some(x => ['racek', 'liska', 'veverka'].includes(x)), doprovod: uprava === 'doprovod', bas: uprava === 'obe', odpocet: p.takt[1] === 8 ? 2 : p.takt[0], naKonec: async () => { $$('.loutka', e).forEach(x => x.classList.remove('hraje')); e.classList.add('potlesk'); cink(4); await cekej(1500); konec(); } });
  });
}
export function kapela() {
  const cl = st.profil().clenove, e = obr(`<canvas class="svet"></canvas>${lista('Kapela', `<span class="stitek">${cl.length} z ${Object.values(OSNOVA).flat().length} hudebníků</span>`)}<div class="reflektory"><i></i><i></i><i></i></div>${vybavaPodia(cl.length)}<div class="scenaP">${rozestav(cl).map((q, i, R) => `${stupinek(q, R[i - 1])}<button class="hudebnik z${q.z}" style="left:${q.x}%" data-c="${q.c}" aria-pressed="true" aria-label="${LOUTKY[q.c].jmeno}, ${LOUTKY[q.c].nastroj}">${loutka(q.c)}</button>`).join('')}<div class="dirigent">${loutka('straka')}</div></div>
    ${cl.length ? '' : '<div class="prazdno">Pódium je zatím prázdné. Prvního hudebníka přivede koncert na konci kapitoly.</div>'}<div class="ovladani"><button class="kulate velke" data-a="hraj" aria-label="Hrát">${ikona('hraj')}</button><select aria-label="Písnička">${Object.values(PISNE).filter(p => !['cvičení'].includes(p.puvod)).map(p => `<option value="${p.id}">${p.nazev}</option>`).join('')}</select><small>Klepnutí na hudebníka ho ztiší.</small></div>`, 'podium stala');
  pozadi(e, 'jeviste'); if (mluvi()) { if (!cl.length) rekni(RECI.kapelaNikdo); else if (poprve('kapela')) bublina($('.dirigent', e), RECI.kapela, 'nadp'); } $('.zpet', e).onclick = () => domov(); let b = null; const tichy = new Set(), S = $('select', e); S.value = 'skakal';
  const stop = () => { b?.stop(); b = null; $$('.loutka', e).forEach(x => x.classList.remove('hraje')); $('[data-a=hraj]', e).innerHTML = ikona('hraj'); e.classList.remove('hrajeK'); }; uklid.push(stop);
  const hraj = async () => { await spustZvuk(); mlc(); const p = dejPisen(S.value, 'klavir'), h2 = cl.filter(c => !tichy.has(c)); e.style.setProperty('--doba', 60 / p.bpm + 's'); $$('[data-c]', e).forEach(x => $('.loutka', x).classList.toggle('hraje', !tichy.has(x.dataset.c))); $('.dirigent .loutka', e).classList.add('hraje'); e.classList.add('hrajeK'); $('[data-a=hraj]', e).innerHTML = ikona('pauza'); b = hrajPisen(p, { clenove: h2, nastroj: h2.some(x => ['racek', 'liska', 'veverka'].includes(x)) ? null : st.profil().nastroj, naKonec: stop }); };
  klik(e, () => b ? stop() : hraj()); S.onchange = () => { if (b) { stop(); hraj(); } }; $('.scenaP', e).onclick = ev => { const q = ev.target.closest('[data-c]'); if (!q) return; const c = q.dataset.c; tichy.has(c) ? tichy.delete(c) : tichy.add(c); q.classList.toggle('ztiseny', tichy.has(c)); q.setAttribute('aria-pressed', !tichy.has(c)); if (b) { stop(); hraj(); } };
}

// ── Zpěvník ──────────────────────────────────────────────
/** Zpěvník. Fajfka značí písničku, na kterou už stačí to, co se hráč naučil. */
export function zpevnik(nn = st.profil().nastroj, jen = false, vyber = {}) {
  const p = st.profil(), n = nn, U = umi(p, n), zna = !!U.tony || U.akordy.size > 0, uprP = s => [['melodie', 'Melodie'], ...(s.hotove || s.puvod === 'cvičení' || ['houbyozvena', 'levabuchty'].includes(s.id) ? [] : s.akordy.length && dejPisen(s.id, n, 'doprovod').akordy.every(a => akordyNastroje(n)[a.a]) && !(n === 'uke' && s.uke % 12) ? [['doprovod', 'Akordy']] : []), ...(n === 'klavir' && !s.hotove && s.akordy.length && s.noty.every(q => q.m >= 60) && s.puvod !== 'cvičení' ? [['obe', 'Obě ruce']] : [])];
  const ps = Object.values(PISNE).filter(s => !s.jen || s.jen === n).sort((a, b) => !!b.vlastni - !!a.vlastni || a.uroven - b.uroven || a.nazev.localeCompare(b.nazev, 'cs'));
  const e = obr(`<canvas class="svet"></canvas>${lista('Zpěvník', `<div class="prepinac">${NASTROJE.map(x => `<button data-a="n:${x}" class="${x === n ? 'je' : ''}">${ikona(x)}${JM[x]}</button>`).join('')}</div><button class="tl pridatB" data-a="nova">${ikona('plus')}Přidat</button>`)}<div class="seznam">${zna ? `<div class="filtr prepinac">${[[0, 'Všechny'], [1, 'Jdou zahrát']].map(([x, t]) => `<button data-a="f:${x}" class="${!!x === jen ? 'je' : ''}" aria-pressed="${!!x === jen}">${x ? ikona('fajfka') : ''}${t}</button>`).join('')}</div>` : ''}${st.stav().vlastni.filter(s => s.koncept && s.noty.length).map(s => `<article class="pisnicka koncept"><div class="hlp"><b>${esc(s.nazev || 'Bez názvu')}</b><small>rozepsaná, ve zpěvníku ještě není</small></div><div class="upravy"><button data-a="e:${s.id}"><span>${ikona('tuzka')}Dokončit a přidat</span></button></div></article>`).join('')}${ps.map(s => ({ s, Z: Object.fromEntries(uprP(s).map(([u]) => [u, zvladne(p, n, s.id, u, U)])) })).filter(({ Z }) => !jen || Object.values(Z).some(z => z.jde)).map(({ s, Z }) => `<article class="pisnicka u${s.uroven}" data-pisen="${s.id}"><div class="hlp"><b>${s.nazev}</b><small>${s.puvod}</small><span class="obt" title="Obtížnost ${s.uroven} z 5">${'<i class="ma"></i>'.repeat(s.uroven)}${'<i></i>'.repeat(5 - s.uroven)}</span>${s.vlastni ? `<button class="tuzka" data-a="e:${s.id}" aria-label="Upravit písničku ${s.nazev}">${ikona('tuzka')}</button>` : ''}</div><div class="upravy">${uprP(s).map(([u, t]) => { const z = p.pisne[`${n}:${s.id}:${u}`]; const q = Z[u]; return `<button data-a="h:${s.id}:${u}" class="${zna && q.jde ? 'jde' : ''}"><span>${t}${zna && q.jde ? `<i class="fajf" role="img" aria-label="jde zahrát">${ikona('fajfka')}</i>` : ''}</span>${HVEZDY(z?.h || 0)}${u === 'doprovod' && U.akordy.size > 1 && q.chybi.length ? `<small class="chybi">nové: ${q.chybi.map(nazevAkordu).join(', ')}</small>` : ''}</button>`; }).join('')}</div></article>`).join('')}</div>`, 'zpevnikO');
  zalozky($('.seznam', e), p, st.uloz, vyber);
  pozadi(e, { uke: 'nocplaz', kytara: 'tabor', klavir: 'divadlo' }[n]); vykoukniPoprve('zpevnik'); $('.zpet', e).onclick = () => domov();
  klik(e, async a => { const [q, x, u] = a.split(':'); if (q === 'n') { p.nastroj = x; st.uloz(); return zpevnik(x, false, vyber); } if (q === 'f') return zpevnik(n, x === '1', vyber); if (q === 'nova') return pridat(); if (q === 'e') { await spustZvuk(); return editor(kopie(st.stav().vlastni.find(s => s.id === x))); } const y = $('.seznam', e).scrollTop, cas0 = (await priprav()) && stopky(); if (!cas0) return; mik.dolni = DOLNI[n]; uklid.forEach(f => f()); uklid = []; app().replaceChildren(); const r = await new Hrani(app(), { pisen: x, nastroj: n, uprava: u, naplno: true, scena: { uke: 'ostrov', kytara: 'statek', klavir: 'louka' }[n] }).slib; st.pridejCas(cas0()); if (r) st.zapisPisen(`${n}:${x}:${u}`, r.hvezdy, r.presnost); zpevnik(n, jen, vyber); $('.seznam').scrollTop = y; });
}

// ── Vystřihovánky ────────────────────────────────────────
/** Zvířátka z kapely k vytištění. Odemykají se s hudebníky, straka a vlastní postavička jsou hned. */
export function vystrihovanky() {
  const p = st.profil(), ma = VY.PORADI.filter(id => VY.odemcena(p, id)), videl = new Set(p.strihy || []), dalsi = VY.PORADI.filter(id => !VY.odemcena(p, id));
  const e = obr(`<canvas class="svet"></canvas>${lista('Vystřihovánky', `<span class="stitek">${ma.length} z ${VY.PORADI.length}</span>`)}<div class="seznam strihyS">${ma.map(id => `<button class="strih" data-a="s:${id}">${videl.has(id) ? '' : '<i class="noveS">Nové</i>'}${loutka(id)}<b>${LOUTKY[id].jmeno}</b></button>`).join('')}${dalsi.map(id => `<div class="strih zamcen">${loutka(id, { sedy: true })}<b>${LOUTKY[id].jmeno}</b><small>${ikona('zamek')}${VY.odkud(id)}</small></div>`).join('')}</div>`, 'strihyO');
  pozadi(e, 'houby'); $('.zpet', e).onclick = () => domov(); klik(e, a => { const [q, id] = a.split(':'); if (q === 's') vystrihovanka(id); });
}
function vystrihovanka(id) {
  const p = st.profil(); if (!(p.strihy ||= []).includes(id)) { p.strihy.push(id); st.uloz(); } let barevna = true, S = null, prace = 0;
  const e = obr(`<canvas class="svet"></canvas>${lista(LOUTKY[id].jmeno)}<div class="strihD"><div class="listA4 nacita"></div><div class="karta strihK"><div class="prepinac"><button data-a="b:1">Barevná</button><button data-a="b:0">K vybarvení</button></div><ol>${VY.NAVOD.map(x => `<li>${x}</li>`).join('')}</ol><div class="volby radek"><button class="tl hlavni" data-a="pdf">${ikona('stazeni')}Uložit PDF</button></div></div></div>`, 'strihDO');
  pozadi(e, 'houby'); $('.zpet', e).onclick = () => vystrihovanky(); const L = $('.listA4', e);
  const kresli = async () => { const k = ++prace; $$('.prepinac button', e).forEach(b => b.classList.toggle('je', (b.dataset.a === 'b:1') === barevna)); L.classList.add('nacita'); const s = await VY.stranka(id, barevna); if (k !== prace || !e.isConnected) return; S = s.platno; let n = S; const cil = Math.round(L.clientWidth * Math.min(2.5, devicePixelRatio || 1)); while (n.width > cil) { const m = document.createElement('canvas'), k = Math.max(0.5, cil / n.width); m.width = Math.round(n.width * k); m.height = Math.round(n.height * k); m.getContext('2d').drawImage(n, 0, 0, m.width, m.height); n = m; } /* postupné zmenšení, aby čáry nebyly zubaté */ L.replaceChildren(n); L.classList.remove('nacita'); };
  const chyba = x => { console.warn(x); oznam('Stránku se nepodařilo připravit. Pomoci může nový pokus.'); }; kresli().catch(chyba);
  klik(e, async a => {
    if (a.startsWith('b:')) { barevna = a === 'b:1'; return kresli().catch(chyba); } if (!S || L.classList.contains('nacita')) return;
    try { const v = await VY.uloz(`${LOUTKY[id].jmeno}${barevna ? '' : ' k vybarvení'}.pdf`, await VY.pdf([S])); if (v === 'chyba') oznam('Soubor se nepodařilo uložit.'); else if (v === 'ok') oznam('Vystřihovánka je uložená v PDF.'); } catch (x) { chyba(x); }
  });
}

// ── Dílna ────────────────────────────────────────────────
function dilna() {
  const e = obr(`<canvas class="svet"></canvas>${lista('Dílna')}<div class="dlazdice">${[['ladicka', 'ladicka', 'Ladička', 'ukulele a kytara'], ['metronom', 'metronom', 'Metronom', 'tempo 40 až 208'], ['akordyK', 'akord', 'Akordy', 'hmaty na všechny nástroje'], ['volne', 'volne', 'Volné hraní', 'papírky pro každý tón']].map(([a, i, t, m]) => `<button data-a="${a}">${pik(i)}<b>${t}</b><small>${m}</small></button>`).join('')}</div>`, 'dilnaO');
  pozadi(e, 'houby'); vykoukniPoprve('dilna'); $('.zpet', e).onclick = () => domov(); klik(e, async a => { await spustZvuk(); if (a === 'ladicka') { if (st.stav().mikrofon && !mik.zapnuty) await zapniMikrofon(); app().replaceChildren(); for (let x = { nastroj: st.profil().nastroj }; x?.nastroj;) x = await AKTIVITY.ladeni(app(), { nazev: 'Ladička', volne: true }, x.nastroj); dilna(); } else ({ metronom, akordyK, volne })[a](); });
}
function metronom() {
  let bpm = 90, doby = 4, iv = null, dal = 0, k = 0; const fr = []; const e = obr(`<canvas class="svet"></canvas>${lista('Metronom')}<div class="karta metro"><div class="kyv"><i></i></div><div class="ridi"><output>90</output><small>úderů za minutu</small><input type="range" min="40" max="208" value="90" aria-label="Tempo"><div class="volby radek"><button class="tl" data-a="d">Doby v taktu: <b>4</b></button><button class="tl" data-a="t">Vyťukat tempo</button><button class="tl hlavni" data-a="s">${ikona('hraj')}Spustit</button></div><div class="svetla"></div></div></div>`, 'stred');
  pozadi(e, 'houby'); $('.zpet', e).onclick = () => dilna(); const sv = () => { $('.svetla', e).innerHTML = '<i></i>'.repeat(doby); }; sv(); const nast = v => { bpm = mezi(Math.round(v), 40, 208); $('output', e).textContent = bpm; $('input', e).value = bpm; }; $('input', e).oninput = x => nast(+x.target.value);
  const stop = () => { clearInterval(iv); iv = null; $('[data-a=s]', e).innerHTML = ikona('hraj') + 'Spustit'; }; uklid.push(stop); let kr = 1;
  klik(e, async a => { if (a === 'd') { doby = doby % 6 + 1; if (doby === 1) doby = 2; $('[data-a=d] b', e).textContent = doby; sv(); k = 0; } if (a === 't') { const t = performance.now(); fr.push(t); if (fr.length > 5) fr.shift(); if (fr.length > 1 && t - fr[fr.length - 2] > 2000) fr.splice(0, fr.length - 1); if (fr.length > 2) nast(60000 / ((fr[fr.length - 1] - fr[0]) / (fr.length - 1))); }
    if (a === 's') { if (iv) return stop(); await spustZvuk(); dal = cas() + 0.1; k = 0; $('[data-a=s]', e).innerHTML = ikona('pauza') + 'Zastavit'; iv = setInterval(() => { while (dal < cas() + 0.15) { tik(dal, k === 0); const q = k, z = dal; setTimeout(() => { $$('.svetla i', e).forEach((x, j) => x.classList.toggle('je', j === q)); const K = $('.kyv i', e); kr = -kr; K.style.transition = `transform ${60 / bpm}s cubic-bezier(.45,0,.55,1)`; K.style.transform = `rotate(${kr * 24}deg)`; }, Math.max(0, (z - cas()) * 1000)); k = (k + 1) % doby; dal += 60 / bpm; } }, 40); } });
}
function akordyK(n = st.profil().nastroj, a = 'C') {
  const S = akordyNastroje(n), e = obr(`<canvas class="svet"></canvas>${lista('Akordy', `<div class="prepinac">${NASTROJE.map(x => `<button data-a="n:${x}" class="${x === n ? 'je' : ''}">${ikona(x)}${JM[x]}</button>`).join('')}</div>`)}<div class="akordnik"><div class="mrizka">${Object.keys(S).map(x => `<button data-a="a:${x}" class="${x === a ? 'je' : ''}" style="--b:${barva(60 + akordTridy(x)[0])}">${nazevAkordu(x)}</button>`).join('')}</div><button class="karta nahled" data-a="hraj" aria-label="Poslechnout"></button></div>`, 'akordyO');
  pozadi(e, 'houby'); $('.zpet', e).onclick = () => dilna(); const uk = () => { const t = KLAVIR_AKORDY[a]; $('.nahled', e).innerHTML = `<h2 style="color:${barva(60 + akordTridy(a)[0])}">${nazevAkordu(a)}</h2>${jeStrunny(n) ? diagram(a, n) : `<svg viewBox="40 100 560 240">${klaviatura(57, 72, 60, 130, 520, 190, Object.fromEntries(t.tony.map((m, i) => [m, { t: t.prsty[i] }])))}</svg>`}<small>${ikona('ucho')} klepnutím zazní</small>`; }; uk();
  klik(e, async q => { const [z, x] = q.split(':'); if (z === 'n') return akordyK(x, a in akordyNastroje(x) ? a : 'C'); await spustZvuk(); if (z === 'a') { a = x; $$('.mrizka button', e).forEach(b => b.classList.toggle('je', b.dataset.a === q)); uk(); } akord(n, a); });
}
async function volne(n = st.profil().nastroj) {
  mik.dolni = DOLNI[n];
  if (st.stav().mikrofon && !mik.zapnuty) await zapniMikrofon(); const e = obr(`<canvas class="svet"></canvas>${lista('Volné hraní', `<div class="prepinac">${NASTROJE.map(x => `<button data-a="n:${x}" class="${x === n ? 'je' : ''}">${ikona(x)}${JM[x]}</button>`).join('')}</div>`)}<div class="nebe"></div><div class="nastrojPole"></div>`, 'volneO ' + n);
  pozadi(e, { uke: 'plaz', kytara: 'rybnik', klavir: 'louka' }[n]); $('.zpet', e).onclick = () => dilna(); klik(e, a => volne(a.slice(2))); const t = vytvorNastroj(n, $('.nastrojPole', e), jeStrunny(n) ? { prazcu: 7, prejezd: true } : { od: 55, po: 79 }), N = $('.nebe', e); let dotyk = -9;
  // Motýl vylétne přesně z klávesy nebo políčka, které zaznělo. Tón mimo zobrazený rozsah vyletí u kraje, na jehož straně leží.
  uklid.push(bus.na('ton', x => {
    if (x.zdroj === 'dotyk') dotyk = performance.now(); else if (performance.now() - dotyk < 2500) return; // hraje se na obrazovce, mikrofon slyší jen reproduktor
    t.stisk(x.m, true, x.struna); const r = N.getBoundingClientRect(), q = t.prvek(x.m, x.struna)?.getBoundingClientRect(), vlevo = x.m < (jeStrunny(n) ? DOLNI[n] : t.od), X = q ? q.left + q.width / 2 - r.left : r.width * (vlevo ? 0.04 : 0.96), Y = q ? r.bottom - q.top - q.height * (jeStrunny(n) ? 0.5 : 0.25) : 0;
    const b = h(`<div class="ptacek" style="--b:${barva(x.m)};left:${X}px;bottom:${Y}px;--o:${(Math.random() - 0.5) * 60}px"><svg viewBox="0 0 60 50"><path d="M30 26Q14 2 4 12Q10 24 24 28L30 46L36 28Q50 24 56 12Q46 2 30 26Z"/></svg><b></b></div>`); $('b', b).textContent = nazev2(x.m); N.append(b); setTimeout(() => b.remove(), 3200);
  }));
}
import { nazev as nazev2 } from './nauka.js';

// ── Pokrok ───────────────────────────────────────────────
const popisMista = (k, n) => { const [d, x] = k.split(':'); return d === 'a' ? `Výměna ${x.split('>').map(nazevAkordu).join(' – ')}` : `Tón ${nazev2(+x)}${n === 'klavir' && +x < 60 ? ' v levé ruce' : ''}`; };
/** Co už sedí a co se vyplatí procvičit, podle posledního hraní na všech nástrojích. */
function coJde(p) {
  const N = NASTROJE, sl = N.flatMap(n => slabiny(p, n).slice(0, 2).map(k => [n, k])).slice(0, 3), ji = [...N.flatMap(n => jistoty(p, n).slice(0, 2).map(k => [n, popisMista(k, n)])), ...Object.values(VSECHNY_TECHNIKY).filter(q => uroven(p, q.id) >= CIL).slice(-2).map(q => [q.nastroj, q.nazev])].slice(0, 3); if (!sl.length && !ji.length) return '';
  return `<section class="karta coJde"><div><h2>Jde to</h2>${ji.length ? `<ul>${ji.map(([n, t]) => `<li>${ikona(n)}<span>${t}</span>${ikona('fajfka')}</li>`).join('')}</ul>` : '<p>Ukáže se po pár písničkách.</p>'}</div><div><h2>Procvičit</h2>${sl.length ? `<ul>${sl.map(([n, k]) => `<li>${ikona(n)}<span>${popisMista(k, n)}</span><button class="tl" data-a="cvic:${n}:${k}">Zkusit</button></li>`).join('')}</ul>` : '<p>Nic teď výrazně nedrhne.</p>'}</div></section>`;
}
const nazevRekordu = x => { const q = VSECHNY_LEKCE[x]; if (q) return q.nazev; const i = x.lastIndexOf('-'), t = VSECHNY_TECHNIKY[x.slice(0, i)]; return t ? `${t.nazev}: ${t.cv.find(c => c.id === x.slice(i + 1))?.nazev || ''}` : x; };
export function pokrok() {
  const p = st.profil(), dny = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return { d, m: Math.round((p.dny[den(d)]?.s || 0) / 60) }; }), max = Math.max(10, ...dny.map(d => d.m)), rek = Object.entries(p.rekordy);
  const e = obr(`<canvas class="svet"></canvas>${lista('Pokrok', `<span class="stitek">${esc(p.jmeno)}</span>`)}<div class="pokrokM">${coJde(p)}<section class="karta"><h2>Minuty hraní</h2><div class="graf">${dny.map(q => `<div title="${q.d.getDate()}. ${q.d.getMonth() + 1}.: ${q.m} min"><i style="height:${q.m / max * 100}%">${q.m ? `<b>${q.m}</b>` : ''}</i><small>${q.d.getDate()}.</small></div>`).join('')}</div></section>
    <section class="karta cislaP"><div><b>${st.hvezdCelkem(p)}</b><small>hvězd</small></div><div><b>${Object.keys(p.hvezdy).length}</b><small>z 84 lekcí</small></div><div><b>${Object.keys(p.pisne).length}</b><small>zahraných písní</small></div><div><b>${Object.keys(VSECHNY_TECHNIKY).filter(x => uroven(p, x) >= CIL).length}</b><small>zvládnutých technik</small></div><div><b>${p.treninku || 0}</b><small>tréninků</small></div><div><b>${Math.round(st.minut(p))}</b><small>minut celkem</small></div></section>
    ${rek.length ? `<section class="karta"><h2>Osobní rekordy</h2><ul class="rekordy">${rek.map(([k, v]) => { const [t, x] = k.split(':'); return `<li><span>${t === 'vymeny' ? 'Výměny ' + x.split(',').map(nazevAkordu).join(' – ') : nazevRekordu(x)}</span><b>${v}${t === 'vymeny' ? ' za minutu' : ' nalezených'}</b></li>`; }).join('')}</ul></section>` : ''}
    ${st.odmeny() ? `<section class="karta siroka"><h2>Odměny za trénink</h2><div class="zasoba">${[['bonbon', 4, 'bonbon', 'bonbony', 'bonbonů'], ['pivo', 3, 'pivo', 'piva', 'piv']].filter(([c]) => st.odmeny(c)).map(([c, d, ...s]) => { const n = st.odmeny(c), u = Math.min(n, 14); return `<div>${Array.from({ length: u }, (_, i) => `<img src="grafika/veci/${c}${(n - u + i) % d + 1}.webp" alt="">`).join('')}<b>${sklon(n, ...s)}</b></div>`; }).join('')}</div></section>` : ''}
    <section class="karta siroka"><h2>Odznaky</h2><div class="odznaky">${st.ODZNAKY.map(o => `<div class="${p.odznaky.includes(o.id) ? 'ma' : ''}">${ikona('hvezda')}<b>${o.nazev}</b><small>${o.popis}</small></div>`).join('')}</div></section></div>`, 'pokrokO');
  pozadi(e, 'jeviste'); vykoukniPoprve('pokrok'); $('.zpet', e).onclick = () => domov(); klik(e, a => { const [q, n, ...k] = a.split(':'); if (q === 'cvic') { p.nastroj = n; st.uloz(); procvic(n, k.join(':')); } });
}

// ── Nastavení ────────────────────────────────────────────
export function nastaveni() {
  const S = st.stav(), p = st.profil(), volby = odezva(p), pre = (id, t, m, on) => `<label class="prep"><span><b>${t}</b><small>${m}</small></span><input type="checkbox" data-n="${id}" ${on ? 'checked' : ''}></label>`, v = window.Android?.verze?.() || 'webová';
  const e = obr(`<canvas class="svet"></canvas>${lista('Nastavení')}<div class="nastav"><section class="karta"><h2>Zvuk</h2><label class="prep"><span><b>Hlasitost</b></span><input type="range" min="0" max="100" value="${S.hlasitost * 100}" data-n="hlasitost"></label>${pre('hlas', 'Mluvené pokyny', 'Pokyny se čtou nahlas.', S.hlas)}${pre('pruvodce', 'Průvodkyně straka', 'Vítá, radí a komentuje hraní. Vypnuto: zůstanou jen pokyny.', S.pruvodce !== false)}${pre('mikrofon', 'Mikrofon', (S.mikrofon && duvodMikrofonu()) || 'Hra poslouchá skutečný nástroj. Zvuk se neukládá ani neposílá.', S.mikrofon)}${pre('sluchatka', 'Sluchátka', 'Kapela hraje i při hraní s mikrofonem. Bez sluchátek by rušila poslech.', S.sluchatka)}</section>
    <section class="karta"><h2>Hráč ${esc(p.jmeno)}</h2>${pre('dospely', 'Dospělý režim', 'Podrobnější výklad, noty nad hrou, lekce v libovolném pořadí, za trénink pivo místo bonbonu.', p.rezim === 'dospely')}${pre('pedal', 'Pedál u piana', 'Zapnuto: přibude lekce a otázky o pedálu.', p.pedal)}${pre('volno', 'Volný postup', 'Otevřené jsou všechny kapitoly. Vypnuto: další se otevře po zvládnutí předchozí.', S.volno)}${pre('nazvy', 'České názvy tónů', 'H a B. Vypnuto: mezinárodní B a B♭.', S.nazvy === 'cz')}<div class="volby radek"><button class="tl" data-a="uprav">Upravit hráče</button><button class="tl" data-a="hraci">Změnit hráče</button><button class="tl" data-a="smaz">Smazat hráče</button></div></section>
    <section class="karta siroka"><h2>Při hraní</h2><div class="volbyOdezvy">${ODEZVA.map(([id, t, m]) => pre('odezva-' + id, t, m, volby[id])).join('')}</div></section>
    <section class="karta siroka"><h2>Verze ${esc(String(v))}</h2><p class="stavA">${popisAktualizace()}</p>${window.Android ? `<div class="volby radek"><button class="tl" data-a="over">Zkontrolovat aktualizace</button>${aktualizace.stav === 'pripravena' ? '<button class="tl hlavni" data-a="instaluj">Nainstalovat</button>' : ''}</div>` : ''}<details><summary>Zdroje a licence</summary><p>Vzorky piana: Salamander Grand Piano, Alexander Holm, CC BY 3.0. Hlas straky: Gemini TTS, Google. Písma: Bagel Fat One, Andika a Noto Music, SIL OFL 1.1. Přepisy lidových písní: Rusalka a MelodicaTrainer, CC0. Ilustrace a ostatní nástroje vznikly pro tuto aplikaci.</p></details></section></div>`, 'nastavO');
  pozadi(e, 'jeviste'); $('.zpet', e).onclick = () => domov();
  e.addEventListener('change', async x => { const i = x.target, k = i.dataset.n; if (!k) return; if (k.startsWith('odezva-')) { (p.odezva ||= {})[k.slice(7)] = i.checked; st.uloz(); return; } await spustZvuk(); if (k === 'hlasitost') { S.hlasitost = i.value / 100; nastavHlasitost(S.hlasitost); ton(p.nastroj, 60, cas(), 0.6); } else if (k === 'dospely') p.rezim = i.checked ? 'dospely' : 'dite'; else if (k === 'pedal') p.pedal = i.checked; else if (k === 'nazvy') { S.nazvy = i.checked ? 'cz' : 'en'; nastaveniNazvu.ceske = i.checked; } else if (k === 'mikrofon') { if (i.checked) { i.checked = S.mikrofon = await zapniMikrofon(); if (!i.checked) i.closest('.prep').querySelector('small').textContent = duvodMikrofonu(); } else { vypniMikrofon(); S.mikrofon = false; } } else S[k] = i.checked; st.uloz(); });
  klik(e, (a, b) => { if (a === 'nech') { const s = $('[data-a=smaz]', e); s.dataset.jiste = ''; s.textContent = 'Smazat hráče'; b.remove(); } if (a === 'hraci') hraci(); if (a === 'uprav') formularHrace(p, nastaveni); if (a === 'over') { window.Android?.zkontroluj?.(); $('.stavA', e).textContent = 'Hledá se nová verze…'; } if (a === 'instaluj') window.Android?.instaluj?.(); if (a === 'smaz') { if (b.dataset.jiste) { st.smazProfil(p.id); st.profil() ? domov() : novyHrac(true); } else { b.dataset.jiste = 1; b.textContent = 'Opravdu smazat i s postupem?'; b.after(h(`<button class="tl" data-a="nech">${ikona('zpet')}Zpět</button>`)); } } });
}
export const popisAktualizace = () => ({ neni: 'Aplikace je aktuální. Nové verze se stahují samy.', hleda: 'Hledá se nová verze…', stahuje: `Stahuje se verze ${aktualizace.verze}…`, pripravena: `Verze ${aktualizace.verze} je stažená a připravená.`, nejde: `Verzi ${aktualizace.verze} se nepodařilo nainstalovat. Pomůže stáhnout ji ručně ze stránky vydání.`, chyba: 'Novou verzi se nepodařilo zjistit. Další pokus proběhne při příštím spuštění.' })[aktualizace.stav] || '';
