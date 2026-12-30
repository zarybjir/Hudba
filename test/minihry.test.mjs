// Minihry bez obrazovky: úlohy jdou zahrát, jsou různě těžké a v plánu má každá své místo. node --test test/minihry.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web'), J = W + '/js/';
const M = await import(J + 'minihry.js'), { OSNOVA } = await import(J + 'obsah.js'), { NASTROJE, mistoTonu, jeStrunny, akordyNastroje } = await import(J + 'nauka.js'), { otisk } = await import(J + 'hlas.js'), { DILY } = await import(J + 'loutky-data.js'), tr = await import(J + 'trenink.js');
const nahoda = s => () => (s = (s * 16807 + 7) % 2147483647) / 2147483647, kazda = f => { for (const h of M.HRY) for (const n of NASTROJE) for (const u of [0, 1, 2]) for (const deti of [true, false]) f(h, n, u, deti); };

test('deset různých her, každá má obrázek, krajinu a namluvený pokyn', () => {
  const s = new Set(JSON.parse(fs.readFileSync(W + '/hlas/seznam.json'))); assert.equal(M.HRY.length, 10); assert.equal(new Set(M.HRY.map(h => h.nazev)).size, 10); assert.equal(new Set(M.HRY.map(h => h.herec)).size, 10); for (let t = 1; t <= 5; t++) assert.ok(M.HRY.some(h => h.tezke === t), `obtížnost ${t}`);
  for (const h of M.HRY) { assert.ok(DILY[h.herec], h.herec); assert.ok(fs.existsSync(`${W}/grafika/sceny/${h.scena}.webp`), h.scena); assert.ok(s.has(otisk(h.pokyn)), `chybí hlas: ${h.pokyn}`); assert.doesNotMatch(h.pokyn, /(?<!\p{L})(zahraj|zkus|chytej|skoč|tvůj|tvoje|vaše)(?!\p{L})/iu); }
});
test('úlohy mají dost kroků, jdou po sobě a dají se na nástroji zahrát', () => kazda((h, n, u, deti) => {
  for (let k = 1; k < 25; k++) {
    const q = M.uloha(h.id, n, u, { deti, r: nahoda(k * 97 + u) }), co = `${h.id} ${n} ${u}`; assert.ok(q.kroky.length >= 5 && q.kroky.length <= 48, `${co}: ${q.kroky.length}`);
    if (h.vstup === 'ton') { assert.ok(q.kroky.every(x => q.tony.includes(x.m)), co); q.kroky.forEach((x, i) => i && assert.notEqual(x.m, q.kroky[i - 1].m, co)); if (jeStrunny(n)) assert.ok(q.tony.every(m => mistoTonu(n, m)), co); assert.ok(new Set(q.kroky.map(x => x.m)).size > 1, co); }
    if (h.vstup === 'akord') { assert.ok(q.kroky.every((x, i) => q.akordy.includes(x.a) && x.a !== q.kroky[i - 1]?.a), co); assert.ok(q.akordy.every(a => akordyNastroje(n)[a]), co); }
    if (q.kroky[0].t !== undefined) { q.kroky.forEach((x, i) => i && assert.ok(x.t > q.kroky[i - 1].t, co)); const s = 60 / q.bpm; assert.ok(q.kroky.at(-1).t * s < 60, `${co}: ${q.kroky.at(-1).t * s} s`); if (h.id !== 'zajic') assert.ok(Math.min(...q.kroky.slice(1).map((x, i) => (x.t - q.kroky[i].t) * s)) > 0.3, co); }
  }
}));
test('těžší úroveň je opravdu těžší', () => { for (const h of M.HRY) for (const n of NASTROJE) { const q = u => M.uloha(h.id, n, u, { r: nahoda(5) }); assert.ok(q(2).kroky.length > q(0).kroky.length, h.id); if (q(0).okno) assert.ok(q(2).okno < q(0).okno, h.id); if (q(0).tony) assert.ok(q(2).tony.length > q(0).tony.length, h.id); } });
test('hvězdy: bez chyby tři, polovina jedna, bušení naslepo se nevyplatí', () => { assert.equal(M.hvezdyHry(20, 20), 3); assert.equal(M.hvezdyHry(19, 20, 2), 3); assert.equal(M.hvezdyHry(14, 20), 2); assert.equal(M.hvezdyHry(8, 20), 1); assert.ok(M.hvezdyHry(20, 20, 60) < 3); });
test('v plánu každého nástroje jsou všechny hry, akordy až když je hráč zná', () => {
  for (const n of NASTROJE) { const x = OSNOVA[n].flatMap(k => M.PLAN[k.id].map(z => ({ ...z, k }))); assert.equal(new Set(x.map(z => z.hra)).size, 10, n); for (const z of x) assert.ok(z.k.lekce.some(l => l.id === `${z.k.id}-${z.po}`) || z.k.id === 'k6', z.k.id); const v = x.findIndex(z => z.hra === 'vlak'), a = OSNOVA[n].findIndex(k => k.lekce.some(l => l.typ === 'akord')); assert.ok(OSNOVA[n].indexOf(x[v].k) >= a, `${n}: vláček před akordy`); x.forEach((z, i) => { const d = x.findIndex(y => y.hra === z.hra); if (d < i) assert.ok(z.u > x[d].u, `${n}: ${z.hra} podruhé stejně těžká`); }); }
});
test('trénink končí minihrou z otevřených zastávek a střídá je', () => {
  const p = { hvezdy: {}, dny: {}, pisne: {}, techniky: {}, vetve: {}, slabiny: {} }; assert.ok(!tr.naplanuj(p, 'uke', '2026-01-01', { r: nahoda(1) }).kroky.some(k => k.cast === 'hra'), 'na začátku ještě ne');
  for (let i = 1; i <= 7; i++) p.hvezdy['u1-' + i] = 3; const hrane = []; for (let d = 1; d <= 4; d++) { const t = tr.naplanuj(p, 'uke', `2026-01-0${d}`, { r: nahoda(d) }), k = t.kroky.at(-1); assert.equal(k.cast, 'hra'); assert.equal(t.kroky.filter(x => x.cast === 'hra').length, 1); assert.ok(tr.minut(t.kroky) > 0); hrane.push(k.hra); M.zapisHruP(p, 'uke', k.hra, k.u, 3, `2026-01-0${d}`); } assert.equal(new Set(hrane.slice(0, 2)).size, 2, hrane.join()); assert.equal(hrane[0], hrane[2]);
  assert.deepEqual(M.hvezdyHryP(p, 'uke', hrane[0]).slice(0, 1), [3]); assert.equal(M.doporucena(p, 'uke', hrane[0]), 1);
});
