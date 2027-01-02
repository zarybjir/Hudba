// Činnosti v lekcích. Každá vrací počet hvězd (1–3) nebo null, když hráč odejde.
import { h, $, $$, bus, cekej, nahodne, zamichej, mezi, sklon, vazba } from './util.js';
import { midi, nazev, nazevAkordu, barva, STRUNNE, jeStrunny, tonyStrun, strunyVzoru, prazcu, akordTridy, trida, stupen, kmitocet, KLAVIR_AKORDY, cerna, zKmitoctu } from './nauka.js';
import { kresba, diagram, rukaSvg } from './kresby.js';
import { osnova } from './noty.js';
import { loutka } from './loutky.js';
import { vytvorNastroj, plochaBrnkani, stitekCo, Strunny } from './nastroj.js';
import { ton, akord, ton as zahrajTon, akord as zahrajAkord, cas, zvuk, poDotyku, tik, cink, bici, papir, ticho } from './zvuk.js';
import { mik, zapniMikrofon } from './mikrofon.js';
import { rekni, mlc } from './hlas.js';
import { mluvi, obmena, poprve } from './pruvodce.js';
import { RECI } from './reci.js';
import { ikona, IKONA_TYPU } from './ikony.js';
import { POKYNY, POKYNY_UKE, radaStruna } from './obsah.js';
import { dite, rekord, stav, uloz, zapisSlabiny } from './stav.js';
import { zasoba } from './teorie.js';

/** Společný rám činnosti: lišta, průběh, plocha a nástroj. */
/** Co se v cvičení hraje: [jedna | vse | nic, text]. Ukazuje se v záhlaví po celou dobu. */
function coHrat(typ, l, n) {
  const uke = jeStrunny(n), vse = n === 'kytara' ? 'Celý akord najednou' : 'Všechny struny najednou', jedna = uke ? 'Jen jedna struna' : 'Jen jedna klávesa';
  if (typ === 'ozvena' || typ === 'brnkani' || typ === 'artikulace') return ['jedna', uke ? 'Po jedné struně' : 'Po jedné klávese'];
  if (typ === 'rytmus') return uke ? ['vse', n === 'kytara' && !l.akordy ? 'Všechny struny najednou' : vse] : l.akordy ? ['vse', 'Celý akord najednou'] : ['jedna', 'Jedna klávesa, třeba C'];
  if (typ === 'akord') return ['vse', uke ? vse : 'Celý akord najednou'];
  if (typ === 'noty' || typ === 'najdi') return ['jedna', jedna];
  if (typ === 'dynamika') return ['jedna', uke ? 'Stále stejná struna' : 'Stále stejná klávesa'];
  return typ === 'sluch' ? ['nic', 'Jen poslouchat'] : null;
}
class Ram {
  constructor(kam, nadpis, kroku) {
    this.zije = true; this.uklid = []; this.kroku = kroku;
    this.el = h(`<section class="obr akt k-${Ram.typ || 'karty'}"><header class="lista"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button><h1>${nadpis}</h1>${Ram.co ? stitekCo(...Ram.co, Ram.nastroj) : ''}<div class="prubeh">${Array.from({ length: kroku }, () => '<i></i>').join('')}</div><span class="mikst"></span></header>
      <main class="plocha"><div class="znak">${ikona(IKONA_TYPU[Ram.typ] || 'nota')}</div></main><div class="nastrojPole"></div><div class="rada"><div class="mluvi">${loutka('straka')}</div><p></p></div></section>`);
    kam.append(this.el); this.plocha = $('.plocha', this.el); this.pole = $('.nastrojPole', this.el); this.slib = new Promise(r => { this.vyres = r; });
    $('.zpet', this.el).onclick = () => this.konec(null);
    // Dotyk během úvodní věty ji ukončí a cvičení hned začne, hra nesmí vypadat zaseknutá.
    this.el.addEventListener('pointerdown', () => { if (this.uvodni) mlc(); }, true);
    // Správný dotyk těsně předtím, než hra začne poslouchat (v ukázce, mezi tóny), se neztratí.
    this.na('ton', e => { if (e.zdroj === 'dotyk') this.drive = this.ceka ? null : { m: e.m, t: performance.now() }; });
    const m = $('.mikst', this.el), iv = setInterval(() => { m.classList.toggle('je', mik.zapnuty); m.style.setProperty('--h', mezi(mik.hladina * 9, 0, 1)); }, 80); this.uklid.push(() => clearInterval(iv));
  }
  krok(i, ok) { const b = $$('.prubeh i', this.el)[i]; if (b) b.className = ok ? 'ma' : 'nema'; $$('.prubeh i', this.el).forEach((x, j) => x.classList.toggle('ted', j === i + 1)); }
  rada(t, mluv = true, nahrada = '') { if (!this.zije) return; $('.rada p', this.el).textContent = t; if (mluv) return rekni(t, false, nahrada); }
  /** Pokyn podle jména, pro strunné nástroje v přesnějším znění. */
  pokyn(k) { const t = (Ram.uke && POKYNY_UKE[k]) || POKYNY[k]; return this.uvod(t, true, POKYNY[k]); }
  /** Věta, na kterou cvičení čeká. */
  async uvod(...a) { this.uvodni = true; await this.rada(...a); this.uvodni = false; }
  /** V polovině činnosti dětem krátce řekne, jak to jde, a vrátí zpět pokyn. */
  async pulka(i, n, chyb, pokyn) { if (i !== Math.floor(n / 2) || n < 4 || !this.zije || !dite() || !mluvi()) return; this.tancuj(); await this.rada(obmena(chyb > i * 0.5 ? RECI.klid : RECI.pulka)); if (!this.zije) return; this.tancuj(false); if (pokyn) this.rada(pokyn, false); }
  na(jm, fn) { const o = bus.na(jm, fn); this.uklid.push(o); return o; }
  konec(v) { if (!this.zije) return; this.zije = false; this.uklid.forEach(f => f()); mik.cekane = null; ticho(); mlc(); this.el.remove(); this.vyres(v); }
  tancuj(ano = true) { $('.mluvi .loutka', this.el).classList.toggle('hraje', ano); }
  /** Čeká na správný tón. Vrací počet omylů, null po odchodu. */
  naTon(ocek, { nastroj, naOmyl, oktavy = dite() } = {}) {
    return new Promise(r => {
      const d = this.drive; this.drive = null; if (d?.m === ocek && performance.now() - d.t < 700) { nastroj?.stisk(ocek, true); return r(0); }
      let om = 0; this.ceka = true; mik.cekane = { tony: [ocek] }; const u = () => { mik.cekane = null; this.ceka = false; o(); this.uklid = this.uklid.filter(f => f !== z); }, z = () => r(null);
      const o = bus.na('ton', e => { if (!this.zije) return; const ok = e.m === ocek || (e.zdroj === 'mik' && oktavy && trida(e.m) === trida(ocek)); if (ok) { nastroj?.stisk(ocek, true); u(); r(om); } else { om++; nastroj?.stisk(e.m, false); naOmyl?.(e.m, om); } });
      this.uklid.push(o, z);
    });
  }
  naAkord(a, ostatni) {
    return new Promise(r => { mik.cekane = { akord: a, ostatni, strun: Ram.uke ? Ram.nastroj : null }; const z = () => r(null), o = bus.na('akord', e => { if (e.a !== a || (e.uder && Math.abs(e.uder - (this.uder || -9)) < 0.05)) return; this.uder = e.uder; o(); this.uklid = this.uklid.filter(f => f !== z); r(e); }); this.uklid.push(o, z); });
  }
  /** Hořící svíčka jako časomíra. */
  svicka(s) { const e = h('<div class="svicka"><b></b><i></i></div>'); this.plocha.append(e); const t0 = performance.now(); return new Promise(r => { const f = () => { if (!this.zije) return r(); const z = 1 - (performance.now() - t0) / 1000 / s; e.style.setProperty('--z', Math.max(0, z)); if (z <= 0) { e.classList.add('zhasla'); r(); } else requestAnimationFrame(f); }; f(); }); }
}
const hvezdy = (chyb, n) => chyb <= n * 0.12 ? 3 : chyb <= n * 0.5 ? 2 : 1;
const konecKola = async (r, v) => { cink(v + 1); r.tancuj(); await cekej(900); r.konec(v); };

