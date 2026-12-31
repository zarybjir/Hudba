// Ovládá hru ve WebView přes DevTools protokol (bez dalších knihoven). S parametrem „po“ ověří stav po aktualizaci.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 5e7 });
const po = process.argv[2] === 'po';
const [cil] = (await (await fetch('http://localhost:9222/json')).json()).filter(x => x.url.includes('appassets'));
if (!cil) throw new Error('WebView nemá otevřenou hru');
const ws = new WebSocket(cil.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const ceka = new Map(), chyby = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { ceka.get(d.id)?.(d); ceka.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') chyby.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const posli = (method, params = {}) => new Promise(r => { ceka.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async e => { const r = await posli('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'chyba v JS'); return r.result.result.value; };
const spi = ms => new Promise(r => setTimeout(r, ms)), over = (co, ok, d = '') => { console.log(`${ok ? 'ok   ' : 'CHYBA'} ${co} ${d}`); if (!ok) process.exitCode = 1; };
setTimeout(() => { console.log('CHYBA zkouška hry trvá příliš dlouho'); process.exit(1); }, 8 * 60000).unref(); // na pozadí by hra čekala na snímek donekonečna
await posli('Runtime.enable'); console.log(await js('return navigator.userAgent'));
if (po) {
  const v = await js(`const st = await import('/js/stav.js'); return { verze: Android.verze(), hvezdy: st.stav().profily[0]?.hvezdy, jmeno: st.stav().profily[0]?.jmeno }`);
  over('nová verze', v.verze === '1.101', v.verze); over('postup zůstal', v.jmeno === 'Anna' && v.hvezdy['u1-1'] === 3, JSON.stringify(v));
} else {
  over('úvod', await js(`return !!document.querySelector('.uvodni')`));
  await js(`document.querySelector('[data-a=zacit]').click()`); await spi(1500);
  over('nový hráč', await js(`document.querySelector('input').value = 'Anna'; document.querySelector('form').requestSubmit(); return !!document.querySelector('.dotaz')`));
  await js(`document.querySelector('[data-a=ano]').click()`); const t0 = Date.now();
  // Emulátor bez grafické karty otevírá mikrofon i několik sekund, čas se vypíše.
  while (Date.now() - t0 < 15000 && !await js(`return !!document.querySelector('.domov')`)) await spi(250); console.log(`mikrofon a domov za ${Date.now() - t0} ms`); await spi(500);
  const z = await js(`const { mik } = await import('/js/mikrofon.js'), { kontext } = await import('/js/zvuk.js'); return { mik: mik.stav, zvuk: kontext().state, domov: !!document.querySelector('.domov'), px: innerWidth + 'x' + innerHeight, barvy: CSS.supports('color', 'color-mix(in srgb, red, blue)'), has: CSS.supports('selector(:has(a))') }`);
  over('mikrofon', z.mik === 'zapnuty', JSON.stringify(z)); over('zvuk běží', z.zvuk === 'running'); over('domov', z.domov); over('na šířku', +z.px.split('x')[0] > +z.px.split('x')[1], z.px);
  const o = await js(`const c = (await import('/js/zvuk.js')).kontext(), b = await c.decodeAudioData(await (await fetch('klavir/C4.ogg')).arrayBuffer()); return b.duration`); over('zvukové soubory', o > 1, o);
  await js(`const st = await import('/js/stav.js'); st.zapisLekci('u1-1', 3)`);
  await js(`const { VSECHNY_LEKCE } = await import('/js/obsah.js'); (await import('/js/obrazovky.js')).spustLekci({ ...VSECHNY_LEKCE['u1-7'] })`); await spi(1500);
  for (let i = 0; i < 6; i++) { await js(`document.querySelector('.skartami [data-a=dal]')?.click()`); await spi(400); }
  await js(`document.querySelector('[data-r=ceka]').click()`); await spi(1500); over('hraní', await js(`return !!document.querySelector('.hrani .svit')`));
  // Písnička z videa: zvuková stopa, rozpoznání ve vlastním vlákně.
  await js(`(await import('/js/obrazovky.js')).domov()`); const video = fs.readFileSync(new URL('vzorky/video.mp4', import.meta.url)).toString('base64');
  const r = await js(`const { dekoduj, rozpoznej } = await import('/js/nahravka.js'), x = await dekoduj(Uint8Array.from(atob('${video}'), c => c.charCodeAt(0)).buffer), t = performance.now(), v = await rozpoznej(x, () => {}).slib; const w = await new Promise(q => { const w = new Worker('/js/prepis-prace.js', { type: 'module' }); w.onmessage = e => { if (!('p' in e.data)) q('ok'); }; w.onerror = () => q('chyba'); w.postMessage(new Float32Array(22050)); }); return { m: v && v.noty.map(n => n.m).join(' '), bpm: v?.bpm, ms: Math.round(performance.now() - t), vlakno: w }`);
  over('písnička z videa', r.m === '60 62 64 65 67 67 69 69 67 65 65 64 64 62 62 60', JSON.stringify(r)); over('rozpoznání ve vlastním vlákně', r.vlakno === 'ok');
  // Noty z PDF: vykreslení knihovnou pdf.js, čtení not i písma ve vlastních vláknech.
  const sken = fs.readFileSync(new URL('vzorky/sken.pdf', import.meta.url)).toString('base64'), n = await js(`const { nactiNoty } = await import('/js/import.js'), t = performance.now(), v = await nactiNoty('sken.pdf', Uint8Array.from(atob('${sken}'), c => c.charCodeAt(0)).buffer); return { nazev: v.nazev, bpm: v.bpm, not: v.hlasy[0].noty.length, akordu: v.akordy.length, ms: Math.round(performance.now() - t) }`);
  over('noty z PDF', n.not === 35, JSON.stringify(n)); over('písmo z obrázku', n.nazev === 'Zkouška z lesa' && n.bpm === 104 && n.akordu > 6, JSON.stringify(n));
  // Nahrávání pokračuje i po odchodu z aplikace a tichá aktualizace mezitím počká.
  over('spuštění nahrávání', await js(`(await import('/js/mikrofon.js')).vypniMikrofon(); const { zacniNahravat } = await import('/js/nahravka.js'); window.R = await zacniNahravat(); return Android.stavNahravky()`).then(x => JSON.parse(x).bezi));
  adb('shell', 'input', 'keyevent', 'KEYCODE_HOME'); await spi(12000); over('oznámení o nahrávání', adb('shell', 'dumpsys', 'notification', '--noredact').includes('Nahrává se písnička')); adb('shell', 'am', 'start', '-W', '-n', 'cz.papirovakapela.app/.MainActivity'); await spi(1500);
  const z2 = await js(`const s = R.stav(), b = await R.stop(), { dekoduj, smazNahravku, maNahravku } = await import('/js/nahravka.js'), n = b.byteLength, x = await dekoduj(b), mela = maNahravku(); smazNahravku(); return { ...s, bajtu: n, delka: x.length / 22050, mela, po: maNahravku() }`);
  over('nahrávání na pozadí', z2.bezi && z2.s > 10 && Math.abs(z2.delka - z2.bajtu / 88200) < 0.1 && z2.mela && !z2.po, JSON.stringify(z2));
  // Zavřený výběr souboru hru nerozbije.
  await js(`const { vyberSoubor } = await import('/js/nahravka.js'); window.V = 'ceka'; vyberSoubor('noty').then(x => { window.V = x; })`); await spi(3000); const okno = adb('shell', 'dumpsys', 'activity', 'activities').match(/ResumedActivity.*/)?.[0] || ''; over('systémový výběr souboru', !okno.includes('papirovakapela'), okno); adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); await spi(2500); over('zrušený výběr', await js(`return window.V === null`));
  // Vystřihovánka: skutečná stránka PDF dojde až do systémového tisku a po návratu hra běží dál.
  await js(`const V = await import('/js/vystrihovanky.js'), { platno } = await V.stranka('liska'); window.T = await V.predej('Liška.pdf', await V.pdf([platno]), true)`); await spi(6000); const tisk = adb('shell', 'dumpsys', 'activity', 'activities').match(/ResumedActivity.*/)?.[0] || ''; over('systémový tisk', await js(`return window.T`) === 'ok' && tisk.includes('printspooler'), tisk); // První Zpět v tisku jen zavře jeho volby, teprve další ho zruší.
  const zkus = (...a) => { try { return adb('shell', ...a); } catch (e) { return String(e.message).slice(0, 200); } };
  const stavTisku = co => { zkus('uiautomator', 'dump', '/sdcard/o.xml'); console.log(`--- tisk ${co}\n${zkus('dumpsys window | grep -E "mCurrentFocus|mFocusedApp" | head -4')}texty: ${[...zkus('cat', '/sdcard/o.xml').matchAll(/(?:text|content-desc)="([^"]+)"/g)].map(x => x[1]).slice(0, 30).join(' | ')}\n${zkus('dumpsys print | head -60')}\n${zkus('logcat -d -v time | grep -iE "print|pdfium|ANR in|Skipped" | grep -v AppsFilter | tail -40')}`.split('\n').map(r => r.slice(0, 220)).join('\n')); };
  stavTisku('po otevření'); const popredi = () => adb('shell', 'dumpsys', 'activity', 'activities').match(/ResumedActivity.*/)?.[0] || ''; let zpet = 0; while (!popredi().includes('papirovakapela') && zpet < 5) { zpet++; adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); await spi(2500); } const doma = popredi(); over('návrat z tisku', doma.includes('papirovakapela'), `Zpět ${zpet}× ${doma}`); if (process.exitCode) { stavTisku('po pěti stiscích Zpět'); process.exit(1); }
  const f = await js(`let n = 0; const t = performance.now(); await new Promise(r => { const k = () => { n++; performance.now() - t < 2000 ? requestAnimationFrame(k) : r(); }; k(); }); return n / 2`); console.log('snímků za sekundu', f);
}
over('bez chyb v konzoli', !chyby.length, chyby[0] || ''); ws.close();
