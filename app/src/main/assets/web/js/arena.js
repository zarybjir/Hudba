// Jeviště miniher: krajina, papírové postavičky, hodiny, poslech a karta před hrou i po ní. Samotné hry jsou v hry.js.
// Souřadnice: výška jeviště je vždy 100, šířka W podle displeje. Postavička má v měřítku m výšku m (celá papírová předloha 240 dílků).
import { h, $, $$, bus, cekej, mezi, vazba } from './util.js';
import { nazev, nazevAkordu, barva, tmava, trida, akordTridy, jeStrunny, prazcu, KLAVIR_AKORDY, STRUNNE } from './nauka.js';
import { HRA, UROVNE, uloha, hvezdyHry, prazdne, hvezdyHryP, doporucena } from './minihry.js';
import { herec, ramHerce, loutka } from './loutky.js';
import { DILY } from './loutky-data.js';
import { vytvorNastroj, stitekCo } from './nastroj.js';
import { diagram } from './kresby.js';
import { ton, akord, cas, zvuk, poDotyku, tik, bici, cink, papir, ticho, basHry } from './zvuk.js';
import { mik } from './mikrofon.js';
import { rekni, mlc } from './hlas.js';
import { mluvi, obmena, bublina } from './pruvodce.js';
import { RECI } from './reci.js';
import { ikona } from './ikony.js';
import { dite, stav, profil, zapisHru, zapisSlabiny } from './stav.js';
import { umi } from './trenink.js';
import { HRAJ } from './hry.js';

/** Papírová postavička nebo věc na jevišti. x, y je místo, kde stojí (bod kx, ky předlohy). */
class Vec {
  constructor(A, id, { x = 0, y = 0, m = 30, kx = 100, ky = 226, vrstva = '', html = null, sirka = 0, vyska = 0 } = {}) {
    Object.assign(this, { A, id, x, y, m, kx, ky, r: 0, sx: 1, sy: 1, a: 1 }); this.ram = html ? { x: 0, y: 0, w: sirka || 240, v: vyska || 240 } : ramHerce(id); if (html) { this.kx = this.ram.w / 2; this.ky = this.ram.v; if (kx !== 100) this.kx = kx; if (ky !== 226) this.ky = ky; }
    this.el = h(`<div class="vec ${vrstva}">${html ?? herec(id)}</div>`); A.scena.append(this.el); A.veci.add(this); this.velikost();
  }
  velikost() { const k = this.m / 240 * this.A.j; this.el.style.width = this.ram.w * k + 'px'; this.el.style.height = this.ram.v * k + 'px'; this.k = k; this.el.style.transformOrigin = `${(this.kx - this.ram.x) * k}px ${(this.ky - this.ram.y) * k}px`; }
  /** Plynule změní měřítko. Když už sedí, nic nepřepočítává. */
  zmen(m, p) { if (Math.abs(m - this.m) < 0.05) return; this.m += (m - this.m) * Math.min(1, p); this.velikost(); }
  kresli() {
    const { A, k } = this, X = (this.x - (this.pevne ? 0 : A.kam)) * A.j - (this.kx - this.ram.x) * k, Y = (this.y + (this.pevne ? 0 : A.kamY)) * A.j - (this.ky - this.ram.y) * k, vid = X > A.S.w + 60 || X + this.ram.w * k < -60 || this.a <= 0;
    if (vid !== this.skryte) { this.skryte = vid; this.el.style.visibility = vid ? 'hidden' : ''; } if (vid) return;
    this.el.style.transform = `translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,0)${this.r ? ` rotate(${this.r.toFixed(1)}deg)` : ''}${this.sx !== 1 || this.sy !== 1 ? ` scale(${this.sx.toFixed(3)},${this.sy.toFixed(3)})` : ''}`; const o = this.a.toFixed(2); if (o !== this._a) { this._a = o; this.el.style.opacity = o; }
  }
  hraj(ano = true) { $('.loutka', this.el)?.classList.toggle('hraje', ano); return this; }
  trida(t, ano = true) { this.el.classList.toggle(t, ano); return this; }
  /** Krátká reakce: třída se na chvíli přidá a animaci spustí znovu. */
  bouchni(t, ms = 500) { this.el.classList.remove(t); void this.el.offsetWidth; this.el.classList.add(t); clearTimeout(this['_' + t]); this['_' + t] = setTimeout(() => this.el.classList.remove(t), ms); return this; }
  pryc() { this.el.remove(); this.A.veci.delete(this); }
}
/** Bublina s tónem nebo akordem. */
export const bublinaTonu = (m, x = '') => `<div class="bubT ${x}" style="--b:${barva(m)};--t:${tmava(m)}"><b>${nazev(m)}</b></div>`;