/** Karty s vysvětlením, některé čekají na zahrání. */
export async function karty(kam, l, nastroj) {
  const ks = l.karty; if (!ks?.length) return 1; Ram.typ = null; const r = new Ram(kam, l.nazev, ks.length); r.el.classList.add('skartami');
  const pr = h(`<button class="tl predch" data-a="predch">${ikona('zpet')}Předchozí</button>`); $('.prubeh', r.el).before(pr);
  (async () => {
    for (let i = 0; i < ks.length && r.zije; i++) {
      const k = ks[i], z0 = r.uklid.length; pr.hidden = !i; $$('.prubeh i', r.el).forEach(x => x.classList.remove('ma')); for (let j = 0; j < i; j++) r.krok(j, true); r.krok(i - 1, true); papir(); r.pole.innerHTML = ''; r.el.classList.toggle('sakci', !!k.akce);
      r.plocha.innerHTML = `<article class="karta vyklad"><div class="obrazek">${kresba(k.k)}</div><div class="text"><p class="hlavni">${vazba(k.t)}</p>${k.d && !dite() ? `<p class="detail">${vazba(k.d)}</p>` : ''}
        <div class="spodek"><button class="rekne" data-a="hlas" aria-label="Přečíst">${loutka('straka')}${ikona('hlas')}</button>${k.akce ? '<span class="ukol"></span>' : ''}<button class="tl hlavni" data-a="dal">${k.akce ? 'Přeskočit' : i === ks.length - 1 && l.typ === 'karty' ? 'Hotovo' : 'Dál'}${ikona('dal')}</button></div></div></article>`;
      if (k.akce) $('[data-a=dal]', r.plocha).classList.remove('hlavni');
      r.rada(k.t); $('.rada', r.el).hidden = true;
      const klik = new Promise(v => { r.plocha.onclick = e => { const b = e.target.closest('[data-a]')?.dataset.a; if (b === 'hlas') rekni(k.t, true); else if (b === 'dal') v(); }; pr.onclick = () => { papir(); i -= 2; v(); }; r.uklid.push(v); });
      let ukol = null;
      if (k.akce?.brnk) { const u = $('.ukol', r.plocha); let n = 0; const p = () => { u.innerHTML = Array.from({ length: k.akce.brnk }, (_, j) => `<i class="${j < n ? 'ma' : ''}"></i>`).join(''); }; p(); const ob = $('.obrazek', r.plocha); plochaBrnkani(ob, na => { akord(nastroj, nastroj === 'uke' ? 'C' : 'Em', cas(), 1.2, { nahoru: na, hrac: true }); poDotyku(); bus.vysli('uder', { t: cas(), sila: 0.6, zdroj: 'dotyk' }); }); ob.classList.add('hratelny');
        ukol = new Promise(v => { const u1 = f => { const a = r.na('uder', e => e.zdroj === 'dotyk' && f()), b = r.na('brnk', f); return () => { a(); b(); }; }, o = u1(() => { n++; p(); ob.classList.remove('brnk'); void ob.offsetWidth; ob.classList.add('brnk'); if (n >= k.akce.brnk) { o(); v(); } }); }); }
      if (k.akce?.tony) { const ts = k.akce.tony.map(midi), n = vytvorNastroj(nastroj, r.pole, jeStrunny(nastroj) ? { prazcu: 5 } : { od: 60, po: 72 }), u = $('.ukol', r.plocha); let j = 0; const p = () => { u.innerHTML = ts.map((m, q) => `<b style="--b:${barva(m)}" class="${q < j ? 'ma' : ''}">${nazev(m)}</b>`).join(''); n.ukaz(j < ts.length ? [{ m: ts[j] }] : []); }; p(); ukol = (async () => { for (; j < ts.length; j++, p()) if (await r.naTon(ts[j], { nastroj: n }) === null) return; p(); })(); }
      await Promise.race([klik, ...(ukol ? [ukol.then(() => cekej(700))] : [])]); if (!r.zije) return; mlc();
      r.uklid.splice(z0).forEach(f => f()); mik.cekane = null; // nedohraný úkol z karty už neposlouchá
    }
    r.konec(1);
  })();
  return r.slib;
}

/** Ozvěna: aplikace zahraje krátký úsek, hráč ho zopakuje. */
export function ozvena(kam, l, nastroj) {
  const kola = (dite() ? l.tony.slice(0, 7) : l.tony).map(t => t.map(midi)), r = new Ram(kam, l.nazev, kola.length), vse = kola.flat();
  const n = vytvorNastroj(nastroj, r.pole, jeStrunny(nastroj) ? { prazcu: prazcu(nastroj, vse, l.volnaG), volnaG: l.volnaG } : { od: Math.min(...vse), po: Math.max(...vse) });
  // Prsty v pětiprstové poloze: pravá od C, levá zrcadlově.
  const prst = m => l.poloha && nastroj === 'klavir' ? (m < 60 ? 5 - (stupen(m) - stupen(48)) : stupen(m) - stupen(60) + 1) : undefined, sv = m => [{ m, prst: prst(m) }];
  (async () => {
    let chyb = 0, vsech = 0; await r.pokyn('ozvena'); r.krok(-1);
    for (let i = 0; i < kola.length && r.zije; i++) {
      await r.pulka(i, kola.length, chyb); if (!r.zije) return; const k = kola[i]; r.plocha.innerHTML = `<div class="ozvena"><button class="kulate velke" data-a="znovu" aria-label="Zahrát znovu">${ikona('ucho')}</button><div class="kameny">${k.map(m => `<div class="kamen" style="--b:${barva(m)}"><b>${nazev(m)}</b></div>`).join('')}</div></div>`;
      const km = $$('.kamen', r.plocha); let hr = false;
      const zahraj = async () => { if (hr) return; hr = true; r.rada('Poslouchat…', false); r.drive = null; for (let j = 0; j < k.length && r.zije && !r.drive; j++) { ton(nastroj, k[j], cas(), 0.75); km[j].classList.add('zni'); n.ukaz(sv(k[j])); for (let q = 0; q < 10 && !r.drive; q++) await cekej(62); km[j].classList.remove('zni'); } hr = false; if (r.zije) { r.rada('Teď zopakovat.', false); n.ukaz(sv(k[poz])); km[poz]?.classList.add('ceka'); } };
      let poz = 0; await zahraj(); $('[data-a=znovu]', r.plocha).onclick = zahraj;
      for (; poz < k.length; poz++) { km[poz].classList.add('ceka'); n.ukaz(sv(k[poz])); vsech++; const o = await r.naTon(k[poz], { nastroj: n, naOmyl: m => r.rada(`Zaznělo ${nazev(m)}, hledá se ${nazev(k[poz])}.`, false) }); if (o === null) return; if (o) chyb++; zapisSlabiny(nastroj, { ['t:' + k[poz]]: o ? 1 : 0 }); km[poz].classList.remove('ceka'); km[poz].classList.add('ma'); await cekej(140); }
      n.ukaz([]); r.krok(i, true); r.tancuj(); await cekej(650); r.tancuj(false);
    }
    if (r.zije) konecKola(r, hvezdy(chyb, vsech));
  })();
  return r.slib;
}

/** Nota podle délky: půlová, čtvrťová, osminová. */
const notka = d => `<svg viewBox="0 0 40 60" class="notka" aria-hidden="true"><ellipse cx="15" cy="48" rx="9" ry="6.500" transform="rotate(-20 15 48)" fill="${d >= 2 ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="3.500"/><path d="M23.500 45V8${d <= 0.5 ? 'q2 11 11 16q3 5-1 12' : ''}" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/>${d === 1.5 || d === 3 ? '<circle cx="33" cy="47" r="3" fill="currentColor"/>' : ''}</svg>`;

