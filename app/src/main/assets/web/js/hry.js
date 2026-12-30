// Deset miniher. Každá postaví jeviště a vrátí, co se děje v čase (krok) a co udělá zahraný zvuk (uder, ton, akord).
// Jeviště je vysoké 100, široké A.W. Věci s pevne se neposouvají s krajinou.
import { cekej, mezi } from './util.js';
import { barva, nazevAkordu, akordTridy } from './nauka.js';
import { bublinaTonu } from './arena.js';
import { ton, cas } from './zvuk.js';
import { mik } from './mikrofon.js';
import { profil } from './stav.js';

const mezi2 = (a, b, p) => a + (b - a) * mezi(p, 0, 1), hladce = p => { p = mezi(p, 0, 1); return p * p * (3 - 2 * p); };
/** Bublina s tónem o průměru v, stojí nad bodem x, y. */
const bub = (A, m, x, y, v = 21, o = {}) => A.vec(null, { html: bublinaTonu(m), sirka: 100, vyska: 100, m: v * 2.4, x, y, vrstva: 'nahore', ...o });
/** Přidá na postavičku kolečko s tónem. */
const stitek = (v, m, trida = '') => { v.el.insertAdjacentHTML('beforeend', bublinaTonu(m, 'na ' + trida)); return v; };
const dalsi = A => A.q.kroky.find(k => k.ok === null);
/** Slovní odezva na přesnost: učí, jestli se spěchá nebo zpožďuje. */
const presnost = (A, o) => { if (Math.abs(o) < 0.075) A.hlaska('Přesně'); else if (Math.abs(o) > 0.2) A.hlaska(o < 0 ? 'Trochu dřív' : 'Trochu později', false); };
/** Pootevře tlamu nebo zobák loutky. */
const usta = (v, x) => v.el.style.setProperty('--usta', x);

