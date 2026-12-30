// Hraní písně: papírky plují k nástroji. Buď hra čeká na každý tón, nebo běží v tempu.
import { h, $, bus, mezi } from './util.js';
import { barva, tmava, nazev, nazevAkordu, akordTridy, KLAVIR_AKORDY, STRUNNE, jeStrunny, mistoTonu, trida, zaklad } from './nauka.js';
import { pisen as dejPisen, delsi, maDelsi, zakladniTakt } from './pisne.js';
import { takty, tezke, tendence, vyrez, znamka, usek, cisty, TEMPA, NEJVYS, RYTMY, rytmy, vzorRytmu, udery } from './rozbor.js';
import { doplnPrsty } from './prstoklad.js';
import { vytvorNastroj, plochaBrnkani, stitekCo } from './nastroj.js';
import { zvuk, cas, poDotyku, ton, akord, hrajPisen, tik, cink, ticho, papir, potlesk } from './zvuk.js';
import { mik } from './mikrofon.js';
import { osnova } from './noty.js';
import { diagram, rukaSvg, BARVY_PRSTU } from './kresby.js';
import { loutka } from './loutky.js';
import { stav, dite, profil, uloz, zapisSlabiny } from './stav.js';
import { bublina, mluvi, obmena, poprve } from './pruvodce.js';
import { RECI } from './reci.js';
import { rekni, mlc } from './hlas.js';
import { POKYNY, VSECHNY_LEKCE } from './obsah.js';
import { obrazSceny } from './svet.js';
import { odezva, nacasovani } from './odezva.js';
import { ikona } from './ikony.js';

/** Převede píseň na skupiny současných tónů podle úpravy. */
export function skupiny(p, nastroj, uprava, deti, rytmus = 'dolu') {
  if (uprava === 'doprovod' && jeStrunny(nastroj) && vzorRytmu(rytmus, p)) return udery(p, rytmus).map(u => ({ ...u, tony: [] }));
  if (uprava === 'doprovod') {
    const krok = p.takt[1] === 8 ? 1.5 : deti ? (p.vTaktu === 3 ? 3 : 2) : 1, g = [];
    p.akordy.forEach(a => { for (let t = 0; t < a.d - 1e-6; t += krok) g.push({ t: a.t + t, d: Math.min(krok, a.d - t), akord: a.a, tony: nastroj === 'klavir' ? KLAVIR_AKORDY[a.a].tony : [], prsty: nastroj === 'klavir' ? KLAVIR_AKORDY[a.a].prsty : [] }); });
    return nastroj === 'klavir' ? doplnPrsty(g) : g;
  }
  const g = p.noty.map(n => ({ t: n.t, d: n.d, tony: [n.m], prsty: [n.prst], slabika: n.slabika, struna: n.struna }));
  if (uprava === 'obe') for (const a of p.akordy) { const b = 48 + zaklad(a.a), k = b > 55 ? b - 12 : b, x = g.find(s => Math.abs(s.t - a.t) < 1e-6); if (x) { x.tony.push(k); x.prsty.push(undefined); x.basD = a.d; } else g.push({ t: a.t, d: a.d, tony: [k], prsty: [undefined] }); }
  g.sort((a, b) => a.t - b.t); return nastroj === 'klavir' ? doplnPrsty(g) : g;
}

// Zrno papíru pro padající papírky.
let zrno = null; if (globalThis.Image) { const i = new Image(); i.onload = () => { zrno = document.createElement('canvas').getContext('2d').createPattern(i, 'repeat'); }; i.src = 'grafika/veci/zrno.webp'; }

