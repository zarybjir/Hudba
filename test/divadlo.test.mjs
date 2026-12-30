// Výprava a hledání ve zpěvníku bez obrazovky. node --test test/divadlo.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
let ulozeno = null; globalThis.localStorage = { getItem: () => ulozeno, setItem: (_, s) => { ulozeno = s; } };
const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web'), { bezHacku, vybavaPodia, vystrizek } = await import(W + '/js/divadlo.js'), { NASTROJE } = await import(W + '/js/nauka.js'), st = await import(W + '/js/stav.js');

test('hledání nevadí háčky, čárky ani velká písmena', () => { assert.equal(bezHacku('  BĚŽÍ liška k Táboru '), 'bezi liska k taboru'); assert.equal(bezHacku('Kůň'), bezHacku('kun')); });
test('každý nástroj má vlastní papírový obrázek', () => {
  const o = NASTROJE.map(vystrizek); assert.equal(new Set(o).size, 3); for (const x of o) { const f = [...x.matchAll(/href="([^"]+)"/g)].map(q => q[1]); assert.ok(f.length); f.forEach(q => assert.ok(fs.existsSync(path.join(W, q)), q)); }
});
test('výzdoba pódia přibývá s kapelou', () => { assert.equal(vybavaPodia(0), ''); assert.match(vybavaPodia(3), /publikum/); assert.doesNotMatch(vybavaPodia(3), /vlajky/); assert.match(vybavaPodia(6), /vlajky/); for (const f of ['publikum', 'vlajky']) assert.ok(fs.existsSync(`${W}/grafika/hry/${f}.webp`)); });
test('oblíbené písničky má každý hráč svoje a přežijí nové načtení', () => {
  st.nacti(); st.novyProfil('Eva', 'dite', 'uke', 'liska'); st.profil().oblibene = ['skakal']; st.uloz(); st.novyProfil('Jan', 'dite', 'klavir', 'jezek'); st.uloz();
  const { profily } = st.nacti(); assert.deepEqual(profily.find(p => p.jmeno === 'Eva').oblibene, ['skakal']); assert.ok(!profily.find(p => p.jmeno === 'Jan').oblibene?.length);
});
