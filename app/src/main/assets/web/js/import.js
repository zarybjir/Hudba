// Import not ze souborů: PDF, MusicXML, MXL, MIDI, ABC, MuseScore a písnička uložená touto hrou.
import { akordZ, odhadTempa, prazdny, uklid, odZacatku, doplnAkordy, zeSouboru, TAKTY, vTaktu, slouc } from './navrh.js';
import { trida, akordTridy } from './nauka.js';
import { tonina, zharmonizuj } from './prepis.js';
export const PRIPONY = ['musicxml', 'xml', 'mxl', 'mid', 'midi', 'kar', 'abc', 'mscz', 'mscx', 'json', 'pisnicka', 'pdf'];
const E = 1e-6, chyba = kod => { throw Object.assign(new Error(kod), { kod }); };
const text = b => { const u = new Uint8Array(b); if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder('utf-16le').decode(b); if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1250').decode(b); } };

/** Rozbalí jeden soubor ze zipu (mxl, mscz). */
async function zip(b, vyber) {
  const d = new DataView(b), u = new Uint8Array(b); let k = b.byteLength - 22; while (k >= 0 && d.getUint32(k, true) !== 0x06054b50) k--; if (k < 0) chyba('poskozeny');
  const n = d.getUint16(k + 10, true), soub = []; let p = d.getUint32(k + 16, true);
  for (let i = 0; i < n && p + 46 <= b.byteLength && d.getUint32(p, true) === 0x02014b50; i++) { const l = d.getUint16(p + 28, true); soub.push({ jm: new TextDecoder().decode(u.subarray(p + 46, p + 46 + l)), zp: d.getUint16(p + 10, true), vel: d.getUint32(p + 20, true), plne: d.getUint32(p + 24, true), z: d.getUint32(p + 42, true) }); p += 46 + l + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
  const cti = async s => { if (s.plne > 4e7) chyba('velky'); const o = s.z + 30 + d.getUint16(s.z + 26, true) + d.getUint16(s.z + 28, true), c = u.subarray(o, o + s.vel); return s.zp === 0 ? c.slice().buffer : await new Response(new Blob([c]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); };
  const s = await vyber(soub, cti); if (!s) chyba('poskozeny'); return cti(s);
}
const xmlDok = t => { const d = new DOMParser().parseFromString(t.replace(/^\uFEFF/, ''), 'application/xml'); if (d.querySelector('parsererror')) chyba('poskozeny'); return d; };
const deti = (e, jm) => e ? [...e.children].filter(x => x.tagName === jm) : [], dite = (e, jm) => deti(e, jm)[0], cislo = (e, jm, v = 0) => { const x = dite(e, jm); return x ? Number(x.textContent) : v; }, slovo = (e, jm) => dite(e, jm)?.textContent.trim() || '';

/** Rozbalí repetice, volty, da capo a dal segno: vrátí pořadí, v jakém se takty hrají. */
function poradi(takty) {
  const o = [], n = takty.length, najdi = (k, od = 0) => { for (let i = od; i < n; i++) if (takty[i][k]) return i; return -1; }; let zac = 0, i = 0, kolo = 1, kroku = 0, skok = false;
  const dalsiVolta = i => { let k = i; while (k < n && takty[k].volta === takty[i].volta) k++; return k < n && !!takty[k].volta; };
  while (i < n && kroku++ < 6000) {
    const t = takty[i]; if (t.od && zac !== i && !skok) { zac = i; kolo = 1; }
    if (t.volta && (skok ? dalsiVolta(i) : !t.volta.includes(kolo))) { i++; continue; }
    o.push(i);
    if (skok) { if (t.fine) break; const c = t.kCode ? najdi('coda', i + 1) : -1; i = c > 0 ? c : i + 1; continue; }
    if (t.zpet && kolo < (t.krat || 2)) { kolo++; i = zac; continue; }
    if (t.zpet) { zac = i + 1; kolo = 1; }
    if (t.skok) { skok = true; i = t.skok === 'ds' ? Math.max(0, najdi('segno')) : 0; continue; } i++;
  }
  return o;
}
const ZNACKY = ['od', 'zpet', 'krat', 'volta', 'skok', 'segno', 'coda', 'kCode', 'fine'];
/** Repetice bývají zapsané jen u první osnovy, platí ale pro všechny. */
const spojZnacky = osnovy => { const n = Math.max(0, ...osnovy.map(o => o.length)); for (let i = 0; i < n; i++) for (const z of ZNACKY) { const v = osnovy.find(o => o[i]?.[z])?.[i][z]; if (v) for (const o of osnovy) if (o[i]) o[i][z] = v; } };
/** Z taktů po sobě složí hlas: [{m, t, d, s}] a akordy v čase. Neúplný první takt je předtaktí. */
function slozTakty(takty, v) {
  let t = 0; const noty = [], akordy = [], p = poradi(takty); if (!p.length) return { noty, akordy };
  const prv = takty[p[0]], d0 = prv.delka || v; if (d0 < v - E) t = v - d0;
  let vaz = null;
  for (const i of p) { const k = takty[i]; for (const a of k.akordy) akordy.push({ a: a.a, t: t + a.t }); for (const n of k.noty) { if (n.navaz && vaz && vaz.m === n.m && Math.abs(vaz.t + vaz.d - t - n.t) < 0.02) { vaz.d += n.d; if (!n.dal) vaz = null; continue; } const x = { m: n.m, t: t + n.t, d: n.d, ...(n.s ? { s: n.s } : {}) }; noty.push(x); if (n.dal) vaz = x; } t += k.delka || v; }
  return { noty, akordy };
}
/** Tóny ve stejném čase: zůstane nejvyšší. */
const vrchni = n => { const o = []; for (const x of [...n].sort((a, b) => a.t - b.t || b.m - a.m)) if (!o.length || x.t > o[o.length - 1].t + 0.05) o.push(x); else if (!o[o.length - 1].s && x.s) o[o.length - 1].s = x.s; return o; };

// ── MusicXML ─────────────────────────────────────────────
function musicxml(d) {
  if (d.documentElement.tagName !== 'score-partwise') chyba(d.documentElement.tagName === 'score-timewise' ? 'timewise' : 'format');
  const R = d.documentElement, nazev = slovo(dite(R, 'work'), 'work-title') || slovo(R, 'movement-title') || deti(R, 'credit').map(c => slovo(c, 'credit-words')).find(Boolean) || '', jmena = Object.fromEntries(deti(dite(R, 'part-list'), 'score-part').map(p => [p.getAttribute('id'), slovo(p, 'part-name')]));
  let takt = null, bpm = 0; const hlasy = [], osnovy = []; let spolecne = [];
  deti(R, 'part').forEach((part, pi) => {
    let div = 1, transp = 0; const H = new Map(), meta = []; let v = takt ? takt[0] * 4 / takt[1] : 4;
    for (const me of deti(part, 'measure')) {
      const T = { delka: 0, akordy: [] }; let t = 0, max = 0, posl = 0; const N = new Map();
      for (const e of me.children) {
        if (e.tagName === 'attributes') { div = cislo(e, 'divisions', div) || 1; const ti = dite(e, 'time'); if (ti && slovo(ti, 'beats')) { const x = [slovo(ti, 'beats').split('+').reduce((s, q) => s + Number(q), 0), cislo(ti, 'beat-type', 4)]; takt ||= x; v = x[0] * 4 / x[1]; } const tr = dite(e, 'transpose'); if (tr) transp = cislo(tr, 'chromatic') + 12 * cislo(tr, 'octave-change'); }
        else if (e.tagName === 'backup') t -= cislo(e, 'duration') / div; else if (e.tagName === 'forward') { t += cislo(e, 'duration') / div; max = Math.max(max, t); }
        else if (e.tagName === 'direction' || e.tagName === 'sound') { const s = e.tagName === 'sound' ? e : dite(e, 'sound'), q = Number(s?.getAttribute('tempo')); if (q && !bpm) bpm = q; if (s?.getAttribute('dacapo') === 'yes') T.skok = 'dc'; if (s?.getAttribute('dalsegno')) T.skok = 'ds'; if (s?.getAttribute('segno')) T.segno = true; if (s?.getAttribute('coda')) T.coda = true; if (s?.getAttribute('tocoda')) T.kCode = true; if (s?.getAttribute('fine')) T.fine = true; const mt = e.querySelector?.('metronome'); if (!bpm && mt && cislo(mt, 'per-minute')) bpm = cislo(mt, 'per-minute') * ({ half: 2, eighth: 0.5 }[slovo(mt, 'beat-unit')] || 1) * (dite(mt, 'beat-unit-dot') ? 1.5 : 1); }
        else if (e.tagName === 'harmony') { const r = dite(e, 'root'); if (r) { const a = cislo(r, 'root-alter'), k = dite(e, 'kind'), kt = k?.textContent.trim() || '', a2 = akordZ(slovo(r, 'root-step') + (a > 0 ? '#' : a < 0 ? 'b' : '') + (/^minor|^dim|^half/.test(kt) ? 'm' : /^dominant/.test(kt) ? '7' : '')); if (a2) T.akordy.push({ a: a2, t: Math.max(0, t + cislo(e, 'offset') / div) }); } }
        else if (e.tagName === 'barline') { const r = dite(e, 'repeat'), en = dite(e, 'ending'); if (r?.getAttribute('direction') === 'forward') T.od = true; if (r?.getAttribute('direction') === 'backward') { T.zpet = true; T.krat = Number(r.getAttribute('times')) || 2; } if (en) { if (en.getAttribute('type') === 'start') T.voltaOd = (en.getAttribute('number') || '1').split(/[ ,]+/).map(Number); else T.voltaDo = true; } }
        else if (e.tagName === 'note') {
          if (dite(e, 'grace') || dite(e, 'cue')) continue; const du = cislo(e, 'duration') / div, spolu = !!dite(e, 'chord'), z = spolu ? posl : t, pi2 = dite(e, 'pitch'), hl = `${slovo(e, 'staff') || 1}/${slovo(e, 'voice') || 1}`;
          if (pi2) { const m = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[slovo(pi2, 'step')] + Math.round(cislo(pi2, 'alter')) + 12 * (cislo(pi2, 'octave') + 1) + transp, va = deti(e, 'tie').map(x => x.getAttribute('type')), ly = dite(e, 'lyric'); let s = ly ? deti(ly, 'text').map(x => x.textContent.trim()).join(' ') : ''; if (s && /^(begin|middle)$/.test(slovo(ly, 'syllabic'))) s += '-'; if (!N.has(hl)) N.set(hl, []); N.get(hl).push({ m, t: z, d: du, navaz: va.includes('stop'), dal: va.includes('start'), s }); }
          if (!spolu) { posl = t; t += du; max = Math.max(max, t); }
        }
      }
      T.delka = max; meta.push(T); for (const [k, n] of N) { if (!H.has(k)) H.set(k, []); H.get(k)[meta.length - 1] = n; }
    }
    let volta = null; for (const T of meta) { if (T.voltaOd) volta = T.voltaOd; if (volta) T.volta = volta; if (T.voltaDo) volta = null; }
    meta.forEach((T, i) => { const cely = i && i < meta.length - 1 && !meta[i].zpet && T.delka < 0.01; if (cely) T.delka = v; });
    osnovy.push({ meta, H, v, jm: jmena[part.getAttribute('id')] || `Hlas ${pi + 1}` });
  });
  spojZnacky(osnovy.map(o => o.meta));
  for (const { meta, H, v, jm } of osnovy) {
    for (const [k, n] of [...H].sort()) { const s = slozTakty(meta.map((T, i) => ({ ...T, noty: vrchni(n[i] || []) })), v); if (s.akordy.length > spolecne.length) spolecne = s.akordy; hlasy.push({ nazev: jm + (H.size > 1 ? ` (${k.split('/')[0] === '1' ? 'pravá' : 'levá'} ruka${[...H.keys()].filter(q => q[0] === k[0]).length > 1 ? ', hlas ' + k.split('/')[1] : ''})` : ''), noty: s.noty }); }
    if (!H.size) slozTakty(meta.map(T => ({ ...T, noty: [] })), v).akordy.forEach(a => spolecne.push(a));
  }
  return { nazev, takt: takt || [4, 4], bpm: bpm || slovoTempa([...d.getElementsByTagName('words')].slice(0, 6).map(x => x.textContent).join(' ')), hlasy, akordy: spolecne };
}

// ── MuseScore ────────────────────────────────────────────
function musescore(d) {
  const S = dite(d.documentElement, 'Score') || chyba('format'), D = { longa: 16, breve: 8, whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125, '64th': 0.0625 }, tpc = x => ['F', 'C', 'G', 'D', 'A', 'E', 'B'][(x + 1 + 70) % 7], alt = x => Math.floor((x + 1) / 7) - 2;
  const nazev = deti(S, 'metaTag').find(m => m.getAttribute('name') === 'workTitle')?.textContent.trim() || [...S.querySelectorAll('VBox Text')].find(t => /title/i.test(slovo(t, 'style')))?.querySelector('text')?.textContent.trim() || '';
  let takt = null, bpm = 0, spolecne = []; const hlasy = [], osnovy = [], jm = deti(S, 'Part').flatMap(p => deti(p, 'Staff').map(() => slovo(p, 'trackName')));
  deti(S, 'Staff').forEach((st, si) => {
    const meta = [], H = new Map(), volty = []; let v = 4;
    for (const me of deti(st, 'Measure')) {
      const T = { akordy: [] }; let max = 0; const len = me.getAttribute('len')?.split('/').map(Number); if (dite(me, 'startRepeat')) T.od = true; const er = dite(me, 'endRepeat'); if (er) { T.zpet = true; T.krat = Number(er.textContent) || 2; }
      for (const z of me.querySelectorAll('Marker')) { const l = slovo(z, 'label') || slovo(z, 'markerType'); if (/^segno/.test(l)) T.segno = true; else if (/^(codab|varcoda)/.test(l)) T.coda = true; else if (/^(coda|tocoda)/i.test(l)) T.kCode = true; else if (l === 'fine') T.fine = true; }
      const sk = me.querySelector('Jump'); if (sk) T.skok = slovo(sk, 'jumpTo') === 'start' ? 'dc' : 'ds';
      for (const sp of me.querySelectorAll('Spanner[type="Volta"]')) { const vo = dite(sp, 'Volta'); if (vo) { const co = slovo(vo, 'endings').split(/[ ,]+/).map(Number).filter(Boolean), kus = Number(sp.querySelector('next location measures')?.textContent) || 1; volty.push([meta.length, kus, co]); } }
      const hl = deti(me, 'voice'); (hl.length ? hl : [me]).forEach((vo, vi) => {
        let t = 0, pom = 1; const N = [];
        for (const e of vo.children) {
          if (e.tagName === 'TimeSig') { const x = [cislo(e, 'sigN', 4), cislo(e, 'sigD', 4)]; takt ||= x; v = x[0] * 4 / x[1]; } else if (e.tagName === 'Tempo') { bpm ||= cislo(e, 'tempo') * 60; }
          else if (e.tagName === 'Tuplet') pom = cislo(e, 'normalNotes', 2) / cislo(e, 'actualNotes', 3); else if (e.tagName === 'endTuplet') pom = 1; else if (e.tagName === 'location') { const f = slovo(e, 'fractions').split('/').map(Number); if (f[1]) t += f[0] / f[1] * 4; }
          else if (e.tagName === 'Harmony') { const h = dite(e, 'harmonyInfo') || e, r = dite(h, 'root'); if (r) { const x = Number(r.textContent), a = alt(x), z = akordZ(tpc(x) + (a > 0 ? '#' : a < 0 ? 'b' : '') + slovo(h, 'name')); if (z) T.akordy.push({ a: z, t }); } }
          else if (e.tagName === 'Chord' || e.tagName === 'Rest') {
            if ([...e.children].some(x => /^(grace|acciaccatura|appoggiatura)/.test(x.tagName))) continue; const ty = slovo(e, 'durationType'), te = cislo(e, 'dots'); let du; if (ty === 'measure') { const f = slovo(e, 'duration').split('/').map(Number); du = f[1] ? f[0] / f[1] * 4 : v; } else du = (D[ty] || 1) * (2 - 0.5 ** te) * pom;
            if (e.tagName === 'Chord') { const ly = dite(e, 'Lyrics'), sy = slovo(ly, 'syllabic'), s = ly ? slovo(ly, 'text') + (/begin|middle/.test(sy) ? '-' : '') : ''; for (const n of deti(e, 'Note')) { const sp = deti(n, 'Spanner').filter(x => x.getAttribute('type') === 'Tie'); N.push({ m: cislo(n, 'pitch'), t, d: du, s, navaz: sp.some(x => dite(x, 'prev')) || !!dite(n, 'endSpanner'), dal: sp.some(x => dite(x, 'next')) || !!dite(n, 'Tie') }); } }
            t += du; max = Math.max(max, t);
          }
        }
        if (N.length) { if (!H.has(vi)) H.set(vi, []); H.get(vi)[meta.length] = N; }
      });
      T.delka = len?.[1] ? len[0] / len[1] * 4 : max || v; meta.push(T);
    }
    for (const [z, k, co] of volty) for (let i = z; i < z + k && meta[i]; i++) meta[i].volta = co.length ? co : [1];
    osnovy.push({ meta, H, v, si });
  });
  spojZnacky(osnovy.map(o => o.meta));
  for (const { meta, H, v, si } of osnovy)
    for (const [k, n] of H) { const s = slozTakty(meta.map((T, i) => ({ ...T, noty: vrchni(n[i] || []) })), v); if (s.akordy.length > spolecne.length) spolecne = s.akordy; hlasy.push({ nazev: (jm[si] || `Osnova ${si + 1}`) + (H.size > 1 ? `, hlas ${k + 1}` : ''), noty: s.noty }); }
  return { nazev, takt: takt || [4, 4], bpm, hlasy, akordy: spolecne };
}

// ── MIDI ─────────────────────────────────────────────────
function midi(b) {
  const d = new DataView(b), u = new Uint8Array(b), jm = (p, n) => String.fromCharCode(...u.subarray(p, p + n)); let p = 0; if (jm(0, 4) === 'RIFF') p = 20; if (jm(p, 4) !== 'MThd') chyba('format');
  const stop = d.getUint16(p + 10), dil = d.getUint16(p + 12); if (dil & 0x8000) chyba('format'); p += 8 + d.getUint32(p + 4); let takt = null, tempo = 0, nazev = ''; const H = new Map(), slova = [];
  for (let s = 0; s < stop && p + 8 <= b.byteLength; s++) {
    if (jm(p, 4) !== 'MTrk') { p += 8 + d.getUint32(p + 4); s--; continue; } const k = Math.min(b.byteLength, p + 8 + d.getUint32(p + 4)); p += 8; let t = 0, stav = 0, nz = ''; const zni = new Map(), vlq = () => { let v = 0, q; do { q = u[p++]; v = v * 128 + (q & 127); } while (q & 128 && p < k); return v; };
    const vypni = (ka, m) => { const kl = ka * 128 + m, z = zni.get(kl); if (z === undefined) return; zni.delete(kl); const h = s + '/' + ka; if (!H.has(h)) H.set(h, { s, ka, noty: [] }); if (t > z) H.get(h).noty.push({ m, t: z / dil, d: (t - z) / dil }); };
    while (p < k) {
      t += vlq(); if (u[p] & 128) stav = u[p++]; const x = stav >> 4, ka = stav & 15;
      if (stav === 0xFF) { const ty = u[p++], n = vlq(); if (ty === 0x51 && !tempo) tempo = 6e7 / (u[p] << 16 | u[p + 1] << 8 | u[p + 2]); else if (ty === 0x58 && !takt) takt = [u[p], 2 ** u[p + 1]]; else if (ty === 3) { nz = text(u.slice(p, p + n).buffer).trim(); if (!s) nazev = nz; } else if (ty === 5 || (ty === 1 && t > 0)) slova.push({ t: t / dil, s: text(u.slice(p, p + n).buffer) }); p += n; if (ty === 0x2F) break; }
      else if (stav === 0xF0 || stav === 0xF7) p += vlq(); else if (x === 9) { const m = u[p++], v = u[p++]; vypni(ka, m); if (v) zni.set(ka * 128 + m, t); } else if (x === 8) { vypni(ka, u[p]); p += 2; } else p += x === 12 || x === 13 ? 1 : 2;
    }
    for (const kl of [...zni.keys()]) vypni(kl >> 7, kl & 127); for (const h of H.values()) if (h.s === s) h.nazev = nz; p = k;
  }
  const vse = [...H.values()].filter(h => h.ka !== 9 && h.noty.length > 2); if (!vse.length) chyba('prazdny'); takt ||= [4, 4];
  // Zaokrouhlení na čtvrtky doby nebo trioly podle toho, co sedí lépe.
  const hlasy = vse.map((h, i) => { const od = kr => h.noty.reduce((s, n) => s + Math.abs(n.t * kr - Math.round(n.t * kr)) / kr, 0) / h.noty.length, kr = od(3) < od(4) * 0.5 ? 3 : 4, z = x => Math.round(x * kr) / kr; const o = vrchni(h.noty.map(n => ({ m: n.m, t: z(n.t), d: n.d }))); o.forEach((n, j) => { const dal = o[j + 1]?.t ?? Infinity, m = dal - n.t - n.d; n.d = m < 0.34 ? dal - n.t : Math.max(1 / kr, z(n.d)); }); return { nazev: h.nazev || `Stopa ${i + 1}`, noty: o, _souzvuk: h.noty.length / o.length }; });
  if (slova.length > 4) { const sl = slova.map(x => ({ t: x.t, s: x.s.replace(/[\\/\r\n]/g, ' ') })); let naj = null; for (const h of hlasy) { const k = sl.filter(x => h.noty.some(n => Math.abs(n.t - x.t) < 0.13)).length; if (!naj || k > naj.k) naj = { k, h }; } if (naj.k > sl.length * 0.6) { naj.h._text = true; sl.forEach((x, i) => { const n = naj.h.noty.find(q => Math.abs(q.t - x.t) < 0.13); if (n && x.s.trim()) n.s = x.s.trim().replace(/-+$/, '') + (sl[i + 1] && !/\s$/.test(x.s) && !/^\s/.test(sl[i + 1].s) ? '-' : ''); }); } }
  // Akordy ze všech hlasů dohromady.
  const v = takt[0] * 4 / takt[1], vsechny = vse.flatMap(h => h.noty), kon = Math.max(...vsechny.map(n => n.t + n.d)), h0 = new Float64Array(12); vsechny.forEach(n => { h0[trida(n.m)] += n.d; });
  const barva = i => { const c = new Float64Array(12); let s = 0; for (const n of vsechny) { const q = Math.min(n.t + n.d, (i + 1) * v) - Math.max(n.t, i * v); if (q > 0) { const w = q * (n.m < 52 ? 1.4 : 1); c[trida(n.m)] += w; s += w; } } return c.map(x => x / (s || 1)); };
  const akordy = vse.length > 1 || vse[0].noty.length > hlasy[0].noty.length * 1.3 ? zharmonizuj([], v, Math.ceil(kon / v - 0.02) * v, tonina([...h0]), barva).map((a, i) => ({ a, t: i * v })) : [];
  return { nazev: /^(track|stopa|piano|untitled|\W*$)/i.test(nazev) ? '' : nazev, takt, bpm: tempo, hlasy, akordy };
}

// ── ABC ──────────────────────────────────────────────────
const KVINTY = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 }, MODY = { maj: 0, ion: 0, mix: -1, dor: -2, min: -3, m: -3, aeo: -3, phr: -4, loc: -5, lyd: 1 };
function predznamenani(k) { const m = /^\s*([A-G])([#b]?)\s*([A-Za-z]*)/.exec(k); if (!m) return {}; const md = m[3].toLowerCase(), q = KVINTY[m[1] + m[2]] + (MODY[md.slice(0, 3)] ?? (md === 'm' ? -3 : 0)), o = {}; for (let i = 0; i < Math.abs(q) && i < 7; i++) o[(q > 0 ? 'FCGDAEB' : 'BEADGCF')[i]] = Math.sign(q); return o; }
function abc(t) {
  const radky = t.replace(/\r/g, '').replace(/^%%.*$/gm, '').split('\n').map(r => r.replace(/(^|[^\\])%.*$/, '$1')); let i = radky.findIndex(r => /^X:/.test(r)); if (i < 0) i = radky.findIndex(r => /^[TMLK]:/.test(r)); if (i < 0) chyba('format');
  let nazev = '', takt = [4, 4], L = 0, q = 0, klic = {}, telo = false, hlas = '1'; const H = new Map(), zl = s => { const [a, b] = s.split('/').map(Number); return a / (b || 1); };
  const st = () => { if (!H.has(hlas)) H.set(hlas, { takty: [novy()], t: 0, posun: {}, radek: [], lam: null, trn: 0, trp: 1, volta: null, vaz: null }); return H.get(hlas); }, novy = () => ({ noty: [], akordy: [], delka: 0 });
  const pole = (k, v) => { v = v.trim(); if (k === 'T') nazev ||= v; else if (k === 'M') { takt = v === 'C' ? [4, 4] : v === 'C|' ? [2, 2] : /^\d+\/\d+/.test(v) ? v.split('/').map(Number) : takt; if (!L) L = 0; } else if (k === 'L') L = zl(v) * 4; else if (k === 'Q') { const m = /(?:(\d+\/\d+)\s*=\s*)?(\d+)\s*$/.exec(v.replace(/"[^"]*"/g, '').trim()); if (m) q = Number(m[2]) * (m[1] ? zl(m[1]) * 4 : takt[1] === 8 && takt[0] % 3 === 0 ? 1.5 : 1); } else if (k === 'K') { klic = predznamenani(v); telo = true; } else if (k === 'V') hlas = v.split(/\s/)[0]; };
  for (; i < radky.length; i++) {
    const r = radky[i]; if (!r.trim()) { if (telo && H.size) break; continue; } if (telo && /^X:/.test(r)) break;
    const f = /^([A-Za-z+]):(.*)$/.exec(r);
    if (f && f[1] === 'w') { const s = st(), n = s.radek; let k = 0; for (const w of f[2].trim().replace(/-+\s*/g, '- ').split(/\s+/)) for (const x of w.match(/[_*|]|[^_*|]+/g) || []) { if (x === '|') continue; if (n[k] && x !== '_' && x !== '*' && !n[k].s) n[k].s = x.replaceAll('~', ' '); k++; } continue; }
    if (f && !(telo && f[1] === 'h')) { pole(f[1], f[2]); continue; } if (!telo) continue;
    const jed = () => L || (takt[0] / takt[1] < 0.75 ? 0.25 : 0.5), s0 = st(); s0.radek = []; let p = 0;
    const re = /!([^!]*)!|\+[a-zA-Z]+\+|"([^"]*)"|\{[^}]*\}|\[([A-Za-z]):([^\]]*)\]|(:*\|[|\]:]*|\[\||::|:\|)\s*(\[?[\d][\d,-]*)?|\[(\d[\d,-]*)|(\()(\d)(?::(\d*))?(?::(\d*))?|(\[)|(\])(\d*\/*\d*)|([_^=]*)([A-Ga-gxzZ])([,']*)(\d*\/*\d*)(\s*[<>]+)?(-?)|(-)|[()~.\\uvTHLMOPS\s]|./g; let vAk = null, m;
    re.lastIndex = p; const delka = x => { if (!x) return 1; const y = /^(\d*)(\/*)(\d*)$/.exec(x); return (Number(y[1]) || 1) / (y[3] ? Number(y[3]) : 2 ** y[2].length); };
    while ((m = re.exec(r)) !== null) {
      const s = st(), T = s.takty[s.takty.length - 1];
      if (m[1]) { const z = m[1].toLowerCase(); if (z === 'segno') T.segno = true; else if (z === 'fine') T.fine = true; else if (/^d\.c\./.test(z)) T.skok = 'dc'; else if (/^d\.s\./.test(z)) T.skok = 'ds'; else if (z === 'coda') T.coda = true; }
      else if (m[2] !== undefined) { if (!/^[\^_<>@]/.test(m[2])) { const a = akordZ(m[2]); if (a) T.akordy.push({ a, t: s.t }); } }
      else if (m[3]) pole(m[3], m[4]);
      else if (m[5] || m[7]) {
        const c = m[5] || '', vo = m[6]?.replace('[', '') || m[7]; if (c) { if (/^:/.test(c)) { T.zpet = true; T.krat = 2; } T.delka = s.t; let N = T; if (s.t > E || T.akordy.length) { N = novy(); s.takty.push(N); s.t = 0; } else if (/^:/.test(c) && s.takty.length > 1) { T.zpet = false; s.takty[s.takty.length - 2].zpet = true; s.takty[s.takty.length - 2].krat = 2; } if (/:$/.test(c)) N.od = true; s.posun = {}; if (/^:|\]$|\|\|/.test(c) || /:$/.test(c)) s.volta = null; if (s.volta) N.volta = s.volta; }
        if (vo) { s.volta = vo.split(/[,-]/).map(Number); s.takty[s.takty.length - 1].volta = s.volta; }
      } else if (m[8]) { s.trn = Number(m[11]) || Number(m[9]); const n = Number(m[9]); s.trp = (Number(m[10]) || (n === 3 || n === 6 ? 2 : [2, 4, 8].includes(n) ? 3 : 2)) / n; }
      else if (m[12]) vAk = [];
      else if (m[13]) { if (vAk?.length) { const n = vAk.reduce((a, b) => b.m > a.m ? b : a); n.d *= delka(m[14]); T.noty.push(n); s.radek.push(n); s.t += n.d; } vAk = null; }
      else if (m[16]) {
        let d = delka(m[18]) * jed(); if (m[16] === 'Z') d = delka(m[18]) * takt[0] * 4 / takt[1]; if (s.trn && !vAk) { d *= s.trp; s.trn--; } if (s.lam) { d *= s.lam; s.lam = null; } const zn = m[19]?.trim(); if (zn) { const n = zn.length, a = 2 - 0.5 ** n, b = 0.5 ** n; d *= zn[0] === '>' ? a : b; s.lam = zn[0] === '>' ? b : a; }
        if (!'xzZ'.includes(m[16])) { const P = m[16].toUpperCase(), o = (m[16] === P ? 5 : 6) + [...m[17]].reduce((a, c) => a + (c === "'" ? 1 : -1), 0), kl = P + o; if (m[15]) s.posun[kl] = m[15] === '=' ? 0 : (m[15][0] === '^' ? 1 : -1) * m[15].length; const n = { m: { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[P] + 12 * o + (s.posun[kl] ?? klic[P] ?? 0), t: s.t, d, navaz: s.vaz === kl, dal: !!m[20] }; s.vaz = m[20] ? kl : null; if (vAk) { vAk.push(n); continue; } T.noty.push(n); s.radek.push(n); }
        if (!vAk) s.t += d;
      }
    }
  }
  const v = takt[0] * 4 / takt[1]; let akordy = []; const hlasy = [...H].map(([k, s]) => { const T = s.takty; T[T.length - 1].delka = s.t; while (T.length && !T[T.length - 1].noty.length && T[T.length - 1].delka < E) T.pop(); const o = slozTakty(T, v); if (o.akordy.length > akordy.length) akordy = o.akordy; return { nazev: H.size > 1 ? `Hlas ${k}` : 'Melodie', noty: o.noty }; });
  return { nazev, takt, bpm: q, hlasy, akordy };
}

// ── Společné ─────────────────────────────────────────────
/** Jak moc hlas vypadá jako melodie: text, jednohlas, poloha, pohyb. */
const melodicnost = h => { const n = h.noty, p = n.reduce((s, x) => s + x.m, 0) / n.length; return (n.some(x => x.s) ? 3 : 0) + (h._souzvuk > 1.4 ? -1 : 0) - Math.max(0, 58 - p) * 0.15 - Math.max(0, p - 84) * 0.1 + Math.min(1, new Set(n.map(x => x.m)).size / 6) + Math.min(1, n.length / 40) + (/melod|voice|vocal|zp[eě]v|sopr|lead|solo|hlas/i.test(h.nazev) ? 1.2 : 0); };
// ── PDF ──────────────────────────────────────────────────
const AK = /^[A-H](#|b|♯|♭|is|es)?(m|mi|min|moll|maj|dur|dim|aug|sus|add|\+|°|ø|o)?[0-9]*(maj|sus|add|[#b♯♭(])?[0-9]*\)?(\/[A-H](#|b|♯|♭|is|es)?)?$/;
/** Slova v jednom řádku textu. */
const radky = S => { const o = []; for (const s of [...S].sort((a, b) => a.y - b.y)) { const r = o.find(q => Math.abs(q.y - s.y) < Math.max(q.v, s.v) * 0.3); if (r) r.S.push(s); else o.push({ y: s.y, v: s.v, S: [s] }); } for (const r of o) r.S.sort((a, b) => a.x - b.x); return o; };
/** Čas událostí v taktu. Další sloupec začíná, když dozní nejkratší z právě hrajících hlasů. */
function casy(T, v) {
  const S = []; for (const u of T.ud) { const p = S[S.length - 1]; if (p && u.x - p.x < 13) p.U.push(u); else S.push({ x: u.x, U: [u] }); }
  const vic = S.some(q => q.U.length > 1), cely = T.ud.length === 1 && T.ud[0].pauza === 'r1'; if (cely) T.ud[0].d = v;
  // Trioly: trojka u tří stejných hodnot, nebo u dvojice dlouhá a krátká.
  const D = S.map(q => Math.min(...q.U.map(u => u.d))), sou = () => D.reduce((a, b) => a + b, 0), zkrat = (i, k) => { for (let j = i; j < i + k; j++) { D[j] *= 2 / 3; S[j].U.forEach(u => { u.d *= 2 / 3; u.tri = 1; }); } };
  if (!vic) {
    for (const x of T.tri) { if (sou() <= v + 0.01) break; let n = null; for (let i = 0; i < S.length; i++) for (const k of [3, 2]) { if (i + k > S.length || S.slice(i, i + k).some(q => q.U[0].tri)) continue; const d = D.slice(i, i + k); if (k === 3 ? Math.max(...d) - Math.min(...d) > 0.01 : Math.abs(Math.max(...d) - 2 * Math.min(...d)) > 0.01) continue; const od = Math.abs((S[i].x + S[i + k - 1].x) / 2 - x); if (od < 45 && (!n || od < n.od)) n = { i, k, od }; } if (n) zkrat(n.i, n.k); }
    // Trioly bez čísla: začínají na dobu a bývají sázené nejtěsněji.
    if (sou() > v + 0.2) { let nej = null; const jdi = (i, t, c, V) => { if (t > v + 0.01) return; if (i === D.length) { if (V.length && Math.abs(t - v) < 0.02 && (!nej || c < nej.c)) nej = { c, V }; return; } if (i + 2 < D.length && D[i] === 0.5 && D[i + 1] === 0.5 && D[i + 2] === 0.5 && Math.abs(t - Math.round(t)) < 0.01 && !S.slice(i, i + 3).some(q => q.U[0].tri)) jdi(i + 3, t + 1, c + S[i + 2].x - S[i].x, [...V, i]); jdi(i + 1, t + D[i], c, V); }; jdi(0, 0, 0, []); nej?.V.forEach(i => zkrat(i, 3)); }
  }
  let t = 0, kon = []; const o = []; S.forEach((q, i) => { if (i) { const z = kon.filter(k => k > t + 0.01); t = z.length ? Math.min(...z) : t; } for (const u of q.U) { kon.push(t + u.d); o.push({ ...u, t }); } });
  return { o, delka: Math.max(0, ...kon) };
}
/** Slabiky k notám popořadě, každá k jiné, aby byl součet vzdáleností co nejmenší. Slabika bývá pod notou na střed, protažená přes víc not začíná u první z nich. */
function prirad(S, N) {
  const D = 70, n = S.length, m = N.length, C = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), K = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = 1; i <= n; i++) { C[i][0] = i * D; K[i][0] = 1; for (let j = 1; j <= m; j++) { const d = Math.min(Math.abs(S[i - 1].x - N[j - 1].x), Math.abs(S[i - 1].z - N[j - 1].x) + 6), a = C[i - 1][j - 1] + (d < D ? d : 1e6), b = C[i - 1][j] + D, c = C[i][j - 1]; C[i][j] = Math.min(a, b, c); K[i][j] = C[i][j] === a ? 0 : C[i][j] === b ? 1 : 2; } }
  for (let i = n, j = m; i > 0;) { const k = j ? K[i][j] : 1; if (k === 0) { N[--j].s = S[--i].s; } else if (k === 1) i--; else j--; }
}
/** Soustavy přečtené z obrazu a slova z textu PDF složí na hlasy. */
export function zNotace(stranky) {
  const sou = stranky.flatMap((s, i) => s.soustavy.map((q, j) => ({ ...q, slova: s.slova || [], prvni: !i && !j, dalsi: s.soustavy[j + 1] }))); if (!sou.length) chyba('nenoty');
  let takt = sou.flatMap(q => q.osnovy).find(o => o.takt)?.takt; if (!takt) { const h = {}; for (const q of sou) for (const T of q.osnovy[0].takty) { const d = casy({ ...T, tri: [], ud: T.ud.map(u => ({ ...u })) }, 99).delka; h[d] = (h[d] || 0) + 1; } const d = Number(Object.keys(h).sort((a, b) => h[b] - h[a])[0]); takt = { 3: [3, 4], 2: [2, 4], 1.5: [3, 8] }[d] || [4, 4]; }
  const v = takt[0] * 4 / takt[1], n = Math.max(...sou.map(q => q.osnovy.length)), hlasy = [], osnovy = []; let spolecne = [], nejiste = 0, celkem = 0, bpm = 0;
  const horni = sou[0], y0 = horni.osnovy[0].y0, nad = radky(horni.slova.filter(s => !s.ak && s.y < y0 - 30 && /\p{L}/u.test(s.s))).filter(r => r.S.map(s => s.s).join('').length > 1), nazev = nad.filter(r => r.S.some(s => !AK.test(s.s) && !/^[^\p{L}]*$/u.test(s.s)) || r.S.length === 1 && r.S[0].s.length > 3).sort((a, b) => b.v - a.v)[0]?.S.map(s => s.s).join(' ') || '';
  const te = radky(horni.slova.filter(s => s.y < y0 && s.y > y0 - 200)).map(r => /=\s*(?:ca\.?\s*)?(\d{2,3})/.exec(r.S.map(s => s.s).join(' '))).find(Boolean); if (te) bpm = Number(te[1]) * (takt[1] === 8 && te[1] <= 100 ? 1.5 : 1); /* v osminových taktech bývá u tempa čtvrťová s tečkou */ else bpm = slovoTempa(horni.slova.filter(s => s.y < y0 && s.y > y0 - 200).map(s => s.s).join(' '));
  for (let k = 0; k < n; k++) {
    const meta = []; for (const q of sou) { const o = q.osnovy[k]; if (!o) { for (const T of q.osnovy[0].takty) meta.push({ akordy: [], noty: [], od: T.od, zpet: T.zpet, delka: v }); continue; }
      const dal = q.osnovy[k + 1], hran = dal ? (o.y1 + dal.y0) / 2 : o.y1 + 160, vet = q.dalsi ? Math.min(hran, (o.y1 + q.dalsi.osnovy[0].y0) / 2 + 30) : hran, zac = meta.length, B = o.takty.map((T, ti) => {
        const c = casy(T, v), M = { x0: T.x0, x1: T.x1, od: T.od, zpet: T.zpet, akordy: [], ud: c.o, delka: c.delka }; M.sed = Math.abs(c.delka - v) < 0.02; return M; });
      B.forEach(M => { const kraj = !meta.length || M.zpet || M.od; if (!M.ud.length) M.delka = v; else if (M.delka > v + 0.02) { M.ud.forEach(u => { u.t *= v / M.delka; u.d *= v / M.delka; }); M.delka = v; } else if (!M.sed && !kraj) M.kratky = 1; meta.push(M); });
      // Ligatura přes konec řádku platí, jen když je vidět z obou stran.
      { const po = [...meta].slice(0, zac).reverse().flatMap(M => [...(M.ud || [])].reverse()).find(u => u.noty.length), pv = B.flatMap(M => M.ud).find(u => u.noty.length); for (const a of pv?.noty || []) if (a.navaz && !po?.noty.some(z => z.m === a.m && z.dal)) delete a.navaz; }
      // Slova: první řádek textu pod osnovou, každá slabika k nejbližší notě.
      const N = B.flatMap(M => M.ud.filter(u => u.noty.length)); const ly = radky(q.slova.filter(s => s.y > o.y1 + 12 && s.y < vet && s.x > o.x0 - 20 && s.x < o.x1 + 20)).filter(r => r.S.filter(s => /\p{L}/u.test(s.s)).length >= Math.min(3, N.length)); if (ly.length) {
        const S = []; for (const s of ly[0].S) { if (/^\d+[.)]?$/.test(s.s) || /^[_.]+$/.test(s.s)) continue; if (/^[-–‐]+$/.test(s.s)) { if (S.length && !S[S.length - 1].s.endsWith('-')) S[S.length - 1].s += '-'; continue; } const D = [{ i: 0, x: s.x }, ...(s.del || [])]; D.forEach((q, i) => { const kon = D[i + 1], sl = s.s.slice(q.i, kon?.i) + (kon ? '-' : ''), x1 = kon ? kon.x : s.x1, kus = sl.split(/(?<=[-‐])(?=\p{L})/u); let p = 0; for (const c of kus) { S.push({ s: c.replace(/[‐–]$/, '-'), x: q.x + (x1 - q.x) * (p + c.length / 2) / sl.length, z: q.x + (x1 - q.x) * p / sl.length + 10 }); p += c.length; } }); }
        // Neslabičné předložky patří k následující slabice.
        for (let i = S.length - 2; i >= 0; i--) if (/^[vkszVKSZ]$/.test(S[i].s)) { S[i + 1].s = S[i].s + '\u00a0' + S[i + 1].s; S.splice(i, 1); }
        prirad(S, N.filter(u => !u.noty[0].navaz)); }
      // Akordové značky nad první osnovou, čas podle nejbližší noty.
      if (!k) { for (const r of radky(q.slova.filter(s => s.y < o.y0 - 4 && s.y > o.y0 - 130 && s.x > o.x0 - 25))) { const S = []; for (const s of r.S.concat(q.slova.filter(z => z.v < r.v * 0.85 && z.y < r.y && z.y > r.y - r.v * 0.8 && r.S.some(m => z.x - m.x1 > -4 && z.x - m.x1 < r.v * 0.35)).filter(z => !r.S.includes(z))).sort((a, b) => a.x - b.x)) { const p = S[S.length - 1]; if (p && s.x - p.x1 < r.v * 0.35 && !(/^[A-H]/.test(s.s) && !p.s.endsWith('/'))) { p.s += s.s; p.x1 = s.x1; } else S.push({ ...s }); } const zn = x => x.replace(/[\uE260\uED60\u266D]/g, 'b').replace(/[\uE262\uED62\u266F]/g, '#'), A = S.filter(s => AK.test(zn(s.s))); if (!A.length || A.length < S.filter(s => !/^\d+$/.test(s.s)).length * 0.6) continue;
        for (const s of A) { const a = akordZ(zn(s.s)), M = B.find(M => s.x + 8 >= M.x0 && s.x + 8 < M.x1) || B[0]; if (!a || !M) continue; let t = 0; if (M.ud.length && s.x > M.ud[0].x + 25) { const b = M.ud.reduce((p, u) => Math.abs(u.x - s.x - 6) < Math.abs(p.x - s.x - 6) ? u : p); t = b.t; } if (!M.akordy.some(q => q.t === t)) M.akordy.push({ a, t }); } }
        // Prima a sekunda volta, da capo a fine jsou v textu.
        for (const s of q.slova.filter(s => s.y < o.y1 + 60 && s.y > o.y0 - 140)) { const M = B.find(M => s.x >= M.x0 - 6 && s.x < M.x1); if (!M) continue; if (/^[12]\.$/.test(s.s) && s.y < o.y0 && s.x < M.x0 + 45) { const i = B.indexOf(M), vo = Number(s.s[0]); for (let j = i; j < B.length; j++) { B[j].volta = [vo]; if (vo === 2 || B[j].zpet) break; } } else if (/^D\.?C\.?$/i.test(s.s)) M.skok = 'dc'; else if (/^fine$/i.test(s.s)) M.fine = true; } } }
    meta.forEach((M, i) => { if (!M.ud) return; if (M.kratky && i < meta.length - 1) M.delka = v; if (M.ud.length && !M.sed && i && i < meta.length - 1 && !(M.zpet || M.od)) M.vadny = 1; if (!k) { celkem++; if (M.vadny) nejiste++; }
      const dl = meta[i + 1]?.ud?.find(u => u.noty.length), po = [...M.ud].reverse().find(u => u.noty.length); if (dl && po && dl.noty.some(a => a.navaz)) for (const a of dl.noty) { const b = po.noty.find(z => z.m === a.m); if (a.navaz && b) b.dal = 1; }
      M.noty = vrchni(M.ud.flatMap(u => u.noty.map((n, j) => ({ m: n.m, t: u.t, d: u.d, ...(n.dal ? { dal: true } : {}), ...(n.navaz ? { navaz: true } : {}), ...(u.s && !j ? { s: u.s } : {}) })))); });
    osnovy.push(meta);
  }
  spojZnacky(osnovy); osnovy.forEach((meta, k) => { const s = slozTakty(meta, v); if (s.akordy.length) spolecne = s.akordy; hlasy.push({ nazev: n > 1 ? (n === 2 ? ['Horní osnova', 'Dolní osnova'][k] : `${k + 1}. osnova`) : 'Melodie', noty: s.noty }); });
  return { nazev, takt, bpm, hlasy, akordy: spolecne, nejiste, taktu: celkem, obraz: stranky.some(s => s.obraz) && (spolecne.length > 0 || hlasy.some(h => h.noty.some(n => n.s))) };
}

/** Italské označení tempa v předloze, když v ní není číslo. Vrací 0, když tam žádné není. */
const SLOVA_TEMPA = { largo: 50, grave: 44, lento: 56, adagio: 68, andantino: 88, andante: 80, moderato: 104, allegretto: 114, allegro: 132, vivace: 152, presto: 176 };
export const slovoTempa = t => SLOVA_TEMPA[/(?<!\p{L})(largo|grave|lento|adagio|andantino|andante|moderato|allegretto|allegro|vivace|presto)(?!\p{L})/iu.exec(t || '')?.[1].toLowerCase()] || 0;
/** Přečte soubor. Vrací { nazev, takt, bpm, hlasy, akordy, vyber }, u písničky z této hry rovnou { navrh }. */
export async function nactiNoty(jmeno, buf, prubeh, zije) {
  if (buf.byteLength > 4e7) chyba('velky'); const u = new Uint8Array(buf), kon = jmeno.toLowerCase().split('.').pop(); let v;
  try {
    if (kon === 'pdf' || (u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46)) v = zNotace(await (await import('./pdf.js')).ctiPdf(buf, prubeh, zije));
    else if (u[0] === 0x50 && u[1] === 0x4B) {
      let ms = false; const x = await zip(buf, async (s, cti) => { const m = s.find(q => /\.mscx$/i.test(q.jm)); if (m) { ms = true; return m; } const c = s.find(q => q.jm === 'META-INF/container.xml'); if (c) { const k = xmlDok(text(await cti(c))).querySelector('rootfile')?.getAttribute('full-path'), z = s.find(q => q.jm === k); if (z) return z; } return s.find(q => /\.(musicxml|xml)$/i.test(q.jm) && !q.jm.startsWith('META-INF')); });
      v = (ms ? musescore : musicxml)(xmlDok(text(x)));
    } else if ((u[0] === 0x4D && u[1] === 0x54 && u[2] === 0x68) || (u[0] === 0x52 && u[1] === 0x49)) v = midi(buf);
    else {
      const t = text(buf), z = t.trimStart(); if (z[0] === '{') return { navrh: zeSouboru(JSON.parse(z)) };
      if (z.replace(/^\uFEFF/, '')[0] === '<') { const d = xmlDok(t); v = d.documentElement.tagName === 'museScore' ? musescore(d) : musicxml(d); } else if (kon === 'abc' || /^(X|T|K|M):/m.test(t)) v = abc(t); else chyba('format');
    }
  } catch (e) { if (e.kod) throw e; console.warn(e); chyba('poskozeny'); }
  v.hlasy = v.hlasy.filter(h => h.noty.length); if (!v.hlasy.length) chyba('prazdny');
  v.vyber = v.hlasy.map(melodicnost).reduce((b, x, i, a) => x > a[b] ? i : b, 0); v.jmeno = jmeno.replace(/\.[^.]+$/, ''); return v;
}
/** Z přečtených not a zvoleného hlasu udělá návrh písně. */
export function zHlasu(v, i = v.vyber) {
  const [a, b] = v.takt, takt = TAKTY.find(t => t[0] === a && t[1] === b) || (a % 3 === 0 && b === 8 ? (a === 3 ? [3, 8] : [6, 8]) : a === 2 && b === 2 ? [4, 4] : a <= 12 && [2, 4, 8].includes(b) ? [a, b] : [4, 4]);
  let n = odZacatku(uklid({ ...prazdny(), nazev: (v.nazev || v.jmeno || '').slice(0, 60), takt, bpm: Math.max(40, Math.min(220, Math.round(v.bpm || 96))), tempoZ: v.bpm ? 'noty' : 'odhad', noty: v.hlasy[i].noty, akordy: v.akordy.filter(x => akordTridy(x.a)) }));
  if (!v.bpm) n.bpm = odhadTempa(n); if (!n.akordy.length) n = doplnAkordy(n); else if (n.akordy[0].t > vTaktu(n) + E) n.akordy = slouc([{ a: n.akordy[0].a, t: 0 }, ...n.akordy]); return n;
}