/** Kartička s hmatem, na klavír s tóny a prsty. */
const kartaAkordu = (a, nastroj, velka = '') => `<div class="akordkarta ${velka}" style="--b:${barva(60 + akordTridy(a)[0])}"><b>${nazevAkordu(a)}</b>${jeStrunny(nastroj) ? diagram(a, nastroj) : `<div class="tonyA">${KLAVIR_AKORDY[a].tony.map(m => `<i style="--b:${barva(m)}">${nazev(m)}</i>`).join('')}</div>`}</div>`;
/** Rytmus: poslech vzoru a zopakování brnknutím, klávesou nebo tlesknutím. */
export function rytmus(kam, l, nastroj) {
  const vz = l.vzory.map(v => { let t = 0; const o = []; v.split(' ').forEach(x => { const p = x.startsWith('R:'), d = Number(p ? x.slice(2) : x); o.push({ t, d, p }); t += d; }); return { u: o, delka: l.trenink ? Math.ceil(t) : Math.max(4, t) }; });
  const r = new Ram(kam, l.nazev, vz.length), doba = 60 / (l.bpm * (dite() ? 0.85 : 1));
  const uke = jeStrunny(nastroj), S = STRUNNE[nastroj], levaR = a => a ? `Levá ruka drží akord ${nazevAkordu(a)}.` : 'Levá ruka nedrží nic, struny jsou prázdné.';
  r.pole.innerHTML = `<button class="bubnuj ${uke ? 'pres' : ''}">${uke ? `<span class="ctyriS n${S.struny.length}">${S.jmena.map(s => `<i><b>${s}</b></i>`).join('')}<u class="${l.smery ? 'obe' : ''}"></u></span>` : ikona('buben')}<span class="popisB"><b>${uke ? l.smery ? 'Přes všechny struny, směr podle šipek' : 'Palcem dolů přes všechny struny' : l.akordy ? 'Celý akord najednou' : 'Jedna klávesa, třeba C'}</b>${uke ? `<small class="levaR">${levaR(l.akordy?.[0])}</small>` : ''}<small>Bez nástroje stačí tlesknout nebo klepnout sem.</small></span></button>`;
  $('.bubnuj', r.el).addEventListener('pointerdown', e => { e.preventDefault(); bici('zelva', cas(), 0.7); zvuk.hrajeDo = Math.max(zvuk.hrajeDo, cas() + 0.12); bus.vysli('uder', { t: cas(), sila: 0.6, zdroj: 'dotyk' }); });
  (async () => {
    const kp = l.akordy ? 'rytmusAkord' : 'rytmus', pokyn = (uke && POKYNY_UKE[kp]) || POKYNY[kp]; let soucet = 0; await r.pokyn(kp);
    for (let i = 0; i < vz.length && r.zije; i++) {
      await r.pulka(i, vz.length, i - soucet, pokyn); if (!r.zije) return;
      const v = vz[i], ak = l.akordy?.[i]; if (uke) $('.levaR', r.pole).textContent = levaR(ak); r.plocha.innerHTML = `<div class="rytmus ${ak ? 'sakordem' : ''}">${ak ? kartaAkordu(ak, nastroj) : ''}<div class="pas" style="--d:${v.delka + 1}"><div class="predtakt"></div>${v.u.map(u => `<div class="uder ${u.p ? 'pomlka' : ''}" style="left:${(u.t + 1) / (v.delka + 1) * 100}%;width:${u.d / (v.delka + 1) * 100}%"><span>${u.p ? '' : l.smery ? ikona(u.t % 1 ? 'nahoru' : 'dolu') : notka(u.d)}</span></div>`).join('')}<div class="jezdec"></div></div><div class="pocitadlo"><i></i>${Array.from({ length: v.delka }, (_, k) => `<i>${k + 1}</i>`).join('')}</div><h2 class="faze"></h2></div>`;
      const F = $('.faze', r.plocha), J = $('.jezdec', r.plocha), U = $$('.uder', r.plocha), P = $$('.pocitadlo i', r.plocha).slice(1);
      const jezdi = (z, n = 1) => new Promise(res => { const f = () => { if (!r.zije) return res(); const p = (cas() - z) / doba; J.style.left = `${mezi((p + 1) / (v.delka + 1), 0, 1.01) * 100}%`; P.forEach((x, k) => x.classList.toggle('ted', Math.floor(p) === k)); if (p < v.delka * n) requestAnimationFrame(f); else res(); }; f(); });
      let ok = false;
      for (let pokus = 0; pokus < 3 && !ok && r.zije; pokus++) {
        U.forEach(x => x.classList.remove('ma', 'nema')); F.textContent = 'Poslouchat'; let z = cas() + 0.25 + doba;
        for (let k = -1; k < v.delka; k++) tik(z + k * doba, k === 0); v.u.forEach(u => { if (!u.p) uke && !ak ? S.struny.forEach((m, q) => ton(nastroj, m, z + u.t * doba + (l.smery && u.t % 1 ? S.struny.length - 1 - q : q) * 0.014, u.d * doba * 0.9, 0.55)) : ak ? akord(nastroj, ak, z + u.t * doba, u.d * doba * 0.9, { nahoru: l.smery && u.t % 1 > 0 }) : ton('klavir', 60, z + u.t * doba, u.d * doba * 0.9); }); await jezdi(z); if (!r.zije) return;
        // V tempu naváže jedna prázdná doba na přípravu. Poslouchá se už před první notou, úder zahraný o chlup dřív platí.
        F.textContent = 'Připravit'; tik(z + v.delka * doba, false); const zh = z + (v.delka + 1) * doba, hity = [], o = r.na('uder', e => { const p = (e.t - zh - (e.zdroj === 'mik' ? stav().posun * 0.5 : 0)) / doba, okno = (dite() ? 0.3 : 0.22) / doba; if (p < -okno) return; hity.push(p); let nej = -1; v.u.forEach((u, k) => { if (!u.p && !U[k].classList.contains('ma') && Math.abs(u.t - p) < okno && (nej < 0 || Math.abs(u.t - p) < Math.abs(v.u[nej].t - p))) nej = k; }); if (nej >= 0) U[nej].classList.add('ma'); });
        await jezdi(zh, 0); if (!r.zije) return; ticho(); F.textContent = 'Teď hrát'; z = zh; await jezdi(z); await cekej(160); o(); const cil = v.u.filter(u => !u.p).length, tref = U.filter(x => x.classList.contains('ma')).length, navic = Math.max(0, hity.filter(p => p > -0.3 && p < v.delka).length - cil);
        U.forEach((x, k) => { if (!v.u[k].p && !x.classList.contains('ma')) x.classList.add('nema'); }); const s = (tref - navic * 0.5) / cil; ok = s >= (dite() ? 0.6 : 0.74); soucet += ok ? (pokus === 0 ? 1 : pokus === 1 ? 0.6 : 0.3) : 0; F.textContent = ok ? 'Sedí to' : `${tref} z ${cil}${pokus < 2 ? ', ještě jednou' : i < vz.length - 1 ? ', teď další rytmus' : ''}`; if (ok) r.tancuj(); await cekej(ok ? 800 : 1300); r.tancuj(false);
      }
      r.krok(i, ok);
    }
    if (r.zije) konecKola(r, soucet >= vz.length * 0.85 ? 3 : soucet >= vz.length * 0.5 ? 2 : 1);
  })();
  return r.slib;
}

