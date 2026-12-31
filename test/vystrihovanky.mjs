// Vystřihovánky v prohlížeči: stránka A4 pro každé zvířátko, místa pro nýtky, PDF, odemykání a obrazovky. node test/vystrihovanky.mjs [složka pro snímky]
import fs from 'node:fs'; import path from 'node:path';
import { server, prohlizec, hrac } from './pomoc.mjs';
const s = await server(), SN = process.argv[2]; let chyb = 0; const over = (co, v, x = '') => { if (!v) chyb++; console.log(v ? 'ok   ' : 'CHYBA', co, x); };
if (SN) fs.mkdirSync(SN, { recursive: true });

async function stranky() {
  const { b, p } = await prohlizec(s.url);
  const r = await p.evaluate(async () => {
    const V = await import('/js/vystrihovanky.js'), ven = {}, sedy = (x, X, Y) => { const d = x.getImageData(X, Y, 1, 1).data; return d[0] + d[1] + d[2]; };
    for (const [i, id] of V.PORADI.entries()) {
      const { platno: c, meritko, nytky } = await V.stranka(id, i % 2 === 0), x = c.getContext('2d'), kraj = Math.round(c.width * 0.03); let okraj = 0; for (let y = 0; y < c.height; y += 3) if (sedy(x, kraj, y) < 740 || sedy(x, c.width - kraj, y) < 740) okraj++;
      ven[id] = { meritko, okraj, w: c.width, h: c.height, mimo: nytky.filter(q => !q.uvnitr).map(q => q.p).join('') };
    }
    const { platno } = await V.stranka('liska'), d = await V.pdf([platno, platno]), t = new TextDecoder('latin1').decode(d), xref = +/startxref\n(\d+)/.exec(t)[1], mista = [...t.slice(xref).matchAll(/(\d{10}) 00000 n /g)].map(m => +m[1]);
    return { ven, pdf: { hlava: t.slice(0, 8), konec: t.trimEnd().endsWith('%%EOF'), xref: t.slice(xref, xref + 4), objekty: mista.every((m, i) => t.startsWith(`${i + 1} 0 obj`, m)), n: mista.length, stran: /\/Count (\d+)/.exec(t)[1], kB: Math.round(d.length / 1000) } };
  });
  const Z = Object.entries(r.ven); over('stránka pro všech 19 zvířátek', Z.length === 19 && Z.every(([, q]) => q.w === 1654 && q.h === 2339), Z.length); over('díly jsou dost velké', Z.every(([, q]) => q.meritko > 0.65), Z.filter(([, q]) => q.meritko <= 0.65).map(([k]) => k).join()); over('okraj papíru je volný pro tiskárnu', Z.every(([, q]) => !q.okraj), Z.filter(([, q]) => q.okraj).map(([k]) => k).join()); over('nýtky jsou uvnitř obou dílů', Z.every(([, q]) => !q.mimo), Z.filter(([, q]) => q.mimo).map(([k, q]) => k + ':' + q.mimo).join());
  over('PDF má platnou stavbu', r.pdf.hlava === '%PDF-1.4' && r.pdf.konec && r.pdf.xref === 'xref' && r.pdf.objekty && r.pdf.n === 8 && r.pdf.stran === '2', JSON.stringify(r.pdf)); over('stránky bez chyb v konzoli', !p.chyby.length, p.chyby.join(' | ')); await b.close();
}
async function obrazovky(sirka, vyska) {
  const { b, p } = await prohlizec(s.url, { sirka, vyska }), oz = `${sirka}×${vyska}: `, A = a => p.click(`.obr [data-a="${a}"]:visible`), snim = async j => { if (SN) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(SN, `strih-${sirka}-${j}.png`) }); } };
  await hrac(p, { nastroj: 'uke' }); await p.evaluate(async () => (await import('/js/obrazovky.js')).domov());
  over(oz + 'dolní lišta se vejde', await p.evaluate(() => [...document.querySelectorAll('.spodni button')].every(q => { const r = q.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && q.scrollWidth <= q.clientWidth + 2; }))); await A('vystrihovanky');
  const stav = () => p.evaluate(() => ({ ma: [...document.querySelectorAll('button.strih')].map(q => q.dataset.a.slice(2)), zamceno: document.querySelectorAll('.strih.zamcen').length, nove: document.querySelectorAll('.noveS').length })); let v = await stav(); await snim('seznam');
  const tvar = await p.evaluate(async () => (await import('/js/stav.js')).profil().tvar); over(oz + 'na začátku straka a vlastní postavička', v.ma.includes('straka') && v.ma.includes(tvar) && v.ma.length === new Set(['straka', tvar]).size && v.ma.length + v.zamceno === 19, JSON.stringify(v));
  await p.evaluate(async () => { const st = await import('/js/stav.js'); st.profil().clenove.push('krab'); st.uloz(); (await import('/js/obrazovky.js')).vystrihovanky(); }); v = await stav(); over(oz + 'hudebník odemkne vystřihovánku', v.ma.includes('krab') && v.nove === v.ma.length, JSON.stringify(v));
  await A('s:krab'); await p.waitForSelector('.listA4:not(.nacita) canvas'); await snim('krab'); const otisk = () => p.evaluate(() => { const c = document.querySelector('.listA4 canvas'); return c.toDataURL().length; }), bar = await otisk(); await A('b:0'); await p.waitForFunction(l => { const c = document.querySelector('.listA4:not(.nacita) canvas'); return c && c.toDataURL().length !== l; }, bar); over(oz + 'verze k vybarvení je jiná', true); await snim('krab-obrys');
  over(oz + 'karta se vejde', await p.evaluate(() => [...document.querySelectorAll('.strihDO .tl, .listA4')].every(q => { const r = q.getBoundingClientRect(); return r.left >= -8 && r.right <= innerWidth && r.bottom <= innerHeight + 6; })));
  const st = p.waitForEvent('download'); await A('pdf'); const d = await st, f = fs.readFileSync(await d.path()); over(oz + 'uložené PDF', d.suggestedFilename() === 'Krab k vybarvení.pdf' && f.subarray(0, 5).toString() === '%PDF-' && f.length > 60000, `${d.suggestedFilename()} ${f.length}`);
  await p.click('.zpet'); v = await stav(); over(oz + 'prohlédnutá už není nová', v.nove === v.ma.length - 1); await p.click('.zpet'); over(oz + 'zpět domů', !!await p.$('.domov')); over(oz + 'bez chyb v konzoli', !p.chyby.length, p.chyby.join(' | ')); await b.close();
}
const v = await Promise.allSettled([stranky(), obrazovky(640, 360), obrazovky(1024, 768)]); v.forEach(x => { if (x.status === 'rejected') over('průběh', false, String(x.reason.stack).slice(0, 900)); });
s.konec(); console.log(chyb ? `${chyb} chyb` : 'Vystřihovánky v pořádku'); process.exit(chyb ? 1 : 0);
