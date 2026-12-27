// Ovládá hru ve WebView přes DevTools protokol (bez dalších knihoven). S parametrem „po“ ověří stav po aktualizaci.
const po = process.argv[2] === 'po';
const [cil] = (await (await fetch('http://localhost:9222/json')).json()).filter(x => x.url.includes('appassets'));
if (!cil) throw new Error('WebView nemá otevřenou hru');
const ws = new WebSocket(cil.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const ceka = new Map(), chyby = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { ceka.get(d.id)?.(d); ceka.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') chyby.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const posli = (method, params = {}) => new Promise(r => { ceka.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async e => { const r = await posli('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'chyba v JS'); return r.result.result.value; };
const spi = ms => new Promise(r => setTimeout(r, ms)), over = (co, ok, d = '') => { console.log(`${ok ? 'ok   ' : 'CHYBA'} ${co} ${d}`); if (!ok) process.exitCode = 1; };
await posli('Runtime.enable'); console.log(await js('return navigator.userAgent'));
if (po) {
  const v = await js(`const st = await import('/js/stav.js'); return { verze: Android.verze(), hvezdy: st.stav().profily[0]?.hvezdy, jmeno: st.stav().profily[0]?.jmeno }`);
  over('nová verze', v.verze === '1.101', v.verze); over('postup zůstal', v.jmeno === 'Anna' && v.hvezdy['u1-1'] === 3, JSON.stringify(v));
} else {
  over('úvod', await js(`return !!document.querySelector('.uvodni')`));
  await js(`document.querySelector('[data-a=zacit]').click()`); await spi(1500);
  over('nový hráč', await js(`document.querySelector('input').value = 'Anna'; document.querySelector('form').requestSubmit(); return !!document.querySelector('.dotaz')`));
  await js(`document.querySelector('[data-a=ano]').click()`); await spi(3000);
  const z = await js(`const { mik } = await import('/js/mikrofon.js'), { kontext } = await import('/js/zvuk.js'); return { mik: mik.stav, zvuk: kontext().state, domov: !!document.querySelector('.domov'), px: innerWidth + 'x' + innerHeight, barvy: CSS.supports('color', 'color-mix(in srgb, red, blue)'), has: CSS.supports('selector(:has(a))') }`);
  over('mikrofon', z.mik === 'zapnuty', JSON.stringify(z)); over('zvuk běží', z.zvuk === 'running'); over('domov', z.domov); over('na šířku', +z.px.split('x')[0] > +z.px.split('x')[1], z.px);
  const o = await js(`const c = (await import('/js/zvuk.js')).kontext(), b = await c.decodeAudioData(await (await fetch('klavir/C4.ogg')).arrayBuffer()); return b.duration`); over('zvukové soubory', o > 1, o);
  await js(`const st = await import('/js/stav.js'); st.zapisLekci('u1-1', 3)`);
  await js(`const { VSECHNY_LEKCE } = await import('/js/obsah.js'); (await import('/js/obrazovky.js')).spustLekci({ ...VSECHNY_LEKCE['u1-7'] })`); await spi(1500);
  for (let i = 0; i < 6; i++) { await js(`document.querySelector('.skartami [data-a=dal]')?.click()`); await spi(400); }
  await js(`document.querySelector('[data-r=ceka]').click()`); await spi(1500); over('hraní', await js(`return !!document.querySelector('.hrani .svit')`));
  const f = await js(`let n = 0; const t = performance.now(); await new Promise(r => { const k = () => { n++; performance.now() - t < 2000 ? requestAnimationFrame(k) : r(); }; k(); }); return n / 2`); console.log('snímků za sekundu', f);
}
over('bez chyb v konzoli', !chyby.length, chyby[0] || ''); ws.close();