/** Sluchové hry s výběrem odpovědi. */
export function sluch(kam, l, nastroj) {
  const N = l.kol || (dite() ? 6 : 8), r = new Ram(kam, l.nazev, N), ton = (...a) => r.zije && zahrajTon(...a), akord = (...a) => r.zije && zahrajAkord(...a);
  (async () => {
    let chyb = 0; const pok = { vyska: POKYNY.vyska, durmoll: POKYNY.durmoll, akord: POKYNY.akordSluch, ton: POKYNY.ton, smer: POKYNY.smer, stejne: POKYNY.stejne, pocet: POKYNY.pocet }[l.druh]; await r.uvod(pok);
    for (let i = 0; i < N && r.zije; i++) {
      await r.pulka(i, N, chyb, pok); if (!r.zije) return;
      let volby, spravne, hraj;
      if (l.druh === 'vyska') { const a = 60 + (Math.random() * 10 | 0), roz = Math.max(1, Math.round((dite() ? 9 : 7) - (l.tezke || 0) * 2 - i * 0.9)), b = a + (Math.random() < 0.5 ? roz : -roz); spravne = a > b ? 'prvni' : 'druhy'; volby = [['prvni', 'První', '#E5432D'], ['druhy', 'Druhý', '#3E79DB']]; hraj = async () => { ton(nastroj, a, cas(), 0.8); $$('.volba', r.plocha)[0]?.classList.add('zni'); await cekej(850); $$('.volba', r.plocha)[0]?.classList.remove('zni'); ton(nastroj, b, cas(), 0.9); $$('.volba', r.plocha)[1]?.classList.add('zni'); await cekej(850); $$('.volba', r.plocha)[1]?.classList.remove('zni'); }; }
      else if (l.druh === 'smer') { const na = Math.random() < 0.5, k = 3 - Math.min(2, l.tezke || 0) + (Math.random() * 2 | 0), a = 62 + (Math.random() * 6 | 0), t = [0, 1, 2].map(j => a + (na ? j : 2 - j) * k); spravne = na ? 'nahoru' : 'dolu'; volby = [['nahoru', 'Nahoru', '#58B043', '', 'nahoru'], ['dolu', 'Dolů', '#3E79DB', '', 'dolu']]; hraj = async () => { for (const m of t) { ton(nastroj, m, cas(), 0.6); await cekej(480); } await cekej(250); }; }
      else if (l.druh === 'stejne') { const a = 60 + (Math.random() * 10 | 0), st = Math.random() < 0.5, b = st ? a : a + (Math.random() < 0.5 ? 1 : -1) * (Math.max(1, 4 - (l.tezke || 0) - (i >> 1))); spravne = st ? 'ano' : 'ne'; volby = [['ano', 'Stejné', '#14A3A6'], ['ne', 'Jiné', '#E5432D']]; hraj = async () => { ton(nastroj, a, cas(), 0.7); await cekej(800); ton(nastroj, b, cas(), 0.8); await cekej(850); }; }
      else if (l.druh === 'pocet') { const n = 2 + (Math.random() * (3 + Math.min(1, l.tezke || 0)) | 0), od = 60 + (Math.random() * 5 | 0), ts = Array.from({ length: n }, () => od + nahodne([0, 2, 4, 5, 7])), mez = 380 - (l.tezke || 0) * 50; spravne = String(n); volby = Array.from({ length: 3 + Math.min(1, l.tezke || 0) }, (_, j) => [String(j + 2), String(j + 2), ['#F28A1E', '#58B043', '#3E79DB', '#9A5AD0'][j]]); hraj = async () => { for (const m of ts) { ton(nastroj, m, cas(), 0.4); await cekej(mez * (Math.random() < 0.3 ? 1.5 : 1)); } await cekej(350); }; }
      else if (l.druh === 'durmoll') { const a = nahodne(['C', 'F', 'G', 'Am', 'Dm', 'Em']); spravne = a.endsWith('m') ? 'moll' : 'dur'; volby = [['dur', 'Vesele', '#F4B529', 'dur'], ['moll', 'Smutně', '#6F96E4', 'moll']]; hraj = async () => { akord(nastroj, a, cas(), 1.8); await cekej(1300); }; }
      else if (l.druh === 'akord') { const vyb = i < N / 2 ? zamichej(l.akordy).slice(0, 2) : l.akordy, a = nahodne(vyb); spravne = a; volby = vyb.map(x => [x, nazevAkordu(x), barva(60 + akordTridy(x)[0])]); hraj = async () => { akord(nastroj, a, cas(), 1.8); await cekej(1300); }; }
      else { const ts = l.tony.map(midi), vyb = i < 3 ? [ts[0], ts[2], ts[4]] : ts, m = nahodne(vyb); spravne = String(m); volby = vyb.map(x => [String(x), nazev(x), barva(x)]); hraj = async () => { ton(nastroj, ts[0], cas(), 0.7); await cekej(750); ton(nastroj, m, cas(), 1); await cekej(900); }; }
      r.plocha.innerHTML = `<div class="sluch"><button class="kulate velke" data-z aria-label="Zahrát znovu">${ikona('ucho')}</button><div class="volbyS">${volby.map(([id, t, b, tv, ik]) => `<button class="volba" data-v="${id}" style="--b:${b}">${tv ? `<svg viewBox="0 0 60 60"><circle cx="21" cy="24" r="4"/><circle cx="39" cy="24" r="4"/><path d="${tv === 'dur' ? 'M17 36Q30 50 43 36' : 'M17 44Q30 32 43 44'}" fill="none" stroke-width="4" stroke-linecap="round"/></svg>` : ik ? ikona(ik) : ''}<b>${t}</b></button>`).join('')}</div></div>`;
      // Odpověď vybraná už během ukázky se vyznačí a vyhodnotí, jakmile ukázka dozní.
      let zamc = true, predem = null, odpovez = null; const V = $('.volbyS', r.plocha), znovu = async () => { zamc = true; V.classList.add('hraje'); await hraj(); zamc = false; V.classList.remove('hraje'); const b = predem; predem = null; b?.classList.remove('vybr'); if (b && r.zije) odpovez(b); };
      let prvni = true;
      await new Promise(v => { r.uklid.push(v); $('[data-z]', r.plocha).onclick = () => { if (!zamc) znovu(); }; odpovez = b => { if (b.dataset.v === spravne) { b.classList.add('ano'); v(); } else { b.classList.add('ne'); prvni = false; znovu(); } }; V.onclick = e => { const b = e.target.closest('.volba'); if (!b || b.classList.contains('ne') || b.classList.contains('ano')) return; if (!zamc) return odpovez(b); predem?.classList.remove('vybr'); predem = b; b.classList.add('vybr'); }; cekej(250).then(znovu); });
      if (!r.zije) return;
      if (!prvni) chyb++; r.krok(i, prvni); r.tancuj(prvni); await cekej(700); r.tancuj(false);
    }
    if (r.zije) konecKola(r, hvezdy(chyb, N));
  })();
  return r.slib;
}

/** Hledání tónů na čas. */
export function najdi(kam, l, nastroj) {
  const r = new Ram(kam, l.nazev, 0), cerne = l.druh === 'cerne', ts = cerne ? null : l.tony.map(midi), s = l.cas || (dite() ? 60 : 45);
  const n = vytvorNastroj(nastroj, r.pole, jeStrunny(nastroj) ? { prazcu: cerne ? 4 : prazcu(nastroj, ts, l.volnaG), volnaG: l.volnaG } : { od: cerne ? 60 : Math.min(60, ...ts), po: cerne || (ts.every(m => m >= 60) && !l.trenink) ? 83 : Math.max(72, ...ts) }); if (cerne) n.jmena(false);
  (async () => {
    r.plocha.innerHTML = `<div class="najdi"><div class="cilT"></div><div class="body"><b>0</b><small>nalezeno</small></div></div>`; await r.uvod(cerne ? 'Najít skupinu černých kláves, která se ukáže.' : POKYNY.najdi); if (!r.zije) return;
    let b = 0, konec = false, posl = null; const C = $('.cilT', r.plocha), sv = r.svicka(s).then(() => { konec = true; });
    while (!konec && r.zije) {
      let ok;
      if (cerne) { const dve = Math.random() < 0.5; C.innerHTML = `<div class="skupina">${'<i></i>'.repeat(dve ? 2 : 3)}</div><b>${dve ? 'Dvojice' : 'Trojice'}</b>`; const tr = dve ? [1, 3] : [6, 8, 10], ma = new Set(); let okt = null; ok = new Promise(v => { const o = r.na('ton', e => { const q = trida(e.m); if (!cerna(e.m)) { n.stisk(e.m, false); return; } if (!tr.includes(q)) { n.stisk(e.m, false); return; } const k = Math.floor(e.m / 12); if (okt !== k) { ma.clear(); okt = k; } ma.add(q); n.stisk(e.m, true); if (ma.size === tr.length) { o(); v(true); } }); r.uklid.push(v); }); }
      else { let m; do m = nahodne(ts); while (m === posl && ts.length > 1); posl = m; C.innerHTML = `<div class="kamen velky" style="--b:${barva(m)}"><b>${nazev(m)}</b></div>`; let kdy = performance.now(); const nap = setTimeout(() => n.ukaz([{ m }]), dite() ? 3500 : 5000); ok = r.naTon(m, { nastroj: n }); ok.then(() => { clearTimeout(nap); n.ukaz([]); }); void kdy; }
      await Promise.race([ok, sv]); if (konec || !r.zije) break; b++; $('.body b', r.plocha).textContent = b; C.classList.remove('hop'); void C.offsetWidth; C.classList.add('hop'); papir(); await cekej(160);
    }
    if (!r.zije) return; const re = rekord('najdi:' + l.id, b); if (re.novy && re.byl && mluvi()) rekni(RECI.rekord); r.rada(re.novy ? `Nový osobní rekord: ${b}.` : `Nalezeno: ${b}. Rekord je ${Math.max(b, re.byl)}.`, false); cink(2); r.tancuj(); await cekej(2200); const cil = dite() ? [6, 11] : [10, 18]; const mira = s / (dite() ? 60 : 45); r.konec(b >= cil[1] * mira ? 3 : b >= cil[0] * mira ? 2 : 1);
  })();
  return r.slib;
}

