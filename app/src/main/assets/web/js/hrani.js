// Hraní písně: papírky plují k nástroji. Buď hra čeká na každý tón, nebo běží v tempu.
import { h, $, bus, mezi } from './util.js';
import { barva, tmava, nazev, nazevAkordu, stupen, naHmatnik, akordTridy, KLAVIR_AKORDY, UKE_AKORDY, trida, prstUke, zaklad } from './nauka.js';
import { pisen as dejPisen } from './pisne.js';
import { vytvorNastroj, plochaBrnkani, stitekCo } from './nastroj.js';
import { zvuk, cas, ton, akord, hrajPisen, tik, cink, ticho, papir } from './zvuk.js';
import { mik } from './mikrofon.js';
import { osnova } from './noty.js';
import { diagram } from './kresby.js';
import { loutka } from './loutky.js';
import { stav, dite, profil, uloz } from './stav.js';
import { bublina, vykoukni, mluvi, obmena } from './pruvodce.js';
import { RECI } from './reci.js';
import { rekni, mlc } from './hlas.js';
import { POKYNY } from './obsah.js';
import { obrazSceny } from './svet.js';
import { ikona } from './ikony.js';

/** Převede píseň na skupiny současných tónů podle úpravy. */
export function skupiny(p, nastroj, uprava, deti) {
  if (uprava === 'doprovod') {
    const krok = p.takt[1] === 8 ? 1.5 : deti ? (p.vTaktu === 3 ? 3 : 2) : 1, g = [];
    p.akordy.forEach(a => { for (let t = 0; t < a.d - 1e-6; t += krok) g.push({ t: a.t + t, d: Math.min(krok, a.d - t), akord: a.a, tony: nastroj === 'klavir' ? KLAVIR_AKORDY[a.a].tony : [] }); });
    return g;
  }
  // Prst podle pětiprstové polohy, když se celá melodie vejde do pěti bílých kláves.
  const pravy = p.noty.filter(n => n.m >= 60).map(n => stupen(n.m)), levy = p.noty.filter(n => n.m < 60).map(n => stupen(n.m));
  const pz = pravy.length ? Math.min(...pravy) : 0, pr = pravy.length && Math.max(...pravy) - pz <= 4, lz = levy.length ? Math.max(...levy) : 0, lr = levy.length && lz - Math.min(...levy) <= 4;
  const zakP = pz === 36 || pz === 35 ? 35 : pz, zakL = lz <= 32 ? 32 : lz;
  const prst = n => nastroj === 'uke' ? undefined : n.prst || (n.m >= 60 ? (pr && stupen(n.m) - zakP <= 4 ? stupen(n.m) - zakP + 1 : undefined) : (lr ? zakL - stupen(n.m) + 1 : undefined));
  const g = p.noty.map(n => ({ t: n.t, d: n.d, tony: [n.m], prsty: [prst(n)], slabika: n.slabika, struna: n.struna }));
  if (uprava === 'obe') for (const a of p.akordy) { const b = 48 + zaklad(a.a), k = b > 55 ? b - 12 : b, x = g.find(s => Math.abs(s.t - a.t) < 1e-6); if (x) { x.tony.push(k); x.prsty.push(undefined); x.basD = a.d; } else g.push({ t: a.t, d: a.d, tony: [k], prsty: [undefined] }); }
  return g.sort((a, b) => a.t - b.t);
}

// Zrno papíru pro padající papírky.
let zrno = null; if (globalThis.Image) { const i = new Image(); i.onload = () => { zrno = document.createElement('canvas').getContext('2d').createPattern(i, 'repeat'); }; i.src = 'grafika/veci/zrno.webp'; }

