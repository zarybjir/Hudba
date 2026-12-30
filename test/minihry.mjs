// Minihry: robot je odehraje na všech nástrojích a obtížnostech. node test/minihry.mjs [zajic,vez] [složka pro snímky] [šířkaxvýška]
// MINE=0.5 robot schválně pokazí polovinu kroků, hra musí dojít do konce.
import { server, prohlizec, hrac, robot } from './pomoc.mjs';
const s = await server(), snimky = process.argv[3], [sirka, vyska] = (process.argv[4] || '812x375').split('x').map(Number); let chyb = 0; const ok = (co, v, x = '') => { if (!v) chyb++; console.log(v ? 'ok   ' : 'CHYBA', co, x); };
const HRY = process.argv[2] ? process.argv[2].split(',') : ['zajic', 'leknin', 'vez', 'racek', 'jablka', 'vlak', 'straz', 'sane', 'ozvena', 'drak'], N = ['uke', 'kytara', 'klavir'];
const fronta = HRY.flatMap((id, i) => [[id, N[i % 3], 0], [id, N[(i + 1) % 3], 1], [id, N[(i + 2) % 3], 2]]);
await Promise.all(Array.from({ length: Number(process.env.SOUBEZNE || 4) }, async () => {
  for (let q; (q = fronta.shift());) {
    const [id, n, u] = q, { b, p } = await prohlizec(s.url, { sirka, vyska }); await hrac(p, { nastroj: n, rezim: u === 2 ? 'dospely' : 'dite' }); const t0 = Date.now();
    await p.evaluate(async ([id, n, u]) => { const st = await import('/js/stav.js'), { spustZvuk } = await import('/js/zvuk.js'), { minihra } = await import('/js/arena.js'); st.stav().pruvodce = false; await spustZvuk(); document.querySelector('#app').replaceChildren(); window.V = undefined; minihra(document.querySelector('#app'), id, n, { uroven: u, leva: id === 'jablka' && n === 'klavir' }).then(v => { window.V = v; }); }, q);
    if (process.env.MINE) await p.evaluate(m => { window.__mine = m; }, Number(process.env.MINE));
    if (snimky) { await p.waitForTimeout(700); if (!u) await p.screenshot({ path: `${snimky}/${sirka}-${id}-karta.png` }); } await robot(p);
    if (snimky) { const T = Number(process.env.CAS || 5.4); await p.evaluate(async () => { window.__M = (await import('/js/arena.js')).minihraTed; }); await p.waitForFunction(T => window.__M.A?.bezi && window.__M.A.t > T, T, { timeout: 30000, polling: 30 }); await p.screenshot({ path: `${snimky}/${sirka}-${id}-${n}.png` }); }
    const v = await p.waitForFunction(() => window.V !== undefined, null, { timeout: 75000 }).then(() => p.evaluate(() => window.V), e => String(e).slice(0, 80));
    ok(`${id} ${n} ${u}`, (process.env.MINE ? v?.hvezdy > 0 : v?.hvezdy === 3) && !p.chyby.length, `${JSON.stringify(v)} ${((Date.now() - t0) / 1000) | 0} s ${p.chyby[0] || ''}`); await b.close();
  }
}));
s.konec(); console.log(chyb ? `CHYB: ${chyb}` : 'Minihry v pořádku'); process.exit(chyb ? 1 : 0);