/** Čtení not. */
export function noty(kam, l, nastroj) {
  const ts = l.tony.map(midi), N = l.kol || (dite() ? 8 : 12), rad = l.radek || 1, r = new Ram(kam, l.nazev, N), n = vytvorNastroj(nastroj, r.pole, jeStrunny(nastroj) ? { prazcu: prazcu(nastroj, ts) } : { od: Math.min(...ts), po: Math.max(...ts) });
  (async () => {
    let chyb = 0, posl = null, radek = []; await r.uvod(rad > 1 ? POKYNY.notyRadek : POKYNY.noty);
    for (let i = 0; i < N && r.zije; i++) {
      await r.pulka(i, N, chyb, POKYNY.noty); if (!r.zije) return;
      let m; const j = i % rad; if (rad > 1) { if (!j) radek = Array.from({ length: rad }, () => { let x; do x = nahodne(ts); while (x === posl); return (posl = x); }); m = radek[j]; } else { do m = !l.trenink && i < ts.length && i < 5 ? ts[i] : nahodne(ts); while (m === posl); posl = m; }
      r.plocha.innerHTML = `<div class="karta notova ${rad > 1 ? 'radek' : ''}">${osnova(rad > 1 ? radek.map((x, q) => ({ m: x, d: 1, stav: q < j ? 'hotovo' : q === j ? 'ted' : '' })) : [{ m, d: 1, stav: '' }], { klic: l.klic || 'G', sirka: rad > 1 ? 330 : 230, barevne: !l.trenink && (dite() || i < 3) })}</div>`;
      const nap = setTimeout(() => r.zije && n.ukaz([{ m }]), dite() ? 5000 : 8000); let om = 0; const o = await r.naTon(m, { nastroj: n, oktavy: false, naOmyl: x => { om++; r.rada(`Zaznělo ${nazev(x)}. Nota je ${x < m ? 'výš' : 'níž'}.`, false); if (om >= 2) n.ukaz([{ m }]); } });
      clearTimeout(nap); if (o === null) return; if (o) chyb++; n.ukaz([]); if (rad === 1) $('.notova', r.plocha).innerHTML = osnova([{ m, d: 1, jmeno: true }], { klic: l.klic || 'G', sirka: 230 }); $('.notova', r.plocha).classList.add('ano'); r.rada(`${nazev(m)}`, false); r.krok(i, !o); await cekej(j < rad - 1 ? 180 : 650);
    }
    if (r.zije) konecKola(r, hvezdy(chyb, N));
  })();
  return r.slib;
}

/** Akordy: postavit tón po tónu, zahrát čistě, případně střídat na čas. */
/** Výměny, které trvají výrazně déle než ostatní, se zapamatují pro trénink. */
function pomale(nastroj, casy) { const vse = Object.values(casy).flat().sort((a, b) => a - b), med = vse[vse.length >> 1]; if (vse.length < 4) return; const o = {}; for (const [k, v] of Object.entries(casy)) o['a:' + k] = v.filter(x => x > Math.max(med * 1.5, 3500)).length / v.length; zapisSlabiny(nastroj, o); }
export function akordy(kam, l, nastroj) {
  const uke = jeStrunny(nastroj), St = STRUNNE[nastroj], opak = l.opak || (dite() ? 3 : 4), r = new Ram(kam, l.nazev, l.akordy.length * opak), vsechny = [...new Set(['C', 'Am', 'F', 'G7', 'G', 'Dm', 'Em', 'A', 'D', 'Bb', 'E7', ...l.akordy])];
  (async () => {
    let chyb = 0, krok = 0, n, ak; const T = a => uke ? tonyStrun(nastroj, a) : KLAVIR_AKORDY[a].tony, vse = l.akordy.flatMap(T);
    if (!uke) { n = vytvorNastroj('klavir', r.pole, { od: Math.min(...vse), po: Math.max(...vse) }); const drz = new Set(); r.na('ton', e => { if (e.zdroj !== 'dotyk' || !ak) return; const t = T(ak); if (!t.includes(e.m)) return; drz.add(e.m); setTimeout(() => drz.delete(e.m), 900); if (t.every(m => drz.has(m))) { drz.clear(); bus.vysli('akord', { a: ak, t: cas(), zdroj: 'dotyk' }); } }); }
    const ukaz = (a, dalsi) => {
      ak = a; r.plocha.innerHTML = `<div class="akordy"><div class="akordkarta velka" style="--b:${barva(60 + akordTridy(a)[0])}"><b>${nazevAkordu(a)}</b>${uke ? diagram(a, nastroj) : `<div class="tonyA">${T(a).map(m => `<i style="--b:${barva(m)}">${nazev(m)}</i>`).join('')}</div>`}</div>${uke ? `<button class="brnkadlo n${St.struny.length}" aria-label="Brnknout">${T(a).map((m, i) => m === null ? `<i class="nehrat"><b>×</b></i>` : `<i style="--b:${barva(m)}"><b>${St.jmena[i]}</b></i>`).join('')}<span>${ikona('dolu')}</span></button>` : ''}<button class="kulate velke" data-z aria-label="Poslechnout">${ikona('ucho')}</button>${dalsi ? `<div class="dalsi"><small>potom</small><b>${nazevAkordu(dalsi)}</b></div>` : ''}</div>`;
      $('[data-z]', r.plocha).onclick = () => akord(nastroj, a, cas(), 1.6); if (uke) plochaBrnkani($('.brnkadlo', r.plocha), nah => { akord(nastroj, a, cas(), 1.3, { nahoru: nah, hrac: true }); poDotyku(); bus.vysli('akord', { a, t: cas(), zdroj: 'dotyk' }); }); else n.ukaz(T(a).map((m, i) => ({ m, prst: KLAVIR_AKORDY[a].prsty[i] })));
    };
    // Která struna mlčí: text hned, nahlas až napodruhé, aby straka nemluvila do každého brnknutí.
    let posl = '', kolikrat = 0, naposled = -99;
    r.na('hmat', e => {
      const f = St.akordy[e.a].hmat[e.nezni], veta = e.jiny ? POKYNY.jinyAkord : radaStruna(nastroj, f ? 'nezni' : 'prazdna', e.nezni); const st = $$('.brnkadlo i', r.plocha)[e.nezni]; if (st && e.a === ak) { st.classList.add('mlci'); setTimeout(() => st.classList.remove('mlci'), 1600); }
      if (e.uznan) { if (!e.jiny) r.rada(`Akord je poznat, jen struna ${St.jmena[e.nezni]} mlčí.`, false); return; }
      kolikrat = posl === veta ? kolikrat + 1 : 1; posl = veta; const nahlas = kolikrat > 1 && !mereno && performance.now() - naposled > 12000; if (nahlas) naposled = performance.now(); r.rada(veta, nahlas);
    });
    let mereno = false; ukaz(l.akordy[0]); await r.pokyn('akord'); if (!r.zije) return;
    for (const a of l.akordy) {
      ukaz(a); akord(nastroj, a, cas() + 0.1, 1.6); r.rada(uke ? `${nazevAkordu(a)}: ${nastroj === 'uke' ? 'položit prsty a brnknout přes všechny struny' : `položit prsty a brnknout od struny ${St.jmena[T(a).findIndex(m => m !== null)]}`}.` : `${nazevAkordu(a)}: položit prsty a zahrát.`, false);
      for (let i = 0; i < opak && r.zije; i++) { const t0 = performance.now(), e = await r.naAkord(a, vsechny); if (!e || !r.zije) return; if (performance.now() - t0 > 14000) chyb++; r.krok(krok++, true); const k = $('.akordkarta', r.plocha); k.classList.remove('ano'); void k.offsetWidth; k.classList.add('ano'); r.tancuj(); if (e.zdroj === 'mik') await cekej(350); else await cekej(120); r.rada(i < opak - 1 ? ['Zní to čistě. Zvednout prsty a položit znovu.', 'Ještě jednou.', 'A naposledy.'][opak - i === 2 && i ? 2 : Math.min(i, 1)] : 'Akord sedí.', false); }
      await cekej(500); r.tancuj(false);
    }
    if (!r.zije) return; let hv = hvezdy(chyb, l.akordy.length * opak);
    if (l.vymeny) {
      await r.uvod(POKYNY.vymeny); const s = l.cas || (dite() ? 40 : 60), casy = {}; let pr = 0, b = 0, konec = false, i = 0; const pl = h('<div class="body vymeny"><b>0</b><small>výměn</small></div>'); r.el.append(pl); r.uklid.push(() => pl.remove());
      ukaz(l.akordy[0], l.akordy[1]); const sv = r.svicka(s).then(() => { konec = true; }), sk = $('.svicka', r.plocha);
      mereno = true; while (!konec && r.zije) { const a = l.akordy[i % l.akordy.length]; ukaz(a, l.akordy[(i + 1) % l.akordy.length]); r.plocha.append(sk); const e = await Promise.race([r.naAkord(a, vsechny), sv]); if (konec || !r.zije) break; if (e) { const ted = performance.now(); if (pr) (casy[l.akordy[(i - 1 + l.akordy.length) % l.akordy.length] + '>' + a] ||= []).push(ted - pr); pr = ted; i++; if (i > 1) { b++; $('b', pl).textContent = b; } } await cekej(100); }
      if (!r.zije) return; pomale(nastroj, casy); const zaMin = Math.round(b * 60 / s), re = rekord('vymeny:' + l.akordy.join(), zaMin); if (re.novy && re.byl && mluvi()) rekni(RECI.rekord); await r.rada(`${sklon(zaMin, 'výměna', 'výměny', 'výměn')} za minutu.${re.novy ? ' Nový osobní rekord.' : ''}`, false); await cekej(1800); hv = zaMin >= (dite() ? 10 : 20) ? 3 : zaMin >= (dite() ? 4 : 10) ? 2 : 1;
    }
    if (r.zije) konecKola(r, hv);
  })();
  return r.slib;
}

