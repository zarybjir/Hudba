// Odezva při hraní: volby hráče, načasování a tanečníci. node --test test/odezva.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
let ulozeno = null; globalThis.localStorage = { getItem: () => ulozeno, setItem: (_, s) => { ulozeno = s; } };
const J = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web/js/'), { odezva, ODEZVA, nacasovani } = await import(J + 'odezva.js'), { Hrani } = await import(J + 'hrani.js'), { mik } = await import(J + 'mikrofon.js'), st = await import(J + 'stav.js');

test('starší hráči mají výchozí volby a každou jde samostatně obrátit', () => {
  const z = odezva({}); assert.deepEqual(z, { papirky: true, tanec: true, potlesk: true, rytmus: false }); assert.equal(odezva({ rezim: 'dospely' }).rytmus, true); assert.ok(ODEZVA.length <= 4, 'víc přepínačů by se v nastavení ztratilo');
  for (const [k] of ODEZVA) assert.deepEqual(odezva({ odezva: { [k]: !z[k] } }), { ...z, [k]: !z[k] }); assert.deepEqual(odezva({ odezva: { daleko: true, hladina: true } }), z, 'zrušené volby nevadí');
});
test('volby se ukládají každému hráči zvlášť', () => {
  st.nacti(); st.novyProfil('Eva', 'dite', 'uke', 'liska'); st.profil().odezva = { papirky: false }; st.uloz(); st.novyProfil('Petr', 'dite', 'kytara', 'jezek'); st.uloz();
  const { profily } = st.nacti(), k = j => odezva(profily.find(p => p.jmeno === j)); assert.equal(k('Eva').papirky, false); assert.deepEqual(k('Petr'), odezva({}));
});
const zasah = (volby, rezim = 'tempo', odch = 0, deti = false) => { const x = Object.assign(Object.create(Hrani.prototype), { efekty: odezva({ odezva: volby }), rezim, deti, papirky: [], zablesky: [], misto: () => ({ x: 10, y: 20 }), hlaska(t) { this.text = t; } }); x.odezvaZasahu({ tony: [60], odch }); return x; };
test('papírky a záblesk za přesný tón, vypnuté nedělají nic', () => { assert.equal(zasah({}).papirky.length, 14); assert.equal(zasah({}).zablesky.length, 1); assert.equal(zasah({}, 'ceka').zablesky.length, 0); assert.equal(zasah({}, 'tempo', 0.2).zablesky.length, 0); const v = zasah({ papirky: false }); assert.equal(v.papirky.length + v.zablesky.length, 0); });
test('dřív, nebo později jen v tempu a dětem s větší tolerancí', () => {
  const v = { rytmus: true }; assert.equal(zasah(v, 'tempo', -0.12).text, 'Trochu dřív'); assert.equal(zasah(v, 'tempo', 0.12).text, 'Trochu později'); assert.equal(zasah(v, 'ceka', -0.2).text, undefined); assert.equal(zasah({}, 'tempo', 0.12).text, undefined); assert.equal(zasah(v, 'tempo', -0.09, true).text, undefined); assert.equal(nacasovani(-0.09, true), 0); assert.equal(nacasovani(-0.09, false), -1);
});
test('s mikrofonem se načasování hodnotí, až když je změřené zpoždění', () => {
  mik.zapnuty = true; const S = st.stav(); S.posunN = 2; assert.equal(zasah({ rytmus: true }, 'tempo', 0.2).text, undefined); S.posunN = 9; assert.equal(zasah({ rytmus: true }, 'tempo', 0.2).text, 'Trochu později'); mik.zapnuty = false;
});
test('straka diriguje od tří tónů v řadě, hudebníci tančí od osmi a po chybě přestanou', () => {
  let straka, tanec; const x = Object.assign(Object.create(Hrani.prototype), { el: { querySelector: () => ({ classList: { toggle: (_, b) => { straka = b; } } }) }, tanec: { classList: { toggle: (_, b) => { tanec = b; } } } });
  for (const [n, a, b] of [[2, false, false], [3, true, false], [8, true, true], [0, false, false]]) { x.reakceSerie(n); assert.deepEqual([straka, tanec], [a, b], String(n)); }
});