export class Arena {
  constructor(kam, id, n, { uroven = null, plan = false, leva = false, slib } = {}) {
    const H = HRA[id]; Object.assign(this, { H, id, n, plan, leva, slib, deti: dite(), zije: true, uklid: [], u: uroven ?? doporucena(profil(), n, id), nej: null, veci: new Set(), kam: 0, kamY: 0 });
    this.el = h(`<section class="obr minihra h-${id} v-${H.vstup}"><div class="jevisteH"><div class="nebeH"></div><div class="scenaH"></div><div class="tmaH"></div></div>
      <header class="lista"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button><h1>${H.nazev}</h1>${this.coHrat()}<div class="stavH" hidden><i class="serieH"></i><span class="drahaH"><u></u><em>${herec(H.herec)}</em></span></div><span class="mikst"></span></header>
      <div class="hlaska"></div><div class="nastrojPole"></div><div class="vrstva"></div></section>`);
    kam.append(this.el); this.jeviste = $('.jevisteH', this.el); this.scena = $('.scenaH', this.el); this.pole = $('.nastrojPole', this.el);
    $('.zpet', this.el).onclick = () => this.zpet(); const M = $('.mikst', this.el), iv = setInterval(() => { M.classList.toggle('je', mik.zapnuty); M.style.setProperty('--h', mezi(mik.hladina * 9, 0, 1)); }, 80); this.uklid.push(() => clearInterval(iv));
    const vel = () => { this.zmer(); this.veci.forEach(v => v.velikost()); this.G?.zmena?.(); this.kresli(); }, skryto = () => { if (document.hidden && this.bezi) this.uvod(); }; addEventListener('resize', vel); document.addEventListener('visibilitychange', skryto); this.uklid.push(() => { removeEventListener('resize', vel); document.removeEventListener('visibilitychange', skryto); });
    for (const [jm, f] of [['ton', 'naTon'], ['uder', 'naUder'], ['akord', 'naAkord']]) this.uklid.push(bus.na(jm, e => { if (this.bezi) this[f](e); }));
    this.jeviste.addEventListener('pointerdown', e => { if (this.bezi && H.vstup === 'uder') { e.preventDefault(); this.klepnuti(); } });
    this.pozadi(H.scena); this.uvod(true);
  }
  coHrat() { const s = jeStrunny(this.n), v = this.H.vstup; return stitekCo(v === 'ton' ? 'jedna' : 'vse', v === 'uder' ? (s ? 'Kterákoliv struna' : 'Kterákoliv klávesa') : v === 'akord' ? 'Celý akord najednou' : s ? 'Jen jedna struna' : 'Jen jedna klávesa', this.n); }
  zmer() { const r = this.jeviste.getBoundingClientRect(); this.S = { w: r.width || 1, h: r.height || 1 }; this.j = this.S.h / 100; this.W = this.S.w / this.j; }