/** Hlasitě a potichu. */
export function dynamika(kam, l, nastroj) {
  const sily = l.sily || 'pfpfpf', N = sily.length, r = new Ram(kam, l.nazev, N);
  (async () => {
    let ref = null, chyb = 0; r.plocha.innerHTML = `<div class="dynamika"><div class="balon"><b></b></div></div>`; const B = $('.balon', r.plocha);
    r.pole.innerHTML = `<div class="silne"><button class="tl" data-s="0.15">${ikona('hlas')}potichu</button><button class="tl hlavni" data-s="0.7">${ikona('hlas')}hlasitě</button></div>`; $('.silne', r.pole).onclick = e => { const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return; jeStrunny(nastroj) ? akord(nastroj, nastroj === 'uke' ? 'C' : 'Em', cas(), 1, { sila: s * 1.1, hrac: true }) : ton('klavir', 60, cas(), 1, +s, true); poDotyku(); bus.vysli('uder', { t: cas(), sila: +s, zdroj: 'dotyk' }); };
    await r.uvod('Nejdřív zahrát jeden tón běžnou silou.');
    const uder = () => new Promise(v => { let m = 0, c; const o = r.na('uder', e => { if (e.zdroj === 'dotyk') { o(); v(e); return; } m = e.sila; const t0 = performance.now(); c = setInterval(() => { m = Math.max(m, mik.hladina); if (performance.now() - t0 > 160) { clearInterval(c); o(); v({ ...e, sila: m }); } }, 15); }); r.uklid.push(() => { clearInterval(c); v(null); }); });
    const p = await uder(); if (!p) return; ref = p.zdroj === 'dotyk' ? 0.4 : p.sila;
    for (let i = 0; i < N && r.zije; i++) {
      const f = sily[i] === 'f'; $('b', B).textContent = f ? 'f' : 'p'; B.className = 'balon ' + (f ? 'velky' : 'malinky'); await cekej(500); r.rada(f ? POKYNY.nahlas : POKYNY.potichu); await cekej(1300); let ok = false;
      for (let k = 0; k < 3 && !ok && r.zije; k++) { const u = await uder(); if (!u) return; const rf = u.zdroj === 'dotyk' ? 0.4 : ref; ok = f ? u.sila > rf * 1.15 : u.sila < rf * 0.85; if (!ok) { if (k < 2) r.rada(f ? 'Ještě o kousek silněji.' : 'Ještě jemněji.', false); chyb++; } }
      B.classList.add('ano'); r.krok(i, ok); await cekej(700);
    }
    if (r.zije) konecKola(r, hvezdy(chyb, N * 1.5));
  })();
  return r.slib;
}

/** Čísla prstů. */
export function prsty(kam, l) {
  const N = l.kol || (dite() ? 8 : 12), r = new Ram(kam, l.nazev, N);
  (async () => {
    let chyb = 0; r.plocha.innerHTML = `<div class="prsty"><svg viewBox="-70 -52 780 382">${`<g transform="translate(135 190) scale(1.350)" data-r="L">${rukaSvg(true)}</g><g transform="translate(505 190) scale(1.350)" data-r="P">${rukaSvg(false)}</g>`}</svg><div class="cilP"><b></b><small></small></div></div>`; await r.uvod(POKYNY.prsty); let posl = '';
    for (let i = 0; i < N && r.zije; i++) {
      let p, ru; do { p = 1 + (Math.random() * 5 | 0); ru = i < 3 ? 'P' : Math.random() < 0.5 ? 'L' : 'P'; } while (p + ru === posl); posl = p + ru; $('.cilP b', r.plocha).textContent = p; $('.cilP small', r.plocha).textContent = ru === 'L' ? 'levá ruka' : 'pravá ruka'; $$('.prsty [data-r]', r.plocha).forEach(g => g.classList.toggle('tlumena', g.dataset.r !== ru)); let prvni = true;
      if (i > 2) $$('.prst text', r.plocha).forEach(t => { t.style.opacity = 0; }); 
      await new Promise(v => { r.uklid.push(v); $('.prsty svg', r.plocha).onpointerdown = e => { const q = e.target.closest('.prst'), g = e.target.closest('[data-r]'); if (!q) return; if (q.dataset.prst === String(p) && g.dataset.r === ru) { q.classList.add('ano'); setTimeout(() => q.classList.remove('ano'), 500); ton('klavir', 58 + [2, 4, 6, 7, 9][p - 1], cas(), 0.5); v(); } else { prvni = false; q.classList.add('ne'); setTimeout(() => q.classList.remove('ne'), 400); } }; }); if (!prvni) chyb++; r.krok(i, prvni); await cekej(220);
    }
    if (r.zije) konecKola(r, hvezdy(chyb, N));
  })();
  return r.slib;
}

/** Vázaně a krátce: hodnotí se mezera mezi tóny z mikrofonu, dotykem jen pořadí. */
export function artikulace(kam, l, nastroj) {
  const ts = (l.tony || ['C4', 'D4', 'E4']).map(midi), kola = l.kola || ['legato', 'staccato', 'legato', 'staccato'], r = new Ram(kam, l.nazev, kola.length), n = vytvorNastroj(nastroj, r.pole, { od: Math.min(60, ...ts), po: Math.max(72, ...ts) });
  (async () => {
    let chyb = 0;
    for (let i = 0; i < kola.length && r.zije; i++) {
      const le = kola[i] === 'legato'; r.plocha.innerHTML = `<div class="artik"><h2>${le ? 'Vázaně' : 'Krátce'}</h2>${kresba(kola[i])}</div>`; r.rada(POKYNY[kola[i] + (l.tony ? '2' : '')]); await cekej(600); if (!r.zije) return; ts.forEach((m, k) => ton('klavir', m, cas() + 1.9 + k * 0.5, le ? 0.52 : 0.1)); await cekej(2200 + ts.length * 500); if (!r.zije) return;
      let tis = 0, vz = 0; const iv = setInterval(() => { vz++; if (mik.hladina < 0.012) tis++; }, 20); let dotyk = false; const o = r.na('ton', e => { if (e.zdroj === 'dotyk') dotyk = true; });
      for (let k = 0; k < ts.length; k++) { n.ukaz([{ m: ts[k], prst: ts.every(m => m <= 67 && m >= 60) ? stupen(ts[k]) - stupen(60) + 1 : undefined }]); const q = await r.naTon(ts[k], { nastroj: n }); if (q === null) { clearInterval(iv); return; } if (k === 0) { tis = 0; vz = 0; } if (q) chyb++; } clearInterval(iv); o(); n.ukaz([]); const p = tis / (vz || 1), ok = dotyk || !mik.zapnuty || (le ? p < 0.25 : p > 0.12); if (!ok) chyb++; r.rada(ok ? (le ? 'Tóny na sebe navazují.' : 'Krátké a lehké.') : (le ? 'Mezi tóny byla mezera. Držet o chvilku déle.' : 'Tóny byly dlouhé. Prst se hned odrazí.'), false); r.krok(i, ok); await cekej(1300);
    }
    if (r.zije) konecKola(r, hvezdy(chyb, l.tony ? kola.length * 2 : 6));
  })();
  return r.slib;
}

