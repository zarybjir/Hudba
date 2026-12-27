// Vykreslí ikonu aplikace ze straky: node tools/ikona.mjs
import { prohlizec, server, KOREN } from '../test/pomoc.mjs'; import path from 'node:path';
const s = await server(), { b, p } = await prohlizec(s.url, { sirka: 432, vyska: 432 }), R = path.join(KOREN, '../../res/mipmap-xxxhdpi');
await p.evaluate(async () => { const { loutka } = await import('/js/loutky.js'); document.body.innerHTML = `<div style="position:absolute;inset:0;overflow:hidden;background:#c3151f url(grafika/veci/opona.webp) center 40% / 760px 560px"><img src="grafika/veci/rozeta-koncert.webp" style="position:absolute;left:66px;top:66px;width:300px;height:300px;filter:drop-shadow(0 10px 12px rgba(60,5,10,.6))"></div>`; window.__l = loutka('straka'); }); await p.waitForTimeout(900);
await p.screenshot({ path: path.join(R, 'ic_pozadi.png') });
await p.evaluate(() => { document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; document.body.innerHTML = `<div style="position:absolute;left:98px;top:84px;width:236px;filter:drop-shadow(0 8px 8px rgba(70,35,0,.5))">${window.__l}</div>`; });
await p.waitForTimeout(700); await p.screenshot({ path: path.join(R, 'ic_popredi.png'), omitBackground: true }); await b.close(); s.konec();