export const HRAJ = {
  /** Zajíc běží sám, úder ho nechá skočit. Čára je kousek před ním, aby na skok zbyl čas. */
  zajic(A) {
    A.pozadi('louka', true); A.pas('trava', 63, 40); const NAD = 0.58, x0 = A.W * 0.22, v = (A.W - x0) / ([1.95, 1.7, 1.45][A.u] + NAD), X = x0 + v * NAD, zem = 83, K = A.q.kroky, konec = K.at(-1).s + 1.7;
    A.vec(null, { html: '<div class="caraH"><i></i></div>', sirka: 60, vyska: 240, m: 62, x: X, y: zem + 7 }).pevne = true; const C = [...A.veci].at(-1);
    K.forEach((k, i) => { const male = K[i + 1] && K[i + 1].s - k.s < 0.45 || i && k.s - K[i - 1].s < 0.45; k.v = A.vec(['parez', 'plot', 'houbaH', 'kamenH'][(i * 3 + A.u) % 4], { x: X + k.s * v, y: zem + 2, m: male ? 25 : 35 }); k.c = A.vec('mrkev', { x: X + k.s * v, y: zem - 36, m: 19, ky: 212 }); });
    A.vec('cilH', { x: X + konec * v, y: zem + 2, m: 74 }); const Z = A.vec('zajicB', { x: x0, y: zem, m: 48, ky: 205 }); Z.pevne = true; Z.trida('bezec'); const skoky = []; let pad = -9;
    const vyska = t => Math.max(0, ...skoky.map(s => t < s.od ? 0 : t < s.vrch ? s.h * Math.sin(Math.PI / 2 * (t - s.od) / (s.vrch - s.od)) : t < s.vrch + 0.3 ? s.h * Math.cos(Math.PI / 2 * (t - s.vrch) / 0.3) : 0));
    return {
      uder(t) { const k = A.krokV(t); if (k) { A.trefa(k); skoky.push({ od: A.t, vrch: Math.max(A.t + 0.13, k.s + NAD), h: 32 }); C.bouchni('zare', 350); A.efekt('papir', 1); presnost(A, t - k.s); } else { A.mimo(); skoky.push({ od: A.t, vrch: A.t + 0.12, h: 8 }); } if (skoky.length > 5) skoky.shift(); },
      krok(t) {
        A.kam = Math.max(-4 * v, t * v); Z.hraj(A.bezi && t < konec + NAD + 0.6); const y = vyska(t), y2 = vyska(t + 0.03); Z.y = zem - y; Z.r = t - pad < 0.6 ? 360 * hladce((t - pad) / 0.6) : mezi((y - y2) * 7, -18, 18); C.a = t < konec - 1 ? 1 : 0;
        for (const k of K) { if (k.ok === null && t > k.s + NAD - 0.08) { A.chyba(k); pad = t; k.let = t; A.efekt('jezek'); A.jiskry(x0 + 6, zem - 12, ['#FFF6E3', '#C99A5B', '#8CCB4E'], 7, true); A.hlaska('Pozdě', false); } if (k.let !== undefined) { const p = t - k.let; k.v.y = zem + 2 - 60 * p + 120 * p * p; k.v.x += 0.8; k.v.r = p * 400; k.v.a = p < 0.9 ? 1 : 0; } if (k.ok && !k.vzal && t > k.s + NAD) { k.vzal = true; k.c.a = 0; A.jiskry(x0, zem - 44, ['#F28A1E', '#58B043', '#FFF6E3'], 6, true); A.efekt('mys', 0.5); } }
        if (t > konec + NAD && !A.konci) { A.jiskry(x0, zem - 30, undefined, 16, true); A.efekt('zajic'); A.dohrat(1100); }
      },
    };
  },

  /** Žabka skáče po leknínech. Lehká úroveň nespěchá, v těžších se leknín pomalu potápí. */
  leknin(A) {
    A.pozadi('rybnik'); A.pas('voda', 60, 46, 'vlni'); const D = 60, zem = 88, K = A.q.kroky, L = [A.vec('leknin', { x: 0, y: zem, m: 50, ky: 165 })];
    K.forEach((k, i) => { k.v = A.vec(i % 3 === 1 ? 'lekninK' : 'leknin', { x: (i + 1) * D, y: zem, m: 50, ky: 165 }); L.push(k.v); k.b = bub(A, k.m, (i + 1) * D, zem - 14, 22); }); const F = A.vec('vlajkaC', { x: K.length * D + 17, y: zem - 1, m: 44 }).hraj();
    const Z = A.vec('zaba', { x: 0, y: zem - 1, m: 44, ky: 222 }); let i = 0, od = 0, skok = null, omylu = 0, pad = null; const novy = t => { od = t; omylu = 0; };
    A.kam = -A.W * 0.28; F.a = 1;
    return {
      ton(m, t) {
        const k = K[i]; if (!k || pad) return; if (m !== k.m) { A.mimo(m); k.omyl = true; omylu++; Z.bouchni('tres', 400); A.hlaska('Jiný leknín', false); return; }
        k.omyl ? A.chyba(k) : A.trefa(k); A.I?.stisk(m, true); skok = { od: A.t, x: Z.x, y: Z.y, na: k.v }; k.b.bouchni('praskne', 300); setTimeout(() => { k.b.a = 0; }, 250); i++; novy(A.t); A.efekt('papir', 1);
      },
      krok(t, dt) {
        const k = K[i], cil = (i - 0.0) * D - A.W * 0.28; A.kam += (cil - A.kam) * Math.min(1, dt * 5); if (t < -0.2) return; A.cekej(k && !pad ? k.m : null, A.u < 2 || omylu > 1 || t - od > 2.8); K.forEach((q, j) => { if (q.ok === null) { const v = j === i ? 25 : 17; q.b.zmen(v * 2.4, dt * 8); q.b.y = zem - 15 - (j === i ? 2 * Math.sin(t * 4) : 0); } }); L.forEach((l, j) => { l.r = 1.5 * Math.sin(t * 1.6 + j); });
        if (skok) { const p = (t - skok.od) / 0.42; Z.x = mezi2(skok.x, skok.na.x, p); Z.y = mezi2(skok.y, zem - 1, p) - 30 * Math.sin(Math.PI * mezi(p, 0, 1)); Z.sy = p < 1 ? 1.1 : 1; Z.r = p < 1 ? 14 * Math.sin(p * 6.3) : 0; if (p >= 1) { A.jiskry(Z.x, zem, ['#E9FBFF', '#57B9D6', '#4DB063'], 7); skok.na.bouchni('zhoupne', 400); skok = null; if (!K[i] && !A.konci) { A.jiskry(Z.x, zem - 30, undefined, 16); A.dohrat(); } } }
        else if (pad) { const p = (t - pad) / 0.9; Z.y = zem - 1 + (p < 0.5 ? 46 * p : 46 * (1 - p)); Z.a = p < 0.35 ? 1 : p < 0.7 ? 0.25 : 1; if (p >= 1) { pad = null; Z.a = 1; Z.y = zem - 1; novy(t); } }
        else if (k && A.q.cas && i) { const p = (t - od) / A.q.cas; L[i].y = zem + 9 * p * p; Z.y = L[i].y - 1; Z.r = p > 0.6 ? 3 * Math.sin(t * 26) : 0; if (p > 1) { k.omyl = true; pad = t; Z.r = 0; L[i].y = zem; A.hlaska('Žbluňk', false); A.efekt('jezek'); A.jiskry(Z.x, zem, ['#E9FBFF', '#57B9D6', '#2F88BE'], 12); } }
      },
    };
  },

  /** Patro se houpe v tempu: přesně nad domem je vždycky na dobu. */
  vez(A) {
    A.pozadi('vesnice'); const zem = 93, F = 50, V = 107 / 240 * F, P = A.q.pulka * A.doba, R = Math.min(A.W * 0.33, 62), cx = A.W / 2, K = A.q.kroky, tol = [0.11, 0.09, 0.07][A.u], druhy = ['patro1', 'patro2', 'patro3', 'patro4'];
    A.vec('zaklad', { x: cx, y: zem, m: 56 }); let vrch = zem - 138 / 240 * 56 + 1.5, off = 0, i = 0, stav = 'houpe', pad = null, kam = 0, doma = null; const hak = A.vec('hak', { m: F, ky: 160 }); hak.el.insertAdjacentHTML('afterbegin', '<u class="lanoH"></u>'); const strecha = A.vec('strecha', { m: 54, ky: 165 }); strecha.a = 0;
    const nove = () => { K[i].v = A.vec(druhy[i % 4], { m: F, ky: 62 }); }, xh = t => R * Math.sin(Math.PI * t / P), N = A.el.querySelector('.nebeH'); nove(); N.style.transform = '';
    const cil = A.vec(null, { html: '<div class="svisleH"></div>', sirka: 20, vyska: 240, m: 60, x: cx, y: vrch });
    return {
      uder(t) {
        if (stav !== 'houpe' || t < -0.2) return; const k = K[i], e = t - Math.round(t / P) * P, x = xh(t), dx = x - off; stav = 'pada'; pad = { od: A.t, x: cx + x, y: k.v.y, e, dx }; k.v.x = cx + x;
        if (Math.abs(e) <= tol || Math.abs(dx) < 2.5) { pad.x = cx + off; pad.sedi = 2; } else pad.sedi = Math.abs(dx) < 22 ? 1 : 0;
      },
      krok(t, dt) {
        const k = K[i], cilK = Math.max(0, 62 - vrch); kam += (cilK - kam) * Math.min(1, dt * 4); A.kamY = kam; N.style.transform = `translate3d(0,${(kam * 0.4 * A.j).toFixed(1)}px,0)`; const y = vrch - 17 - V;
        hak.x = cx + xh(t); hak.y = y; hak.r = -7 * Math.cos(Math.PI * t / P); hak.a = i < K.length ? 1 : 0; cil.y = vrch; cil.x = cx + off; cil.a = i < K.length ? 0.8 : 0;
        if (stav === 'houpe' && k) { k.v.x = hak.x; k.v.y = y; k.v.r = hak.r; const d = Math.round(t / P); if (d !== this.d && t > 0) { this.d = d; A.efekt('drevo', 0.4); cil.bouchni('zare', 200); } }
        else if (stav === 'pada') {
          const p = (A.t - pad.od) / 0.32; k.v.x += (pad.x - k.v.x) * Math.min(1, dt * 12); k.v.y = pad.y + (vrch - V - pad.y) * p * p; k.v.r *= 0.8;
          if (p >= 1) {
            if (pad.sedi) { k.v.x = pad.x; k.v.y = vrch - V + 0.6; k.v.r = pad.sedi > 1 ? 0 : mezi(pad.dx * 0.12, -2.5, 2.5); off = pad.x - cx; vrch -= V - 0.6; A.trefa(k, pad.sedi > 1 ? 1 : 0.7); k.v.bouchni('dosedne', 300); A.jiskry(pad.x, vrch + V, ['#FFF6E3', '#F4B529', '#C9B28C'], pad.sedi > 1 ? 12 : 5); A.efekt('zelva', 0.8); pad.sedi > 1 ? A.hlaska('Přesně') : A.hlaska(pad.e < 0 ? 'Trochu dřív' : 'Trochu později', false); }
            else { A.chyba(k); k.let = { od: A.t, s: Math.sign(pad.dx) || 1, x: k.v.x, y: k.v.y }; A.hlaska(pad.e < 0 ? 'Moc brzy' : 'Moc pozdě', false); A.efekt('jezek'); }
            i++; if (K[i]) { nove(); stav = 'houpe'; } else { stav = 'strecha'; doma = A.t; strecha.a = 1; }
          }
        } else if (stav === 'strecha') { const p = mezi((A.t - doma) / 0.8, 0, 1); strecha.x = cx + off; strecha.y = mezi2(vrch - 70, vrch + 0.8, p * p); if (p >= 1 && !A.konci) { A.jiskry(cx + off, vrch - 20, undefined, 18); A.efekt('zajic'); const z = A.vec(profil().tvar, { x: cx + off, y: vrch - 11, m: 26, vrstva: 'vyskoci' }); z.hraj(); A.hlaska('Dům stojí'); A.dohrat(1900); } }
        for (const q of K) if (q.let) { const p = A.t - q.let.od; q.v.x = q.let.x + q.let.s * 34 * p; q.v.y = q.let.y + 160 * p * p; q.v.r = q.let.s * 260 * p; if (p > 1.2) q.v.a = 0; }
      },
      zprava: () => K.length - K.filter(k => k.let).length > 4 ? `Dům má ${K.filter(k => !k.let && k.ok).length} pater.` : '',
    };
  },

  /** Výška tónu je výška letu. Rozhoduje, kde racek je, když doletí k obruči. */
  racek(A) {
    A.pozadi('molo', true); A.pas('voda', 84, 46, 'vlni'); const T = A.q.tony, rad = m => 71 - 44 * T.indexOf(m) / (T.length - 1), x0 = A.W * 0.24, K = A.q.kroky, v = (A.W - x0) / 3.1;
    K.forEach(k => { const x = x0 + k.s * v, y = rad(k.m); k.v = A.vec('obruc', { x, y, m: 32, ky: 118 }); A.vec('mrakH', { x: x + 2, y: y + 15, m: 34, ky: 84 }); if (y > 42) A.vec('mrakH', { x: x - 3, y: y - 14, m: 30, ky: 172 }); k.b = bub(A, k.m, x, y, 17, { ky: 50 }); });
    const Z = A.vec('racekL', { x: x0, y: 50, m: 38, kx: 110, ky: 130 }); Z.pevne = true; Z.trida('letec').hraj(); let cil = null, y = 50, vr = -9;
    return {
      ton(m) { if (!T.includes(m)) return A.mimo(m); const k = dalsi(A); if (cil !== m) A.efekt('papir'); cil = m; y = rad(m); if (k && k.m === m) { k.b.trida('spravne'); A.I?.stisk(m, true); } else { A.navic += 0.5; A.I?.stisk(m, false); } },
      krok(t, dt) {
        A.kam = t * v; const s = y - Z.y; Z.y += s * Math.min(1, dt * 7) + 0.05 * Math.sin(t * 5); Z.r = t - vr < 0.6 ? 360 * hladce((t - vr) / 0.6) : mezi(s * 1.2, -24, 24); const k = dalsi(A); if (t > -0.2) A.cekej(k ? k.m : null, A.u < 2);
        if (k && t >= k.s + (cil === k.m ? 0 : 0.25)) { if (cil === k.m) { A.trefa(k); k.v.bouchni('zare', 400); k.b.bouchni('praskne', 300); setTimeout(() => { k.b.a = 0; }, 250); A.jiskry(x0 + 6, y, ['#F9C93A', '#FFF6E3', '#14A3A6'], 9, true); A.efekt('zajic', 0.5); } else { A.chyba(k); vr = t; A.jiskry(x0 + 8, Z.y, ['#FFFFFF', '#C9DBF0'], 9, true); A.efekt('jezek'); A.hlaska(cil === null ? 'Kde je tón?' : T.indexOf(cil) < T.indexOf(k.m) ? 'Moc nízko' : 'Moc vysoko', false); } }
        if (!k && t > K.at(-1).s + 1.2) A.dohrat(500);
      },
    };
  },

  /** Jablka padají v rytmu. Chytí se jen tónem ve správnou chvíli, shnilá mají zůstat ležet. */
  jablka(A) {
    A.pozadi('podzim'); const T = A.q.tony, okr = T.length < 4 ? 0.22 : 0.12, sl = m => A.W * (okr + (1 - 2 * okr) * Math.max(0, T.indexOf(m)) / (T.length - 1)), kos = 79, K = A.q.kroky, F = [2.7, 2.3, 1.9][A.u], hrom = [];
    T.forEach(m => A.vec(null, { html: `<div class="sloupH" style="--b:${barva(m)}"></div>`, sirka: 60, vyska: 240, m: 100, x: sl(m), y: 100 }));
    for (let i = 0; i < 5; i++) { const q = A.vec(['jablkoC', 'jablkoL', 'jablkoZ', 'jablkoC', 'jablkoL'][i], { m: 25, ky: 176 }); q.a = 0; hrom.push(q); } const M = A.vec('medvedK', { x: A.W / 2, y: 100, m: 56 }); let cil = A.W / 2, plno = 0;
    K.forEach((k, i) => { k.v = stitek(A.vec(k.shnile ? 'jablkoS' : ['jablkoC', 'jablkoZ', 'jablkoL'][i % 3], { x: sl(k.m), y: -20, m: 52, ky: 132 }), k.m, 'jab'); });
    return {
      ton(m, t) {
        const k = A.krokV(t, m); if (T.includes(m)) cil = sl(m); if (!k) return A.mimo(m); k.ch = A.t; k.chy = k.v.y;
        if (k.shnile) { A.chyba(k); A.I?.stisk(m, false); M.bouchni('tres', 500); A.hlaska('Shnilé!', false); A.efekt('jezek'); } else { A.trefa(k); plno++; A.efekt('zelva', 0.6); presnost(A, t - k.s); A.jiskry(sl(m), kos, ['#58B043', '#FFF6E3', barva(m)], 7, true); }
      },
      krok(t, dt) {
        M.x += (cil - M.x) * Math.min(1, dt * 16); M.r = mezi((cil - M.x) * 0.25, -8, 8); hrom.forEach((q, i) => { q.a = i < plno ? 1 : 0; q.x = M.x + [-7, 7, 0, -3.5, 4][i]; q.y = kos + [4, 4, 3, 0.5, 0.5][i]; q.r = [-14, 12, 4, -30, 26][i]; });
        for (const k of K) {
          if (k.ch !== undefined) { const p = (t - k.ch) / 0.2; k.v.x = mezi2(k.v.x, M.x, p); k.v.y = mezi2(k.chy, kos + 3, p); k.v.m = mezi2(52, 24, p); k.v.velikost(); k.v.a = p >= 1 ? 0 : 1; continue; }
          const d = k.s - t; if (d > F) { k.v.a = 0; continue; } k.v.a = 1; k.v.y = Math.min(97, kos - d * (kos + 14) / F); k.v.r = k.v.y >= 97 ? 80 : 6 * Math.sin(t * 3 + k.s);
          if (k.ok === null && t > k.s + A.q.okno + 0.04) { if (k.shnile) { k.ok = true; A.dobre++; A.hotovo++; A.pokrok(); } else { A.chyba(k); A.efekt('jezek'); } k.dole = t; } if (k.dole !== undefined && t > k.dole + 0.45) k.v.a = mezi(1 - (t - k.dole - 0.45) * 3, 0, 1);
        }
        const k = K.find(q => q.ok === null && !q.shnile); if (t > -0.6) A.cekej(k ? k.m : null, A.u < 2); if (!dalsi(A) && !A.konci) { A.jiskry(M.x, kos - 10, undefined, 14); M.hraj(); A.dohrat(1300); }
      },
    };
  },

  /** Vláček jede sám. Akord spustí most, bez něj musí před řekou zastavit a počkat. */
  vlak(A) {
    A.pozadi('statek', true); A.pas('koleje', 66, 46); const kol = 80.4, v = 27, G = 42, D = v * (A.q.cas + 1.1) + G, K = A.q.kroky, prvni = v * A.q.cas + 26, voz = [], pas = ['mys', 'pes', 'kocka', 'zajic', 'jezek', 'sova'];
    K.forEach((k, i) => {
      const x = k.x = prvni + i * D; A.vec(null, { html: '<div class="rekaH"></div>', sirka: G, vyska: 40, m: 240, x: x + G / 2, y: 106 }); k.most = A.vec('mostek', { x: x - 1, y: kol + 1.5, m: 50, kx: -4, ky: 106 }); k.most.r = -64;
      k.sc = A.vec('semC', { x: x - 11, y: kol + 1, m: 38 }); k.sz = A.vec('semZ', { x: x - 11, y: kol + 1, m: 38 }); k.sz.a = 0; k.b = A.vec(null, { html: `<div class="bubA" style="--b:${barva(60 + akordTridy(k.a)[0])}"><b>${nazevAkordu(k.a)}</b></div>`, sirka: 130, vyska: 100, m: 46, x: x - 11, y: kol - 35, vrstva: 'nahore' });
    });
    const L = A.vec('vlacek', { x: 0, y: kol + 0.6, m: 48, kx: 206 }); L.trida('kola').hraj(); let P = 0, stoji = false, kour = 0; const cel = () => P - A.W * mezi(0.42 + voz.length * 0.075, 0, 0.72); A.kam = cel();
    const pripoj = i => { const o = A.vec(pas[i % 6], { y: kol - 9, m: 27 }), w = A.vec('vagon', { y: kol + 0.6, m: 42 }); o.hraj(); w.trida('kola').hraj(); voz.push({ o, w, x: P - 150 }); };
    return {
      akord(a) { const k = dalsi(A); if (!k || k.x - P > v * A.q.cas) return false; if (a !== k.a) { A.mimo(); A.hlaska('Jiný akord', false); return false; } k.dolu = A.t; k.pozde ? A.chyba(k) : A.trefa(k); if (!k.pozde && voz.length < 4) k.vuz = true; k.b.trida('spravne'); k.sc.a = 0; k.sz.a = 1; A.efekt('zelva', 0.9); stoji = false; return true; },
      krok(t, dt) {
        const k = dalsi(A), i0 = k !== K[0]; if (k && P >= k.x - 5) { if (!stoji) { stoji = true; k.pozde = true; A.hlaska('Vláček čeká', false); A.jiskry(P - 6, kol - 40, ['#FFFFFF', '#DDE3F0'], 9); } } if (!stoji && t > -0.4) P += v * dt * (k && i0 && k.x - P > v * A.q.cas + 4 ? 2.6 : 1); L.x = P; L.y = kol + 0.6 + (stoji ? 0 : 0.25 * Math.sin(t * 22)); L.hraj(!stoji);
        A.kam += (cel() - A.kam) * Math.min(1, dt * 6); voz.forEach((w, j) => { const cil = P - 41 - j * 36 - 19; w.x += Math.min(cil - w.x, dt * 95); w.w.x = w.x; w.o.x = w.x - 1; w.w.hraj(!stoji); w.w.y = kol + 0.6 + (stoji ? 0 : 0.25 * Math.sin(t * 22 + j)); });
        for (const q of K) if (q.dolu !== undefined) { const p = (t - q.dolu) / 0.38; q.most.r = p < 1 ? -64 * (1 - p * p) : 2.4 * Math.exp(-(p - 1) * 3) * Math.sin(p * 9) * -1; if (q.vuz && P > q.x + G + 12) { q.vuz = false; pripoj(voz.length); } if (P > q.x + 4) q.b.a = 0; }
        if (!stoji && t > kour) { kour = t + 0.42; A.jiskry(P - 11, kol - 38, ['#FFFFFF', '#E6EBF6'], 3); } if (t > -0.3) A.cekejAkord(k && k.x - P <= v * A.q.cas ? k.a : null);
        if (!k && P > K.at(-1).x + G + 30 && !A.konci) { A.jiskry(P - 20, kol - 30, undefined, 18); A.dohrat(1500); }
      },
      zprava: () => voz.length ? `Vláček veze ${voz.length === 1 ? 'jednoho pasažéra' : `${['', '', 'dva', 'tři', 'čtyři'][voz.length]} pasažéry`}.` : '',
    };
  },

  /** Duchové letí k ohni z obou stran. Tón rozesměje vždy toho, který je nejblíž. */
  straz(A) {
    A.pozadi('tabor'); const K = A.q.kroky, s = Math.max(A.W / 1600, 100 / 900), ox = A.W / 2, oy = 100 - 0.27 * 900 * s; let svetla = 5, tma = 5; const Lx = Math.min(A.W * 0.2, 42), T = A.el.querySelector('.tmaH'), lis = A.vec('liska', { x: ox + Lx, y: 101, m: 42 });
    K.forEach((k, i) => { const L = i % 2 ? 1 : 0, y = 20 + (i * 37 % 45); k.z = [L ? A.W + 16 : -16, y]; k.v = stitek(A.vec(['duch', 'duchR', 'duchM'][i % 3], { x: k.z[0], y, m: 50, ky: 130 }), k.m, 'duchB'); k.v.sx = L ? 1 : 1; k.v.a = 0; k.f = i * 1.7; k.v.hraj(); });
    const sviti = () => { const r = (tma * 0.17 + 0.16) * A.S.h * 1.25; T.style.background = `radial-gradient(circle at ${ox * A.j}px ${oy * A.j}px, transparent ${r * 0.45}px, rgba(9,11,42,.8) ${r * 1.9}px)`; }; sviti();
    return {
      zmena: sviti,
      ton(m, t) { const k = K.filter(q => q.ok === null && q.p > 0.03 && q.m === m).sort((a, b) => b.p - a.p)[0]; if (!k) return A.mimo(m); A.trefa(k); k.pryc = A.t; k.od = [k.v.x, k.v.y]; A.jiskry(k.v.x, k.v.y, ['#FFE08A', '#FFFFFF', barva(m)], 11); A.efekt('mys', 0.8); lis.hraj(); clearTimeout(this.l); this.l = setTimeout(() => lis.hraj(false), 700); },
      krok(t, dt) {
        tma += (svetla - tma) * Math.min(1, dt * 3); if (Math.abs(svetla - tma) > 0.01) sviti(); const ziv = [];
        for (const k of K) {
          if (k.pryc !== undefined) { const p = (t - k.pryc) / 0.8; k.v.x = k.od[0]; k.v.y = k.od[1] - 34 * p; k.v.r = 360 * hladce(p); k.v.a = mezi(1.3 - 1.3 * p, 0, 1); continue; } if (k.fuk !== undefined) { k.v.a = mezi(1 - (t - k.fuk) * 2, 0, 1); continue; }
          k.p = (t - k.s) / A.q.let; if (k.p < 0 || A.konci) { k.v.a = A.konci ? k.v.a * 0.9 : 0; continue; } ziv.push(k); const p = k.p, e = p * (0.7 + 0.3 * p); k.v.a = mezi(p * 12, 0, 1); k.v.x = k.z[0] + (ox + (k.z[0] < ox ? -13 : 13) - k.z[0]) * e; k.v.y = k.z[1] + (oy - 14 - k.z[1]) * e + 4 * Math.sin(t * 2.2 + k.f); k.v.r = 5 * Math.sin(t * 1.7 + k.f);
          if (p >= 1) { A.chyba(k); k.fuk = t; svetla--; A.hlaska('Fííí', false); A.efekt('krab', 1); A.jiskry(ox, oy - 8, ['#FF9A3D', '#5B6796', '#C9CDE0'], 9); if (!svetla && !A.konci) { A.hlaska('Oheň zhasl', false); A.dohrat(1500); } }
        }
        ziv.sort((a, b) => b.p - a.p); const z = ziv.find(k => k.ok === null), jeden = z && ziv.every(k => k.m === z.m), klic = z ? z.m + (jeden ? 'j' : 'v') : '-'; if (klic !== this.k && t > -0.2) { this.k = klic; mik.cekane = jeden ? { tony: [z.m] } : null; A.I?.ukaz(z && A.u < 2 ? [{ m: z.m }] : []); } ziv.forEach(k => k.v.trida('prvni', k === z));
        if (!dalsi(A) && !A.konci) { A.jiskry(ox, oy - 20, undefined, 18); A.hlaska('Oheň hoří'); lis.hraj(); A.dohrat(1500); }
      },
      zprava: () => svetla === 5 ? 'Oheň ani nezablikal.' : '',
    };
  },

  /** Každý správný tón posune saně k další vlajce, koule se valí stále stejně rychle. */
  sane(A) {
    A.pozadi('hory', true); A.pas('snih', 58, 54, 'siroky'); A.scena.style.transform = 'rotate(3.5deg)'; const D = 46, zem = 84, K = A.q.kroky, posun = A.W * 0.42;
    K.forEach((k, i) => { k.v = A.vec(i % 2 ? 'vlajkaM' : 'vlajkaC', { x: (i + 1) * D, y: zem - 3, m: 42 }); k.b = bub(A, k.m, (i + 1) * D, zem - 37, 18); }); A.vec('cilH', { x: (K.length + 1) * D + 18, y: zem, m: 74 });
    const koule = A.vec('snehovka', { y: zem - 17, m: 56, ky: 126 }), Z = A.vec('vlkS', { x: 0, y: zem + 3, m: 46, ky: 224 }); let i = 0, S = 0.55, kou = -1.5, chyc = 0, stop = 0, posl = 0, omylu = 0, jede = false; A.kam = S * D - posun;
    return {
      ton(m) { const k = K[i]; if (!k) return; if (m !== k.m) { A.mimo(m); k.omyl = true; omylu++; Z.bouchni('tres', 350); return; } k.omyl ? A.chyba(k) : A.trefa(k); A.I?.stisk(m, true); i++; jede = true; posl = A.t; omylu = 0; k.v.hraj(); k.b.bouchni('praskne', 300); setTimeout(() => { k.b.a = 0; }, 250); A.jiskry(Z.x - 14, zem, ['#FFFFFF', '#C6D9F2'], 5); A.efekt('krab', 0.8); },
      krok(t, dt) {
        const cil = i ? i + 0.55 + (i === K.length ? 1.3 : 0) : 0.55, r = cil - S; S += r * Math.min(1, dt * 6); Z.x = S * D; Z.y = zem + 3 - Math.min(3, r * 4) * Math.abs(Math.sin(t * 9)); Z.r = t < stop ? 360 * hladce(1 - (stop - t) / 0.7) : -Math.min(9, r * 9); Z.hraj(r > 0.05);
        A.kam += (S * D - posun - A.kam) * Math.min(1, dt * 9); if (jede && t > stop + 0.8 && i < K.length) kou += A.q.rychlost * dt; kou = Math.max(kou, S - 2.05); koule.x = kou * D; koule.r = kou * D * 2.1; koule.y = zem - 17 + 0.8 * Math.sin(t * 15) * (jede ? 1 : 0);
        if (jede && S - kou < 0.62 && t > stop && i < K.length) { chyc++; stop = t + 0.7; kou = S - 2.05; A.navic += K.length * 0.1 + 3; A.serie = 0; A.pokrok(); A.jiskry(Z.x, zem - 10, ['#FFFFFF', '#DDE9FA', '#C6D9F2'], 16); A.hlaska('Koule!', false); A.efekt('zelva', 1); }
        const k = K[i]; K.forEach((q, j) => { if (q.ok === null) { q.b.zmen((j === i ? 26 : 17) * 2.4, dt * 10); } }); if (t > -0.2) A.cekej(k ? k.m : null, A.u < 2 || omylu > 1 || t - Math.max(0, posl) > 1.8); if (!k && r < 0.1 && !A.konci) { A.jiskry(Z.x, zem - 30, undefined, 18); A.hlaska('V cíli'); A.dohrat(1300); }
      },
      zprava: () => chyc ? `Koule vlka ${chyc === 1 ? 'jednou' : `${chyc}×`} dohonila.` : 'Koule nestačila.',
    };
  },

  /** Paměťová hra: řada lampionů je pokaždé o jeden delší. V těžké úrovni sova svítit nenechá, jen hraje. */
  ozvena(A) {
    A.pozadi('haj'); A.el.querySelector('.tmaH').style.background = 'linear-gradient(rgba(12,14,58,.72), rgba(20,22,74,.42))'; const T = [...new Set(A.q.kroky.map(k => k.m))], sada = A.q.tony.slice(0, Math.max(5, 0)).filter(m => T.includes(m) || A.q.tony.length <= 5).slice(0, 5), N = sada.length, x = i => A.W * (0.33 + 0.56 * (N > 1 ? i / (N - 1) : 0.5)), y = i => 74 + 5 * Math.sin(Math.PI * (N > 1 ? i / (N - 1) : 0.5));
    A.vec(null, { html: '<svg class="provazH" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 2Q50 24 100 2" vector-effect="non-scaling-stroke"/></svg>', sirka: 240 * 0.74, vyska: 24, m: A.W, x: A.W * 0.61, y: 41 });
    const LA = {}; sada.forEach((m, i) => { LA[m] = A.vec(null, { html: `<div class="lampH" style="--b:${barva(m)}"><img src="grafika/veci/lampion0.webp" alt=""><img src="grafika/veci/lampion.webp" alt=""></div>`, sirka: 100, vyska: 125, m: 78, x: x(i), y: y(i) }); LA[m].el.insertAdjacentHTML('beforeend', bublinaTonu(m, 'na lam')); });
    const S = A.vec('sova', { x: A.W * 0.13, y: 100, m: 72 }); A.celkem = A.q.po - A.q.od + 1; let posl = false, dalK = null; const rozsvit = (m, ms) => { const l = LA[m]; if (!l) return; l.trida('sviti'); clearTimeout(l.c); l.c = setTimeout(() => l.trida('sviti', false), ms); };
    const zije = z => A.zije && A.bezi && A.z === z, mez = [680, 580, 520][A.u];
    return {
      ton(m) { if (posl) dalK?.(m); },
      async start() {
        const z = A.z; await cekej(Math.max(0, (A.z - cas()) * 1000 + 150));
        for (let d = A.q.od; d <= A.q.po && zije(z); d++) {
          const rada = A.q.kroky.slice(0, d).map(k => k.m); let ok = false, omylu = 0;
          for (; !ok && omylu < 3 && zije(z);) {
            posl = false; A.cekej(null); S.hraj(); A.hlaska('Poslouchat'); await cekej(650);
            for (const m of rada) { if (!zije(z)) return; ton(A.n, m, cas(), mez / 1000 * 0.85); if (!A.q.potme) rozsvit(m, mez * 0.75); await cekej(mez); } if (!zije(z)) return; S.hraj(false); A.hlaska('Teď zahrát'); posl = true; ok = true;
            for (let i = 0; i < rada.length && ok; i++) { A.cekej(rada[i], omylu > 0 && A.u < 2 || omylu > 1); const m = await new Promise(r => { dalK = r; }); if (!zije(z)) return; if (m === rada[i]) { rozsvit(m, 420); A.I?.stisk(m, true); } else { ok = false; omylu++; A.mimo(m); LA[m]?.bouchni('tres', 400); S.bouchni('tres', 400); A.hlaska('Ještě jednou', false); posl = false; await cekej(900); } }
          }
          if (!zije(z)) return; posl = false; if (ok && !omylu) { A.trefa(); this.nej = d; } else A.chyba(); if (ok) { sada.forEach(m => rozsvit(m, 500)); A.efekt('zajic', 0.6); A.jiskry(A.W * 0.13, 40, ['#F4B529', '#C9B8EA', '#FFF6E3'], 9); if (d < A.q.po) A.hlaska(`${d} tóny v paměti`.replace(/^([5-9]) tóny/, '$1 tónů')); } await cekej(900);
        }
        if (zije(z)) { sada.forEach(m => rozsvit(m, 3000)); S.hraj(); A.dohrat(1200); }
      },
      krok(t) { S.r = 1.2 * Math.sin(t * 1.3); for (const m of sada) LA[m].r = 2.4 * Math.sin(t * 1.4 + LA[m].x); },
      zprava() { return this.nej ? `Nejdelší řada z paměti: ${this.nej}.` : ''; },
    };
  },

  /** Ohnivé koule přilétají v rytmu. Správný tón u štítu je pošle zpátky. */
  drak(A) {
    A.pozadi('hrad'); const K = A.q.kroky, dx = A.W * 0.84, dy = 101, dm = 92, us = [dx - 70 / 240 * dm, dy - 132 / 240 * dm], hx = Math.max(20, A.W * 0.12), sx = hx + 20, sy = 76, F = [2.4, 2.1, 1.75][A.u]; let srdci = A.q.srdci, dT = -9;
    const D = A.vec('drakV', { x: dx, y: dy, m: dm }).hraj(), H = A.vec(profil().tvar, { x: hx, y: 100, m: 48 }), S = A.vec('stit', { x: sx, y: sy, m: 40, ky: 122 }); const sr = Array.from({ length: srdci }, (_, i) => A.vec('srdce', { x: hx - 12 + i * 7, y: 50, m: 9, ky: 200 }));
    K.forEach(k => { k.v = stitek(A.vec('ohnivka', { m: 50, kx: 104, ky: 120 }), k.m, 'ohen'); k.v.a = 0; });
    return {
      ton(m, t) { const k = A.krokV(t, m); if (!k) return A.mimo(m); A.trefa(k); k.zp = A.t; k.od = [k.v.x, k.v.y]; S.bouchni('zare', 350); H.bouchni('hopne', 300); A.efekt('zelva', 0.9); presnost(A, t - k.s); A.jiskry(sx + 6, sy, ['#F4C326', '#5F95EE', '#FFF6E3'], 9); },
      krok(t) {
        let u = 0; D.y = dy - 1.5 - 1.5 * Math.sin(t * 2); D.r = t - dT < 0.5 ? 6 * Math.sin((t - dT) * 38) : 0;
        for (const k of K) {
          if (k.zp !== undefined) { const p = (t - k.zp) / 0.45; k.v.x = mezi2(k.od[0], us[0] + 14, p); k.v.y = mezi2(k.od[1], us[1] + 12, p) - 16 * Math.sin(Math.PI * mezi(p, 0, 1)); k.v.sx = -1; k.v.a = p < 1 ? 1 : 0; if (p >= 1 && !k.zas) { k.zas = true; dT = t; A.jiskry(us[0] + 16, us[1] + 14, ['#F28A1E', '#FFE08A', '#9A5AD0'], 10); } continue; }
          if (k.ok === false) { k.v.a = 0; continue; } const p = 1 - (k.s - t) / F; if (p < 0) { k.v.a = 0; if (p > -0.2) u = 1; continue; } if (p < 0.12) u = 1; k.v.a = 1; k.v.x = us[0] + (sx + 9 - us[0]) * p; k.v.y = us[1] + (sy - us[1]) * p - 13 * Math.sin(Math.PI * mezi(p, 0, 1)); k.v.r = 4 * Math.sin(t * 12 + k.s); const z = mezi(0.35 + p * 5, 0.35, 1); k.v.sx = k.v.sy = z;
          if (t > k.s + A.q.okno + 0.03) { A.chyba(k); H.bouchni('tres', 500); S.bouchni('tres', 400); A.jiskry(hx, 80, ['#E5432D', '#F28A1E', '#FFD24A'], 12); A.efekt('jezek', 1); srdci--; if (sr[srdci]) sr[srdci].bouchni('praskne', 300), setTimeout(() => { sr[srdci].a = 0; }, 250); if (!srdci && !A.konci) { A.hlaska('Drak vyhrál', false); A.dohrat(1500); } }
        }
        usta(D, A.konci ? 0.5 + 0.5 * Math.sin(t * 14) : u); const k = dalsi(A); if (t > -0.6) A.cekej(k ? k.m : null, A.u < 2);
        if (!k && !A.konci) { A.hlaska('Drak se vzdává'); A.jiskry(dx, 50, undefined, 20); H.hraj(); A.dohrat(2000); }
      },
      zprava: () => srdci === A.q.srdci ? 'Štít vydržel bez škrábance.' : srdci ? `Zbylo ${srdci === 1 ? 'jedno srdce' : `${srdci} ${srdci < 5 ? 'srdce' : 'srdcí'}`}.` : '',
    };
  },
};