/** Ladička. V lekci projde čtyři struny, v dílně běží volně. */
export function ladeni(kam, l, nastroj = 'uke') {
  if (!jeStrunny(nastroj)) nastroj = 'uke'; const { struny: STRUNY, jmena: JMENA_STRUN } = STRUNNE[nastroj], N = STRUNY.length; mik.dolni = STRUNNE[nastroj].dolni;
  const r = new Ram(kam, l.nazev, l.volne ? 0 : N); r.el.classList.add('ladeniO');
  r.plocha.innerHTML = `<div class="ladicka"><svg viewBox="0 0 400 220"><path class="vys" d="M34 193A166 166 0 0 1 366 193" fill="none" stroke="#fff3da" stroke-width="46"/>${['#e0432b', '#f0822a', '#f6c02c', '#4faf3c', '#f6c02c', '#f0822a', '#e0432b'].map((f, i) => { const b = q => `${(200 - 164 * Math.cos(q)).toFixed(1)} ${(193 - 164 * Math.sin(q)).toFixed(1)}`, m = [0.02, 0.5, 0.98, 1.38, 1.762, 2.162, 2.642, 3.122]; return `<path d="M${b(m[i])}A164 164 0 0 1 ${b(m[i + 1] - 0.03)}" fill="none" stroke="${f}" stroke-width="32"/>`; }).join('')}<g class="rucka vys"><path d="M192 190L198 46Q200 40 202 46L208 190Z" fill="#fff3da"/><path d="M195 190L199 56h2L205 190Z" fill="#ec4630"/><circle cx="200" cy="190" r="19" fill="#fff3da"/><circle cx="200" cy="190" r="14" fill="#f6b41c"/></g></svg><div class="tonL"><b>–</b><small>čeká na strunu</small><div class="slysiL"><span>${ikona('ucho')}</span><i><u></u></i></div></div></div>`;
  r.pole.innerHTML = `<div class="struny4 n${STRUNY.length}">${STRUNY.map((m, i) => `<button data-s="${i}" style="--b:${barva(m)}"><b>${JMENA_STRUN[i]}</b><i>${ikona('fajfka')}</i></button>`).join('')}</div>${l.volne ? '' : `<button class="tl preskoc">Naladěno, pokračovat${ikona('dal')}</button>`}`;
  let akt = l.volne ? null : 0, drz = 0, hl = 99, zkousi = false; mik.ladi = true; r.uklid.push(() => { mik.ladi = false; mik.ladeni = null; }); const SL = $('.slysiL', r.plocha), hla = $('.slysiL u', r.plocha); const ok = new Set(), R = $('.rucka', r.plocha), Tn = $('.tonL b', r.plocha), Tm = $('.tonL small', r.plocha), S = $$('.struny4 button', r.pole);
  const vyber = i => { akt = i; S.forEach((b, j) => b.classList.toggle('ted', j === i)); if (i !== null) { cteni = []; hl = 99; ton(nastroj, STRUNY[i], cas(), 1.1); Tn.textContent = JMENA_STRUN[i]; } }; $('.struny4', r.pole).onclick = e => { const b = e.target.closest('[data-s]'); if (b) vyber(+b.dataset.s); };
  // Ladička v dílně: přepnutí nástroje ji otevře znovu.
  if (l.volne) { const q = h(`<div class="prepinac">${Object.keys(STRUNNE).map(x => `<button data-n="${x}" class="${x === nastroj ? 'je' : ''}">${ikona(x)}${x === 'uke' ? 'Ukulele' : 'Kytara'}</button>`).join('')}</div>`); $('.prubeh', r.el).replaceWith(q); q.onclick = e => { const x = e.target.closest('[data-n]')?.dataset.n; if (x && x !== nastroj) r.konec({ nastroj: x }); }; }
  const pr = $('.preskoc', r.pole); if (pr) pr.onclick = () => konecKola(r, ok.size === N ? 3 : 2);
  (async () => { await r.uvod(l.volne ? 'Brnknout na strunu. Klepnutí na písmeno přehraje správný tón.' : POKYNY.ladeni, !l.volne && poprve('ladeni')); if (r.zije && akt === 0) vyber(0); })();
  // Bez mikrofonu se ladí podle sluchu, zapnout ho jde rovnou tady.
  const zap = h(`<button class="tl zapM" hidden>${ikona('ucho')}Zapnout mikrofon</button>`); $('.tonL', r.plocha).append(zap); zap.onclick = async () => { zkousi = true; zap.disabled = true; const ano = await zapniMikrofon(); if (ano) { stav().mikrofon = true; uloz(); } zkousi = false; zap.disabled = false; };
  /** Co ladička právě dělá, když žádnou strunu neslyší. */
  const klid = () => { const hraje = mik.zapnuty && cas() < zvuk.hrajeDo, s = akt === null ? 'na strunu' : `strunu ${JMENA_STRUN[akt]}`; SL.className = 'slysiL ' + (!mik.zapnuty || mik.mrtvy ? 'ne' : hraje ? 'hraje' : 'ano'); Tm.textContent = zkousi ? 'mikrofon se zapíná' : !mik.zapnuty ? (mik.stav === 'zakazany' ? 'mikrofon není povolený v nastavení telefonu' : mik.stav === 'chybi' ? 'mikrofon nejde použít, možná ho používá jiná aplikace' : 'mikrofon je vypnutý, ladit lze podle sluchu') : mik.mrtvy ? 'z mikrofonu nejde žádný zvuk' : hraje ? 'zní ukázka, potom hra poslouchá' : `poslouchá, brnknout ${akt === null ? s : 'na ' + s}`; };
  // Jedno vadné čtení (výpadek zvuku, brnknutí) by na ladičce zůstalo viset, proto rozhoduje medián posledních čtení.
  let cteni = [], posledni = null;
  const iv = setInterval(() => {
    zap.hidden = mik.zapnuty; SL.hidden = !mik.zapnuty; hla.style.transform = `scaleX(${mik.zapnuty ? mezi((Math.log10(mik.hladina + 1e-5) + 3.6) / 2.6, 0, 1) : 0})`;
    const v = mik.ladeni; if (!v) { hl++; if (hl > 25) { cteni = []; R.style.transform = 'rotate(-58deg)'; r.plocha.classList.remove('sedi'); klid(); } drz = Math.max(0, drz - 1); return; } hl = 0; SL.className = 'slysiL ano';
    if (v !== posledni) { posledni = v; cteni.push(v.midi); if (cteni.length > 7) cteni.shift(); } if (cteni.length < 3) return; const midi = [...cteni].sort((a, b) => a - b)[cteni.length >> 1];
    let s = akt; if (s === null) s = STRUNY.map((m, i) => [Math.abs(midi - m), i]).sort((a, b) => a[0] - b[0])[0][1]; 
    // Jiná struna, než která je na řadě: rada by vedla k přetažení struny, proto ji jen pojmenuje.
    if (akt !== null && Math.abs(midi - STRUNY[akt]) > 1.2) { const j = STRUNY.findIndex((m, i) => i !== akt && Math.abs(midi - m) < 0.6); if (j >= 0) { drz = 0; r.plocha.classList.remove('sedi'); Tn.textContent = JMENA_STRUN[j]; Tm.textContent = `zní struna ${JMENA_STRUN[j]}, na řadě je ${JMENA_STRUN[akt]}`; R.style.transform = 'rotate(-58deg)'; return; } }
    let d = midi - STRUNY[s]; while (d > 7) d -= 12; while (d < -7) d += 12; const c = d * 100; R.style.transform = `rotate(${mezi(c, -58, 58)}deg)`; Tn.textContent = JMENA_STRUN[s];
    const sedi = Math.abs(c) < 7; Tm.textContent = sedi ? 'naladěno' : c < 0 ? 'natáhnout, tón je nízko' : 'povolit, tón je vysoko'; r.plocha.classList.toggle('sedi', sedi); S.forEach((b, j) => b.classList.toggle('ted', j === s)); if (sedi) drz++; else drz = 0;
    if (drz > 14 && !ok.has(s)) { ok.add(s); S[s].classList.add('ma'); drz = 0; window.Android?.vibruj?.(30); if (!l.volne) { r.krok(ok.size - 1, true); if (ok.size === N) { clearInterval(iv); konecKola(r, 3); return; } vyber(STRUNY.findIndex((_, i) => !ok.has(i))); } }
  }, 40); r.uklid.push(() => clearInterval(iv)); R.style.transform = 'rotate(-58deg)';
  return r.slib;
}

