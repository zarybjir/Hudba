// Rozbor po písničce, procvičení úseku, volby na startu, rady k akordům, filtr ve zpěvníku a Pokrok.
import { server, prohlizec, hrac } from './pomoc.mjs';
const s = await server(); let spatne = 0; const over = (co, ok, x = '') => { if (!ok) spatne++; console.log(`${ok ? 'ok ' : 'CHYBA'} ${co} ${ok ? '' : x}`); };
const otevri = (p, o) => p.evaluate(async o => { const st = await import('/js/stav.js'); st.stav().volno = true; st.stav().pruvodce = false; await (await import('/js/zvuk.js')).spustZvuk(); const { Hrani } = await import('/js/hrani.js'); document.querySelector('#app').replaceChildren(); window.H = new Hrani(document.querySelector('#app'), { scena: 'louka', ...o }); }, o);
/** Hráč, který trefuje vše kromě míst podle funkce `kazi`. */
const hraj = p => p.evaluate(async () => {
  const { bus, cas } = { ...await import('/js/util.js'), ...await import('/js/zvuk.js') }; window.kazi = () => false; let posl = null;
  window.robotI = setInterval(() => { const H = window.H; if (!H?.hraje) return; const zahraj = q => { if (q.akord) bus.vysli('akord', { a: q.akord, t: cas(), zdroj: 'dotyk', uder: cas() }); else q.tony.forEach(m => bus.vysli('ton', { m, t: cas(), zdroj: 'dotyk', uder: cas() })); };
    if (H.rezim === 'ceka') { const q = H.g[H.i]; if (!q) return; if (window.kazi(q, H) && posl !== q) { if (cas() - H.poslHit < 0.5) return; posl = q; // přehmat hned po trefě se nepočítá, je to dozvuk
      bus.vysli('ton', { m: q.tony[0] + 1, t: cas(), zdroj: 'dotyk', uder: cas() }); bus.vysli('ton', { m: q.tony[0] + 2, t: cas(), zdroj: 'dotyk', uder: cas() }); return; } zahraj(q); }
    else if (H.rezim === 'tempo') for (const q of H.g) if (q.ok === null && H.poz >= q.t - 0.02 && H.poz < q.t + 0.3 && !window.kazi(q, H)) zahraj(q); }, 25);
});
async function melodie() {
  const { b, p } = await prohlizec(s.url); try {
    await hrac(p, { rezim: 'dospely' }); await otevri(p, { pisen: 'ovcaci', nastroj: 'uke' }); await hraj(p); await p.evaluate(() => { window.kazi = q => q.t >= 6 && q.t < 9; H.tempo = 1.2; }); await p.click('[data-r=ceka]');
    await p.waitForSelector('.karta.konec .takty', { timeout: 30000 }); const r = await p.evaluate(async () => ({ sp: [...document.querySelectorAll('.takt.spatne')].map(x => x.dataset.t), mista: (await import('/js/stav.js')).profil().mista, vyber: [...document.querySelectorAll('.takt.vyber')].length }));
    over('rozbor ukáže takt, který drhl', r.sp.join() === '3,4' && r.vyber === 4 && [2, 3].includes(r.mista['uke:ovcaci:melodie']), JSON.stringify(r));
    await p.evaluate(() => { window.kazi = () => false; }); await p.click('[data-a=usek]'); await p.waitForSelector('.usekS:not([hidden])'); over('štítek úseku', /Takty \d+–\d+/.test(await p.textContent('.usekS')));
    const kroky = new Set(); const iv = setInterval(async () => { try { kroky.add(await p.evaluate(() => H.usek?.krok)); } catch { /* konec */ } }, 200);
    await p.waitForFunction(() => /Úsek drží/.test(document.querySelector('.karta.konec h2')?.textContent || ''), null, { timeout: 60000 }); clearInterval(iv); over('úsek projde pomalu a třemi tempy', [0, 1, 2, 3].every(x => kroky.has(x)), [...kroky].join());
    over('po procvičení se vrátí celá písnička', await p.evaluate(async () => !H.usek && H.p.delka === H.zakladP.delka && document.querySelector('.usekS').hidden && !(await import('/js/stav.js')).profil().mista['uke:ovcaci:melodie']));
    await p.click('[data-a=vybrat]'); await p.click('.takt[data-t="4"]'); await p.waitForFunction(() => H.usek?.od === 4 && H.hraje); await p.click('.kulate.pauza'); over('pauza v úseku nabídne celou písničku', await p.evaluate(() => !H.usek && !!document.querySelector('.karta.start') && document.querySelector('.usekS').hidden));
    await p.click('[data-v="napoveda:1"]'); await p.evaluate(() => { window.kazi = () => false; clearInterval(window.robotI); }); await p.click('[data-r=ceka]'); await p.waitForFunction(() => H.hraje); over('menší nápověda místo na hmatníku hned neukáže', await p.evaluate(() => !H.odkryto)); await p.waitForFunction(() => H.odkryto, null, { timeout: 9000 }); over('po váhání se místo ukáže', true);
    await p.evaluate(() => H.panelStart()); await p.click('[data-v="delka:1"]'); over('celá písnička je víc než dvakrát delší', await p.evaluate(() => H.p.delka > H.zakladP.delka * 2 && H.g.length > 0)); over('melodie bez chyb v konzoli', !p.chyby.length, p.chyby[0]);
  } catch (e) { over('melodie', false, e.message.split('\n')[0] + ' ' + (p.chyby[0] || '')); } await b.close();
}
/** Opakování samo skončí i bez jediného čistého průchodu a jde ukončit kdykoli. */
async function strop() {
  const { b, p } = await prohlizec(s.url); try {
    await hrac(p, { rezim: 'dite' }); await otevri(p, { pisen: 'milost', nastroj: 'klavir' }); await hraj(p); await p.evaluate(() => { window.kazi = () => true; H.tempo = 1.2; window.pr = []; const f = H.dalsiPruchod; H.dalsiPruchod = function (...a) { pr.push(this.usek?.pruchod); return f.apply(this, a); }; H.startUsek(6); });
    over('úsek má dost tónů', await p.evaluate(() => H.g.length >= 6)); await p.waitForSelector('.karta.konec', { timeout: 60000 }); const t = await p.textContent('.karta.konec h2'), pr = await p.evaluate(() => pr); over('opakování má strop', t === 'Pro teď stačí' && pr.join() === '1,2,3,4,5,6', `${t} ${pr}`);
    over('po stropu je zase celá písnička', await p.evaluate(() => !H.usek && H.p.delka === H.zakladP.delka)); await p.evaluate(() => { window.kazi = () => false; document.querySelector('.vrstva').classList.remove('je'); H.startUsek(0); }); await p.waitForFunction(() => H.hraje); await p.click('.usekS .dost'); over('Dost ukončí úsek hned', await p.isVisible('.karta.konec [data-a=ceka]') && await p.evaluate(() => !H.usek && !H.hraje)); await p.waitForTimeout(1500); over('a nic dalšího se nerozjede', await p.evaluate(() => !H.hraje && !H.beh)); over('strop bez chyb v konzoli', !p.chyby.length, p.chyby[0]);
  } catch (e) { over('strop', false, e.message.split('\n')[0] + ' ' + (p.chyby[0] || '')); } await b.close();
}
async function spech() {
  const { b, p } = await prohlizec(s.url); try {
    await hrac(p, { rezim: 'dospely' }); await otevri(p, { pisen: 'ovcaci', nastroj: 'klavir' }); await p.evaluate(async () => { const { bus, cas } = { ...await import('/js/util.js'), ...await import('/js/zvuk.js') }; H.tempo = 1.2; setInterval(() => { if (H.hraje) for (const q of H.g) if (q.ok === null && H.beh.pozice() >= q.t - 0.11 / H.doba) q.tony.forEach(m => bus.vysli('ton', { m, t: cas(), zdroj: 'dotyk', uder: cas() })); }, 10); });
    await p.click('[data-r=tempo]'); await p.waitForSelector('.karta.konec', { timeout: 40000 }); const t = await p.textContent('.karta.konec'); over('hra napřed se pozná', /dřív než tikání/.test(t), t.slice(0, 200)); over('spěch bez chyb v konzoli', !p.chyby.length, p.chyby[0]);
  } catch (e) { over('spěch', false, e.message.split('\n')[0]); } await b.close();
}
async function doprovod() {
  const { b, p } = await prohlizec(s.url); try {
    await hrac(p, { rezim: 'dospely' }); await otevri(p, { pisen: 'holka', nastroj: 'uke', uprava: 'doprovod', rytmus: 'ostrov' }); over('rytmus z lekce', await p.evaluate(() => H.rytmus === 'ostrov' && H.g.some(q => q.nahoru)));
    await p.click('[data-v="rytmus:dolu"]'); over('rytmus jde vypnout', await p.evaluate(() => H.g.every(q => !q.nahoru))); await p.click('[data-v="rytmus:houpave"]'); await hraj(p);
    await p.evaluate(() => { H.tempo = 1.2; }); await p.click('[data-r=tempo]'); await p.waitForSelector('.karta.konec', { timeout: 45000 }); over('houpavý doprovod v tempu', await p.evaluate(() => H.trefy / H.g.length > 0.9), await p.textContent('.karta.konec'));
    await p.evaluate(() => clearInterval(window.robotI)); await p.click('[data-a=ceka]').catch(() => p.click('[data-a=znovu]')); await p.waitForFunction(() => H.hraje); await p.evaluate(async () => { H.rezim = 'ceka'; const { bus } = await import('/js/util.js'); bus.vysli('hmat', { a: H.g[H.i].akord, nezni: 3 }); }); over('rada k hmatu při písničce', /Struna A mlčí/.test(await p.textContent('.hlaska'))); over('doprovod bez chyb v konzoli', !p.chyby.length, p.chyby[0]);
  } catch (e) { over('doprovod', false, e.message.split('\n')[0] + ' ' + (p.chyby[0] || '')); } await b.close();
}
/** Počká, až karta dopadne na místo. */
const usad = p => p.evaluate(() => Promise.all(document.querySelector('.vrstva').getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
async function vejde(rezim, sirka, vyska) {
  const { b, p } = await prohlizec(s.url, { sirka, vyska }); try {
    await hrac(p, { rezim }); for (const o of [{ pisen: 'holka', nastroj: 'uke', uprava: 'doprovod', rytmus: 'ostrov' }, { pisen: 'rolnicky', nastroj: 'klavir' }]) {
      await otevri(p, o); await usad(p); const mer = () => p.evaluate(() => { const K = document.querySelector('.karta.start'), k = K.getBoundingClientRect(); return { pres: K.scrollHeight - K.clientHeight, mimo: k.top < -1 || k.bottom > innerHeight + 1 || k.left < -1 || k.right > innerWidth + 1, uzke: [...K.querySelectorAll('.velka b, .prepinV button, .usekB')].filter(x => { const r = x.getBoundingClientRect(), q = x.closest('.velka, .prepinV button, .usekB').getBoundingClientRect(); return r.width && (r.left < q.left - 1 || r.right > q.right + 1 || x.scrollWidth > x.clientWidth + 1 && x.tagName === 'BUTTON'); }).map(x => x.textContent) }; });
      const v = await mer(); over(`${rezim} ${sirka}×${vyska} ${o.pisen}: start se vejde`, v.pres <= 1 && !v.mimo && !v.uzke.length, JSON.stringify(v)); if (rezim === 'dite') { await p.click('[data-v=vic]'); await usad(p); const w = await mer(); over(`${rezim} ${sirka}×${vyska} ${o.pisen}: další volby bez přetékání do stran`, !w.mimo && !w.uzke.length, JSON.stringify(w)); }
    }
  } catch (e) { over(`${rezim} ${sirka}`, false, e.message.split('\n')[0]); } await b.close();
}
async function prehled() {
  const { b, p } = await prohlizec(s.url); try {
    await hrac(p, { rezim: 'dospely' }); await p.evaluate(async () => { const st = await import('/js/stav.js'), { VSECHNY_LEKCE } = await import('/js/obsah.js'), P = st.profil(); st.stav().pruvodce = false; for (const id in VSECHNY_LEKCE) if (/^u[1-3]/.test(id)) P.hvezdy[id] = 3; P.slabiny = { uke: { 'a:C>Am': { e: 0.7, n: 5 }, 't:64': { e: 0.02, n: 20 } } }; st.uloz(); (await import('/js/obrazovky.js')).zpevnik('uke'); });
    const vse = await p.locator('.pisnicka').count(); over('zpěvník značí, co jde zahrát', await p.locator('.upravy .fajf').count() > 3 && await p.locator('.chybi').count() > 0); await p.click('[data-a="f:1"]'); const jen = await p.locator('.pisnicka').count(), vidno = () => p.locator('.pisnicka:visible').count(); over('filtr nechá jen to, co jde zahrát', jen > 0 && jen < vse && await p.evaluate(() => [...document.querySelectorAll('.pisnicka')].every(x => x.querySelector('.fajf'))), `${jen}/${vse}`);
    await p.click('[data-a="f:0"]'); await p.fill('.hledej input', 'buchty'); over('hledání najde písničku', await vidno() === 1 && await p.isVisible('[data-pisen=buchty]')); await p.fill('.hledej input', 'xxxx'); over('prázdné hledání se vysvětlí', await vidno() === 0 && await p.isVisible('.nicNeni')); await p.fill('.hledej input', ''); await p.selectOption('.hledani select', '1'); over('obtížnost vybírá', await vidno() > 0 && await p.locator('.pisnicka:visible:not(.u1)').count() === 0); await p.selectOption('.hledani select', '');
    await p.click('[data-pisen=buchty] .srdceB'); await p.click('.obl'); over('oblíbené ukážou jen srdíčka', await vidno() === 1); await p.click('[data-a="n:klavir"]'); over('výběr zůstane i u jiného nástroje', await vidno() === 1 && await p.isVisible('[data-pisen=buchty]')); await p.evaluate(async () => { const st = await import('/js/stav.js'); st.profil().nastroj = 'uke'; st.uloz(); });
    await p.evaluate(async () => (await import('/js/obrazovky.js')).nastaveni()); await p.evaluate(() => document.querySelector('[data-n=odezva-potlesk]').click()); over('volba při hraní se uloží', await p.evaluate(async () => (await import('/js/odezva.js')).odezva((await import('/js/stav.js')).profil()).potlesk === false));
    await p.evaluate(async () => { const st = await import('/js/stav.js'); st.profil().clenove = ['krab', 'racek', 'zelva', 'pes', 'kocka', 'mys']; (await import('/js/obrazovky.js')).kapela(); const e = document.querySelector('#app > .obr'); e.scrollTop = 80; }); over('kapela se nedá odsunout', await p.evaluate(() => document.querySelector('#app > .obr').scrollTop === 0 && !!document.querySelector('.publikumP')));
    await p.evaluate(async () => (await import('/js/obrazovky.js')).pokrok()); over('Pokrok říká, co jde a co procvičit', /Tón E/.test(await p.textContent('.coJde')) && /Výměna C – A/.test(await p.textContent('.coJde')), await p.textContent('.coJde')); await p.click('.coJde [data-a^=cvic]'); const m = p.locator('[data-a=ne]'); if (await m.count()) await m.click(); await p.waitForSelector('.akordkarta', { timeout: 8000 }); over('z Pokroku se spustí cvičení', true);
    await p.evaluate(async () => { const { bus } = await import('/js/util.js'); bus.vysli('hmat', { a: 'C', nezni: 3 }); }); await p.waitForTimeout(150); over('cvičení řekne, která struna nezní', /Struna A nezní/.test(await p.textContent('.rada p')), await p.textContent('.rada p')); await p.click('.zpet'); await p.waitForSelector('.pokrokM'); over('zpět vede na Pokrok', true); await p.evaluate(async () => { const { VSECHNY_LEKCE } = await import('/js/obsah.js'); (await import('/js/obrazovky.js')).spustLekci({ ...VSECHNY_LEKCE['g3-2'] }); }); await p.click('.skartami [data-a=dal]'); await p.waitForSelector('.akordkarta'); await p.waitForTimeout(300);
    for (const [e, re] of [[{ a: 'Am', nezni: 4 }, /^Struna H nezní/], [{ a: 'Am', nezni: 5 }, /^Tenká struna E má znít prázdná/], [{ a: 'Am', jiny: true }, /^Zní jiný akord/]]) { await p.evaluate(async e => { const { bus } = await import('/js/util.js'); bus.vysli('hmat', e); }, e); const t = await p.textContent('.rada p'); over(`kytara: rada k hmatu ${re}`, re.test(t), t); } over('přehled bez chyb v konzoli', !p.chyby.length, p.chyby[0]);
  } catch (e) { over('přehled', false, e.message.split('\n')[0] + ' ' + (p.chyby[0] || '')); } await b.close();
}
await Promise.all([melodie(), strop(), spech(), doprovod(), prehled()]);
await Promise.all([['dite', 640, 360], ['dospely', 640, 360], ['dite', 915, 412], ['dospely', 812, 375]].map(a => vejde(...a)));
s.konec(); console.log(spatne ? `${spatne} chyb` : 'vše v pořádku'); process.exit(spatne ? 1 : 0);