export class Hrani {
  /** Vrací slib s {hvezdy, presnost, rezim} nebo null při odchodu. */
  constructor(kam, { pisen, nastroj, uprava = 'melodie', koncert = false, scena = 'jeviste', nadpis }) {
    this.p = dejPisen(pisen, nastroj); this.nastroj = nastroj; this.uprava = uprava; this.koncert = koncert; this.scena = scena; this.deti = dite();
    this.g = skupiny(this.p, nastroj, uprava, this.deti); this.rezim = 'ceka'; this.tempo = this.deti ? 0.7 : 0.8; this.ukazNoty = !this.deti;
    this.el = h(`<section class="obr hrani ${nastroj} ${uprava}">
      <canvas class="svet"></canvas><div class="zatmeni"></div>
      <header class="lista"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button><h1>${nadpis || this.p.nazev}</h1>${nastroj === 'uke' ? stitekCo(...(uprava === 'doprovod' ? ['vse', 'Všechny struny najednou'] : ['jedna', 'Po jedné struně']), true) : ''}<div class="divak">${loutka('straka')}</div><span class="mikst" title="Mikrofon"></span><button class="kulate maly noty" aria-label="Noty">${ikona('noty')}</button><button class="kulate maly pauza" aria-label="Pauza">${ikona('pauza')}</button></header>
      <div class="osnovy"></div><div class="slova"></div>
      <div class="hriste"><div class="levak"></div><div class="draha"><canvas></canvas><div class="hlaska"></div></div></div>
      <div class="dole-nastroj"></div>
      <div class="vrstva"></div></section>`);
    kam.append(this.el);
    this.c = $('.draha canvas', this.el); this.x = this.c.getContext('2d'); this.papirky = []; this.slib = new Promise(r => { this.vyres = r; });
    this.postavNastroj(); this.odhlas = [bus.na('ton', e => this.naTon(e)), bus.na('akord', e => this.naAkord(e))];
    $('.zpet', this.el).onclick = () => this.konec(this.nej ? { hvezdy: this.nej, presnost: this.nejP, rezim: this.rezim, odchod: true } : null); // získané hvězdy odchodem nezmizí
    $('.pauza', this.el).onclick = () => this.panelStart(true);
    $('.noty', this.el).onclick = () => { this.ukazNoty = !this.ukazNoty; this.el.classList.toggle('snotami', this.ukazNoty); this.rozmer(); this._takt = -1; };
    this.el.classList.toggle('snotami', this.ukazNoty);
    this.rozmer(); this.naRozmer = () => this.rozmer(); addEventListener('resize', this.naRozmer); this.hlidac = new ResizeObserver(this.naRozmer); this.hlidac.observe($('.draha', this.el));
    this.sv = $('.svet', this.el); this.barevnost = 0; this.cilBarva = 0; this.nactiSvet();
    this.poz = -2; this.i = 0; this.nove(); this.bezi = true; this.smycka = this.smycka.bind(this); requestAnimationFrame(this.smycka);
    this.panelStart();
  }
  postavNastroj() {
    if (this.nastroj === 'klavir') {
      const m = this.g.flatMap(s => s.tony); this.n = vytvorNastroj('klavir', $('.dole-nastroj', this.el), { od: Math.min(...m), po: Math.max(...m), min: this.deti ? 8 : 10 });
    } else {
      const v = this.g.flatMap(s => s.tony).map(m => naHmatnik(m, this.p.otevrena)?.prazec || 0), max = Math.max(...v, 0);
      if (this.uprava === 'doprovod') { this.el.classList.add('sakordy'); this.n = null; this.akt = this.g[0].akord; }
      else { const sAk = !!this.p.struny; if (sAk) this.el.classList.add('vybrnk'); this.n = vytvorNastroj('uke', $('.levak', this.el), { prazcu: Math.max(4, max), volnaG: this.p.otevrena }); }
      if (this.uprava === 'doprovod') plochaBrnkani($('.draha', this.el), nah => this.brnkni(nah));
    }
  }
  brnkni(nahoru) { const a = this.g[this.i]?.akord; if (!a || !(this.hraje || (this.ukaz && this.rezim === 'spolu'))) return; akord('uke', a, cas(), 1.3, { nahoru, hrac: true }); zvuk.hrajeDo = Math.max(zvuk.hrajeDo, cas() + 0.35); bus.vysli('akord', { a, t: cas(), zdroj: 'dotyk', uder: cas() }); }
  async nactiSvet() { const [a, b] = await Promise.all([obrazSceny(this.scena, false), obrazSceny(this.scena, true)]); this.obr = [a, b]; this._sv = -1; }
  rozmer() {
    const d = $('.draha', this.el), r = d.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.v = r.height; this.c.width = r.width * q; this.c.height = r.height * q; this.x.setTransform(q, 0, 0, q, 0, 0); this._sv = -1;
    if (this.nastroj === 'klavir') this.pxd = this.v / (this.deti ? 3.6 : 4.6); else this.pxd = this.w / (this.uprava === 'doprovod' ? 5.2 : this.deti ? 5 : 6.5) * (this.p.vTaktu === 1.5 ? 2 : 1);
    if (this.nastroj === 'klavir') this.pxd = mezi(34 / Math.min(...this.g.map(s => s.d)), this.pxd, this.v / 1.8);
    this.hrana = this.nastroj === 'klavir' ? this.v : 34;
  }
  nove() { this.i = 0; this.chyb = 0; this.trefy = 0; this.navic = 0; this.serie = 0; this.max = 0; this.g.forEach(s => { s.ok = null; s.ma = new Set(); }); this.odchylky = []; this.poslHit = -9; this._takt = -1; this._uder = 0; this.ukazCil(); }