/** Brnkání a rozklady: tóny akordu jeden po druhém podle vzorku. Bez akordu se hrají prázdné struny. */
const PIMA = ['p', 'p', 'i', 'm'];
export function brnkani(kam, l, nastroj) {
  const uke = jeStrunny(nastroj), St = STRUNNE[nastroj], r = new Ram(kam, l.nazev, l.kola.length * 2), T = a => uke ? tonyStrun(nastroj, a) : KLAVIR_AKORDY[a].tony, vse = l.kola.flatMap(k => T(k.a)), Pr = nastroj === 'kytara' ? ['palec', 'palec', 'palec', 'ukazováček', 'prostředníček', 'prsteníček'] : ['palec', 'palec', 'ukazováček', 'prostředníček'], ZN = { palec: 'p', ukazováček: 'i', prostředníček: 'm', prsteníček: 'a' };
  const n = vytvorNastroj(nastroj, r.pole, uke ? { prazcu: 4, volnaG: true } : { od: Math.min(...vse), po: Math.max(...vse) });
  (async () => {
    let chyb = 0, vsech = 0; const pokyn = uke ? (l.kola[0].a ? POKYNY.brnkani : POKYNY.brnkaniPrazdne) : POKYNY.rozklad; await r.uvod(pokyn);
    for (let i = 0; i < l.kola.length && r.zije; i++) {
      await r.pulka(i, l.kola.length, chyb, pokyn); if (!r.zije) return; const { a } = l.kola[i], v = strunyVzoru(nastroj, a, l.kola[i].v), t = T(a), kde = q => uke ? { struna: q, prazec: a ? St.akordy[a].hmat[q] : 0, m: t[q], prst: a ? St.akordy[a].prsty[q] : 0 } : { m: t[q], prst: KLAVIR_AKORDY[a].prsty[q] };
      r.plocha.innerHTML = `<div class="brnkani">${a ? kartaAkordu(a, nastroj) : ''}<div class="vzorek">${v.map(q => `<span class="kapka" style="--b:${barva(t[q])};--v:${q}"><b>${uke ? St.jmena[q] : nazev(t[q])}</b><small>${uke ? ZN[Pr[q]] : KLAVIR_AKORDY[a].prsty[q]}</small></span>`).join('')}</div><button class="kulate velke" data-z aria-label="Poslechnout">${ikona('ucho')}</button></div>`;
      const K = $$('.kapka', r.plocha), hlavni = { stisk: (m, ok) => n.stisk(m, ok, uke ? t.indexOf(m) : undefined) }; let hr = false;
      const ukazka = async () => { if (hr) return; hr = true; for (let j = 0; j < v.length && r.zije; j++) { ton(nastroj, t[v[j]], cas(), 0.9); K[j].classList.add('zni'); await cekej(330); K[j].classList.remove('zni'); } hr = false; }; $('[data-z]', r.plocha).onclick = ukazka;
      r.rada(a ? `${nazevAkordu(a)}: poslouchat…` : 'Poslouchat…', false); await cekej(350); await ukazka(); if (!r.zije) return;
      for (let kolo = 0; kolo < 2; kolo++) {
        r.rada(kolo ? 'Ještě jednou, pravidelně.' : uke ? 'Teď brnkat zleva doprava, vždy jen jednu strunu.' : 'Teď zahrát zleva doprava, vždy jen jednu klávesu.', false); K.forEach(x => x.classList.remove('ma')); let ok = true; const casy = [];
        for (let j = 0; j < v.length; j++) { K[j].classList.add('ceka'); n.ukaz([kde(v[j])], uke ? Pr[v[j]] : ''); vsech++; const o = await r.naTon(t[v[j]], { nastroj: hlavni, naOmyl: m => r.rada(`Zaznělo ${nazev(m)}, hledá se ${nazev(t[v[j]])}.`, false) }); if (o === null) return; if (o) { chyb++; ok = false; } casy.push(cas()); K[j].classList.remove('ceka'); K[j].classList.add('ma'); await cekej(60); }
        r.krok(i * 2 + kolo, ok); const d = casy.slice(1).map((x, j) => x - casy[j]), pr = d.reduce((x, y) => x + y, 0) / d.length, kolis = Math.sqrt(d.reduce((x, y) => x + (y - pr) ** 2, 0) / d.length) / pr;
        if (ok) r.rada(kolis < 0.28 ? 'Pravidelné jako hodiny.' : 'Tóny sedí. Pomůže počítat v duchu, ať jdou pravidelně.', false); await cekej(kolo ? 500 : 750);
      }
      n.ukaz([]); r.tancuj(); await cekej(350); r.tancuj(false);
    }
    if (r.zije) konecKola(r, hvezdy(chyb, vsech));
  })();
  return r.slib;
}

/** Otázky z hudební nauky. rezim: vetev, mix, cas (na rychlost), rada (čtyři správně za sebou). */
export function teorie(kam, l, nastroj) {
  const rez = l.rezim, na = rez === 'cas', vRade = rez === 'rada', N = na ? 0 : vRade ? 4 : dite() ? 5 : 6, i = Number(l.vetev[1]) - 1, dalsi = zasoba(nastroj, i, rez !== 'vetev'), r = new Ram(kam, l.nazev, N); r.el.classList.add('teorieO');
  (async () => {
    let chyb = 0, dobre = 0, rada = 0, polozeno = 0, konec = false; const telo = h('<div class="teorie"></div>'); r.plocha.append(telo); const zn = $('.znak', r.plocha); if (zn) zn.remove();
    const s = dite() ? 60 : 45, sv = na ? r.svicka(s).then(() => { konec = true; }) : new Promise(() => {});
    while (r.zije && !konec && (na || (vRade ? rada < 4 && polozeno < 12 : polozeno < N))) {
      const o = dalsi(); polozeno++; telo.innerHTML = `<div class="karta otazka">${o.obr}</div><div class="odpovedi n${o.volby.length}">${o.volby.map((v, j) => `<button data-v="${j}" class="${String(v.t).length > 7 ? 'dlouha' : ''}">${v.obr || ''}<b>${v.t}</b></button>`).join('')}</div>`; r.rada(o.t);
      let prvni = true; const odpoved = new Promise(v => { r.uklid.push(v); $('.odpovedi', telo).onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (o.volby[+b.dataset.v].ok) { b.classList.add('ano'); v(); } else { b.classList.add('ne'); b.disabled = true; if (prvni) { prvni = false; $$('.odpovedi button', telo).forEach((x, j) => o.volby[j].ok && x.classList.add('tip')); r.rada(o.p); } } }; });
      await Promise.race([odpoved, sv]); if (!r.zije) return; if (konec) break; $$('.odpovedi button', telo).forEach(b => { b.disabled = true; });
      if (prvni) { dobre++; rada++; cink(1); r.tancuj(); if (!na) r.rada(o.p, false); } else { chyb++; if (vRade) { rada = 0; $$('.prubeh i', r.el).forEach(x => { x.className = ''; }); } }
      if (vRade) { if (prvni) r.krok(rada - 1, true); } else if (!na) r.krok(polozeno - 1, prvni);
      await cekej(na ? 450 : prvni ? 900 : 500); r.tancuj(false);
    }
    if (!r.zije) return; mlc();
    if (na) { const re = rekord('najdi:' + l.id, dobre); r.rada(re.novy ? `Nový osobní rekord: ${dobre}.` : `Správně: ${dobre}. Rekord je ${Math.max(dobre, re.byl)}.`, false); await cekej(1500); konecKola(r, dobre >= (dite() ? 8 : 10) && chyb < 3 ? 3 : dobre >= (dite() ? 4 : 6) ? 2 : 1); }
    else konecKola(r, vRade ? (rada < 4 ? 1 : polozeno <= 5 ? 3 : 2) : hvezdy(chyb, N));
  })();
  return r.slib;
}
const VSE = { brnkani, teorie, ozvena, rytmus, sluch, najdi, noty, akord: akordy, dynamika, prsty, artikulace, ladeni };
export const AKTIVITY = Object.fromEntries(Object.entries(VSE).map(([typ, f]) => [typ, (kam, l, n) => { Ram.typ = typ; Ram.nastroj = n; Ram.uke = jeStrunny(n); Ram.co = coHrat(typ, l, n); return f(kam, l, n); }]));