export class Hrani {
  /** Vrací slib s {hvezdy, presnost, rezim} nebo null při odchodu. */
  constructor(kam, { pisen, nastroj, uprava = 'melodie', koncert = false, scena = 'jeviste', nadpis, rytmus }) {
    this.efekty = odezva(profil());
    this.zakladP = dejPisen(pisen, nastroj, uprava); this.nastroj = nastroj; this.strunny = STRUNNE[nastroj] || null; this.uprava = uprava; this.koncert = koncert; this.scena = scena; this.deti = dite();
    this.klic = `${nastroj}:${pisen}:${uprava}`; const v = profil()?.vyber || {}; this.umiRytmy = this.dostupneRytmy(rytmus); this.rytmus = [v['y:' + this.klic], rytmus].find(x => this.umiRytmy.includes(x)) || 'dolu'; this.dlouha = false;
    this.hvezd = Math.max(profil()?.pisne[this.klic]?.h || 0, ...Object.values(VSECHNY_LEKCE).filter(l => l.pisen === pisen && l.nastroj === nastroj && (l.uprava || 'melodie') === uprava).map(l => profil()?.hvezdy[l.id] || 0));
    this.napoveda = v['n:' + this.klic] ?? (this.hvezd >= 3 && !this.deti && uprava !== 'doprovod' ? 2 : this.hvezd >= (this.deti ? 3 : 2) ? 1 : 0); // čím líp písnička jde, tím méně nápovědy
    this.prsty = nastroj === 'klavir' && v.prsty !== 0; this.rezim = 'ceka'; this.tempo = this.deti ? 0.7 : 0.8; this.ukazNoty = !this.deti || this.napoveda > 1; this.priprav();
    this.el = h(`<section class="obr hrani ${nastroj} ${this.strunny ? 'strun' : ''} ${uprava}">
      <canvas class="svet"></canvas><div class="zatmeni"></div>
      <header class="lista"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button><h1>${nadpis || this.p.nazev}</h1>${this.strunny ? stitekCo(...(uprava === 'doprovod' ? ['vse', nastroj === 'uke' ? 'Všechny struny najednou' : 'Celý akord najednou'] : ['jedna', 'Po jedné struně']), nastroj) : ''}<div class="divak">${loutka('straka')}</div><span class="mikst" title="Mikrofon">${this.efekty.hladina ? '<i></i>' : ''}</span>${nastroj === 'klavir' ? `<button class="kulate maly prstyB" aria-label="Prsty">${ikona('ruka')}</button>` : ''}<button class="kulate maly odzacatku" aria-label="Od začátku">${ikona('znovu')}</button><button class="kulate maly noty" aria-label="Noty">${ikona('noty')}</button><button class="kulate maly pauza" aria-label="Pauza">${ikona('pauza')}</button></header>
      <div class="osnovy"></div><div class="slova"></div>
      <div class="hriste"><div class="levak"></div><div class="draha"><div class="ruceH" aria-hidden="true"></div><canvas></canvas><div class="usekS" hidden></div><div class="hlaska"></div></div></div>
      <div class="dole-nastroj"></div>
      <div class="vrstva"></div></section>`);
    if (this.efekty.pohyb) this.el.classList.add('zachveni');
    if (this.efekty.tanec) {
      this.tanec = h(`<div class="tanecnici" aria-hidden="true">${loutka('jezek')}${loutka('liska')}</div>`);
      this.el.append(this.tanec);
    }
    kam.append(this.el);
    this.c = $('.draha canvas', this.el); this.x = this.c.getContext('2d'); this.papirky = []; this.slib = new Promise(r => { this.vyres = r; });
    this.postavNastroj(); this.odhlas = [bus.na('ton', e => this.naTon(e)), bus.na('akord', e => this.naAkord(e)), bus.na('hmat', e => this.naHmat(e))];
    $('.zpet', this.el).onclick = () => { papir(); this.krokZpet(); };
    $('.pauza', this.el).onclick = () => this.pauza();
    $('.odzacatku', this.el).onclick = () => { papir(); this.odZacatku(); };
    if (nastroj === 'klavir') { $('.prstyB', this.el).onclick = () => { papir(); this.prepniPrsty(); }; this.postavRuce(); }
    $('.noty', this.el).onclick = () => { this.ukazNoty = !this.ukazNoty; this.el.classList.toggle('snotami', this.ukazNoty); this.rozmer(); this._takt = -1; };
    this.el.classList.toggle('snotami', this.ukazNoty);
    this.rozmer(); this.naRozmer = () => this.rozmer(); addEventListener('resize', this.naRozmer); this.hlidac = new ResizeObserver(this.naRozmer); this.hlidac.observe($('.draha', this.el));
    this.sv = $('.svet', this.el); this.barevnost = 0; this.cilBarva = 0; this.nactiSvet();
    this.poz = -2; this.i = 0; this.nove(); this.bezi = true; this.smycka = this.smycka.bind(this); requestAnimationFrame(this.smycka);
    this.panelStart();
  }
  /** Rytmy, které už hráč zná z lekcí. Rytmus z lekce je k dispozici vždy. */
  dostupneRytmy(zLekce) { if (this.uprava !== 'doprovod' || !this.strunny) return ['dolu']; const p = profil(), zna = this.nastroj === 'uke' ? { houpave: 'u3-4', ostrov: 'u5-1' } : { houpave: 'g3-4', ostrov: 'g5-1' }; return rytmy(this.zakladP).filter(x => x === 'dolu' || x === zLekce || stav().volno || p?.hvezdy[zna[x]]); }
  /** Sestaví skladbu podle zvolené délky a rytmu. */
  priprav() { this.usek = null; this.p = this.dlouha ? delsi(this.zakladP) : this.zakladP; this.g = skupiny(this.p, this.nastroj, this.uprava, this.deti, this.rytmus); if (this.el) this.stitekUseku(); }
  postavNastroj() {
    if (this.nastroj === 'klavir') {
      const m = this.g.flatMap(s => s.tony); this.n = vytvorNastroj('klavir', $('.dole-nastroj', this.el), { od: Math.min(...m), po: Math.max(...m), min: this.deti ? 8 : 10 });
    } else {
      const v = this.g.flatMap(s => s.tony).map(m => mistoTonu(this.nastroj, m, this.p.otevrena)?.prazec || 0), max = Math.max(...v, 0);
      if (this.uprava === 'doprovod') { this.el.classList.add('sakordy'); this.n = null; this.akt = this.g[0].akord; }
      else { const sAk = !!this.p.struny; if (sAk) this.el.classList.add('vybrnk'); this.n = vytvorNastroj(this.nastroj, $('.levak', this.el), { prazcu: Math.max(4, max), volnaG: this.p.otevrena }); }
      if (this.uprava === 'doprovod') plochaBrnkani($('.draha', this.el), nah => this.brnkni(nah));
    }
  }
  brnkni(nahoru) { const a = this.g[this.i]?.akord; if (!a || !(this.hraje || (this.ukaz && this.rezim === 'spolu'))) return; akord(this.nastroj, a, cas(), 1.3, { nahoru, hrac: true }); poDotyku(); bus.vysli('akord', { a, t: cas(), zdroj: 'dotyk', uder: cas() }); }
  async nactiSvet() { const [a, b] = await Promise.all([obrazSceny(this.scena, false), obrazSceny(this.scena, true)]); this.obr = [a, b]; this._sv = -1; }
  rozmer() {
    const d = $('.draha', this.el), r = d.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.v = r.height; this.c.width = r.width * q; this.c.height = r.height * q; this.x.setTransform(q, 0, 0, q, 0, 0); this._sv = -1;
    if (this.nastroj === 'klavir') this.pxd = this.v / (this.deti ? 3.6 : 4.6); else this.pxd = this.w / (this.uprava === 'doprovod' ? 5.2 : this.deti ? 5 : 6.5) * (this.p.vTaktu === 1.5 ? 2 : 1);
    if (this.nastroj === 'klavir') this.pxd = mezi(34 / Math.min(...this.g.map(s => s.d)), this.pxd, this.v / 1.8);
    this.hrana = this.nastroj === 'klavir' ? this.v : 34; if (this.nastroj === 'klavir') this.umistiRuce();
  }
  nove() {
    this.zablesky = [];
    this.papirky = [];
    this.stopPotlesk?.();
    this.stopPotlesk = null;
    this.reakceSerie(0);
    this.pokus = (this.pokus || 0) + 1; this.i = 0; this.chyb = 0; this.trefy = 0; this.navic = 0; this.serie = 0; this.max = 0; this.g.forEach(s => { s.ok = null; s.ma = new Set(); s.om = 0; s.cek = 0; s.odch = 0; }); this.posuny = []; this.posun0 = stav().posun; this.odkryto = false; this.odchylky = []; this.poslHit = -9; this._takt = -1; this._uder = 0; this.ukazCil(); }

  /** O krok zpět: z hraní, výsledku a úseku do nabídky písničky, z nabídky pryč. Získané hvězdy odchodem nezmizí. */
  krokZpet() {
    const okno = $('.vrstva', this.el).classList.contains('je'); if (okno && this.nabidka) return this.konec(this.nej ? { hvezdy: this.nej, presnost: this.nejP, rezim: this.rezim, odchod: true } : null);
    okno ? this.panelStart() : this.pauza();
  }
  /** Poslední tón už zazněl: místo pauzy rovnou výsledek. */
  pauza() { if (this.hraje && this.rezim === 'ceka' && this.i >= this.g.length) return this.vysledek(); this.panelStart(true); }
  /** Stejný režim znovu od prvního tónu, při procvičování od začátku úseku. */
  odZacatku() { if (this.usek) { this.poz = -1.2; this.nove(); return this.dalsiPruchod(); } if (this.ukaz && this.rezim !== 'spolu') return this.ukazka(); this.start(this.rezim || 'ceka'); }
  prepniPrsty(ano = !this.prsty) { this.prsty = ano; const P = profil(); if (P) { (P.vyber ||= {}).prsty = ano ? 1 : 0; uloz(); } this.postavRuce(); this.ukazCil(this.odkryto); }
  /** Ruce s barevnými kolečky v pozadí dráhy, papírky padají před nimi. Jen ty, které v písničce hrají. */
  postavRuce() {
    const b = $('.prstyB', this.el), k = $('.ruceH', this.el); b.classList.toggle('zap', this.prsty); b.setAttribute('aria-pressed', this.prsty);
    k.innerHTML = this.prsty ? ['L', 'P'].filter(r => this.g.some(s => s.ruce?.includes(r))).map(r => `<div class="rukaH r${r}"><svg viewBox="${r === 'L' ? -123 : -132} -170 255 295">${rukaSvg(r === 'L')}</svg><b>${r === 'L' ? 'levá' : 'pravá'}</b></div>`).join('') : ''; this.umistiRuce();
  }
  /** Každou ruku posune tam, kde padá nejmíň papírků, a co nejblíž ke klávesám, které hraje. */
  umistiRuce() {
    const R = [...this.el.querySelectorAll('.rukaH')]; if (!R.length || !this.w) return; const T = new Map();
    for (const s of this.g) s.tony.forEach((m, j) => { const k = T.get(m) || T.set(m, { ...this.n.kde(m, this.c), n: 0, r: s.ruce[j] }).get(m); k.n++; });
    const kl = [...T.values()].filter(k => k.w), vse = kl.reduce((a, k) => a + k.n, 0); let od = 0;
    for (const e of R) {
      const r = e.classList.contains('rL') ? 'L' : 'P', w = e.offsetWidth, sve = kl.filter(k => k.r === r), stred = sve.reduce((a, k) => a + (k.x + k.w / 2) * k.n, 0) / sve.reduce((a, k) => a + k.n, 0), konec = this.w - w - (r === 'L' && R.length > 1 ? w + 8 : 0); let nej = Infinity, kde = od;
      for (let x = od; x <= konec; x += 4) { const c = kl.reduce((a, k) => a + Math.max(0, Math.min(x + w, k.x + k.w) - Math.max(x, k.x)) * k.n, 0) / vse / w * 10 + Math.abs(x + w / 2 - stred) / this.w; if (c < nej) { nej = c; kde = x; } }
      e.style.left = kde + 'px'; od = kde + w + 8;
    }
  }
  /** Zvýrazní prsty, které mají hrát teď. */
  ukazPrsty(s) { if (!this.prsty) return; for (const r of this.el.querySelectorAll('.rukaH')) { const L = r.classList.contains('rL') ? 'L' : 'P', ted = new Set((s?.prsty || []).filter((f, j) => s.ruce?.[j] === L)); r.classList.toggle('hraje1', !!ted.size); for (const q of r.querySelectorAll('.prst')) q.classList.toggle('ted', ted.has(+q.dataset.prst)); } }

