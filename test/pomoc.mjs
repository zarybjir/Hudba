// Společné: místní server, prohlížeč a robot, který hraje dotykem.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KOREN = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web');
let pw;
try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const TYPY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.json': 'application/json' };

export async function server() {
  const s = http.createServer((q, r) => {
    let cesta = decodeURIComponent(q.url.split('?')[0]);
    if (cesta.endsWith('/')) cesta += 'index.html';
    const f = path.join(KOREN, cesta);
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': TYPY[path.extname(f)] || 'application/octet-stream' });
      r.end(d);
    });
  });
  await new Promise(r => s.listen(0, r));
  return { url: `http://localhost:${s.address().port}/`, konec: () => s.close() };
}

export async function prohlizec(url, { sirka = 812, vyska = 375, wav = null, mikrofon = false } = {}) {
  const args = ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
  if (wav) args.push(`--use-file-for-fake-audio-capture=${wav}`);
  const b = await pw.chromium.launch({ args });
  const p = await b.newPage({ viewport: { width: sirka, height: vyska } });
  p.setDefaultTimeout(8000);
  p.chyby = [];
  p.on('pageerror', e => p.chyby.push(e.stack.slice(0, 500)));
  p.on('console', m => { if (m.type() === 'error') p.chyby.push(`${m.text()} ${m.location().url}`); });
  if (!mikrofon) await p.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('bez mikrofonu')); });
  await p.goto(url);
  p.navigace = []; p.on('framenavigated', f => p.navigace.push(f.url())); p.on('crash', () => p.navigace.push('pád stránky'));
  return { b, p };
}

/** Nový hráč bez klikání. */
export const hrac = (p, { rezim = 'dite', nastroj = 'uke', hlas = false } = {}) => p.evaluate(async o => {
  const st = await import('/js/stav.js');
  st.nacti(); st.novyProfil('Test', o.rezim, o.nastroj, 'liska'); st.stav().hlas = o.hlas; st.uloz();
}, { rezim, nastroj, hlas });

