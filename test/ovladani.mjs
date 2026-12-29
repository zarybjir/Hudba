// Chování mimo samotné hraní: dvojklep, pauza v ukázce, odchod z písně, malý displej. node test/ovladani.mjs
import { server, prohlizec, hrac } from './pomoc.mjs';
const s = await server(); let chyb = 0; const ok = (co, v, d = '') => { if (!v) chyb++; console.log(v ? 'ok   ' : 'CHYBA', co, d); };
const pocitejZvuky = p => p.evaluate(() => { window.__z = 0; for (const T of [AudioBufferSourceNode, OscillatorNode]) { const f = T.prototype.start; T.prototype.start = function (...a) { window.__z++; return f.apply(this, a); }; } });
const pisen = async (p, id) => { await p.evaluate(async i => { const { VSECHNY_LEKCE } = await import('/js/obsah.js'); (await import('/js/obrazovky.js')).spustLekci({ ...VSECHNY_LEKCE[i] }); }, id); for (let i = 0; i < 20 && !await p.$('[data-r=poslech]'); i++) { await p.click('.skartami [data-a=dal]', { timeout: 400 }).catch(() => {}); await p.waitForTimeout(200); } };

const dvojklep = async () => {
  const { b, p } = await prohlizec(s.url); await hrac(p); await p.evaluate(async () => (await import('/js/obrazovky.js')).mapa('uke', 0)); await p.waitForTimeout(500);
  await p.evaluate(() => { const z = document.querySelector('.zastavka.ted'); z.click(); z.click(); }); await p.waitForTimeout(1200);
  ok('dvojklep spustí lekci jednou', await p.evaluate(() => document.querySelectorAll('.akt, .hrani').length) === 1 && !p.chyby.length, (p.chyby[0] || '').slice(0, 300)); await b.close();
};
const spolu = async () => {
  const { b, p } = await prohlizec(s.url); await hrac(p); await pocitejZvuky(p);
  for (const [n, u] of [['uke', 'melodie'], ['uke', 'doprovod'], ['klavir', 'obe']]) {
    await p.evaluate(async n => { (await import('/js/stav.js')).profil().nastroj = n; (await import('/js/obrazovky.js')).zpevnik(n); }, n);
    await p.evaluate(u => document.querySelector(`.upravy [data-a^="h:"][data-a$=":${u}"]`).click(), u); await p.waitForSelector('[data-r=spolu]');
    await p.$eval('.tempo input', e => { e.value = 120; e.dispatchEvent(new Event('input')); }); const z = await p.evaluate(() => window.__z); await p.click('[data-r=spolu]'); await p.waitForTimeout(3500);
    const v = await p.evaluate(async () => { const { zvuk, cas } = await import('/js/zvuk.js'); return { z: window.__z, hluchy: zvuk.hrajeDo - cas() }; });
    ok(`hrát spolu ${n} ${u}: písnička zní a mikrofon ji nehodnotí`, v.z - z > 5 && v.hluchy > 2, JSON.stringify([v.z - z, v.hluchy]));
    await p.waitForSelector('.vrstva.je [data-a=spolu]', { timeout: 60000 }); ok(`hrát spolu ${n} ${u}: na konci nabídne další režimy bez hvězd`, !!await p.$('.konec [data-a=tempo]') && !await p.$('.konec .hvezdy'));
    await p.click('.konec [data-a=ceka]'); await p.waitForTimeout(300); ok(`hrát spolu ${n} ${u}: potom jde hrát pomalu`, !await p.$('.vrstva.je')); await p.click('.zpet'); await p.click('.zpet'); await p.waitForSelector('.zpevnikO');
  }
  ok('hrát spolu: bez zápisu hvězd a chyb', await p.evaluate(async () => !Object.keys((await import('/js/stav.js')).profil().pisne).length) && !p.chyby.length, (p.chyby[0] || '').slice(0, 300)); await b.close();
};
const pauza = async () => {
  const { b, p } = await prohlizec(s.url); await hrac(p, { nastroj: 'klavir' }); await pocitejZvuky(p); await pisen(p, 'k1-7'); await p.click('[data-r=poslech]'); await p.waitForTimeout(3500);
  const z0 = await p.evaluate(() => window.__z); await p.click('.pauza'); await p.waitForTimeout(600); const z1 = await p.evaluate(() => window.__z); await p.waitForTimeout(3000); const z2 = await p.evaluate(() => window.__z);
  ok('ukázka hraje', z0 > 3, `${z0} zvuků`); ok('po pauze je ticho', z2 === z1, `${z2 - z1} zvuků navíc`);
  ok('po pauze v ukázce se píseň nabízí od začátku', (await p.textContent('[data-r=ceka] b')) === 'Pomalu');
  await p.click('[data-r=ceka]'); await p.waitForTimeout(700); await p.click('.zpet'); await p.click('.zpet'); await p.waitForTimeout(700); const z3 = await p.evaluate(() => window.__z); await p.waitForTimeout(2500);
  ok('po odchodu z písně je ticho', await p.evaluate(() => window.__z) === z3); ok('odchod vede na mapu', !!await p.$('.mapa') && !p.chyby.length, (p.chyby[0] || '').slice(0, 300)); await b.close();
};
const displej = async (w, h) => {
  const { b, p } = await prohlizec(s.url, { sirka: w, vyska: h }); await hrac(p); const ven = [];
  // Měří se až po doběhnutí příchodových animací, na pomalém stroji trvají déle než pevná pauza.
  const klid = () => p.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity), null, { timeout: 5000 }).catch(() => {});
  const mer = async kde => { await p.waitForTimeout(500); await klid(); const v = await p.evaluate(() => [...document.querySelectorAll('#app button, #app h1')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.seznam, .posuv, .nastaveni, .pokrok')) return false; let q = e.parentElement; while (q && q.id !== 'app') { if (/auto|scroll/.test(getComputedStyle(q).overflowY)) return false; q = q.parentElement; } return r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2; }).map(e => e.className + ':' + e.textContent.trim().slice(0, 14))); if (v.length) ven.push(kde + ' ' + v.join(', ')); };
  await p.evaluate(async () => (await import('/js/obrazovky.js')).domov()); await mer('domov'); await p.click('[data-a=dilna]'); await mer('dílna'); await p.click('[data-a=ladicka]'); await mer('ladička');
  await p.evaluate(async () => { document.querySelector('#app').replaceChildren(); (await import('/js/aktivity.js')).AKTIVITY.ladeni(document.querySelector('#app'), { typ: 'ladeni', nazev: 'Naladit struny' }); }); await p.waitForSelector('.zapM:not([hidden])'); await mer('ladění bez mikrofonu');
  await p.evaluate(async () => { const st = await import('/js/stav.js'), { OSNOVA } = await import('/js/obsah.js'), r = await import('/js/rutina.js'); window.__r = r; for (const k of OSNOVA.uke.slice(0, 3)) k.lekce.slice(0, 5).forEach(l => { st.profil().hvezdy[l.id] = 2; }); Object.assign(st.profil().vetve, { u1: '2026-01-01', u2: '2026-01-01' }); r.trenink(false); }); await mer('trénink');
  ok(`displej ${w}×${h}: listy jdou trefit a nepřekrývají se`, await p.evaluate(() => { const L = [...document.querySelectorAll('.listT')].map(e => e.getBoundingClientRect()); return L.length === 6 && L.every((a, i) => a.width >= 40 && a.height >= 40 && L.every((c, j) => i === j || a.right <= c.left || c.right <= a.left || a.bottom <= c.top || c.bottom <= a.top)); }));
  await p.click('[data-a=hrat]'); await p.waitForSelector('.predel'); await p.click('[data-r=cekat]'); await mer('přechod'); await p.click('.zpet'); await p.waitForSelector('.treninkO');
  await p.evaluate(async () => { const { OSNOVA } = await import('/js/obsah.js'); window.__r.oslava(OSNOVA.uke[1], 'uke'); }); await mer('oslava větve');
  await p.evaluate(async () => (await import('/js/obrazovky.js')).mapa('uke', 0)); await mer('mapa'); await pisen(p, 'u1-7'); await mer('píseň'); await p.click('[data-r=ceka]'); await mer('hraní'); await p.click('.zpet'); await p.click('.zpet'); await p.waitForTimeout(400); await p.evaluate(async () => (await import('/js/obrazovky.js')).kapela()); await mer('kapela');
  ok(`displej ${w}×${h}: nic nepřetéká`, !ven.length, ven.join(' | ')); ok(`displej ${w}×${h}: bez chyb`, !p.chyby.length, (p.chyby[0] || '').slice(0, 300)); await b.close();
};
const prst = async () => {
  const { b, p } = await prohlizec(s.url); await hrac(p, { nastroj: 'klavir' }); await p.evaluate(async () => { document.querySelector('#app').replaceChildren(); (await import('/js/aktivity.js')).AKTIVITY.prsty(document.querySelector('#app'), { nazev: 'Prsty' }, 'klavir'); }); await p.waitForSelector('.cilP b:not(:empty)');
  // Střed prstu, ne kolečko nad ním.
  const v = await p.evaluate(() => { const c = document.querySelector('.cilP b').textContent, L = /lev/.test(document.querySelector('.cilP small').textContent) ? 'L' : 'P', e = document.querySelector(`[data-r="${L}"] [data-prst="${c}"] .dotek`), q = e.getPointAtLength(e.getTotalLength() * 0.6).matrixTransform(e.getScreenCTM()); return document.elementFromPoint(q.x, q.y)?.closest('[data-prst]')?.dataset.prst === c; });
  ok('klepnout jde na celý prst', v && !p.chyby.length, (p.chyby[0] || '').slice(0, 300)); await b.close();
};
/** Systémový dotaz schová aplikaci. Povolení se nesmí ztratit, ať se vrátí obrazovka dřív, nebo později než mikrofon. */
const dotaz = async () => {
  const { b, p } = await prohlizec(s.url, { mikrofon: true }); await hrac(p);
  const v = await p.evaluate(async () => {
    const m = await import('/js/mikrofon.js'), puv = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); let skryto = false; Object.defineProperty(document, 'hidden', { get: () => skryto });
    const zmen = x => { skryto = x; document.dispatchEvent(new Event('visibilitychange')); }, cekej = ms => new Promise(r => setTimeout(r, ms)); await (await import('/js/zvuk.js')).spustZvuk();
    navigator.mediaDevices.getUserMedia = async o => { zmen(true); const x = await puv(o); await cekej(150); return x; };
    const povoleno = await m.zapniMikrofon(); navigator.mediaDevices.getUserMedia = puv; const ve = m.mik.zapnuty; zmen(false); await cekej(900); return { povoleno, ve, po: m.mik.zapnuty };
  });
  ok('povolení mikrofonu přežije systémový dotaz', v.povoleno && !v.ve && v.po, JSON.stringify(v)); await b.close();
};
await Promise.all([dvojklep(), spolu(), pauza(), prst(), dotaz(), displej(640, 360), displej(915, 412), displej(1280, 800)]); s.konec(); console.log(chyb ? `Chyb: ${chyb}` : 'Ovládání v pořádku'); process.exit(chyb ? 1 : 0);
