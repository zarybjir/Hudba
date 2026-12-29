// Hratelné nástroje na obrazovce. Dotyk vysílá stejné události jako mikrofon.
import { h, bus, $$ } from './util.js';
import { cerna, nazev, barva, tmava, STRUNNE, jeStrunny, mistoTonu, tonyStrun } from './nauka.js';
import { ton, akord, cas, poDotyku } from './zvuk.js';
import { ikona } from './ikony.js';

const zahraj = (n, m, struna, sila = 0.85) => { ton(n, m, cas(), 1.5, sila, true); poDotyku(); bus.vysli('ton', { m, t: cas(), sila, struna, zdroj: 'dotyk' }); bus.vysli('uder', { t: cas(), sila, zdroj: 'dotyk' }); window.Android?.vibruj?.(8); };

export class Klavir {
  constructor(el, { od = 60, po = 72, min = 10 } = {}) {
    this.typ = 'klavir'; while (cerna(od)) od--; while (cerna(po)) po++;
    const poc = () => { let n = 0; for (let m = od; m <= po; m++) if (!cerna(m)) n++; return n; };
    for (let i = 0; poc() < min; i++) { if (i % 2) { od--; while (cerna(od)) od--; } else { po++; while (cerna(po)) po++; } }
    this.od = od; this.po = po; this.bilych = poc();
    this.el = h('<div class="klavir"></div>'); const w = 100 / this.bilych; let i = 0; this.kl = {};
    for (let m = od; m <= po; m++) {
      const c = cerna(m), b = h(`<div class="${c ? 'cerna' : 'bila'}" data-m="${m}"><span class="tecka"></span><i>${c ? '' : nazev(m)}</i></div>`);
      b.style.left = c ? `${i * w - w * 0.31}%` : `${i * w}%`; b.style.width = `${c ? w * 0.62 : w}%`; if (!c) i++;
      b.style.setProperty('--b', barva(m)); b.style.setProperty('--t', tmava(m)); this.kl[m] = b; this.el.append(b);
    }
    // Prst na rozhraní kláves se chvěje a displej někdy ohlásí jeden dotyk dvakrát: další klávesa zazní až po zřetelném posunu, stejná až po krátké pauze.
    const drzi = new Map(), hrano = {}, kde = new Map(), zni = (k, e) => { const t = performance.now(); if (t - (hrano[k.dataset.m] ?? -1e9) < 90) return; hrano[k.dataset.m] = t; kde.set(e.pointerId, [e.clientX, e.clientY]); zahraj('klavir', +k.dataset.m); };
    const uvnitr = (k, e) => { const r = k.getBoundingClientRect(), [x, y] = kde.get(e.pointerId) || [-99, -99], o = Math.min(10, r.width * 0.2); return e.clientX > r.left + o && e.clientX < r.right - o && Math.hypot(e.clientX - x, e.clientY - y) > Math.min(18, r.width * 0.4); };
    const naKlavese = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-m]');
    this.el.addEventListener('pointerdown', e => { const k = naKlavese(e); if (!k || !this.el.contains(k)) return; e.preventDefault(); drzi.set(e.pointerId, k); k.classList.add('dole'); zni(k, e); });
    this.el.addEventListener('pointermove', e => { if (!drzi.has(e.pointerId)) return; const k = naKlavese(e), p = drzi.get(e.pointerId); if (k && k !== p && this.el.contains(k) && uvnitr(k, e)) { p.classList.remove('dole'); drzi.set(e.pointerId, k); k.classList.add('dole'); zni(k, e); } });
    const pust = e => { drzi.get(e.pointerId)?.classList.remove('dole'); drzi.delete(e.pointerId); kde.delete(e.pointerId); };
    for (const u of ['pointerup', 'pointercancel', 'pointerleave']) this.el.addEventListener(u, pust);
    el.append(this.el);
  }
  /** ukaz([{m, prst, bp}]) zvýrazní klávesy, které se mají zahrát. bp: barva kolečka s prstem. */
  ukaz(tony = []) { for (const k of Object.values(this.kl)) { k.classList.remove('svit'); k.firstChild.textContent = ''; k.firstChild.style.cssText = ''; } for (const t of tony) { const k = this.kl[t.m]; if (k) { k.classList.add('svit'); k.firstChild.textContent = t.prst || ''; if (t.prst && t.bp) k.firstChild.style.cssText = `background:${t.bp};color:#fff;outline:.16rem solid #fff`; } } }
  stisk(m, ok = true) { const k = this.kl[m]; if (!k) return; const c = ok ? 'dobre' : 'mimo'; k.classList.remove(c); void k.offsetWidth; k.classList.add(c); setTimeout(() => k.classList.remove(c), 420); }
  kde(m, vuci) { const k = this.kl[m]?.getBoundingClientRect(), r = vuci.getBoundingClientRect(); return k ? { x: k.left - r.left, w: k.width } : null; }
  prvek(m) { return this.kl[m]; }
  jmena(ano) { this.el.classList.toggle('bezjmen', !ano); }
  akordDotykem() {}
}