/** Robot v stránce hraje vše vyznačené a pokračuje dál, dokud se neobjeví mapa. */
export const robot = p => p.evaluate(async () => {
  if (window.__robot) return;
  const { bus } = await import('/js/util.js'), { cas } = await import('/js/zvuk.js'), { minihraTed } = await import('/js/arena.js');
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const cekani = new Map();
  const jednou = (k, ms) => { const t = performance.now(); if ((cekani.get(k) || 0) > t) return false; cekani.set(k, t + ms); return true; };
  // Dotýká se jako člověk: událost dostane to, co je na daném místě opravdu nahoře. Prvek zakrytý dvakrát po sobě se zapíše do __zakryto.
  const zakryte = new Map(), jmeno = q => q ? `${q.tagName.toLowerCase()} ${(q.className.baseVal ?? q.className).toString().trim()}` : 'nic, je mimo obrazovku'; window.__zakryto = [];
  const naMiste = (e, dy) => {
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * dy, t = document.elementFromPoint(x, y); if (t && e.contains(t)) { zakryte.delete(e); return { t, x, y }; }
    if (jednou(e, 1200)) { const k = (zakryte.get(e) || 0) + 1; zakryte.set(e, k); if (k === 3) window.__zakryto.push(`${jmeno(e)} zakrývá ${jmeno(t)} (${document.querySelector('.lista h1')?.textContent || ''})`); } return null;
  };
  const klep = (e, dy = 0.85) => {
    const q = e && naMiste(e, dy); if (!q) return;
    const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, clientX: q.x, clientY: q.y }; q.t.dispatchEvent(new PointerEvent('pointerdown', o)); q.t.dispatchEvent(new PointerEvent('pointerup', o));
  };
  const stisk = e => { const q = e && naMiste(e, 0.5); if (q) q.t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: q.x, clientY: q.y })); };
  /** Hraje minihru jako dobrý hráč. __mine: podíl kroků, které schválně pokazí. */
  const hotove = new WeakSet(), posli = (jm, d) => bus.vysli(jm, { t: cas(), sila: 0.6, zdroj: 'dotyk', ...d }), hrajMinihru = A => {
    const t = A.t, k = A.q.kroky.find(x => x.ok === null && !hotove.has(x)); if (t < 0) return; const mine = x => { if (hotove.has(x)) return true; if (Math.random() < (window.__mine || 0)) { hotove.add(x); return true; } return false; };
    if (A.id === 'vez') { const P = A.q.pulka * A.doba, d = t % P; if (d < 0.05 && jednou('vez', 400)) posli('uder', window.__mine && Math.random() < window.__mine ? { t: cas() - P * 0.4 } : {}); return; }
    if (A.id === 'ozvena') { if (A._cek != null && jednou('ozvena', 180)) posli('ton', { m: A._cek }); return; } if (!k) return;
    if (A.id === 'zajic') { if (t >= k.s && !mine(k)) { hotove.add(k); posli('uder'); } return; }
    if (A.id === 'vlak') { if (A._ak && jednou('vlak', 300) && !mine(k)) posli('akord', { a: A._ak }); return; }
    if (A.id === 'jablka' || A.id === 'drak') { if (k.shnile) { hotove.add(k); return; } if (t >= k.s && !mine(k)) { hotove.add(k); posli('ton', { m: k.m }); } return; }
    if (A.id === 'straz') { const z = A.q.kroky.filter(x => x.ok === null && x.p > 0.2 && !mine(x)).sort((a, b) => b.p - a.p)[0]; if (z && jednou('straz', 250)) posli('ton', { m: z.m }); return; }
    if (A.id === 'racek') { if (t > k.s - 0.6 && !mine(k)) { hotove.add(k); posli('ton', { m: k.m }); } return; }
    if (jednou('sled', A.id === 'sane' ? 450 : 520)) posli('ton', { m: k.m });
  };
  const krok = () => {
    if ($('.mapa') || $('.treninkO')) return;
    const dal = $('.vrstva.je [data-r=ceka]') || $('.vrstva.je [data-a=dal]:not([hidden])') || $('.odmena .tl') || $('.podium .preskoc') || $('.ladeniO .preskoc');
    if (dal) { if (jednou('dal', 350)) stisk(dal); return; }
    if ($('.minihra')) { const A = minihraTed.A; if (!A) return; if (A.nabidka) { if (jednou('minihra', 500)) stisk($('.minihra [data-a=dal], .minihra [data-a=hrat]')); return; } if (A.bezi) hrajMinihru(A); return; }
    if ($('.skartami')) {
      if (!jednou('karta', 160)) return;
      const brnk = $('.hratelny'), svit = $$('.nastrojPole .svit');
      if (brnk) klep(brnk, 0.5); else if (svit.length) svit.forEach(x => klep(x)); else stisk($('.skartami [data-a=dal]'));
      return;
    }
    if ($('.rytmus')) {
      if ($('.faze').textContent !== 'Teď hrát') return;
      const j = $('.jezdec').getBoundingClientRect(), x = j.left + j.width / 2;
      $$('.uder:not(.pomlka):not(.ma)').forEach(u => { const l = u.getBoundingClientRect().left; if (x >= l && x - l < 26 && jednou('u' + Math.round(l), 700)) klep($('.bubnuj')); });
      return;
    }
    if ($('.predel')) { if (jednou('predel', 300)) stisk($('.predel [data-r=hrat]') || $('.predel')); return; }
    if ($('.odpovedi')) { if ($('.odpovedi .ano') || !jednou('odpoved', 260)) return; const v = $('.odpovedi .tip') ? [$('.odpovedi .tip')] : $$('.odpovedi button:not(:disabled)'); stisk(v[Math.floor(Math.random() * v.length)]); return; }
    if ($('.sluch')) { if ($('.volba.ano') || !jednou('volba', 300)) return; const v = $$('.volba:not(.ne)'); stisk(v[Math.floor(Math.random() * v.length)]); return; }
    if ($('.brnkadlo')) { if (jednou('brnk', 260)) klep($('.brnkadlo'), 0.5); return; }
    if ($('.balon')) { if (jednou('balon', 420)) stisk($($('.balon').classList.contains('malinky') ? '[data-s="0.15"]' : '[data-s="0.7"]')); return; }
    if ($('.cilP')) {
      if (!jednou('prst', 120)) return;
      const n = $('.cilP b').textContent, r = $('.cilP small').textContent === 'levá ruka' ? 'L' : 'P';
      klep($(`[data-r=${r}] .prst[data-prst="${n}"]`)?.lastElementChild, 0.5); return;
    }
    if ($('.skupina')) { if (!jednou('skupina', 200)) return; const c = $$('.cerna'), dve = $$('.skupina i').length === 2; (dve ? [1, 3] : [6, 8, 10]).forEach(q => klep(c.find(x => +x.dataset.m % 12 === q), 0.5)); return; }
    if ($('.hrani.strun.sakordy')) { if (jednou('draha', 180)) klep($('.draha'), 0.5); return; }
    const s = $$('.svit');
    if (s.length && jednou('svit', 110)) s.forEach(x => klep(x));
  };
  window.__robot = setInterval(krok, 25);
});
