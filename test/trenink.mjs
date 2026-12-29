// Trénink v prohlížeči: celý plán dotykem, přerušení, návrat a otevření další větve.
// node test/trenink.mjs            průchod tréninkem na oba nástroje
// node test/trenink.mjs cviceni [u1 k3-hmaty…]   odehraje každé cvičení daných větví nebo technik (bez výběru asi čtvrt hodiny)
import { server, prohlizec, hrac, robot } from './pomoc.mjs';
const s = await server(), t0 = Date.now(), chyby = [];
const over = (n, ok, x = '') => { if (!ok) chyby.push(n); console.log(`${ok ? 'OK   ' : 'CHYBA'} ${n} ${x}`); };
const vypniRobota = p => p.evaluate(() => { clearInterval(window.__robot); window.__robot = 0; });

/** Hráč s hotovými lekcemi až po danou, všechny předchozí větve zvládnuté, hrálo se před 9 dny. */
const pripravHrace = (p, po, x = {}) => p.evaluate(async ([po, x]) => {
  const st = await import('/js/stav.js'), { VSECHNY_LEKCE, OSNOVA } = await import('/js/obsah.js'), q = st.profil(), n = po[0] === 'u' ? 'uke' : 'klavir';
  for (const l of Object.values(VSECHNY_LEKCE)) if (l.id[0] === po[0] && l.id <= po) q.hvezdy[l.id] = 2;
  for (const k of OSNOVA[n]) if (k.id < po.slice(0, 2)) q.vetve[k.id] = '2026-01-01';
  const d = new Date(); d.setDate(d.getDate() - 9);
  q.dny = { [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`]: { lekce: 1 } };
  Object.assign(q, x); st.uloz();
}, [po, x]);

/** Jedno cvičení v čisté hře, vrátí počet hvězd. */
const zahraj = (p, id, cv) => Promise.race([
  p.evaluate(async ([id, cv]) => {
    document.querySelector('#app').replaceChildren();
    const tr = await import('/js/trenink.js'), st = await import('/js/stav.js'), { AKTIVITY } = await import('/js/aktivity.js'), q = tr.VSECHNY_TECHNIKY[id];
    const l = tr.sestav(st.profil(), q, q.cv.find(c => c.id === cv)); await (await import('/js/zvuk.js')).spustZvuk();
    return AKTIVITY[l.typ](document.querySelector('#app'), l, q.nastroj);
  }, [id, cv]),
  new Promise((_, r) => setTimeout(() => r(new Error('nedokončeno do 110 s')), 110000)),
]);

async function vsechnaCviceni(chci) {
  const { b, p } = await prohlizec(s.url);
  const vse = (await p.evaluate(async () => Object.values((await import('/js/trenink.js')).VSECHNY_TECHNIKY).flatMap(q => q.cv.map(c => [q.id, c.id])))).filter(([q]) => !chci.length || chci.some(c => q.startsWith(c)));
  await b.close(); const celkem = vse.length;
  await Promise.all(Array.from({ length: +(process.env.SOUBEZNE || 6) }, async () => {
    while (vse.length) {
      const [id, cv] = vse.shift(), { b, p } = await prohlizec(s.url), t = Date.now();
      try {
        await hrac(p, { nastroj: { u: 'uke', g: 'kytara', k: 'klavir' }[id[0]] }); await pripravHrace(p, id.slice(0, 2) + '-7'); await robot(p);
        const v = await zahraj(p, id, cv);
        if (!(v >= 1)) throw new Error('bez hvězd: ' + v);
        if (p.chyby.length) throw new Error('konzole: ' + p.chyby[0]);
        console.log(`${id}/${cv} ok ${v}* ${((Date.now() - t) / 1000).toFixed(0)} s`);
      } catch (e) { over(`${id}/${cv}`, false, e.message.split('\n')[0]); }
      await b.close();
    }
  }));
  console.log(`${celkem - chyby.length}/${celkem} cvičení v pořádku za ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

const text = (p, q) => p.$eval(q, e => e.textContent);
async function pruchod(po, n, rezim, odmena) {
  const { b, p } = await prohlizec(s.url); await hrac(p, { nastroj: n, rezim }); await pripravHrace(p, po, { rezim }); await p.reload();
  await p.click('[data-a=zacit]'); await p.waitForSelector('.treninkO'); over(`${n}: po otevření čeká trénink`, true);
  over(`${n}: říká, kdy se hrálo naposledy`, (await text(p, '.treninkO .stitek')).includes('před 9 dny'));
  const casti = await p.$$eval('.plan li b', x => x.map(q => q.textContent));
  over(`${n}: plán má základy, techniky, teorii i novou lekci`, ['Základy', 'Techniky', 'Teorie', 'Nové'].every(c => casti.includes(c)), casti.join());
  // Z každé části jeden krok, jinak by průchod trval pět minut. Všechny druhy cvičení projde režim cviceni.
  const kroku = await p.evaluate(async () => { const st = await import('/js/stav.js'), t = st.dnesniTrenink(st.profil().nastroj); const ma = new Set(); t.kroky = t.kroky.filter(k => !['ladeni', 'pisen'].includes(k.l.typ) && !ma.has(k.cast) && ma.add(k.cast)); st.uloz(); return t.kroky.map(k => k.l.typ); });
  await robot(p); await p.click('[data-a=hrat]'); await p.waitForSelector('.akt', { timeout: 20000 }); await p.waitForTimeout(300); await vypniRobota(p);
  await p.click('.zpet'); await p.waitForSelector('.treninkO');
  over(`${n}: odchod vrátí na plán a nic nezapíše`, await p.evaluate(async () => { const st = await import('/js/stav.js'), q = st.profil(); return st.dnesniTrenink(q.nastroj).i === 0 && !st.odmeny(); }));
  await robot(p); await p.click('[data-a=hrat]'); await p.waitForSelector('.hotovoT', { timeout: 400000 });
  const v = await p.evaluate(async () => { const st = await import('/js/stav.js'), q = st.profil(); return { t: Object.keys(q.techniky).length, n: q.treninku, l: st.tyden().find(d => d.dnes).sviti, d: st.treninkDnes(), o: st.odmeny() }; });
  over(`${n}: celý trénink dohraný a zapsaný`, v.t >= 2 && v.n === 1 && v.l && v.d, JSON.stringify([kroku, v]));
  over(`${n}: odměna ${odmena}`, v.o === 1 && !!await p.$(`.odmenaT img[src*="${odmena}"]`));
  await vypniRobota(p); await p.click('[data-a=domu]'); await p.waitForSelector('.domov'); over(`${n}: domov nabízí další trénink`, (await text(p, '[data-a=trenink]')).includes('Další trénink'));
  over(`${n}: bez chyb v konzoli`, !p.chyby.length, p.chyby[0] || ''); await b.close();
}
// Chybí cvičení, které robot zahraje. Poslechová cvičení jen hádá a na dvě hvězdy by někdy nedosáhl.
async function vetev() {
  const { b, p } = await prohlizec(s.url); await hrac(p, {});
  const techniky = await p.evaluate(async () => { const { TECHNIKY } = await import('/js/trenink.js'); return Object.fromEntries(TECHNIKY.u1.map(q => [q.id, { ok: q.cv.slice(0, q.id === 'u1-struny' ? 2 : 3).map(c => c.id), hist: [] }])); });
  await pripravHrace(p, 'u1-7', { techniky, vetve: {} });
  await p.evaluate(async () => (await import('/js/obrazovky.js')).mapa('uke', 1));
  over('další kapitola je zamčená', !!await p.$('button.zavreno') && await p.$eval('.zastavka', e => e.disabled));
  await p.click('button.zavreno'); await p.waitForSelector('.treninkO'); await robot(p);
  for (let i = 0; i < 6 && !await p.$('.slavnost'); i++) {
    await p.waitForSelector('[data-a="t:u1-struny"]'); await p.evaluate(() => document.querySelector('[data-a="t:u1-struny"]').click());
    await p.waitForSelector('.akt', { timeout: 9000 }); await p.waitForSelector('.treninkO', { timeout: 90000 }); await p.waitForTimeout(300);
  }
  const oslava = !!await p.$('.slavnost'); over('poslední list otevře oslavu větve', oslava);
  if (oslava) { await p.click('[data-a=dal]'); await p.waitForSelector('.mapa'); over('další kapitola je otevřená', !await p.$('button.zavreno') && !await p.$eval('.zastavka', e => e.disabled)); }
  over('větev bez chyb v konzoli', !p.chyby.length, p.chyby[0] || ''); await b.close();
}

if (process.argv[2] === 'cviceni') await vsechnaCviceni(process.argv.slice(3));
else {
  await Promise.all([pruchod('u1-6', 'uke', 'dite', 'bonbon').catch(e => over('uke', false, e.message)), pruchod('k2-6', 'klavir', 'dospely', 'pivo').catch(e => over('klavír', false, e.message)), vetev().catch(e => over('větev', false, e.message))]);
  console.log(chyby.length ? 'CHYB: ' + chyby.length : `trénink OK za ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
s.konec(); process.exit(chyby.length ? 1 : 0);
