// Noty z PDF: stránky vykreslí knihovna pdf.js, noty z obrazu přečte notac.js, slova a akordy se berou z textu v souboru.
import { MEZERA } from './notac.js';
const chyba = kod => { throw Object.assign(new Error(kod), { kod }); }, STRAN = 12;
const NOTOVA = /emmentaler|feta|parmesan|bravura|leland|mscore|gonville|gootville|petaluma|maestro|opus|sonata|engraver|leipzig|sebastian|broadway|musejazz|helsinki|inkpen|reprise|norfolk|chaconne|petrucci|anastasia|toccata|musical|musicsym|smufl|akvo|vivaldi/i;
const krat = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];

/** Písmena stránky s přesným místem: [{s, x, y, w, v}] v jednotkách obrazu (y je účaří, v výška písma). */
export async function pismena(lib, str, vp) {
  const O = lib.OPS, L = await str.getOperatorList(), o = [], Z = []; let m = vp.transform, S = { f: null, v: 1, c: 0, w: 0, h: 1, l: 0, r: 0 }, T = [1, 0, 0, 1, 0, 0], R = T;
  const font = f => { try { return str.commonObjs.get(f); } catch { return null; } };
  const posun = (x, y) => { R = krat(R, [1, 0, 0, 1, x, y]); T = R; };
  let cislo = 0; const pis = g => { const F = S.f; cislo++; for (const q of g) { if (typeof q === 'number') { T = krat(T, [1, 0, 0, 1, -q / 1000 * S.v * S.h, 0]); continue; } if (!q) continue; const w = (q.width || 0) * (F?.fontMatrix?.[0] || 0.001) * S.v, M = krat(m, T), u = q.unicode || ''; const x = M[0] * 0 + M[4], y = M[2] * S.r + M[3] * S.r + M[5], sc = Math.hypot(M[0], M[1]), vy = Math.hypot(M[2], M[3]) * Math.abs(S.v); if (Math.abs(M[1]) < Math.abs(M[0]) * 0.1) o.push({ k: cislo, s: u, x, y, w: w * S.h * sc, v: vy, nota: F ? NOTOVA.test(F.name || F.loadedName || '') && !/text|chord/i.test(F.name || '') : false }); T = krat(T, [1, 0, 0, 1, (w + S.c + (q.isSpace ? S.w : 0)) * S.h, 0]); } };
  L.fnArray.forEach((f, i) => { const a = L.argsArray[i];
    if (f === O.save) Z.push([m, { ...S }]); else if (f === O.restore) { const z = Z.pop(); if (z) [m, S] = z; } else if (f === O.transform) m = krat(m, a); else if (f === O.paintFormXObjectBegin) { Z.push([m, { ...S }]); if (a?.[0]) m = krat(m, a[0]); } else if (f === O.paintFormXObjectEnd) { const z = Z.pop(); if (z) [m, S] = z; }
    else if (f === O.beginText) { T = R = [1, 0, 0, 1, 0, 0]; } else if (f === O.setTextMatrix) { T = R = Array.from(a.length === 1 ? a[0] : a); } else if (f === O.moveText) posun(a[0], a[1]); else if (f === O.setLeadingMoveText) { S.l = a[1]; posun(a[0], a[1]); } else if (f === O.nextLine) posun(0, S.l); else if (f === O.setLeading) S.l = -a[0];
    else if (f === O.setFont) { S.f = font(a[0]); S.v = a[1]; } else if (f === O.setCharSpacing) S.c = a[0]; else if (f === O.setWordSpacing) S.w = a[0]; else if (f === O.setHScale) S.h = a[0] / 100; else if (f === O.setTextRise) S.r = a[0];
    else if (f === O.showText || f === O.showSpacedText) pis(a[0]); else if (f === O.nextLineShowText) { posun(0, S.l); pis(a[0]); } else if (f === O.nextLineSetSpacingShowText) { S.w = a[0]; S.c = a[1]; posun(0, S.l); pis(a[2]); } });
  // Číslice voltů někdy nemají v písmu převod na text: znak před tečkou se očísluje podle pořadí, v jakém se objeví.
  const zn = []; o.forEach((p, i) => { const d = o[i + 1]; if (p.nota && d?.nota && d.s === '.' && Math.abs(d.y - p.y) < 2 && d.x > p.x && d.x - p.x < p.v * 0.8 && p.s.codePointAt(0) < 32) { if (!zn.includes(p.s)) zn.push(p.s); p.s = String(zn.indexOf(p.s) + 1); } });
  return o;
}
/** Písmena spojí do slov podle mezer. */
export function slova(P) {
  // Čísla voltů bývají v notovém písmu.
  const o = []; for (const p of [...P].filter(p => (!p.nota || /^[\d.]$/.test(p.s)) && p.s.trim()).sort((a, b) => a.y - b.y || a.x - b.x)) { let r = o.find(q => Math.abs(q.y - p.y) < q.v * 0.12 && Math.abs(q.v - p.v) < q.v * 0.15); if (!r) o.push(r = { y: p.y, v: p.v, P: [] }); r.P.push(p); }
  // Když program píše po slabikách, je hranice příkazu i hranicí slabiky.
  const T = P.filter(p => !p.nota && /\p{L}/u.test(p.s)), slab = T.length / new Set(T.map(p => p.k)).size > 1.8;
  const S = []; for (const r of o) { r.P.sort((a, b) => a.x - b.x); let c = null; for (const p of r.P) { if (c && /^\p{M}+$/u.test(p.s)) { c.s += p.s; continue; } if (c && p.x - c.x1 < r.v * (p.k === c.k ? 0.16 : 0.05) && p.x > c.x - 1) { if (p.x < c.x1 - p.w * 0.6 && c.s.endsWith(p.s)) continue; if (slab && p.k !== c.k && /\p{L}$/u.test(c.s) && /^\p{L}/u.test(p.s)) (c.del ||= []).push({ i: c.s.length, x: p.x }); c.s += p.s; c.x1 = p.x + p.w; c.k = p.k; } else S.push(c = { k: p.k, s: p.s, x: p.x, x1: p.x + p.w, y: r.y, v: r.v }); } } return S.map(q => ({ ...q, s: q.s.normalize('NFC') }));
}
/** Pomlčka mezi slabikami bývá nakreslená čárka, ne písmeno. Hledá se v obraze v mezeře mezi slovy. */
function pomlcky(S, q, sou, vys = 0.45) {
  const R = {}; for (const s of S) (R[Math.round(s.y)] ||= []).push(s); for (const r of Object.values(R)) if (sou.some(o => { const z = o.osnovy[o.osnovy.length - 1].y1, y = o.osnovy[0].y1; return (r[0].y > y + 10 && r[0].y < y + 170) || (r[0].y > z + 10 && r[0].y < z + 170); }) && r.filter(s => /^[A-H][#♭♯b\d]?[a-z\d]{0,4}$/.test(s.s)).length < r.length * 0.6) for (let i = 0; i < r.length; i++) { const a = r[i], c = r[i + 1] || { s: 'a', x: Math.min(q.w, a.x1 + a.v * 2.5) }; if (!/[\p{L}’']$/u.test(a.s) || !/^-?\p{L}/u.test(c.s)) continue; if (c.s[0] === '-') { a.s += '-'; c.s = c.s.slice(1); continue; }
    const x0 = Math.ceil(a.x1 + 2), x1 = Math.floor(c.x - 2); for (let y = Math.round(a.y - a.v * vys); y < a.y - a.v * 0.08; y++) { let n = 0, me = 0; for (let x = x0; x < x1; x++) if (q.g[y * q.w + x] < 150) { n++; me = Math.max(me, n); } else n = 0; if (me >= Math.min(3, x1 - x0) && me > 1 && me < a.v * 0.7) { a.s += '-'; break; } } } return S;
}
function prace() {
  let w = null; try { w = new Worker(new URL('./notac-prace.js', import.meta.url), { type: 'module' }); } catch { /* bez vlákna */ }
  const primo = async d => { const M = await import('./notac.js'); return d.mer ? M.zmerObraz(d.g, d.w, d.h) : M.precti(d.g, d.w, d.h, d.pismo); };
  return { ber: d => w ? new Promise((res, rej) => { w.onmessage = e => e.data.chyba ? rej(new Error(e.data.chyba)) : res(e.data.v); w.onerror = () => { w = null; primo(d).then(res, rej); }; w.postMessage(d); }) : primo(d), konec: () => w?.terminate() };
}
/** Písmo z obrazu. Když ho zařízení neumí, noty zůstanou bez slov a akordů. */
function ctecka() {
  let w = null, vadna = false; return { konec: () => w?.terminate(), ber: (d, hl) => vadna ? Promise.resolve([]) : new Promise(res => { const konec = v => { clearTimeout(t); res(v); }, spatne = x => { console.warn('písmo z obrazu:', x); vadna = true; w?.terminate(); w = null; konec([]); }, t = setTimeout(() => spatne('čas'), 90000); try { w ||= new Worker(new URL('./pismo-prace.js', import.meta.url)); } catch (x) { return spatne(x); } w.onmessage = e => e.data.p ? hl?.(e.data.p) : e.data.chyba ? spatne(e.data.chyba) : konec(e.data.v); w.onerror = e => spatne(e.message); w.postMessage(d); }) };
}
async function obraz(str, mer, smaz) {
  const vp = str.getViewport({ scale: mer }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await str.render({ canvasContext: g, viewport: vp }).promise;
  // Slova pod notami a nad nimi by se pletla s notami, proto se z obrazu vynechají. Čísla zůstávají kvůli triolám.
  if (smaz) { g.fillStyle = '#fff'; for (const p of smaz(vp)) if (!p.nota && /\p{L}/u.test(p.s)) g.fillRect(p.x - 1, p.y - p.v * 0.8, p.w + 2, p.v * (/^[gjpqyýQ]$/.test(p.s) ? 1.04 : 0.83)); }
  const d = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(c.width * c.height); for (let i = 0, k = 0; k < o.length; i += 4, k++) o[k] = (d[i] * 77 + d[i + 1] * 151 + d[i + 2] * 28) >> 8; const r = { g: o, w: c.width, h: c.height }; c.width = c.height = 0; return r;
}
/** Přečte celé PDF. Vrací stránky {soustavy, slova}. */
export async function ctiPdf(buf, prubeh = () => {}, zije = () => true) {
  const lib = await import('./cizi/pdf.js'); lib.GlobalWorkerOptions.workerSrc = new URL('./cizi/pdf.worker.js', import.meta.url).href; let doc;
  try { doc = await lib.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, stopAtErrors: false, verbosity: 0 }).promise; } catch (e) { if (e?.name === 'PasswordException') chyba('heslo'); console.warn(e); chyba('poskozeny'); }
  const w = prace(), pis = ctecka(), o = [], n = Math.min(STRAN, doc.numPages); let posl = 0;
  try {
    for (let i = 1; i <= n && zije(); i++) {
      prubeh((i - 1) / n, i, n); const str = await doc.getPage(i), zak = str.getViewport({ scale: 1 }); let m = 0;
      // Nejdřív zjistit velikost osnovy, potom vykreslit tak, aby seděla na předlohy.
      for (const sir of [1500, 2600]) { const k = Math.min(sir / zak.width, 6000 / zak.height), q = await obraz(str, k), s = await w.ber({ mer: true, ...q }); if (s) { m = k * MEZERA / s; break; } } if (!m && posl) m = posl; if (!m) continue;
      m = Math.min(m, Math.sqrt(2.6e7 / (zak.width * zak.height))); const vp = str.getViewport({ scale: m }), P = await pismena(lib, str, vp).catch(x => { console.warn(x); return []; }), q = await obraz(str, m, () => P), S = slova(P), pismo = !S.some(s => /\p{L}/u.test(s.s) && s.y < q.h * 0.93 && s.y > q.h * 0.14); prubeh((i - 0.7) / n, i, n); const r = await w.ber({ ...q, pismo }); if (r.soustavy.length) { posl = m; prubeh((i - 0.4) / n, i, n); if (!zije()) break; o.push({ soustavy: r.soustavy, obraz: pismo, slova: pismo ? [...S.filter(s => s.y < q.h * 0.14), ...pomlcky(await pis.ber({ g: r.pismo, w: q.w, h: q.h, soustavy: r.soustavy, nazev: i === 1 && !S.some(s => /\p{L}/u.test(s.s)) }, x => prubeh((i - 0.4 + x * 0.4) / n, i, n)), { ...q, g: r.pismo }, r.soustavy, 0.65)] : pomlcky(S, q, r.soustavy) }); } str.cleanup();
    }
    if (doc.numPages > STRAN) console.warn(`PDF: přečteno ${STRAN} stran z ${doc.numPages}`);
  } finally { w.konec(); pis.konec(); doc.destroy(); }
  return o;
}
