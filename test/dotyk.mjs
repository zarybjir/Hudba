// Nedočkavý hráč: klepe během namluvených vět i ukázek a telefon mu uprostřed uspí zvuk. Cvičení se nesmí zaseknout.
// node test/dotyk.mjs
import { server, prohlizec, hrac } from './pomoc.mjs';
const s = await server(); let spatne = 0;
async function jede(jm, typ, fn) {
  const { b, p } = await prohlizec(s.url); await hrac(p, { nastroj: 'klavir', hlas: true });
  try {
    await p.evaluate(async t => { const { VSECHNY_LEKCE: V } = await import('/js/obsah.js'), l = Object.values(V).find(x => x.typ === t && x.id[0] === 'k'); (await import('/js/obrazovky.js')).spustLekci({ ...l }); }, typ);
    await p.waitForSelector('.akt'); while (await p.$('.skartami')) { await p.click('.skartami [data-a=dal]', { timeout: 1000 }).catch(() => {}); await p.waitForTimeout(150); } await p.waitForTimeout(600);
    const d = await fn(p); if (p.chyby.length) throw new Error(p.chyby[0]); console.log(`ok    ${jm}: ${d}`);
  } catch (e) { spatne++; console.log(`CHYBA ${jm}: ${e.message.split('\n')[0]}`); } await b.close();
}
const klepni = async (p, sel, dy = 0.5) => { const [x, y] = await p.evaluate(([q, d]) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * d]; }, [sel, dy]); await p.mouse.click(x, y); };
const cislo = (p, timeout) => p.waitForFunction(() => document.querySelector('.cilP b').textContent, null, { timeout });
await Promise.all([
  jede('dotyk během pokynu', 'prsty', async p => { const t = Date.now(); await p.mouse.click(400, 200); await cislo(p, 1500); return `úkol za ${Date.now() - t} ms`; }),
  jede('uspaný zvuk', 'prsty', async p => { await p.evaluate(async () => (await import('/js/zvuk.js')).kontext().suspend()); const t = Date.now(); await cislo(p, 8000); await klepni(p, '.cilP'); await p.waitForFunction(async () => (await import('/js/zvuk.js')).kontext().state === 'running', null, { timeout: 2000 }); return `úkol za ${Date.now() - t} ms, dotyk zvuk probudil`; }),
  jede('odpověď během ukázky', 'sluch', async p => { await p.mouse.click(400, 20); await p.waitForSelector('.volba'); await klepni(p, '.volba'); if (!await p.$('.volba.vybr, .volba.ano, .volba.ne')) throw new Error('klepnutí není vidět'); await p.waitForFunction(() => document.querySelector('.volba').matches('.ano, .ne'), null, { timeout: 6000 }); return 'vyznačí se a vyhodnotí'; }),
  jede('tón během ukázky', 'ozvena', async p => { await p.mouse.click(400, 20); await p.waitForSelector('.kamen.zni'); await p.waitForSelector('.svit'); const t = Date.now(); await klepni(p, '.svit', 0.8); await p.waitForFunction(() => document.querySelector('.kamen.ma, .prubeh .ma'), null, { timeout: 1500 }); return `uznán za ${Date.now() - t} ms`; }),
  jede('rytmus neslibuje další pokus', 'rytmus', async p => {
    await p.mouse.click(400, 20); const T = await p.evaluate(() => new Promise(r => { const T = [], t0 = performance.now(), iv = setInterval(() => { const q = document.querySelector('.faze')?.textContent || ''; if (/ z \d/.test(q) && T.at(-1) !== q) T.push(q); else if (q === 'Poslouchat' && T.at(-1)) T.push(''); if (T.filter(Boolean).length === 3 || performance.now() - t0 > 60000) { clearInterval(iv); r(T.filter(Boolean)); } }, 50); }));
    if (T.length !== 3 || !T[0].includes('ještě jednou') || !T[1].includes('ještě jednou') || T[2].includes('ještě')) throw new Error(JSON.stringify(T)); return T.join(' | ');
  }),
  (async () => { // Lekce s jednou hvězdou: straka neslibuje opakování, tlačítko Znovu ho opravdu nabídne.
    const { b, p } = await prohlizec(s.url); await hrac(p, { nastroj: 'klavir' });
    try {
      await p.evaluate(async () => { const { AKTIVITY } = await import('/js/aktivity.js'), { VSECHNY_LEKCE: V } = await import('/js/obsah.js'), l = Object.values(V).find(x => x.typ === 'prsty'); window.hrano = 0; (await import('/js/stav.js')).zapisLekci('k1-1', 3); AKTIVITY.prsty = async () => ++window.hrano === 1 ? 1 : 3; window.id = l.id; (await import('/js/obrazovky.js')).spustLekci({ ...l }); });
      await p.waitForSelector('.akt, .odmena'); while (await p.$('.skartami')) { await p.click('.skartami [data-a=dal]', { timeout: 1000 }).catch(() => {}); await p.waitForTimeout(150); }
      await p.waitForSelector('.odmena .bublina'); const t = await p.textContent('.bublina'); if (/to samé|Ještě|znovu/.test(t)) throw new Error('straka slibuje: ' + t); if (process.env.SNIMKY) await p.screenshot({ path: `${process.env.SNIMKY}/odmena.png` });
      await p.click('.odmena [data-a=znovu]'); await p.waitForFunction(() => window.hrano === 2 && document.querySelectorAll('.odmena .hvezdy .ma').length === 3); if (await p.$('.odmena [data-a=znovu]')) throw new Error('Znovu i po třech hvězdách');
      await p.click('.odmena .tl.hlavni'); await p.waitForSelector('.mapa'); const h = await p.evaluate(async () => (await import('/js/stav.js')).hvezdyLekce(window.id)); if (h !== 3 || p.chyby.length) throw new Error(`hvězd ${h} ${p.chyby[0] || ''}`); console.log('ok    lekce znovu: druhé hraní se počítá');
    } catch (e) { spatne++; console.log(`CHYBA lekce znovu: ${e.message.split('\n')[0]}`); } await b.close();
  })(),
]);
s.konec(); process.exit(spatne ? 1 : 0);