  /** rec: věta, která právě zní, se nechá domluvit. */
  panelStart(pauza = false, rec = false) {
    if (!rec) mlc(); this.zastav(); this.nabidka = true; this.vPauze = pauza; if (this.usek) { this.priprav(); this.nove(); this._dia = null; pauza = false; }
    const v = $('.vrstva', this.el), p = this.p, dal = pauza && this.rezim === 'ceka' && this.i > 0 && this.i < this.g.length, hlavni = dal || this.hvezd < 2 ? 'ceka' : 'tempo', misto = profil()?.mista?.[this.klic];
    const R = { ceka: ['zelena', 'snek', dal ? 'Pokračovat' : 'Pomalu', 'hra čeká na každý tón'], spolu: ['fialova', 'kapela', 'Hrát spolu', 'písnička zní nahlas'], tempo: ['cervena', 'metronom', 'V tempu', 's odpočtem'], poslech: ['modra', 'ucho', 'Poslechnout', 'ukázka'] };
    const poradi = this.deti ? [hlavni, ...['ceka', 'tempo', 'spolu', 'poslech'].filter(x => x !== hlavni)] : ['ceka', 'spolu', 'tempo', 'poslech'];
    const vyb = (id, popis, moz, je) => moz.length < 2 ? '' : `<div class="prepinV" role="group" aria-label="${popis}"><small>${popis}</small><span>${moz.map(([k, t]) => `<button data-v="${id}:${k}" class="${String(k) === String(je) ? 'je' : ''}" aria-pressed="${String(k) === String(je)}">${t}</button>`).join('')}</span></div>`;
    v.innerHTML = `<div class="karta start ${this.deti ? 'proDeti' : ''} ${this.vic ? 'sVic' : ''}"><h2>${p.nazev}</h2><p class="puvod">${p.puvod}${this.uprava === 'doprovod' ? ' · akordy' : this.uprava === 'obe' ? ' · obě ruce' : ''}</p>
      <div class="volby">${poradi.map(k => `<button class="velka ${R[k][0]} ${this.deti && k === hlavni ? 'hlavniV' : ''}" data-r="${k}">${ikona(R[k][1])}<b>${R[k][2]}</b><small>${R[k][3]}</small></button>`).join('')}</div>
      ${this.deti || dal || this.nej ? `<div class="podV">${dal ? `<button class="tl usekB" data-v="odzacatku">${ikona('znovu')}Od začátku</button>` : ''}${this.deti ? `<button class="vicV" data-v="vic" aria-expanded="${!!this.vic}">${ikona('nastaveni')}Další volby</button>` : ''}${this.nej ? `<button class="tl usekB" data-v="dal">${this.koncert ? 'Na pódium' : 'Pokračovat'}${ikona('dal')}</button>` : ''}</div>` : ''}
      <div class="nastavV" ${this.deti && !this.vic ? 'hidden' : ''}><label class="tempo">${ikona('snek')}<span>Tempo</span><input type="range" min="40" max="120" step="5" value="${Math.round(this.tempo * 100)}"><output>${Math.round(p.bpm * this.tempo)} BPM</output></label>
        ${vyb('rytmus', 'Rytmus', this.umiRytmy.map(k => [k, RYTMY[k]]), this.rytmus)}${maDelsi(this.zakladP) ? vyb('delka', 'Délka', [[0, this.zakladP.slabik ? 'Jedna sloka' : 'Jednou'], [1, this.zakladP.slabik ? 'Celá' : 'Dvakrát']], this.dlouha ? 1 : 0) : ''}
        ${vyb('napoveda', 'Nápověda', this.uprava === 'doprovod' ? [[0, 'Plná'], [1, 'Menší']] : [[0, 'Plná'], [1, 'Menší'], [2, 'Jen noty']], this.napoveda)}${this.nastroj === 'klavir' ? vyb('prsty', 'Prsty', [[1, 'Ukázat'], [0, 'Skrýt']], this.prsty ? 1 : 0) : ''}
        <button class="tl usekB" data-v="usek">${ikona('znovu')}${misto !== undefined ? `Těžké místo: takt ${misto + 1}` : 'Procvičit úsek'}</button></div></div>`;
    const r = $('input', v); r.oninput = () => { this.tempo = r.value / 100; $('output', v).textContent = Math.round(p.bpm * this.tempo) + ' BPM'; };
    v.classList.add('je');
    v.onclick = e => {
      const c = e.target.closest('[data-v]')?.dataset.v; if (c) { papir(); this.volba(c, misto); return; }
      const b = e.target.closest('[data-r]'); if (!b) return; papir(); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; if (b.dataset.r === 'poslech') this.ukazka(); else if (dal && b.dataset.r === 'ceka') { this.hraje = true; this.deni = cas(); this.ukazCil(); } else this.start(b.dataset.r); };
  }
  zavriOkno() { const v = $('.vrstva', this.el); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; }
  volba(c, misto) {
    const [k, x] = c.split(':'), P = profil(), V = P ? P.vyber ||= {} : {};
    if (k === 'vic') this.vic = !this.vic;
    else if (k === 'odzacatku') { this.zavriOkno(); return this.start(this.rezim); }
    else if (k === 'dal') return this.konec({ hvezdy: this.nej, presnost: this.nejP, rezim: this.rezim });
    else if (k === 'prsty') this.prepniPrsty(x === '1');
    else if (k === 'usek') return misto !== undefined && !this.dlouha ? this.startUsek(misto) : this.vyberUsek();
    else if (k === 'napoveda') { this.napoveda = V['n:' + this.klic] = +x; if (+x > 1) this.ukazNoty = true; this.el.classList.toggle('snotami', this.ukazNoty); this.rozmer(); }
    else { if (k === 'rytmus') { this.rytmus = V['y:' + this.klic] = x; if (x !== 'dolu' && mluvi() && poprve('rytmus')) rekni(RECI.rytmus); } else this.dlouha = x === '1'; this.priprav(); this._dia = null; this.poz = -2; this.nove(); }
    uloz(); this._takt = -1; this.panelStart(this.vPauze, k === 'rytmus');
  }
  /** Pruh taktů: výška a barva ukazují, jak se takt povedl. Klepnutím se vybere úsek. */
  pruhTaktu(ts, od = null) {
    const { od: o0, kolik: k } = od === null ? {} : usek(this.p, this.g, od); return `<div class="takty ${ts.length <= 16 ? 'rada' : ''}" role="group" aria-label="Takty písničky">${ts.map(t => { const z = znamka(t.podil); return `<button class="takt ${z} ${od !== null && t.i >= o0 && t.i < o0 + k ? 'vyber' : ''}" data-t="${t.i}" ${t.podil === null ? 'disabled' : ''} aria-label="Takt ${t.i + 1}${z === 'spatne' ? ', drhne' : z === 'stredne' ? ', skoro' : ''}"><i style="--v:${t.podil === null ? 0 : Math.round(100 - t.podil * 78)}%"></i><b>${t.i + 1}</b></button>`; }).join('')}</div>`;
  }
  vyberUsek() {
    this.nabidka = false;
    const v = $('.vrstva', this.el), ts = takty(this.p, this.g.map(s => ({ ...s, ok: true, om: 0, cek: 0, odch: 0 })), 'ceka', this.deti);
    v.innerHTML = `<div class="karta start"><h2>Procvičit úsek</h2><p>Klepnutím vybrat takt, od kterého se bude opakovat.</p>${this.pruhTaktu(ts)}<div class="volby radek"><button class="tl" data-r="zpet">${ikona('zpet')}Zpět k písničce</button></div></div>`;
    v.classList.add('je'); v.onclick = e => { const t = e.target.closest('[data-t]'), b = e.target.closest('[data-r]'); if (b) { papir(); this.panelStart(); } else if (t && !t.disabled) { papir(); this.startUsek(+t.dataset.t); } };
  }
  /** Opakuje pár taktů: nejdřív se čeká na každý tón, po čistém zahrání se zrychluje. Nejvýš NEJVYS průchodů, skončit jde kdykoli. */
  startUsek(od) {
    const v = $('.vrstva', this.el); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; if (this.usek) this.priprav();
    const zaklad = zakladniTakt(this.p, od), q = usek(this.p, this.g, od), kolik = q.kolik; od = q.od; const u = vyrez(this.p, this.g, od, kolik);
    if (!u.g.length) return this.panelStart(); this.usek = { od, kolik, krok: 0, spatne: 0, pruchod: 1, cil: this.tempo, zaklad }; this.p = u.p; this.g = u.g; this._dia = null; this.dalsiPruchod(true);
  }
  async dalsiPruchod(prvni = false) {
    const u = this.usek; if (!u || !this.bezi) return; const t = TEMPA[u.krok]; this.stitekUseku();
    if (prvni) { this.poz = -1.2; this.nove(); if (mluvi()) { this.ukaz = false; await bublina($('.divak', this.el), RECI.usek, 'pod'); if (this.usek !== u || !this.bezi || $('.vrstva', this.el).classList.contains('je')) return; } }
    this.start(t === null ? 'ceka' : 'tempo', t === null ? null : u.cil * t);
  }
  stitekUseku() { const u = this.usek, e = $('.usekS', this.el); e.hidden = !u; if (u) e.innerHTML = `<b>Takty ${u.od + 1}–${u.od + u.kolik}</b>${TEMPA.map((t, i) => `<i class="${i < u.krok ? 'ma' : i === u.krok ? 'ted' : ''}"></i>`).join('')}<small>${TEMPA[u.krok] === null ? 'pomalu' : Math.round(this.p.bpm * u.cil * TEMPA[u.krok]) + ' BPM'} · ${u.pruchod}. ze ${NEJVYS}</small><button class="dost">Dost</button>`; if (u) $('.dost', e).onclick = () => { papir(); this.zastav(); mlc(); this.konecUseku(false); }; }
  vysledekUseku() {
    this.hraje = false; mik.cekane = null; const u = this.usek, n = this.g.length, ok = cisty({ n, chyb: this.chyb, trefy: this.trefy, rezim: this.rezim, spatne: u.spatne });
    if (ok) { u.krok++; u.spatne = 0; this.cilBarva = u.krok / TEMPA.length; cink(1); if (u.krok >= TEMPA.length) return this.konecUseku(); this.hlaska(u.krok === 1 ? 'Čistě. Teď s tikáním.' : 'Čistě. O kousek rychleji.'); }
    else { u.spatne++; if (u.pruchod < NEJVYS) { if (u.spatne % 2 === 0 && u.krok > 0) { u.krok--; this.hlaska('Ještě jednou pomaleji.', 'seda'); } else this.hlaska('Ještě jednou.', 'seda'); } }
    if (u.pruchod >= NEJVYS) return this.konecUseku(false); u.pruchod++;
    const pokus = this.pokus; setTimeout(() => { if (this.usek === u && this.pokus === pokus && this.bezi && !$('.vrstva', this.el).classList.contains('je')) this.dalsiPruchod(); }, 1300);
  }
  /** Akord zazněl, ale nesedí: napoví, která struna mlčí. Jen když hra čeká, v tempu by to rušilo. */
  naHmat(e) { if (!this.hraje || this.rezim !== 'ceka' || e.uznan || this.g[this.i]?.akord !== e.a) return; this.g[this.i].om++; this.odkryj(); this.hlaska(e.jiny ? 'Zní jiný akord' : `Struna ${this.strunny.jmena[e.nezni]} mlčí`, 'seda'); }
  /** Zapamatuje si, které tóny a výměny akordů drhly. */
  zapisMista() {
    const o = {}; this.g.forEach((s, i) => { const x = this.rezim === 'ceka' ? (s.om || s.cek > (this.deti ? 6 : 4) ? 1 : 0) : s.ok === true ? 0 : 1, pr = this.g[i - 1]?.akord, k = s.akord ? (pr && pr !== s.akord ? `a:${pr}>${s.akord}` : null) : s.tony.length === 1 ? 't:' + s.tony[0] : null; if (k) (o[k] ||= []).push(x); });
    zapisSlabiny(this.nastroj, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length])));
  }
  /** Řádek se strakou uvnitř karty, aby nic nezakrývala. */
  straka(rec, text) { return mluvi() ? `<div class="radaV">${loutka('straka')}<p><b>${rec}</b>${text}</p></div>` : `<p>${text}</p>`; }
  /** drzi: úsek prošel všemi tempy. Jinak se skončilo dřív a místo zůstane zapsané na příště. */
  konecUseku(drzi = true) {
    const u = this.usek, P = profil(), v = $('.vrstva', this.el); if (drzi && P?.mista?.[this.klic] === u.zaklad) { delete P.mista[this.klic]; uloz(); }
    this.nabidka = false; this.priprav(); this.nove(); this._dia = null;
    const rec = obmena(drzi ? RECI.usekHotov : RECI.klid), kam = u.krok > 1 ? `čistě v tempu ${Math.round(this.p.bpm * u.cil * TEMPA[u.krok - 1])} BPM` : u.krok ? 'čistě pomalu' : null; v.innerHTML = `<div class="karta konec"><h2>${drzi ? 'Úsek drží' : 'Pro teď stačí'}</h2>${this.straka(rec, !drzi ? kam ? `Takty ${u.od + 1} až ${u.od + u.kolik} už jdou ${kam}.` : 'K tomuhle místu se dá vrátit kdykoli.' : `Takty ${u.od + 1} až ${u.od + u.kolik} zazněly čistě až v tempu ${Math.round(this.p.bpm * u.cil)} BPM.`)}<div class="volby radek"><button class="tl" data-a="vybrat">Jiný úsek</button><button class="tl" data-a="ceka">${ikona('snek')}Celá pomalu</button><button class="tl hlavni" data-a="tempo">${ikona('metronom')}Celá v tempu</button>${this.nej ? `<button class="tl" data-a="dal">Pokračovat${ikona('dal')}</button>` : ''}</div></div>`;
    v.classList.add('je'); if (mluvi()) rekni(rec);
    v.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; papir(); mlc(); if (b.dataset.a === 'vybrat') return this.vyberUsek(); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; if (b.dataset.a === 'dal') this.konec({ hvezdy: this.nej, presnost: this.nejP, rezim: 'tempo' }); else this.start(b.dataset.a); };
  }
  zastav() { this.hraje = false; this.ukaz = false; if (this.beh) { this.beh.stop(); this.beh = null; ticho(); } }
  start(rezim, tempo = null) {
    if (rezim === 'spolu') return this.spolu();
    this.zastav(); mlc(); this.rezim = rezim; this.nove(); this.hraje = true; this.deni = cas(); this.cilBarva = 0; const bpm = this.p.bpm * (tempo || this.tempo); this.doba = 60 / bpm;
    if (rezim === 'ceka') { this.poz = -1.2; if (this.usek) return; if (this.napoveda && !this.usek && mluvi() && poprve('napoveda')) { bublina($('.divak', this.el), RECI.napoveda, 'pod'); return; } if (this.deti || !profil()?.vyber.pokyn) { rekni(POKYNY.pisen); if (profil()) { profil().vyber.pokyn = 1; uloz(); } } return; }
    // Kapela hraje jen tehdy, když ji neuslyší mikrofon. Jinak zní pouze tikot.
    const sKapelou = !mik.zapnuty || stav().sluchatka, odp = this.p.takt[1] === 8 ? 2 : this.p.takt[0];
    this.beh = hrajPisen(this.p, { clenove: sKapelou ? profil()?.clenove.filter(c => this.uprava === 'doprovod' || !['racek', 'liska', 'veverka'].includes(c)) || [] : [], bpm, nastroj: this.uprava === 'doprovod' && sKapelou ? this.nastroj : null, melodie: true, odpocet: odp, hlidat: false, naKonec: () => {} });
    this.tiky = 0; this.odp = odp;
  }
  /** Písnička zní nahlas po odpočtu a hráč hraje s ní. Mikrofon by slyšel i hru, proto se nehodnotí. */
  spolu() {
    this.zastav(); mlc(); this.nove(); this.rezim = 'spolu'; this.ukaz = true; this.zazni = 0; this.cilBarva = 0; const bpm = this.p.bpm * this.tempo, odp = this.p.takt[1] === 8 ? 2 : this.p.takt[0]; this.doba = 60 / bpm;
    const beh = this.beh = hrajPisen(this.p, { bpm, nastroj: this.nastroj, melodie: true, akordy: this.uprava === 'doprovod' ? this.g : null, bas: this.uprava === 'obe', odpocet: odp, naKonec: () => { if (this.beh === beh && this.bezi) this.konecSpolu(); } });
    this.poz = beh.pozice(); $('.divak .loutka', this.el).classList.toggle('hraje', this.efekty.straka);
  }
  konecSpolu() {
    this.zastav(); this.nabidka = false; this.cilBarva = 1; this.reakceSerie(0); const v = $('.vrstva', this.el);
    if (this.efekty.potlesk) this.stopPotlesk = potlesk();
    v.innerHTML = `<div class="karta konec"><h2>Dohráno spolu</h2><p>Bez hodnocení. Hvězdy se získávají v režimech Pomalu a V tempu.</p>
      <div class="volby radek"><button class="tl" data-a="spolu">${ikona('znovu')}Znovu</button><button class="tl" data-a="ceka">${ikona('snek')}Pomalu</button><button class="tl" data-a="tempo">${ikona('metronom')}V tempu</button>${this.nej ? `<button class="tl hlavni" data-a="dal">${this.koncert ? 'Na pódium' : 'Pokračovat'}${ikona('dal')}</button>` : ''}</div></div>`;
    v.classList.add('je'); v.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; papir(); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; if (b.dataset.a === 'dal') this.konec({ hvezdy: this.nej, presnost: this.nejP, rezim: 'spolu' }); else this.start(b.dataset.a); };
  }
  ukazka() {
    this.zastav(); this.rezim = null; this.nove(); this.ukaz = true; this.poz = -0.2; const bpm = this.p.bpm * this.tempo; this.doba = 60 / bpm;
    const beh = this.beh = hrajPisen(this.p, { bpm, nastroj: this.nastroj, melodie: true, akordy: this.uprava === 'doprovod' ? this.g : null, bas: this.uprava === 'obe', naKonec: () => { if (this.beh === beh && this.bezi) this.panelStart(); } });
  }
  /** Bez plné nápovědy se místo na nástroji ukáže až po chvíli váhání nebo po omylu. */
  odkryj() { if (this.odkryto) return; this.odkryto = true; this.ukazCil(true); }
  ukazCil(odkryt = false) {
    const s = this.g[this.i]; mik.cekane = null; this.ukazPrsty(s); if (!odkryt) this.odkryto = !this.napoveda || !!this.ukaz;
    if (!s) { this.n?.ukaz([]); return; }
    if (s.akord && this.strunny) { this.akt = s.akord; const dal = this.g.slice(this.i).find(x => x.akord !== s.akord)?.akord; const kl = s.akord + '>' + (dal || '') + this.odkryto; if (this._dia !== kl) { this._dia = kl; $('.levak', this.el).innerHTML = `<div class="akordkarta" style="--b:${barva(60 + akordTridy(s.akord)[0])}"><b>${nazevAkordu(s.akord)}</b>${this.odkryto ? diagram(s.akord, this.nastroj) : '<span class="schovano">?</span>'}</div>${dal ? `<div class="dalsi"><small>potom</small><b>${nazevAkordu(dal)}</b></div>` : ''}`; } }
    else if (!this.odkryto) this.n?.ukaz([]);
    else this.n?.ukaz(s.tony.map((m, j) => ({ m, ...(this.prsty && s.prsty?.[j] ? { prst: s.prsty[j], bp: BARVY_PRSTU[s.prsty[j]] } : {}), ...(s.struna !== undefined ? { struna: s.struna } : {}) })));
    const ost = [...new Set(this.p.akordy.map(a => a.a).concat(['C', 'Am', 'F', 'G7', 'G', 'Dm', 'Em']))];
    mik.cekane = s.akord ? { akord: s.akord, ostatni: ost, strun: this.strunny ? this.nastroj : null } : { tony: s.tony };
  }
  naTon(e) {
    if (e.zdroj === 'mik') this.slysel = true;
    if (!this.hraje) return; const t = cas(), s = this.g[this.i];
    if (e.zdroj === 'dotyk' && this.uprava !== 'doprovod') this.n?.stisk(e.m, true);
    if (s?.akord && this.strunny) return;
    if (this.rezim === 'ceka') {
      if (!s) return;
      const m = s.tony.find(x => x === e.m) ?? (this.deti && e.zdroj === 'mik' ? s.tony.find(x => trida(x) === trida(e.m)) : undefined);
      if (m !== undefined) {
        // Stejný tón dvakrát za sebou potřebuje nový úder, ne dozvuk předchozího.
        if (e.zdroj === 'mik' && t - this.poslHit < 0.1) return;
        s.ma.add(m); this.n?.stisk(m, true, s.struna);
        const hotovo = s.tony.every(x => s.ma.has(x)) || (e.zdroj === 'mik' && s.tony.length > 1 && s.ma.has(Math.max(...s.tony)) && s.ma.size >= s.tony.length / 2);
        if (hotovo) this.trefa(s, t);
      } else if (!e.soucasne && t - this.poslHit > 0.35 && !(this.i && this.g[this.i - 1].tony.some(x => trida(x) === trida(e.m)))) this.omyl(e.m);
      return;
    }
    const kdy = this.beh.pozice() - (e.zdroj === 'mik' ? (cas() - e.t + stav().posun) : 0) / this.doba, okno = (this.deti ? 0.34 : 0.24) / this.doba;
    let nej = null; for (const x of this.g) if (x.ok === null && x.tony.includes(e.m) && !x.ma.has(e.m) && Math.abs(x.t - kdy) < okno && (!nej || Math.abs(x.t - kdy) < Math.abs(nej.t - kdy))) nej = x;
    if (nej) { nej.ma.add(e.m); this.n?.stisk(e.m, true, nej.struna); const od = (kdy - nej.t) * this.doba; nej.odch = od; this.posuny.push(od + (e.zdroj === 'mik' ? stav().posun - this.posun0 : 0)); this.zmerPosun(e, od); if (nej.ma.size >= Math.ceil(nej.tony.length / 2)) this.trefa(nej, t); }
    else if (e.zdroj === 'dotyk') { this.navic++; this.n?.stisk(e.m, false); }
  }
  /** Zpoždění mikrofonu se dolaďuje podle toho, jak hráč průměrně trefuje. */
  zmerPosun(e, o) { if (e.zdroj !== 'mik') return; this.odchylky.push(o); if (this.odchylky.length >= 6) { const s = [...this.odchylky].sort((a, b) => a - b), med = s[s.length >> 1], S = stav(), k = S.posunN = (S.posunN || 0) + 1; S.posun = mezi(S.posun + med * (k <= 6 ? 0.5 : 0.08), 0, 0.3); this.odchylky = []; uloz(); } } // po prvních písničkách už se skoro nemění, jinak by zakryl, že hráč spěchá
  naAkord(e) {
    if (e.zdroj === 'mik') this.slysel = true;
    if (!this.hraje || (this.nastroj === 'klavir' && this.uprava !== 'doprovod')) return; const s = this.g[this.i];
    if (e.uder && Math.abs(e.uder - this._uder) < 0.05) return;
    if (this.rezim === 'ceka') { if (s?.akord === e.a) { this._uder = e.uder; this.trefa(s, cas()); } return; }
    const kdy = this.beh.pozice() - (e.zdroj === 'mik' ? cas() - e.t + stav().posun : 0) / this.doba, x = this.g.filter(q => q.ok === null && q.akord === e.a && Math.abs(q.t - kdy) < 0.42 / this.doba).sort((a, b) => Math.abs(a.t - kdy) - Math.abs(b.t - kdy))[0];
    if (x) { this._uder = e.uder; x.odch = (kdy - x.t) * this.doba; this.posuny.push(x.odch + (e.zdroj === 'mik' ? stav().posun - this.posun0 : 0)); this.zmerPosun(e, x.odch); this.trefa(x, cas()); } else if (e.zdroj === 'dotyk') this.navic++;
  }
  reakceSerie(pocet) {
    $('.divak .loutka', this.el).classList.toggle('hraje', this.efekty.straka && pocet >= 3);
    this.tanec?.classList.toggle('tanci', pocet >= 8);
  }
  trefa(s, t) {
    if (this.rezim === 'ceka' && this.i) { const pred = this.g[this.i - 1]; s.cek = Math.max(0, cas() - this.poslHit - (s.t - pred.t) * this.doba); } this.deni = cas(); s.ok = true; this.trefy++; this.serie++; this.max = Math.max(this.max, this.serie); this.poslHit = t; this.cilBarva = this.trefy / this.g.length; this.odezvaZasahu(s);
    if (this.serie % 8 === 0 && !(this.rezim === 'tempo' && this.efekty.rytmus && nacasovani(s.odch, this.deti))) this.hlaska(['Souzní', 'Plynule', 'Přesně', 'Barvy se vracejí'][(this.serie / 8 - 1) % 4]);
    this.reakceSerie(this.serie);
    if (this.rezim === 'ceka') { this.i++; this.ukazCil(); const k = this.pokus; if (this.i >= this.g.length) setTimeout(() => { if (this.hraje && this.pokus === k) this.vysledek(); }, 900); }
  }
  /** Když se dlouho nic neděje, straka poradí. Každou radu jednou za písničku. */
  porad() {
    const nic = mik.zapnuty && !this.slysel, k = nic ? 'neslysim' : this.g[this.i]?.akord && this.strunny ? 'kdeAkord' : { uke: 'kdeUke', kytara: 'kdeUke', klavir: 'kdeKlavir' }[this.nastroj]; this.deni = cas() + 6; this.radila ||= new Set();
    if (!mluvi() || this.radila.has(k)) return; this.radila.add(k); bublina($('.divak', this.el), RECI[k], 'pod');
  }
  omyl(m) { this.deni = cas(); this.chyb++; if (this.g[this.i]) this.g[this.i].om++; this.odkryj(); this.serie = 0; this.reakceSerie(0); this.n?.stisk(m, false); const cil = this.g[this.i];
    const rada = this.efekty.rada && cil?.tony.length === 1 && !cil.akord && !this.napoveda ? ' · Zkus ' + nazev(cil.tony[0]) : '';
    this.hlaska('Zaznělo ' + nazev(m) + rada, 'seda'); }
  hlaska(t, k = '') { const e = $('.hlaska', this.el); e.textContent = t; e.className = 'hlaska ' + k; void e.offsetWidth; e.classList.add('je'); }
  misto(s, j = 0) { // Střed místa dopadu ve hřišti.
    if (this.nastroj === 'klavir') { const k = this.n.kde(s.tony[j], this.c); return { x: k.x + k.w / 2, y: this.v - 6 }; }
    if (s.akord) return { x: this.hrana, y: this.v / 2 };
    const q = s.struna !== undefined ? s.struna : mistoTonu(this.nastroj, s.tony[j], this.p.otevrena).struna; return { x: this.hrana, y: this.n.kdeStruna(q, this.c).y };
  }
  odezvaZasahu(s) {
    const { papirky, hvezdy, presne, rytmus } = this.efekty;
    const odch = this.rezim === 'tempo' ? nacasovani(s.odch, this.deti) : null;
    if (rytmus && odch) this.hlaska(odch < 0 ? 'Moc brzy' : 'Pozdě', 'casovani');
    if (!papirky && !hvezdy && !(presne && odch === 0)) return;
    (s.tony.length ? s.tony : [60 + akordTridy(s.akord)[0]]).forEach((m, j) => {
      const q = this.misto(s, s.tony.length ? j : 0);
      if (presne && odch === 0) this.zablesky.push({ ...q, vek: 0 });
      const n = papirky ? 14 : hvezdy ? 2 : 0;
      for (let i = 0; i < n; i++) this.papirky.push({
        ...q, vx: (Math.random() - .5) * 320, vy: -120 - Math.random() * 260,
        r: Math.random() * 6, vr: (Math.random() - .5) * 14, z: 1,
        hvezda: hvezdy && (!papirky || i % 7 === 0),
        b: i % 3 ? barva(m) : '#FBFBF7', s: 5 + Math.random() * 8
      });
    });
  }

  smycka(ted) {
    if (!this.bezi) return; requestAnimationFrame(this.smycka); const dt = Math.min(0.05, (ted - (this._t || ted)) / 1000); this._t = ted;
    if (this.hraje && this.rezim === 'ceka') { if (cas() - this.deni > 14) this.porad(); if (!this.odkryto && cas() - this.deni > (this.deti ? 3 : this.napoveda > 1 ? 5 : 3.5) + this.g[Math.max(0, this.i - 1)]?.d * this.doba) this.odkryj(); const s = this.g[this.i], cil = s ? s.t : this.p.delka + 0.5; if (this.poz < cil) this.poz = Math.min(cil, this.poz + dt * Math.max(1.4, (cil - this.poz) * 5)); }
    else if (this.beh && (this.hraje || this.ukaz)) {
      this.poz = this.beh.pozice();
      if (this.hraje) {
        while (this.tiky < this.p.delka && this.tiky * 1 <= this.poz + 0.4) { if (mik.zapnuty && !stav().sluchatka) tik(this.beh.zacatek + this.tiky * this.doba, this.tiky % this.p.vTaktu === 0); this.tiky += this.p.takt[1] === 8 ? 1.5 : 1; }
        const okno = (this.deti ? 0.36 : 0.26) / this.doba + (mik.zapnuty ? 0.45 / this.doba : 0);
        for (const s of this.g) if (s.ok === null && s.t < this.poz - okno) { s.ok = false; this.serie = 0; this.reakceSerie(0); }
        const j = this.g.findIndex(s => s.ok === null && s.t > this.poz - okno); if (j !== this.i) { this.i = j < 0 ? this.g.length : j; this.ukazCil(); }
        if (this.poz > this.p.delka + 0.6) { this.hraje = false; this.beh = null; this.vysledek(); }
      } else if (this.rezim === 'spolu') {
        while (this.zazni < this.g.length && this.g[this.zazni].t <= this.poz) { const s = this.g[this.zazni++]; s.tony.forEach(m => this.n?.stisk(m, true, s.struna)); }
        // Hned po zaznění tónu se ukáže další, aby byl čas přichystat prsty.
        const j = this.g.findIndex(s => s.t > this.poz - 0.12 / this.doba); if (j !== this.i && j >= 0) { this.i = j; this.ukazCil(); mik.cekane = null; } this.cilBarva = mezi(this.poz / this.p.delka, 0, 1);
      } else { const j = this.g.findIndex(s => s.t + s.d > this.poz + 0.02); if (j >= 0 && j !== this.i && this.g[j].t <= this.poz + 0.05) { this.i = j; this.ukazCil(); mik.cekane = null; this.g[j].tony.forEach(m => this.n?.stisk(m, true, this.g[j].struna)); } }
    }
    this.barevnost += (this.cilBarva - this.barevnost) * Math.min(1, dt * 3); this.kresliSvet(); this.kresli(dt); this.pruh();
    if (ted % 6 < 1) $('.mikst', this.el).style.setProperty('--h', mezi(mik.hladina * 9, 0, 1));
    $('.mikst', this.el).classList.toggle('je', mik.zapnuty);
  }
  kresliSvet() { if (!this.obr || Math.abs(this.barevnost - this._sv) < 0.004) return; this._sv = this.barevnost; const c = this.sv, w = c.width = 1280, v = c.height = Math.round(1280 * innerHeight / innerWidth), x = c.getContext('2d'), k = Math.max(w / 1600, v / 900), a = [(w - 1600 * k) / 2, (v - 900 * k) / 2, 1600 * k, 900 * k]; x.drawImage(this.obr[0], ...a); x.globalAlpha = this.barevnost; x.drawImage(this.obr[1], ...a); x.globalAlpha = 1; }
  /** Noty a text aktuálního řádku. */
  pruh() {
    const T = this.p.vTaktu, k = Math.floor(Math.max(0, this.hraje && this.rezim === 'ceka' ? this.g[Math.min(this.i, this.g.length - 1)].t : this.poz) / T + 1e-6), r = Math.floor(k / 2) * 2, stopa = `${r}:${this.i}`;
    if (stopa === this._takt) return; this._takt = stopa;
    const od = r * T, po = od + 2 * T, uv = this.g.filter(s => s.t >= od - 1e-6 && s.t < po - 1e-6), ted = this.g[this.i];
    if (this.ukazNoty) {
      const zdroj = this.p.noty.filter(n => n.t >= od - 1e-6 && n.t < po - 1e-6), ns = []; let t = od; const mez = x => { if (x > t + 0.01) { ns.push({ m: null, d: x - t }); t = x; } };
      for (const n of zdroj) { if (t < od + T - 0.01 && n.t >= od + T - 0.01) { mez(od + T); ns.push({ cara: true }); } mez(n.t); ns.push({ m: n.m, d: n.d, stav: ted && Math.abs(ted.t - n.t) < 1e-6 ? 'ted' : ted && n.t < ted.t ? 'hotovo' : '' }); t = n.t + n.d; }
      const bas = zdroj.length && zdroj.every(n => n.m < 60); $('.osnovy', this.el).innerHTML = osnova(ns, { sirka: 620, klic: bas ? 'F' : 'G', takt: this.p.takt, barevne: this.napoveda < 2 });
    }
    const sl = $('.slova', this.el); if (this.p.slabik) sl.innerHTML = this.p.noty.filter(n => n.t >= od - 1e-6 && n.t < po - 1e-6).map(n => { const s = n.slabika === '_' ? '' : (n.slabika || ''); return `<span class="${ted && n.t < ted.t - 1e-6 ? 'byla' : ted && Math.abs(n.t - ted.t) < 1e-6 ? 'ted' : ''}">${s.endsWith('-') ? s.slice(0, -1) + '<i>-</i>' : s + ' '}</span>`; }).join(''); else sl.textContent = '';
  }
  blok(x, y, w, v, m, text, stav, horni, seda = this.napoveda > 1 && !this.ukaz && m !== null) {
    if (!(w > 7 && v > 7)) return; // plátno ještě (nebo už) nemá rozměr
    const c = this.x, r = Math.min(10, w / 3, v / 3), zr = stav === false; const kryti = c.globalAlpha; c.globalAlpha = zr ? 0.35 : kryti;
    c.fillStyle = 'rgba(8,12,36,.38)'; c.beginPath(); c.roundRect(x + 2, y + 4, w, v, r); c.fill();
    c.fillStyle = zr ? '#c9cfe0' : '#fff6e0'; c.beginPath(); c.roundRect(x, y, w, v, r); c.fill();
    c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, v - 5, Math.max(1, r - 1)); c.fillStyle = zr ? '#8a93b2' : seda ? '#dfe5f2' : barva(m); c.fill();
    if (zrno) { c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha *= 0.75; c.translate(x, y); c.fillStyle = zrno; c.fill(); c.restore(); }
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(x + 3, y + 3, w - 6, 2.5, 2); c.fill();
    c.fillStyle = [4, 3, 2].includes(trida(m)) && !zr ? '#1a2138' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.min(26, w * 0.62, v * 0.72)}px Bagel`; c.fillText(text, x + (horni ? Math.min(w, v) / 2 : w / 2), horni ? y + v / 2 + 1 : y + v - Math.min(18, v / 2) + 1); c.globalAlpha = kryti;
  }
  /** Barevné kolečko s číslem prstu na papírku. */
  kolecko(x, y, r, f) { const c = this.x; if (r < 5) return; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r + 2, 0, 7); c.fill(); c.fillStyle = BARVY_PRSTU[f]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `${r * 1.35}px Bagel`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f, x, y + 1); }
  kresli(dt) {
    const c = this.x, k = this.nastroj === 'klavir'; c.clearRect(0, 0, this.w, this.v);
    const T = this.p.vTaktu, y0 = Math.ceil(this.poz / T);
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; for (let b = y0; b * T < this.poz + 9; b++) { const q = (b * T - this.poz) * this.pxd; c.beginPath(); if (k) { c.moveTo(0, this.v - q); c.lineTo(this.w, this.v - q); } else { c.moveTo(this.hrana + q, 6); c.lineTo(this.hrana + q, this.v - 6); } c.stroke(); }
    const N = this.strunny?.struny.length;
    if (this.uprava === 'doprovod' && this.strunny) for (let s = 0; s < N; s++) { const y = this.v * (N > 4 ? 0.17 + s * 0.135 : 0.2 + s * 0.2); c.strokeStyle = 'rgba(251,241,218,.4)'; c.lineWidth = this.strunny.sily[s]; c.beginPath(); c.moveTo(0, y); c.lineTo(this.w, y); c.stroke(); c.fillStyle = 'rgba(251,241,218,.85)'; c.font = '15px Bagel'; c.textAlign = 'center'; c.fillText(this.strunny.jmena[s], 13, y - (N > 4 ? 7 : 9)); }
    if (!k) { if (this.n) for (let s = 0; s < N; s++) { const q = this.n.kdeStruna(s, this.c); c.strokeStyle = 'rgba(251,241,218,.6)'; c.lineWidth = this.strunny.sily[s]; c.beginPath(); c.moveTo(0, q.y); c.lineTo(this.w, q.y); c.stroke(); } c.fillStyle = 'rgba(249,213,107,.9)'; c.beginPath(); c.roundRect(this.hrana - 3, 4, 6, this.v - 8, 3); c.fill(); }
    for (let i = 0; i < this.g.length; i++) {
      const s = this.g[i], q = (s.t - this.poz) * this.pxd; if (s.ok === true || q > (k ? this.v : this.w) + 40 || q + s.d * this.pxd < -60) continue; const ted = i === this.i && (this.hraje || this.rezim === 'spolu');
      c.globalAlpha = this.efekty.daleko && i > this.i + 1 && s.ok === null ? .75 : 1;
      if (s.akord && !k) { const w = Math.min(this.pxd * s.d * 0.86, 96), v = this.v * 0.74, x = this.hrana + q - (ted ? 6 : 0), m = 60 + akordTridy(s.akord)[0]; this.blok(x, this.v * 0.13, w, v, m, '', s.ok, false, false); c.fillStyle = [2, 4].includes(trida(m)) ? '#1a2138' : '#fff'; c.font = `${Math.min(40, w * 0.5)}px Bagel`; c.fillText(nazevAkordu(s.akord), x + w / 2, this.v * 0.42); c.strokeStyle = c.fillStyle; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); const X = x + w / 2, Y = this.v * 0.56, Z = this.v * 0.76; const S = Math.min(10, w * 0.22), [k1, k2] = s.nahoru ? [Z, Y] : [Y, Z], sm = s.nahoru ? 1 : -1; c.moveTo(X, k1); c.lineTo(X, k2); c.moveTo(X - S, k2 + sm * 11); c.lineTo(X, k2); c.lineTo(X + S, k2 + sm * 11); c.stroke(); continue; }
      s.tony.forEach((m, j) => {
        if (k) { const z = this.n.kde(m, this.c); if (!z) return; const d = j && s.basD ? s.basD : s.d, v = Math.max(16, d * this.pxd - 5), y = this.v - q - v; const f = this.prsty && !s.ma.has(m) && s.ok !== false && s.prsty?.[j], bezj = this.napoveda && !this.ukaz || f && v < 56; this.blok(z.x + 2, y, z.w - 4, v, m, s.ma.has(m) ? '✓' : bezj ? '' : nazev(m), s.ok); if (f) this.kolecko(z.x + z.w / 2, bezj ? y + v - Math.min(17, v / 2) : y + v - 45, Math.min(13, z.w * 0.36, v * 0.44), f); if (ted) { c.strokeStyle = '#FBE08C'; c.lineWidth = 4; c.beginPath(); c.roundRect(z.x, y - 2, z.w, v + 4, 11); c.stroke(); } }
        else { const st = s.struna !== undefined ? s.struna : mistoTonu(this.nastroj, m, this.p.otevrena).struna, y = this.n.kdeStruna(st, this.c), v = Math.min(46, y.h * 0.84), w = Math.max(v, s.d * this.pxd - 6), pr = m - this.strunny.struny[st]; this.blok(this.hrana + q, y.y - v / 2, w, v, m, this.napoveda > 1 && !this.ukaz ? '' : String(pr), s.ok, true); if (w > v * 1.9 && (!this.napoveda || this.ukaz)) { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `${v * 0.42}px Bagel`; c.fillText(nazev(m), this.hrana + q + v * 1.35, y.y + 1); } if (ted) { c.strokeStyle = '#FBE08C'; c.lineWidth = 4; c.beginPath(); c.roundRect(this.hrana + q - 2, y.y - v / 2 - 2, w + 4, v + 4, 11); c.stroke(); } }
      });
    }
    c.globalAlpha = 1;
    if (this.zablesky.length) {
      c.save();
      for (const z of this.zablesky) {
        z.vek += dt;
        c.globalAlpha = Math.max(0, 1 - z.vek / .26);
        c.strokeStyle = '#ffdb69';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(z.x, z.y, 13 + z.vek * 95, 0, 2 * Math.PI);
        c.stroke();
      }
      c.restore();
      this.zablesky = this.zablesky.filter(z => z.vek < .26);
    }
    for (const p of this.papirky) { p.z -= dt * 1.1; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; c.save(); c.globalAlpha = Math.max(0, p.z); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.b; if (p.hvezda) {
      c.fillStyle = '#ffdb69';
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5, r = p.s * (i % 2 ? .4 : .95);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
    } else c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66 * Math.abs(Math.cos(p.r * 1.7)) + 1); c.restore(); }
    this.papirky = this.papirky.filter(p => p.z > 0); c.globalAlpha = 1;
  }
  vysledek() {
    if (!this.bezi) return; this.zapisMista(); if (this.usek) return this.vysledekUseku(); this.hraje = false; this.nabidka = false; mik.cekane = null; const n = this.g.length, pr = this.rezim === 'ceka' ? Math.max(0, 1 - this.chyb / n) : Math.max(0, this.trefy - this.navic * 0.5) / n; // údery mimo ubírají, aby se nevyplatilo klepat naslepo
    const hv = this.rezim === 'ceka' ? (pr >= 0.85 ? 2 : 1) : pr >= 0.88 ? 3 : pr >= 0.65 ? 2 : pr >= 0.35 ? 1 : 0; this.cilBarva = Math.max(pr, 0.3); this.nej = Math.max(this.nej || 0, hv); this.nejP = Math.max(this.nejP || 0, this.rezim === 'tempo' ? pr : 0);
    const ts = takty(this.p, this.g, this.rezim, this.deti), misto = tezke(this.p, ts), ten = this.rezim === 'tempo' && (!mik.zapnuty || (stav().posunN || 0) > 6) ? tendence(this.posuny, this.deti) : null, P = profil();
    if (P) { P.mista ||= {}; if (misto !== null) P.mista[this.klic] = zakladniTakt(this.p, misto); else delete P.mista[this.klic]; uloz(); }
    const mistoU = misto === null ? null : usek(this.p, this.g, misto), konecM = mistoU && mistoU.od + mistoU.kolik, v = $('.vrstva', this.el), rada = ten ? { spech: 'Tóny chodí o kousek dřív než tikání.', zpozdeni: 'Tóny chodí o kousek později než tikání.' }[ten] : misto !== null ? `Nejvíc to drhne v taktech ${mistoU.od + 1} až ${konecM}.` : hv >= 3 ? 'Písnička má všechny barvy.' : this.rezim === 'ceka' ? 'Třetí hvězda se získá hraním v tempu.' : hv ? 'Pro další hvězdu pomůže o kousek pomalejší tempo.' : POKYNY.znovu;
    const rec = obmena(ten && Math.random() < 0.7 ? RECI.rozbor[ten] : misto !== null && hv < 3 && Math.random() < 0.6 ? RECI.rozbor.misto : this.rezim === 'ceka' && hv === 2 ? [...RECI.hvezdy[2], RECI.tempo] : RECI.hvezdy[hv]);
    this.reakceSerie(0);
    if (hv && this.efekty.potlesk) this.stopPotlesk = potlesk();
    if (hv) cink(hv + 1); v.innerHTML = `<div class="karta konec"><h2>${hv && this.efekty.potlesk ? '<span aria-hidden="true" class="potleskH">👏</span>' : ''}${hv ? 'Dohráno' : 'Skoro'}</h2><div class="hvezdy">${[1, 2, 3].map(i => `<span class="${i <= hv ? 'ma' : ''}" style="--i:${i}">${ikona('hvezda')}</span>`).join('')}</div>
      <p class="cisla">${this.rezim === 'tempo' ? `<b>${Math.round(pr * 100)} %</b> trefených` : `<b>${this.chyb}</b> ${this.chyb === 1 ? 'omyl' : this.chyb > 1 && this.chyb < 5 ? 'omyly' : 'omylů'}`} · nejdelší řada <b>${this.max}</b></p>${this.straka(rec, rada)}${misto !== null || ten ? this.pruhTaktu(ts, misto) : ''}
      <div class="volby radek">${misto !== null ? `<button class="tl" data-a="usek">${ikona('lupa')}Procvičit</button>` : ''}<button class="tl" data-a="znovu">${ikona('znovu')}Znovu</button>${this.rezim === 'ceka' || hv < 3 ? `<button class="tl" data-a="tempo">${ikona('metronom')}V tempu</button>` : ''}<button class="tl hlavni" data-a="dal" ${this.nej ? '' : 'hidden'}>${this.koncert ? 'Na pódium' : 'Pokračovat'}${ikona('dal')}</button></div></div>`;
    v.classList.add('je'); if (mluvi()) rekni(rec);
    v.onclick = e => { const t = e.target.closest('[data-t]'); if (t && !t.disabled) { papir(); return this.startUsek(+t.dataset.t); } const b = e.target.closest('[data-a]'); if (!b) return; papir(); mlc(); if (b.dataset.a === 'usek') return this.startUsek(misto); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; if (b.dataset.a === 'dal') this.konec({ hvezdy: this.nej, presnost: this.nejP, rezim: this.rezim }); else this.start(b.dataset.a === 'tempo' ? 'tempo' : this.rezim); };
  }
  konec(r) { if (!this.bezi) return; this.bezi = false; this.hraje = false; this.beh?.stop(); ticho(); mlc(); mik.cekane = null; this.odhlas.forEach(f => f()); removeEventListener('resize', this.naRozmer); this.hlidac.disconnect(); this.el.remove(); this.vyres(r); }
}
