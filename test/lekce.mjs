// Odehraje dotykem zadané lekce nebo kapitoly, každou v samostatné stránce.
// node test/lekce.mjs u1 k3-7   (bez parametrů všech 126 lekcí; SOUBEZNE=8 určuje počet stránek, VELIKOST=640x360 displej)
import { server, prohlizec, hrac, robot } from './pomoc.mjs';

const s = await server();
const chci = process.argv.slice(2);
const kapitoly = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6'];
const lekce = (chci.length ? chci : kapitoly).flatMap(x => x.includes('-') ? [x] : [1, 2, 3, 4, 5, 6, 7].map(j => `${x}-${j}`));
const SOUBEZNE = +(process.env.SOUBEZNE || 8);
const celkem = lekce.length, t0 = Date.now(), chyby = [];

async function jedna(id) {
  const [sirka, vyska] = (process.env.VELIKOST || '812x375').split('x').map(Number), { b, p } = await prohlizec(s.url, { sirka, vyska });
  const t = Date.now();
  try {
    await hrac(p, { nastroj: { u: 'uke', g: 'kytara', k: 'klavir' }[id[0]] });
    await robot(p);
    await p.evaluate(async i => {
      document.querySelector('#app').replaceChildren();
      const { VSECHNY_LEKCE } = await import('/js/obsah.js');
      (await import('/js/obrazovky.js')).spustLekci({ ...VSECHNY_LEKCE[i] });
    }, id);
    await p.waitForFunction(() => document.querySelector('.mapa') || window.__zakryto.length, null, { timeout: 150000 }); const zakryto = await p.evaluate(() => window.__zakryto); if (zakryto.length) throw new Error('dotyk nedojde: ' + zakryto.join('; '));
    const v = await p.evaluate(async i => { const st = await import('/js/stav.js'); return { h: st.hvezdyLekce(i), clenu: st.profil().clenove.length }; }, id);
    if (!v.h) throw new Error('lekce skončila bez hvězd');
    if (id.endsWith('-7') && v.clenu !== 1) throw new Error('po koncertě nepřibyl hudebník');
    if (p.chyby.length) throw new Error('konzole: ' + p.chyby[0]);
    console.log(`${id} ok ${v.h}* ${((Date.now() - t) / 1000).toFixed(0)} s`);
  } catch (e) {
    chyby.push(id);
    console.log(`${id} CHYBA ${e.message.split('\n')[0]} ${p.chyby[0] || ''} ${p.navigace.join(' ')}`);
    if (process.env.SNIMKY) await p.screenshot({ path: `${process.env.SNIMKY}/chyba-${id}.png` }).catch(() => {});
  }
  await b.close();
}

await Promise.all(Array.from({ length: SOUBEZNE }, async () => { while (lekce.length) await jedna(lekce.shift()); }));
s.konec();
console.log(`${celkem - chyby.length}/${celkem} lekcí v pořádku za ${((Date.now() - t0) / 1000).toFixed(0)} s${chyby.length ? ', selhalo: ' + chyby.join(' ') : ''}`);
process.exit(chyby.length ? 1 : 0);
