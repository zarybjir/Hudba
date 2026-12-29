// Z každé obrazovky i okna jde odejít viditelným tlačítkem Zpět. node test/zpet.mjs [složka pro snímky]
import { server, prohlizec, hrac } from './pomoc.mjs';
const s = await server(), snimky = process.argv[2]; let chyb = 0; const ok = (co, v, x = '') => { if (!v) chyb++; console.log(v ? 'ok   ' : 'CHYBA', co, x); };
await Promise.all([[640, 360], [915, 412], [1180, 820]].map(async ([sirka, vyska]) => {
  const { b, p } = await prohlizec(s.url, { sirka, vyska }), T = (co, v, x) => ok(`${sirka}×${vyska} ${co}`, v, x);
  const O = (f, ...a) => p.evaluate(async ([f, a]) => { (await import('/js/obrazovky.js'))[f](...a); }, [f, a]), A = a => p.click(`[data-a="${a}"]`), je = q => p.waitForSelector(q, { timeout: 6000 }).then(() => true, () => false);
  /** Tlačítko je vidět, nic ho nezakrývá a klepnutí vede na cíl. */
  const zpet = async (co, cil, snimek = false) => {
    await p.waitForTimeout(450); if (snimky && snimek) await p.screenshot({ path: `${snimky}/${sirka}-${co.replace(/\W+/g, '_')}.png` });
    const r = await p.evaluate(() => { const V = [...document.querySelectorAll('.zpet')]; if (V.length !== 1) return `tlačítek ${V.length}`; const q = V[0].getBoundingClientRect(); if (q.width < 36 || q.left < 0 || q.top < 0) return 'mimo'; for (const [x, y] of [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.8]]) { const e = document.elementFromPoint(q.left + q.width * x, q.top + q.height * y); if (!V[0].contains(e)) return `zakrývá ${e?.className || e?.tagName}`; } return ''; });
    if (r) return T(co, false, r); await p.click('.zpet'); T(co, await je(cil), cil);
  };
  // První spuštění.
  await p.click('[data-a=zacit]'); await je('.hrac'); await zpet('první hráč', '.uvodni', true); await p.click('[data-a=zacit]'); await je('.hrac'); await p.click('.hrac [type=submit]'); await je('.dotaz'); await zpet('dotaz na mikrofon', '.domov', true);
  await hrac(p); await O('domov');
  for (const a of ['zpevnik', 'kapela', 'dilna', 'pokrok', 'nastaveni', 'hraci', 'trenink']) { await A(a); await zpet(a, '.domov'); }
  await A('hraci'); await A('novy'); await zpet('nový hráč', '.hraci');
  await p.click('.hracO .tuzka'); await je('.hrac'); await zpet('úprava hráče', '.hraci', true); await O('nastaveni'); await A('uprav'); await zpet('úprava z nastavení', '.nastav');
  // Úprava změní jen údaje hráče, postup zůstane a karta v seznamu ji hned ukáže.
  const pred = await p.evaluate(async () => { const st = await import('/js/stav.js'), P = st.profil(); P.hvezdy['u1-1'] = 3; st.uloz(); return { id: P.id, n: st.stav().profily.length }; }); await O('domov'); await A('hraci'); await p.click('.hracO:has(.je) .tuzka'); T('úprava má původní jméno', await p.inputValue('.hrac input') === 'Test' && await p.locator('.hrac .je').count() === 3);
  await p.fill('.hrac input', '<b>Eva & Jan'); await A('t:jezek'); await A('r:dospely'); await A('n:klavir'); if (snimky) await p.screenshot({ path: `${snimky}/${sirka}-uprava.png` }); await p.click('.hrac [type=submit]'); await je('.hraci'); if (snimky) { await p.waitForTimeout(400); await p.screenshot({ path: `${snimky}/${sirka}-hraci.png` }); }
  const po = await p.evaluate(async () => { const st = await import('/js/stav.js'), P = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => (localStorage.getItem(k) || '').includes('"profily"')))).profily, q = P.find(x => x.id === st.profil().id); return { id: q.id, n: P.length, j: q.jmeno, r: q.rezim, i: q.nastroj, t: q.tvar, h: q.hvezdy['u1-1'], text: document.querySelector('.hracK.je b').textContent, akt: st.profil().id }; });
  T('úprava se uloží a postup zůstane', po.id === pred.id && po.akt === pred.id && po.n === pred.n && po.j === '<b>Eva & Jan' && po.text === po.j && po.r === 'dospely' && po.i === 'klavir' && po.t === 'jezek' && po.h === 3, JSON.stringify(po));
  await p.evaluate(async () => { const st = await import('/js/stav.js'), P = st.profil(); Object.assign(P, { rezim: 'dite', nastroj: 'uke' }); delete P.hvezdy['u1-1']; st.uloz(); }); await O('domov'); await A('svet:uke'); await zpet('mapa', '.domov');
  for (const a of ['ladicka', 'metronom', 'akordyK', 'volne']) { await O('domov'); await A('dilna'); await A(a); await zpet(a, '.dilnaO'); }
  // Písnička: nabídka před hraním, pauza a výsledek. Hvězdy získané před odchodem zůstanou.
  const pisen = async () => { await O('zpevnik', 'uke'); await p.evaluate(() => document.querySelector('.upravy [data-a^="h:"]').click()); await je('.vrstva.je [data-r=ceka]'); };
  await pisen(); await zpet('nabídka písničky', '.zpevnikO', true); await pisen(); await p.click('[data-r=ceka]'); await p.waitForTimeout(200); await p.click('.pauza'); await zpet('pauza v písničce', '.zpevnikO');
  await O('mapa', 'uke', 0); await p.evaluate(async () => { const { Hrani } = await import('/js/hrani.js'); document.querySelector('#app').replaceChildren(); window.H = new Hrani(document.querySelector('#app'), { pisen: 'buchty', nastroj: 'uke' }); window.H.slib.then(v => { window.V = v; document.querySelector('#app').innerHTML = '<i class="pryc1"></i>'; }); document.querySelector('[data-r=ceka]').click(); H.trefy = H.g.length; H.vysledek(); });
  await zpet('výsledek písničky', '#app', true); await p.waitForTimeout(200); T('hvězdy po odchodu zůstanou', await p.evaluate(() => window.V?.hvezdy > 0 && window.V.odchod));
  // Lekce, odměna za lekci a pódium.
  await O('mapa', 'uke', 0); await p.evaluate(async () => { const { VSECHNY_LEKCE } = await import('/js/obsah.js'); (await import('/js/obrazovky.js')).spustLekci({ ...VSECHNY_LEKCE['u1-1'] }); }); await je('.skartami'); await zpet('výklad', '.mapa');
  const lekce = id => p.evaluate(async id => { const { VSECHNY_LEKCE } = await import('/js/obsah.js'), { Hrani } = await import('/js/hrani.js'); Hrani.prototype.panelStart = function () { this.konec({ hvezdy: 3, presnost: 1, rezim: 'ceka' }); }; VSECHNY_LEKCE[id].karty = []; document.querySelector('#app').replaceChildren(); (await import('/js/obrazovky.js')).spustLekci({ ...VSECHNY_LEKCE[id] }); }, id);
  await lekce('u1-7'); if (await je('.podium')) await zpet('pódium', '.mapa, .treninkO', true); else T('pódium', false); await lekce('u1-7'); await je('.podium'); await p.click('.preskoc'); await je('.odmena'); await zpet('odměna za lekci', '.mapa, .treninkO', true);
  // Trénink: přechod, výsledek cvičení, odměna za celý trénink a oslava větve.
  await p.reload(); await hrac(p); await p.evaluate(async () => { const st = await import('/js/stav.js'), { OSNOVA } = await import('/js/obsah.js'), A = (await import('/js/aktivity.js')).AKTIVITY; OSNOVA.uke[0].lekce.forEach(l => { st.profil().hvezdy[l.id] = 2; }); for (const k in A) A[k] = async () => 3; (await import('/js/rutina.js')).trenink(false); });
  await A('hrat'); await je('.dalsiT'); await zpet('přechod v tréninku', '.treninkO'); await p.evaluate(async () => { const st = await import('/js/stav.js'), t = st.dnesniTrenink('uke'); t.kroky.sort((a, b) => (b.tech && b.l.typ !== 'pisen' && b.l.typ !== 'karty' ? 1 : 0) - (a.tech && a.l.typ !== 'pisen' && a.l.typ !== 'karty' ? 1 : 0)); });
  await A('hrat'); await je('.dalsiT'); await p.click('[data-r=hrat]'); if (await je('.vysl')) await zpet('výsledek cvičení', '.treninkO', true); else T('výsledek cvičení', false);
  await p.evaluate(async () => { const st = await import('/js/stav.js'), t = st.dnesniTrenink('uke'); t.i = t.kroky.length - 1; (await import('/js/rutina.js')).trenink(false); }); await A('hrat'); await je('.dalsiT'); await p.click('[data-r=hrat]'); for (let i = 0; i < 20 && !await p.$('.odmenaO, .hotovoT'); i++) { await p.evaluate(() => { (document.querySelector('.skartami [data-a=dal]') || document.querySelector('.vysl'))?.click(); }); await p.waitForTimeout(250); }
  if (await p.$('.odmenaO')) await zpet('odměna za trénink', '.treninkO', true); else T('odměna za trénink', false, await p.evaluate(() => document.querySelector('#app .obr')?.className)); await zpet('konec tréninku', '.domov');
  await p.evaluate(async () => { const { OSNOVA } = await import('/js/obsah.js'); (await import('/js/rutina.js')).oslava(OSNOVA.uke[1], 'uke'); }); await zpet('oslava větve', '.domov');
  // Vlastní písnička: přidání, editor a jeho okna.
  await O('zpevnik'); await A('nova'); await zpet('přidat písničku', '.zpevnikO'); await A('nova'); await A('poslech'); await zpet('poslechnout', '.zdroje');
  await A('rucne'); await je('.editO'); for (const a of ['text', 'vic']) { await A(a); await je('.vrstva.je'); await zpet(`okno ${a}`, '.editO:not(:has(> .vrstva.je))', a === 'vic'); } await p.waitForTimeout(200); await zpet('editor', '.zpevnikO');
  T('bez chyb', !p.chyby.length, p.chyby[0]?.slice(0, 300)); await b.close();
}));
s.konec(); console.log(chyb ? `CHYB: ${chyb}` : 'Zpět v pořádku'); process.exit(chyb ? 1 : 0);