  // ── Kulisy ──
  /** Krajina. bezici: opakuje se zrcadlově, takže na sebe navazuje a může ujíždět. */
  pozadi(id, bezici = false) { const N = $('.nebeH', this.el), u = `url(grafika/sceny/${id}.webp)`; N.className = 'nebeH' + (bezici ? ' bezi' : ''); N.style.backgroundImage = bezici ? '' : u; N.innerHTML = bezici ? Array.from({ length: 6 }, (_, i) => `<i style="background-image:${u}" class="${i % 2 ? 'zrc' : ''}"></i>`).join('') : ''; }
  /** Pás popředí. y: horní okraj v souřadnicích jeviště, v: výška. */
  pas(id, y, v, trida = '') { const e = h(`<div class="pasH ${trida}" style="background-image:url(grafika/hry/${id}.webp);top:${y}%;height:${v}%"></div>`); this.scena.append(e); this.pasy.push({ e, v, y }); return e; }
  vec(id, o) { return new Vec(this, id, o); }
  /** Kousky papíru z místa x, y. */
  jiskry(x, y, barvy = ['#F4B529', '#FFF6E3', '#E5432D', '#14A3A6'], n = 9, pevne = false) {
    const X = (x - (pevne ? 0 : this.kam)) * this.j, Y = (y + (pevne ? 0 : this.kamY)) * this.j, e = h(`<div class="jiskryH" style="left:${X}px;top:${Y}px">${Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + Math.random(), d = (6 + Math.random() * 11) * this.j; return `<i style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d - 5 * this.j).toFixed(0)}px;--r:${(Math.random() * 500 - 250) | 0}deg;background:${barvy[i % barvy.length]}"></i>`; }).join('')}</div>`);
    this.jeviste.append(e); setTimeout(() => e.remove(), 800);
  }
  hlaska(t, dobra = true) { const e = $('.hlaska', this.el); e.textContent = t; e.classList.toggle('seda', !dobra); e.classList.remove('je'); void e.offsetWidth; e.classList.add('je'); }

  // ── Zvuky ──
  /** Bez sluchátek by mikrofon slyšel hru místo hráče, proto pak hraje jen to, co nejde splést s tónem nebo úderem. */
  get slysiSe() { return mik.zapnuty && !stav().sluchatka; }
  efekt(k, sila = 0.7) { if (this.slysiSe && (this.H.vstup === 'uder' || k === 'zelva' || k === 'jezek')) return; bici(k, cas(), sila); }
  hudba() {
    if (this.slysiSe || !this.doba || this.bezHudby) return; const d = this.doba;
    while (this.takt * d < this.t + 0.25) { const b = this.takt++, t = this.z + b * d; if (b < 0) continue; bici(b % 2 ? 'jezek' : 'zelva', t, b % 2 ? 0.28 : 0.42); bici('krab', t + d / 2, 0.22); if (b % 2 === 0) basHry([48, 43, 45, 41][(b >> 2) % 4] + (b % 4 ? 7 : 0) - (b % 4 && [48, 43, 45, 41][(b >> 2) % 4] > 46 ? 12 : 0), t, d * 1.6); }
  }

  // ── Karta před hrou ──
  uvod(prvni = false) {
    this.stop(); const { H } = this, V = $('.vrstva', this.el), hv = hvezdyHryP(profil(), this.n, this.id); this.nabidka = true; this.el.classList.remove('hraje'); this.priprav();
    V.className = 'vrstva je'; V.innerHTML = `<div class="karta kartaH"><div class="herecH" style="background-image:url(grafika/sceny/${H.scena}.webp)">${herec(H.herec, 'hraje')}</div><div class="textH"><h2>${H.nazev}</h2><p>${vazba(H.pokyn)}</p>
      <div class="urovne">${UROVNE.map((t, i) => `<button data-u="${i}" class="${i === this.u ? 'je' : ''}"><b>${t}</b><span class="hv">${[0, 1, 2].map(k => `<i class="${k < hv[i] ? 'ma' : ''}">${ikona('hvezda')}</i>`).join('')}</span></button>`).join('')}</div>
      <button class="tl hlavni obri" data-a="hrat"><i class="odpocet"></i>${ikona('hraj')}<b>Hrát</b></button></div></div>`;
    let cekam = this.plan && prvni; const zac = () => { cekam = false; papir(); mlc(); this.start(); };
    V.onclick = e => { const u = e.target.closest('[data-u]'); if (u) { cekam = false; V.classList.remove('bezi'); papir(); this.u = +u.dataset.u; $$('[data-u]', V).forEach(b => b.classList.toggle('je', b === u)); this.priprav(); return; } if (e.target.closest('[data-a=hrat]')) zac(); };
    // V tréninku se hra spustí sama, aby ruce mohly zůstat na nástroji.
    (async () => { if (prvni) await rekni(H.pokyn); if (!cekam || !this.nabidka || !this.zije) return; V.classList.add('bezi'); await cekej(3000); if (cekam && this.nabidka && this.zije) zac(); })();
  }
  /** Připraví úlohu, jeviště a nástroj. Hra zatím stojí. */
  priprav() {
    const U = umi(profil(), this.n); this.q = uloha(this.id, this.n, this.u, { deti: this.deti, umi: U.tony, akordy: [...U.akordy], leva: this.leva });
    this.veci.forEach(v => v.el.remove()); this.veci.clear(); this.scena.innerHTML = ''; this.scena.style.transform = ''; $$('.jiskryH, .navic', this.jeviste).forEach(e => e.remove()); this.pasy = []; this.kam = 0; this.kamY = 0; this.kresleniKam = 0.25; $('.tmaH', this.el).style.cssText = ''; this.nastroj(); this.zmer();
    this.doba = this.q.bpm ? 60 / this.q.bpm : 0; this.dobre = 0; this.navic = 0; this.serie = 0; this.max = 0; this.hotovo = 0; this.celkem = this.q.kroky.length; this.t = -3; this.takt = 0; this.bezHudby = false; this.konci = false; this.q.kroky.forEach(k => { k.ok = null; if (k.t !== undefined) k.s = k.t * this.doba; });
    this.G = HRAJ[this.id](this); this.pokrok(); this.G.krok(-2, 0); this.kresli();
  }
  nastroj() {
    const { n, q, H } = this; this.pole.innerHTML = ''; this.I = null; mik.cekane = null; this._cek = undefined; if (H.vstup === 'uder') { this.pole.innerHTML = '<p class="tapH">Bez nástroje stačí klepat na jeviště.</p>'; return; }
    if (H.vstup === 'akord') { this.pole.innerHTML = `<div class="akordyH n${q.akordy.length}">${q.akordy.map(a => `<button data-ak="${a}" style="--b:${barva(60 + akordTridy(a)[0])}"><b>${nazevAkordu(a)}</b>${jeStrunny(n) ? diagram(a, n) : `<span class="tonyA">${KLAVIR_AKORDY[a].tony.map(m => `<i style="--b:${barva(m)}">${nazev(m)}</i>`).join('')}</span>`}</button>`).join('')}</div>`; $('.akordyH', this.pole).onpointerdown = e => { const a = e.target.closest('[data-ak]')?.dataset.ak; if (!a) return; akord(n, a, cas(), 1.4, { hrac: true }); poDotyku(); bus.vysli('uder', { t: cas(), sila: 0.6, zdroj: 'dotyk' }); bus.vysli('akord', { a, t: cas(), zdroj: 'dotyk', uder: cas() }); }; return; }
    const t = q.tony, volnaG = prazdne(n, t); this.volnaG = volnaG; this.I = vytvorNastroj(n, this.pole, jeStrunny(n) ? { prazcu: prazcu(n, t, volnaG), volnaG } : { od: Math.min(...t), po: Math.max(...t), min: 8 });
  }
  // ── Běh ──
  start() { const V = $('.vrstva', this.el); V.className = 'vrstva'; V.innerHTML = ''; V.onclick = null; this.nabidka = false; this.priprav(); this.el.classList.add('hraje'); $('.stavH', this.el).hidden = false;
    const d = this.doba || 0.75, uvod = 4 * d + 0.25; this.z = cas() + uvod; this.bezi = true; this.konci = false; for (let i = 0; i < 4; i++) tik(this.z - (4 - i) * d, i === 0); zvuk.hrajeDo = Math.max(zvuk.hrajeDo, this.z - 0.12); this.odpoc = 5; this.krokOdp = d; this.t = -uvod; this.G.start?.(); let posl = performance.now();
    const f = ted => { if (!this.bezi || !this.zije) return; const dt = Math.min(0.05, (ted - posl) / 1000); posl = ted; this.t = cas() - this.z; this.odpocet(); if (this.t > -0.2) this.hudba(); this.G.krok(this.t, dt); this.kresli(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  stop() { this.bezi = false; mik.cekane = null; ticho(); mlc(); }
  odpocet() { const k = Math.ceil(-this.t / this.krokOdp); if (k !== this.odpoc && k >= 0 && k <= 4) { this.odpoc = k; const e = h(`<div class="odpocetH navic">${k ? 5 - k : 'Teď'}</div>`); this.jeviste.append(e); setTimeout(() => e.remove(), 650); } }
  kresli() { const k = this.kam * this.j; for (const p of this.pasy) p.e.style.backgroundPositionX = -k + 'px'; const N = $('.nebeH', this.el); if (N.firstChild) { const w = N.firstChild.offsetWidth * 2 || 1; N.style.transform = `translate3d(${-(((k * this.kresleniKam) % w + w) % w)}px,0,0)`; } this.veci.forEach(v => v.kresli()); }
  /** Kdy událost opravdu zazněla, v čase hry. Mikrofon tón ohlásí později. */
  kdy(e) { return e.t - this.z - (e.zdroj === 'mik' ? stav().posun * (this.H.vstup === 'uder' ? 0.5 : 1) : 0); }
  klepnuti() { const a = { uke: ['C', 'Am', 'F', 'G7'], kytara: ['Em', 'G', 'D', 'Am'], klavir: ['C', 'Am', 'F', 'G7'] }[this.n]; akord(this.n, a[Math.max(0, Math.floor(this.t / (this.doba || 1) / 4)) % 4], cas(), 1, { hrac: true, sila: 0.5 }); poDotyku(); bus.vysli('uder', { t: cas(), sila: 0.6, zdroj: 'dotyk' }); window.Android?.vibruj?.(8); }
  naUder(e) { if (this.H.vstup === 'uder' && this.kdy(e) > -0.5) this.G.uder(this.kdy(e), e); }
  naTon(e) {
    if (this.H.vstup !== 'ton' || this.kdy(e) < -0.5) return; let m = e.m; if (e.zdroj === 'mik' && this.deti && !this.q.tony.includes(m)) m = this.q.tony.find(x => trida(x) === trida(m)) ?? m; // dětem platí tón i v jiné oktávě
    this.poslT = m; this.G.ton(m, this.kdy(e), e); }
  naAkord(e) { if (this.H.vstup === 'akord' && !(e.uder && Math.abs(e.uder - (this._uder ?? -9)) < 0.05)) { if (this.G.akord(e.a, this.kdy(e), e)) this._uder = e.uder; } }
  /** Nejbližší nevyřízený krok s daným tónem v dosahu okna. */
  krokV(t, m = null) { let nej = null; for (const k of this.q.kroky) if (k.ok === null && (m === null || k.m === m) && Math.abs(k.s - t) <= this.q.okno && (!nej || Math.abs(k.s - t) < Math.abs(nej.s - t))) nej = k; return nej; }
  /** Co má mikrofon čekat a co se rozsvítí na nástroji. */
  cekej(m, ukaz = this.u < 2) { if (this._cek === m && this._uk === ukaz) return; this._cek = m; this._uk = ukaz; mik.cekane = m === null ? null : { tony: [m] }; this.I?.ukaz(m !== null && ukaz ? [{ m }] : []); }
  cekejAkord(a) { this._ak = a; mik.cekane = a ? { akord: a, ostatni: this.q.akordy, strun: jeStrunny(this.n) ? this.n : null } : null; $$('[data-ak]', this.pole).forEach(b => b.classList.toggle('ted', b.dataset.ak === a)); }
  trefa(k = null, kolik = 1) { if (k) k.ok = true; this.dobre += kolik; this.hotovo++; this.serie++; this.max = Math.max(this.max, this.serie); if (k?.m) { this.I?.stisk(k.m, true); zapisSlabiny(this.n, { ['t:' + k.m]: 0 }); } this.pokrok(); if (this.serie > 4 && this.serie % 5 === 0) this.hlaska(`${this.serie} v řadě`); }
  chyba(k = null) { if (k) k.ok = false; this.hotovo++; this.serie = 0; if (k?.m && !k.shnile) zapisSlabiny(this.n, { ['t:' + k.m]: 1 }); this.pokrok(); }
  mimo(m) { this.navic++; if (m !== undefined) this.I?.stisk(m, false); }
  pokrok() { const e = $('.stavH', this.el); $('.drahaH', e).style.setProperty('--p', mezi(this.hotovo / (this.celkem || 1), 0, 1)); const s = $('.serieH', e); s.textContent = this.serie > 1 ? `${this.serie}×` : ''; }
  /** Závěr hry: chvíle na poslední animaci a potom výsledek. */
  async dohrat(ms = 1400) { if (this.konci) return; this.konci = true; mik.cekane = null; this.I?.ukaz([]); await cekej(ms); if (!this.bezi || !this.zije) return; this.vysledek(); }
  vysledek() {
    this.stop(); const { H } = this, hv = hvezdyHry(this.dobre, this.celkem, this.navic, this.deti), z = zapisHru(this.n, this.id, this.u, hv), V = $('.vrstva', this.el); this.nej = Math.max(this.nej || 0, hv); this.el.classList.remove('hraje'); this.nabidka = true; this.vysl = true;
    const dobre = this.celkem === Math.round(this.dobre) ? 'Všechno se povedlo.' : `Povedlo se ${Math.round(this.dobre)} z ${this.celkem}.`, tezsi = hv >= 2 && this.u < 2;
    V.className = 'vrstva je'; V.innerHTML = `<div class="karta konec konecH"><h2>${H.nazev}</h2><div class="hvezdy">${[1, 2, 3].map(i => `<span class="${i <= hv ? 'ma' : ''}" style="--i:${i}">${ikona('hvezda')}</span>`).join('')}</div><p>${dobre} Nejdelší řada: ${this.max}.${this.G.zprava ? ' ' + this.G.zprava() : ''}</p>${z.odznaky.length ? `<p class="odznakH">${ikona('hvezda')}Nový odznak: <b>${z.odznaky.map(o => o.nazev).join(', ')}</b></p>` : ''}
      <div class="volby radek"><button class="tl" data-a="znovu">${ikona('znovu')}Znovu</button>${tezsi ? `<button class="tl" data-a="tezsi">${ikona('pokrok')}Těžší</button>` : ''}<button class="tl hlavni" data-a="dal">${this.plan ? 'Pokračovat' : 'Hotovo'}${ikona('dal')}</button></div></div><div class="strakaV">${loutka('straka', { hraje: hv > 1 })}</div>`;
    cink(hv + 1); if (mluvi()) setTimeout(() => V.isConnected && this.vysl && bublina($('.strakaV', V), obmena(RECI.minihra[hv - 1]), 'nad'), 700);
    V.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; papir(); mlc(); this.vysl = false; if (a === 'dal') return this.konec({ hvezdy: this.nej, uroven: this.u }); if (a === 'tezsi') this.u++; this.start(); };
  }
  /** Zpět vede o krok: ze hry na kartu, z karty pryč. Už získané hvězdy zůstanou. */
  zpet() { if (this.bezi) return this.uvod(); if (this.vysl) { this.vysl = false; return this.uvod(); } this.konec(this.nej ? { hvezdy: this.nej, uroven: this.u, odchod: true } : null); }
  konec(v) { if (!this.zije) return; this.stop(); this.zije = false; this.nabidka = false; this.uklid.forEach(f => f()); this.el.remove(); minihraTed.A = null; this.slib(v); }
}
/** Právě otevřená hra, pro testy. */
export const minihraTed = { A: null };
/** Otevře minihru. plan: hraje se jako část tréninku. Vrací { hvezdy, uroven, odchod } nebo null po odchodu bez výsledku. */
export const minihra = (kam, id, n, o = {}) => new Promise(r => { minihraTed.A = new Arena(kam, id, n, { ...o, slib: r }); });
/** Připraví obrázky hry, aby se na jevišti neobjevovaly po částech. */
export const prednactiHerce = id => { for (let i = 0; i < DILY[id].dily.length; i++) new Image().src = `grafika/loutky/${id}-${i}.webp`; };
