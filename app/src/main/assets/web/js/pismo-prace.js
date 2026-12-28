// Čtení písma z obrazu stránky (Tesseract) ve vlastním vlákně: název, akordy a slova u not, které jsou v PDF jen jako obrázek.
/* global TesseractCore */
importScripts('./cizi/tesseract.js');
let jadro = null;
const pripravit = async () => {
  const [w, d] = await Promise.all(['tesseract.wasm', 'ces.traineddata'].map(async f => { const r = await fetch(new URL('./cizi/' + f, self.location.href)); if (!r.ok) throw new Error(f); return r.arrayBuffer(); }));
  const c = await TesseractCore({ wasmBinary: new Uint8Array(w), print: () => {}, printErr: () => {} }); c.FS.writeFile('/ces.traineddata', new Uint8Array(d)); const api = new c.TessBaseAPI(); if (api.Init('/', 'ces', 1)) throw new Error('init'); return { c, api };
};
/** Přečte výřez. Vrací slova {s, j, x, x1, y, v, r}; y je spodek řádku, r číslo řádku, j jistota. */
function vyrez({ c, api }, g, w, h, x0, y0, x1, y1, psm) {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); const W = x1 - x0, H = y1 - y0; if (W < 8 || H < 8) return [];
  const hl = new TextEncoder().encode(`P5\n${W} ${H}\n255\n`), o = new Uint8Array(hl.length + W * H); o.set(hl); for (let y = 0; y < H; y++) o.set(g.subarray((y + y0) * w + x0, (y + y0) * w + x1), hl.length + y * W);
  c.FS.writeFile('/input', o); api.SetVariable('tessedit_pageseg_mode', String(psm)); api.SetImageFile(1, 0); api.Recognize(null); const R = {}, S = [];
  for (const q of (api.GetTSVText() || '').split('\n').map(r => r.split('\t'))) { const id = q.slice(1, 5).join(), [X, Y, w1, h1] = q.slice(6, 10).map(Number); if (q[0] === '4') R[id] = { y: Y + h1 + y0, v: h1 }; if (q[0] === '5' && q[11]?.trim()) S.push({ s: q[11].trim().normalize('NFC'), j: Number(q[10]), x: X + x0, x1: X + w1 + x0, h: h1, r: q.slice(1, 5).join() }); }
  return S.map(s => { const r = R[s.r] || {}; return { ...s, y: r.y ?? y1, v: r.v ?? s.h }; });
}
/** Znaky nad osnovou spojené do slov, čáry a drobky vynechané. */
function kusy(g, w, x0, y0, x1, y1) {
  const V = new Uint8Array((x1 - x0) * (y1 - y0)), W = x1 - x0, H = y1 - y0, o = [], cary = []; for (let i = 0; i < V.length; i++) {
    const c = k => g[(((k / W) | 0) + y0) * w + (k % W) + x0] < 150; if (V[i] || !c(i)) continue; const st = [i]; V[i] = 1; let a = W, b = H, e = 0, f = 0, n = 0;
    while (st.length) { const k = st.pop(), X = k % W, Y = (k / W) | 0; n++; a = Math.min(a, X); e = Math.max(e, X); b = Math.min(b, Y); f = Math.max(f, Y); for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const X2 = X + r, Y2 = Y + q, j = Y2 * W + X2; if (X2 >= 0 && Y2 >= 0 && X2 < W && Y2 < H && !V[j] && c(j)) { V[j] = 1; st.push(j); } } }
    const z = { x0: a + x0, x1: e + x0, y0: b + y0, y1: f + y0 }, s = e - a, v = f - b; if (s > 70 && n < (s + 1) * (v + 1) * 0.25) cary.push(z); else if (n > 25 && v > 11 && v < 62 && b > 0) o.push(z); }
  const G = []; for (const c of o.sort((a, b) => a.x0 - b.x0)) { const p = G.find(p => c.x0 - p.x1 < 14 && p.x1 - c.x0 < 60 && c.y0 < p.y1 && c.y1 > p.y0); if (p) { p.k++; p.x1 = Math.max(p.x1, c.x1); p.y0 = Math.min(p.y0, c.y0); p.y1 = Math.max(p.y1, c.y1); } else G.push({ ...c, k: 1 }); } return { G: G.filter(c => c.y1 - c.y0 > 20), cary };
}
/** Samotné C a G čtečka slov často plete s kroužkem nebo číslicí, pozná je spolehlivěji tvar: vlevo oblouk, vpravo otevřeno, G má uvnitř příčku. */
function obloukC(g, w, c) {
  const W = c.x1 - c.x0 + 1, H = c.y1 - c.y0 + 1; if (c.k > 1 || W < H * 0.6 || W > H * 1.25) return ''; const ink = (a, b, d, e) => { let n = 0, m = 0; for (let y = Math.round(c.y0 + b * H); y < c.y0 + e * H; y++) for (let x = Math.round(c.x0 + a * W); x < c.x0 + d * W; x++) { m++; if (g[y * w + x] < 150) n++; } return n / Math.max(1, m); };
  if (ink(0, 0.4, 0.3, 0.6) < 0.3 || ink(0.4, 0, 0.65, 0.16) < 0.25 || ink(0.4, 0.86, 0.65, 1) < 0.25 || ink(0.38, 0.25, 0.6, 0.48) > 0.08 || ink(0, 0, 0.12, 0.12) > 0.25 || ink(0, 0.9, 0.12, 1) > 0.25) return ''; const p = ink(0.55, 0.5, 0.92, 0.68); return p > 0.3 ? 'G' : p < 0.12 ? 'C' : '';
}
const AKORD = /^[A-H][#b]?(mi|min|m|maj|dim|sus|add|aug|[0-9+/A-H#b])*$/;
/** Písmena akordu, která se v obraze pletou. */
const akord = s => { let a = s.replace(/[♭]/g, 'b').replace(/[♯]/g, '#').replace(/\s/g, ''); if (/^[[(]?[0OQ©€¢][\])]?$/.test(a)) a = 'C'; a = a.replace(/^[[(]?[0©€¢](?=[#b]?(m|7|maj|dim|sus|$))/, 'C').replace(/^8(?=b?)/, 'B').replace(/m[1l|í!]/g, 'mi').replace(/^([A-H]b?)[t1](?=\d|$)/, '$1'); return AKORD.test(a) ? a : ''; };
self.onmessage = async e => {
  try {
    const { g, w, h, soustavy, nazev } = e.data; jadro ||= await pripravit(); const S = [], cti = (...a) => vyrez(jadro, g, w, h, ...a);
    soustavy.forEach((s, i) => { const o = s.osnovy[0], z = s.osnovy[s.osnovy.length - 1], pred = soustavy[i - 1]?.osnovy.at(-1).y1 ?? 0, dal = soustavy[i + 1]?.osnovy[0].y0, x0 = Math.max(0, Math.round(o.x0) - 20), nahore = Math.max(0, Math.round(Math.max(pred + (i ? 90 : 0), o.y0 - 150))), { G, cary } = kusy(g, w, x0, nahore, w, Math.round(o.y0) - 5);
      const A = []; for (const c of G) { const t = obloukC(g, w, c) || cti(c.x0 - 12, c.y0 - 12, c.x1 + 13, c.y1 + 13, 8).map(q => q.s).join(''), p = { x: c.x0, x1: c.x1, y: c.y1, v: (c.y1 - c.y0) * 1.35 }, cislo = t.replace(/\D/g, ''); if (!t) continue;
        if (/^[12][.,]?$/.test(t) && cary.some(q => Math.abs(q.x0 - c.x0) < 45 && q.y0 < c.y1)) { S.push({ ...p, s: t[0] + '.' }); continue; } if (!i && /^=?\d{2,3}$/.test(t) && Number(cislo) >= 40 && Number(cislo) <= 220) { S.push({ ...p, s: '=' + cislo }); continue; }
        const a = akord(t) || (c.x1 - c.x0 < 120 ? akord(cti(c.x0 - 30, c.y0 - 20, c.x1 + 31, c.y1 + 21, c.k > 1 ? 7 : 10).map(q => q.s).join('')) : ''); if (a) A.push({ ...p, s: a, ak: 1 }); }
      // Akordy stojí na společném řádku, ostatní znaky (číslo trioly, prstoklad) ne.
      const u = A.map(a => a.y), radek = u.map(y => u.filter(z => Math.abs(z - y) < 9).length), hl = u[radek.indexOf(Math.max(...radek))]; const AR = A.filter(a => Math.abs(a.y - hl) < 9); S.push(...AR);
      // Název stojí nad řádkem akordů, jinak by se do něj dostaly i akordy.
      if (!i && nazev) S.push(...cti(0, 0, w, Math.max(20, AR.length ? Math.min(...AR.map(a => a.y - a.v / 1.35)) - 8 : o.y0 - 60), 11).filter((q, _, V) => q.j > 45 && /\p{L}/u.test(q.s) && V.some(z => z.r === q.r && /\p{L}{3}/u.test(z.s))).map(q => ({ ...q, v: q.h }))); self.postMessage({ p: (i + 0.5) / soustavy.length });
      if (z !== o) return; const T = cti(x0, z.y1 + 14, w, Math.min(dal ? dal - 100 : z.y1 + 110, z.y1 + 170), 6), r0 = T.filter(q => q.j > 30 && /\p{L}/u.test(q.s)); if (r0.length < 2 && !(r0[0]?.j > 80)) return; const poc = {}; for (const q of r0) poc[q.r] = (poc[q.r] || 0) + q.s.length; const nej = Math.max(...Object.values(poc)), r = r0.filter(q => poc[q.r] >= nej * 0.5).sort((a, b) => a.y - b.y)[0].r;
      for (const q of T) { if (q.r !== r) continue; const t = q.s.replace(/[=~—–_]+/g, '-').replace(/-{2,}/g, '-').replace(/[“”„"<>*|\\[\]{}]/g, '').replace(/^([\dlI]{1,2}[.,)]|\d+)/, '').replace(/^([vkszVKSZ])[/|](?=\p{L})/u, '$1\u00a0'); if (t === '-' || (/\p{L}/u.test(t) && (q.j > 25 || t.length > 1))) S.push({ ...q, s: t }); } });
    self.postMessage({ v: S });
  } catch (x) { self.postMessage({ chyba: String(x) }); }
};