const PRST = ['', 'ukazováček', 'prostředníček', 'prsteníček', 'malíček'];
/** Struny leží jako při hraní: nejblíž k očím nahoře (ukulele G, kytara tlusté E), pražce ubíhají od hlavy nástroje doprava. */
export class Strunny {
  constructor(el, n, { prazcu = 5, volnaG = false, prejezd = false } = {}) {
    const { struny, jmena } = STRUNNE[n]; this.typ = n; this.struny = struny; this.jmenaS = jmena; this.prazcu = prazcu; this.volnaG = volnaG; this.akt = null;
    this.el = h(`<div class="strunny ${n}"><div class="krk"></div></div>`); const k = this.el.firstChild; this.bunky = {}; this.radky = [];
    k.style.setProperty('--n', prazcu);
    for (let r = 0; r < struny.length; r++) {
      const s = r, rad = h(`<div class="struna s${s}" data-s="${s}"><u></u></div>`);
      for (let p = 0; p <= prazcu; p++) { const m = struny[s] + p, b = h(`<div class="${p ? 'pole' : 'pole prazdna'}" data-m="${m}" data-s="${s}" data-p="${p}"><span class="tecka">${p ? '' : jmena[s]}</span></div>`); b.style.setProperty('--b', barva(m)); b.style.setProperty('--t', tmava(m)); rad.append(b); this.bunky[`${s}:${p}`] = b; }
      k.append(rad); this.radky[s] = rad;
    }
    this.co = h('<span class="jenS" hidden></span>'); this.krk = k;
    k.append(h(`<div class="cisla">${Array.from({ length: prazcu + 1 }, (_, i) => `<i>${i || ''}</i>`).join('')}</div>`));
    this.el.addEventListener('pointerdown', e => { const b = e.target.closest('[data-m]'); if (!b) return; e.preventDefault(); if (this.akt) { this.brnkni(); return; } zahraj(n, +b.dataset.m, +b.dataset.s); if (prejezd) prsty.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); });
    // Přejetí prstem rozezní struny po řadě. Rychlý pohyb displej hlásí po skocích, proto se projde i místo mezi nimi.
    const prsty = new Map(); if (prejezd) {
      this.el.addEventListener('pointermove', e => { const p = prsty.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, k = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
        for (let i = 1; i <= k; i++) { const x = p.x + dx * i / k, y = p.y + dy * i / k, b = document.elementFromPoint(x, y)?.closest?.('[data-m]'); if (!b || b === p.b || !this.el.contains(b)) continue; const r = b.getBoundingClientRect(), o = r.height * 0.2, v = Math.min(12, r.width * 0.2); if (y < r.top + o || y > r.bottom - o || x < r.left + v || x > r.right - v) continue; p.b = b; zahraj(n, +b.dataset.m, +b.dataset.s); }
        p.x = e.clientX; p.y = e.clientY; });
      for (const u of ['pointerup', 'pointercancel', 'pointerleave']) this.el.addEventListener(u, e => prsty.delete(e.pointerId));
    }
    el.append(this.el);
  }
  misto(t) { return t.struna !== undefined && t.prazec === undefined ? { struna: t.struna, prazec: t.m - this.struny[t.struna] } : t.struna !== undefined ? t : mistoTonu(this.typ, t.m, this.volnaG); }
  /** Rozsvítí místa, kam sáhnout. U jednoho tónu i celou strunu s popisem, ostatní ztmaví. prava: prst pravé ruky. */
  ukaz(tony = [], prava = '') {
    const jeden = tony.length === 1 ? this.misto(tony[0]) : null; this.krk.classList.toggle('jedna', !!jeden); this.radky.forEach((r, i) => r.classList.toggle('ta', jeden?.struna === i)); this.co.hidden = !jeden;
    if (jeden) { const pr = tony[0].prst || Math.min(4, jeden.prazec); this.co.innerHTML = `<b>jen struna ${this.jmenaS[jeden.struna]}</b><span> ${jeden.prazec ? `${jeden.prazec}. pražec` : 'prázdná'}${prava ? `, brnká ${prava}` : jeden.prazec ? `, ${PRST[pr] || ''}` : ''}</span>`; this.co.classList.toggle('vlevo', jeden.prazec > this.prazcu / 2); this.radky[jeden.struna].append(this.co); }
    for (const b of Object.values(this.bunky)) { b.classList.remove('svit'); if (+b.dataset.p) b.firstChild.textContent = ''; } for (const t of tony) { const q = this.misto(t), b = q && this.bunky[`${q.struna}:${q.prazec}`]; if (b) { b.classList.add('svit'); if (q.prazec) b.firstChild.textContent = t.prst || Math.min(4, q.prazec); } }
  }
  stisk(m, ok = true, struna) { const q = struna !== undefined ? { struna, prazec: m - this.struny[struna] } : mistoTonu(this.typ, m, this.volnaG), b = q && this.bunky[`${q.struna}:${q.prazec}`]; if (!b) return; const c = ok ? 'dobre' : 'mimo'; b.classList.remove(c); void b.offsetWidth; b.classList.add(c); setTimeout(() => b.classList.remove(c), 420); this.radky[q.struna].classList.add('chveje'); setTimeout(() => this.radky[q.struna].classList.remove('chveje'), 350); }
  kdeStruna(s, vuci) { const a = this.radky[s].getBoundingClientRect(), r = vuci.getBoundingClientRect(); return { y: a.top - r.top + a.height / 2, h: a.height }; }
  /** Klávesa nebo políčko na hmatníku, kde tón leží. */
  prvek(m, struna) { const q = struna !== undefined ? { struna, prazec: m - this.struny[struna] } : mistoTonu(this.typ, m, this.volnaG); return q && this.bunky[`${q.struna}:${q.prazec}`]; }
  jmena() {}
  /** V akordovém režimu zahraje dotyk celý akord. */
  akordDotykem(a) { this.akt = a; }
  brnkni(nahoru = false) { if (!this.akt) return; akord(this.typ, this.akt, cas(), 1.4, { nahoru, hrac: true }); poDotyku(); const zni = tonyStrun(this.typ, this.akt); this.radky.forEach((r, i) => { if (zni[i] === null) return; r.classList.add('chveje'); setTimeout(() => r.classList.remove('chveje'), 350); }); bus.vysli('uder', { t: cas(), sila: 0.6, zdroj: 'dotyk', nahoru }); bus.vysli('akord', { a: this.akt, t: cas(), zdroj: 'dotyk', nahoru, uder: cas() }); window.Android?.vibruj?.(10); }
}
/** Přejetí nebo klepnutí na plochu jako brnknutí. */
export function plochaBrnkani(el, fn) {
  let y0 = null, ho = false;
  el.addEventListener('pointerdown', e => { y0 = e.clientY; ho = true; });
  el.addEventListener('pointermove', e => { if (ho && Math.abs(e.clientY - y0) > 46) { ho = false; fn(e.clientY < y0); } });
  el.addEventListener('pointerup', () => { if (ho) { ho = false; fn(false); } });
}
const obrCo = (k, n) => k === 'nic' ? ikona('ucho') : jeStrunny(n) ? `<svg viewBox="0 0 34 26">${STRUNNE[n].struny.map((_, i, a) => `<path d="M2 ${a.length > 4 ? 2.5 + i * 4.2 : 4 + i * 6}H32" stroke="${k === 'vse' || i === a.length - 1 ? '#ffd45e' : 'rgba(255,255,255,.4)'}" stroke-width="${k === 'vse' || i === a.length - 1 ? a.length > 4 ? 2.6 : 3.6 : a.length > 4 ? 1.4 : 2}" stroke-linecap="round"/>`).join('')}</svg>` : `<svg viewBox="0 0 34 26">${[0, 1, 2, 3, 4].map(i => `<rect x="${1 + i * 6.6}" y="2" width="5.6" height="22" rx="1.4" fill="${k === 'vse' ? i % 2 ? 'rgba(255,255,255,.4)' : '#ffd45e' : i === 0 ? '#ffd45e' : 'rgba(255,255,255,.4)'}"/>`).join('')}</svg>`;
/** Štítek v záhlaví: hraje se jedna struna, nebo všechny (k: jedna | vse | nic). */
export const stitekCo = (k, t, n) => `<div class="coHrat">${obrCo(k, n)}<b>${t}</b></div>`;
export const vytvorNastroj = (n, el, o) => jeStrunny(n) ? new Strunny(el, n, o) : new Klavir(el, o);