  panelStart(pauza = false) {
    mlc(); this.zastav();
    const v = $('.vrstva', this.el), p = this.p;
    v.innerHTML = `<div class="karta start"><h2>${p.nazev}</h2><p class="puvod">${p.puvod}${this.uprava === 'doprovod' ? ' · akordy' : this.uprava === 'obe' ? ' · obě ruce' : ''}</p>
      <div class="volby"><button class="velka zelena" data-r="ceka">${ikona('snek')}<b>${pauza && this.rezim === 'ceka' ? 'Pokračovat' : 'Pomalu'}</b><small>hra čeká na každý tón</small></button>
      <button class="velka fialova" data-r="spolu">${ikona('kapela')}<b>Hrát spolu</b><small>písnička zní nahlas</small></button>
      <button class="velka cervena" data-r="tempo">${ikona('metronom')}<b>V tempu</b><small>s odpočtem</small></button>
      <button class="velka modra" data-r="poslech">${ikona('ucho')}<b>Poslechnout</b><small>ukázka</small></button></div>
      <label class="tempo">Tempo <input type="range" min="40" max="120" step="5" value="${Math.round(this.tempo * 100)}"><output>${Math.round(p.bpm * this.tempo)} BPM</output></label></div>`;
    const r = $('input', v); r.oninput = () => { this.tempo = r.value / 100; $('output', v).textContent = Math.round(p.bpm * this.tempo) + ' BPM'; };
    v.classList.add('je');
    v.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; papir(); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; if (b.dataset.r === 'poslech') this.ukazka(); else if (pauza && b.dataset.r === 'ceka' && this.rezim === 'ceka' && this.i < this.g.length) { this.hraje = true; this.deni = cas(); this.ukazCil(); } else this.start(b.dataset.r); };
  }
  zastav() { this.hraje = false; this.ukaz = false; if (this.beh) { this.beh.stop(); this.beh = null; ticho(); } }
  start(rezim) {
    if (rezim === 'spolu') return this.spolu();
    this.zastav(); mlc(); this.rezim = rezim; this.nove(); this.hraje = true; this.deni = cas(); this.cilBarva = 0; const bpm = this.p.bpm * this.tempo; this.doba = 60 / bpm;
    if (rezim === 'ceka') { this.poz = -1.2; if (this.deti || !profil()?.vyber.pokyn) { rekni(POKYNY.pisen); if (profil()) { profil().vyber.pokyn = 1; uloz(); } } return; }
    // Kapela hraje jen tehdy, když ji neuslyší mikrofon. Jinak zní pouze tikot.
    const sKapelou = !mik.zapnuty || stav().sluchatka, odp = this.p.takt[1] === 8 ? 2 : this.p.takt[0];
    this.beh = hrajPisen(this.p, { clenove: sKapelou ? profil()?.clenove.filter(c => this.uprava === 'doprovod' || !['racek', 'liska', 'veverka'].includes(c)) || [] : [], bpm, nastroj: this.uprava === 'doprovod' && sKapelou ? this.nastroj : null, melodie: true, odpocet: odp, hlidat: false, naKonec: () => {} });
    this.tiky = 0; this.odp = odp;
  }
  /** Písnička zní nahlas po odpočtu a hráč hraje s ní. Mikrofon by slyšel i hru, proto se nehodnotí. */
  spolu() {
    this.zastav(); mlc(); this.nove(); this.rezim = 'spolu'; this.ukaz = true; this.zazni = 0; this.cilBarva = 0; const bpm = this.p.bpm * this.tempo, odp = this.p.takt[1] === 8 ? 2 : this.p.takt[0]; this.doba = 60 / bpm;
    const beh = this.beh = hrajPisen(this.p, { bpm, nastroj: this.nastroj, melodie: true, akordy: this.uprava === 'doprovod' ? this.g : null, bas: this.uprava === 'obe', odpocet: odp, naKonec: () => { if (this.beh === beh && this.bezi) this.konecSpolu(); } });
    this.poz = beh.pozice(); $('.divak .loutka', this.el).classList.add('hraje');
  }
  konecSpolu() {
    this.zastav(); this.cilBarva = 1; $('.divak .loutka', this.el).classList.remove('hraje'); const v = $('.vrstva', this.el);
    v.innerHTML = `<div class="karta konec"><h2>Dohráno spolu</h2><p>Bez hodnocení. Hvězdy se získávají v režimech Pomalu a V tempu.</p>
      <div class="volby radek"><button class="tl" data-a="spolu">${ikona('znovu')}Znovu</button><button class="tl" data-a="ceka">${ikona('snek')}Pomalu</button><button class="tl" data-a="tempo">${ikona('metronom')}V tempu</button>${this.nej ? `<button class="tl hlavni" data-a="dal">${this.koncert ? 'Na pódium' : 'Pokračovat'}${ikona('dal')}</button>` : ''}</div></div>`;
    v.classList.add('je'); v.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; papir(); v.classList.remove('je'); v.innerHTML = ''; v.onclick = null; if (b.dataset.a === 'dal') this.konec({ hvezdy: this.nej, presnost: this.nejP, rezim: 'spolu' }); else this.start(b.dataset.a); };
  }
  ukazka() {
    this.zastav(); this.rezim = null; this.nove(); this.ukaz = true; this.poz = -0.2; const bpm = this.p.bpm * this.tempo; this.doba = 60 / bpm;
    const beh = this.beh = hrajPisen(this.p, { bpm, nastroj: this.nastroj, melodie: true, akordy: this.uprava === 'doprovod' ? this.g : null, bas: this.uprava === 'obe', naKonec: () => { if (this.beh === beh && this.bezi) this.panelStart(); } });
  }
  ukazCil() {
    const s = this.g[this.i]; mik.cekane = null;
    if (!s) { this.n?.ukaz([]); return; }
    if (s.akord && this.nastroj === 'uke') { this.akt = s.akord; const dal = this.g.slice(this.i).find(x => x.akord !== s.akord)?.akord; const kl = s.akord + '>' + (dal || ''); if (this._dia !== kl) { this._dia = kl; $('.levak', this.el).innerHTML = `<div class="akordkarta" style="--b:${barva(60 + akordTridy(s.akord)[0])}"><b>${nazevAkordu(s.akord)}</b>${diagram(s.akord)}</div>${dal ? `<div class="dalsi"><small>potom</small><b>${nazevAkordu(dal)}</b></div>` : ''}`; } }
    else this.n?.ukaz(s.tony.map((m, j) => ({ m, prst: s.prsty?.[j], ...(s.struna !== undefined ? { struna: s.struna } : {}) })));
    const ost = [...new Set(this.p.akordy.map(a => a.a).concat(['C', 'Am', 'F', 'G7', 'G', 'Dm', 'Em']))];
    mik.cekane = s.akord ? { akord: s.akord, ostatni: ost } : { tony: s.tony };
  }
  naTon(e) {
    if (e.zdroj === 'mik') this.slysel = true;
    if (!this.hraje) return; const t = cas(), s = this.g[this.i];
    if (e.zdroj === 'dotyk' && this.uprava !== 'doprovod') this.n?.stisk(e.m, true);
    if (s?.akord && this.nastroj === 'uke') return;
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
    if (nej) { nej.ma.add(e.m); this.n?.stisk(e.m, true, nej.struna); this.zmerPosun(e, (kdy - nej.t) * this.doba); if (nej.ma.size >= Math.ceil(nej.tony.length / 2)) this.trefa(nej, t); }
    else if (e.zdroj === 'dotyk') { this.navic++; this.n?.stisk(e.m, false); }
  }
  /** Zpoždění mikrofonu se dolaďuje podle toho, jak hráč průměrně trefuje. */
  zmerPosun(e, o) { if (e.zdroj !== 'mik') return; this.odchylky.push(o); if (this.odchylky.length >= 6) { const s = [...this.odchylky].sort((a, b) => a - b), med = s[s.length >> 1]; stav().posun = mezi(stav().posun + med * 0.5, 0, 0.3); this.odchylky = []; uloz(); } }
  naAkord(e) {
    if (e.zdroj === 'mik') this.slysel = true;
    if (!this.hraje || (this.nastroj === 'klavir' && this.uprava !== 'doprovod')) return; const s = this.g[this.i];
    if (e.uder && Math.abs(e.uder - this._uder) < 0.05) return;
    if (this.rezim === 'ceka') { if (s?.akord === e.a) { this._uder = e.uder; this.trefa(s, cas()); } return; }
    const kdy = this.beh.pozice() - (e.zdroj === 'mik' ? cas() - e.t + stav().posun : 0) / this.doba, x = this.g.filter(q => q.ok === null && q.akord === e.a && Math.abs(q.t - kdy) < 0.42 / this.doba).sort((a, b) => Math.abs(a.t - kdy) - Math.abs(b.t - kdy))[0];
    if (x) { this._uder = e.uder; this.trefa(x, cas()); } else if (e.zdroj === 'dotyk') this.navic++;
  }
  trefa(s, t) {
    this.deni = cas(); s.ok = true; this.trefy++; this.serie++; this.max = Math.max(this.max, this.serie); this.poslHit = t; this.cilBarva = this.trefy / this.g.length; this.konfety(s);
    if (this.serie % 8 === 0) this.hlaska(['Souzní', 'Plynule', 'Přesně', 'Barvy se vracejí'][(this.serie / 8 - 1) % 4]);
    $('.divak .loutka', this.el).classList.toggle('hraje', this.serie >= 3);
    if (this.rezim === 'ceka') { this.i++; this.ukazCil(); if (this.i >= this.g.length) setTimeout(() => this.vysledek(), 900); }
  }
  /** Když se dlouho nic neděje, straka poradí. Každou radu jednou za písničku. */
  porad() {
    const nic = mik.zapnuty && !this.slysel, k = nic ? 'neslysim' : this.g[this.i]?.akord && this.nastroj === 'uke' ? 'kdeAkord' : this.nastroj === 'uke' ? 'kdeUke' : 'kdeKlavir'; this.deni = cas() + 6; this.radila ||= new Set();
    if (!mluvi() || this.radila.has(k)) return; this.radila.add(k); bublina($('.divak', this.el), RECI[k], 'pod');
  }
  omyl(m) { this.deni = cas(); this.chyb++; this.serie = 0; $('.divak .loutka', this.el).classList.remove('hraje'); this.n?.stisk(m, false); this.hlaska(`Zaznělo ${nazev(m)}`, 'seda'); }
  hlaska(t, k = '') { const e = $('.hlaska', this.el); e.textContent = t; e.className = 'hlaska ' + k; void e.offsetWidth; e.classList.add('je'); }
  misto(s, j = 0) { // Střed místa dopadu ve hřišti.
    if (this.nastroj === 'klavir') { const k = this.n.kde(s.tony[j], this.c); return { x: k.x + k.w / 2, y: this.v - 6 }; }
    if (s.akord) return { x: this.hrana, y: this.v / 2 };
    const q = s.struna !== undefined ? s.struna : naHmatnik(s.tony[j], this.p.otevrena).struna; return { x: this.hrana, y: this.n.kdeStruna(q, this.c).y };
  }
  konfety(s) { const n = 14; (s.tony.length ? s.tony : [60 + akordTridy(s.akord)[0]]).forEach((m, j) => { const q = this.misto(s, s.tony.length ? j : 0); for (let i = 0; i < n; i++) this.papirky.push({ x: q.x, y: q.y, vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 260, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, z: 1, b: i % 3 ? barva(m) : '#FBFBF7', s: 5 + Math.random() * 8 }); }); }

  smycka(ted) {
    if (!this.bezi) return; requestAnimationFrame(this.smycka); const dt = Math.min(0.05, (ted - (this._t || ted)) / 1000); this._t = ted;
    if (this.hraje && this.rezim === 'ceka') { if (cas() - this.deni > 14) this.porad(); const s = this.g[this.i], cil = s ? s.t : this.p.delka + 0.5; if (this.poz < cil) this.poz = Math.min(cil, this.poz + dt * Math.max(1.4, (cil - this.poz) * 5)); }
    else if (this.beh && (this.hraje || this.ukaz)) {
      this.poz = this.beh.pozice();
      if (this.hraje) {
        while (this.tiky < this.p.delka && this.tiky * 1 <= this.poz + 0.4) { if (mik.zapnuty && !stav().sluchatka) tik(this.beh.zacatek + this.tiky * this.doba, this.tiky % this.p.vTaktu === 0); this.tiky += this.p.takt[1] === 8 ? 1.5 : 1; }
        const okno = (this.deti ? 0.36 : 0.26) / this.doba + (mik.zapnuty ? 0.45 / this.doba : 0);
        for (const s of this.g) if (s.ok === null && s.t < this.poz - okno) { s.ok = false; this.serie = 0; $('.divak .loutka', this.el).classList.remove('hraje'); }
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
      const bas = zdroj.length && zdroj.every(n => n.m < 60); $('.osnovy', this.el).innerHTML = osnova(ns, { sirka: 620, klic: bas ? 'F' : 'G', takt: this.p.takt, barevne: true });
    }
    const sl = $('.slova', this.el); if (this.p.slabik) sl.innerHTML = this.p.noty.filter(n => n.t >= od - 1e-6 && n.t < po - 1e-6).map(n => { const s = n.slabika === '_' ? '' : (n.slabika || ''); return `<span class="${ted && n.t < ted.t - 1e-6 ? 'byla' : ted && Math.abs(n.t - ted.t) < 1e-6 ? 'ted' : ''}">${s.endsWith('-') ? s.slice(0, -1) + '<i>-</i>' : s + ' '}</span>`; }).join(''); else sl.textContent = '';
  }
  blok(x, y, w, v, m, text, stav, horni) {
    if (!(w > 7 && v > 7)) return; // plátno ještě (nebo už) nemá rozměr
    const c = this.x, r = Math.min(10, w / 3, v / 3), zr = stav === false; c.globalAlpha = zr ? 0.35 : 1;
    c.fillStyle = 'rgba(8,12,36,.38)'; c.beginPath(); c.roundRect(x + 2, y + 4, w, v, r); c.fill();
    c.fillStyle = zr ? '#c9cfe0' : '#fff6e0'; c.beginPath(); c.roundRect(x, y, w, v, r); c.fill();
    c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, v - 5, Math.max(1, r - 1)); c.fillStyle = zr ? '#8a93b2' : barva(m); c.fill();
    if (zrno) { c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha *= 0.75; c.translate(x, y); c.fillStyle = zrno; c.fill(); c.restore(); }
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(x + 3, y + 3, w - 6, 2.5, 2); c.fill();
    c.fillStyle = [4, 3, 2].includes(trida(m)) && !zr ? '#1a2138' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.min(26, w * 0.62, v * 0.72)}px Bagel`; c.fillText(text, x + (horni ? Math.min(w, v) / 2 : w / 2), horni ? y + v / 2 + 1 : y + v - Math.min(18, v / 2) + 1); c.globalAlpha = 1;
  }
  kresli(dt) {
    const c = this.x, k = this.nastroj === 'klavir'; c.clearRect(0, 0, this.w, this.v);
    const T = this.p.vTaktu, y0 = Math.ceil(this.poz / T);
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; for (let b = y0; b * T < this.poz + 9; b++) { const q = (b * T - this.poz) * this.pxd; c.beginPath(); if (k) { c.moveTo(0, this.v - q); c.lineTo(this.w, this.v - q); } else { c.moveTo(this.hrana + q, 6); c.lineTo(this.hrana + q, this.v - 6); } c.stroke(); }
    if (this.uprava === 'doprovod' && this.nastroj === 'uke') for (let s = 0; s < 4; s++) { const y = this.v * (0.2 + s * 0.2); c.strokeStyle = 'rgba(251,241,218,.4)'; c.lineWidth = [2, 3.4, 2.8, 2][s]; c.beginPath(); c.moveTo(0, y); c.lineTo(this.w, y); c.stroke(); c.fillStyle = 'rgba(251,241,218,.85)'; c.font = '15px Bagel'; c.textAlign = 'center'; c.fillText('GCEA'[s], 13, y - 9); }
    if (!k) { if (this.n) for (let s = 0; s < 4; s++) { const q = this.n.kdeStruna(s, this.c); c.strokeStyle = 'rgba(251,241,218,.6)'; c.lineWidth = [2, 3.4, 2.8, 2][s]; c.beginPath(); c.moveTo(0, q.y); c.lineTo(this.w, q.y); c.stroke(); } c.fillStyle = 'rgba(249,213,107,.9)'; c.beginPath(); c.roundRect(this.hrana - 3, 4, 6, this.v - 8, 3); c.fill(); }
    for (let i = 0; i < this.g.length; i++) {
      const s = this.g[i], q = (s.t - this.poz) * this.pxd; if (s.ok === true || q > (k ? this.v : this.w) + 40 || q + s.d * this.pxd < -60) continue; const ted = i === this.i && (this.hraje || this.rezim === 'spolu');
      if (s.akord && !k) { const w = Math.min(this.pxd * s.d * 0.86, 96), v = this.v * 0.74, x = this.hrana + q - (ted ? 6 : 0), m = 60 + akordTridy(s.akord)[0]; this.blok(x, this.v * 0.13, w, v, m, '', s.ok); c.fillStyle = [2, 4].includes(trida(m)) ? '#1a2138' : '#fff'; c.font = `${Math.min(40, w * 0.5)}px Bagel`; c.fillText(nazevAkordu(s.akord), x + w / 2, this.v * 0.42); c.strokeStyle = c.fillStyle; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); const X = x + w / 2, Y = this.v * 0.56, Z = this.v * 0.76; c.moveTo(X, Y); c.lineTo(X, Z); c.moveTo(X - 10, Z - 11); c.lineTo(X, Z); c.lineTo(X + 10, Z - 11); c.stroke(); continue; }
      s.tony.forEach((m, j) => {
        if (k) { const z = this.n.kde(m, this.c); if (!z) return; const d = j && s.basD ? s.basD : s.d, v = Math.max(16, d * this.pxd - 5), y = this.v - q - v; this.blok(z.x + 2, y, z.w - 4, v, m, s.ma.has(m) ? '✓' : nazev(m), s.ok); if (ted) { c.strokeStyle = '#FBE08C'; c.lineWidth = 4; c.beginPath(); c.roundRect(z.x, y - 2, z.w, v + 4, 11); c.stroke(); } }
        else { const st = s.struna !== undefined ? s.struna : naHmatnik(m, this.p.otevrena).struna, y = this.n.kdeStruna(st, this.c), v = Math.min(46, y.h * 0.84), w = Math.max(v, s.d * this.pxd - 6), pr = m - [67, 60, 64, 69][st]; this.blok(this.hrana + q, y.y - v / 2, w, v, m, String(pr), s.ok, true); if (w > v * 1.9) { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `${v * 0.42}px Bagel`; c.fillText(nazev(m), this.hrana + q + v * 1.35, y.y + 1); } if (ted) { c.strokeStyle = '#FBE08C'; c.lineWidth = 4; c.beginPath(); c.roundRect(this.hrana + q - 2, y.y - v / 2 - 2, w + 4, v + 4, 11); c.stroke(); } }
      });
    }
    for (const p of this.papirky) { p.z -= dt * 1.1; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; c.save(); c.globalAlpha = Math.max(0, p.z); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.b; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66 * Math.abs(Math.cos(p.r * 1.7)) + 1); c.restore(); }
    this.papirky = this.papirky.filter(p => p.z > 0); c.globalAlpha = 1;
  }
  vysledek() {
    if (!this.bezi) return; this.hraje = false; mik.cekane = null; const n = this.g.length, pr = this.rezim === 'ceka' ? Math.max(0, 1 - this.chyb / n) : Math.max(0, this.trefy - this.navic * 0.5) / n; // údery mimo ubírají, aby se nevyplatilo klepat naslepo
    const hv = this.rezim === 'ceka' ? (pr >= 0.85 ? 2 : 1) : pr >= 0.88 ? 3 : pr >= 0.65 ? 2 : pr >= 0.35 ? 1 : 0; this.cilBarva = Math.max(pr, 0.3); this.nej = Math.max(this.nej || 0, hv); this.nejP = Math.max(this.nejP || 0, this.rezim === 'tempo' ? pr : 0);
    const v = $('.vrstva', this.el), rada = hv >= 3 ? 'Písnička má všechny barvy.' : this.rezim === 'ceka' ? 'Třetí hvězda se získá hraním v tempu.' : hv ? 'Pro další hvězdu pomůže o kousek pomalejší tempo.' : POKYNY.znovu;
    if (hv) cink(hv + 1); v.innerHTML = `<div class="karta konec"><h2>${hv ? 'Dohráno' : 'Skoro'}</h2><div class="hvezdy">${[1, 2, 3].map(i => `<span class="${i <= hv ? 'ma' : ''}" style="--i:${i}">${ikona('hvezda')}</span>`).join('')}</div>
      <p class="cisla">${this.rezim === 'tempo' ? `<b>${Math.round(pr * 100)} %</b> trefených` : `<b>${this.chyb}</b> ${this.chyb === 1 ? 'omyl' : this.chyb > 1 && this.chyb < 5 ? 'omyly' : 'omylů'}`} · nejdelší řada <b>${this.max}</b></p><p>${rada}</p>
      <div class="volby radek"><button class="tl" data-a="znovu">${ikona('znovu')}Znovu</button>${this.rezim === 'ceka' || hv < 3 ? `<button class="tl" data-a="tempo">${ikona('metronom')}V tempu</button>` : ''}<button class="tl hlavni" data-a="dal" ${this.nej ? '' : 'hidden'}>${this.koncert ? 'Na pódium' : 'Pokračovat'}${ikona('dal')}</button></div></div>`;
    v.classList.add('je'); vykoukni(this.rezim === 'ceka' && hv === 2 ? obmena([...RECI.hvezdy[2], RECI.tempo], 'pomalu') : RECI.hvezdy[hv], { kam: v, smer: 'nad', zustan: true });
    v.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; papir(); mlc(); v.classList.remove('je'); v.innerHTML = ''; if (b.dataset.a === 'dal') this.konec({ hvezdy: this.nej, presnost: this.nejP, rezim: this.rezim }); else this.start(b.dataset.a === 'tempo' ? 'tempo' : this.rezim); };
  }
  konec(r) { if (!this.bezi) return; this.bezi = false; this.hraje = false; this.beh?.stop(); ticho(); mlc(); mik.cekane = null; this.odhlas.forEach(f => f()); removeEventListener('resize', this.naRozmer); this.hlidac.disconnect(); this.el.remove(); this.vyres(r); }
}
