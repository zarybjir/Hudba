// Přepis zvuku, převod návrhu na píseň a dělení na slabiky. Čtení not z XML potřebuje prohlížeč, ověřuje ho test/editor.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { PISNE } from '../app/src/main/assets/web/js/pisne.js';
import { prepis, SR } from '../app/src/main/assets/web/js/prepis.js';
import * as N from '../app/src/main/assets/web/js/navrh.js';
import { nactiNoty, zHlasu, slovoTempa } from '../app/src/main/assets/web/js/import.js';

/** Umělý nástroj s doprovodem podle písně ze zpěvníku. */
function zvuk(p, pos = 0) {
  const doba = 60 / p.bpm * SR, x = new Float32Array(Math.ceil((p.delka + 2) * doba)), hraj = (m, t, d, v, H) => { const f = 440 * 2 ** ((m + pos - 69) / 12) / SR, z = Math.round((t + 1) * doba), n = Math.round(d * doba * 0.93); for (let i = 0; i < n && z + i < x.length; i++) { const o = Math.min(1, i / 250, (n - i) / 500) * v * (0.4 + 0.6 * Math.exp(-i / SR * 2)); for (let h = 1; h <= H; h++) x[z + i] += o / h * Math.sin(2 * Math.PI * f * h * i); } };
  p.noty.forEach(n => hraj(n.m, n.t, n.d, 0.3, 8)); p.akordy.forEach(a => { for (let t = 0; t < a.d; t++) N.HRATELNE.includes(a.a) && [0, 4, 7].forEach(k => hraj(48 + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 10 }[a.a[0]] + k - (a.a[1] === 'm' && k === 4 ? 1 : 0), a.t + t, 0.9, 0.035, 4)); }); return x;
}
for (const [id, pos] of [['ovcaci', 0], ['kocka', 2], ['beranek', -3], ['narozeniny', 0]]) test(`přepis: ${id}`, async () => {
  const p = PISNE[id], v = await prepis(zvuk(p, pos)); assert.ok(v); const [a, b] = [p.noty, v.noty]; const D = a.map(() => Array(b.length + 1).fill(0)); D.push(Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) D[i][j] = Math.max(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1] + (a[i - 1].m + pos === b[j - 1].m ? 1 : 0));
  assert.ok(D[a.length][b.length] / Math.max(a.length, b.length) > 0.9, `shoda tónů ${D[a.length][b.length]} z ${a.length}, nalezeno ${b.length}`); assert.ok(Math.abs(v.bpm / p.bpm - 1) < 0.05, `tempo ${v.bpm} místo ${p.bpm}`);
});
test('přepis: ticho a šum nedají melodii', async () => { assert.equal(await prepis(new Float32Array(SR * 4)), null); let z = 1; await prepis(Float32Array.from({ length: SR * 4 }, () => { z = z * 16807 % 2147483647; return (z / 2147483647 - 0.5) * 0.2; })); });
test('přepis jde zrušit', async () => assert.equal(await prepis(zvuk(PISNE.ovcaci), () => false), null));

test('slabiky', () => {
  for (const [v, o] of [['Pec nám spadla', 'Pec nám spa- dla'], ['hvězdička', 'hvěz- dič- ka'], ['vlk prší', 'vlk pr- ší'], ['v lese', 'v\u00a0le- se'], ['mod-rý', 'mod- rý'], ['au! kouká', 'au! kou- ká'], ['kočka , pes', 'koč- ka, pes']]) assert.equal(N.slabiky(v).join(' '), o);
  const n = { noty: [1, 2, 3, 4].map(t => ({ m: 60, t, d: 1 })) }; for (const t of ['Koč-ka _ le', 'v lese']) { const a = N.nastavText(n, t); assert.deepEqual(N.nastavText(n, N.dejText(a)), a); }
});
test('cizí názvy akordů', () => { for (const [a, b] of [['Cmaj7', 'C'], ['Db', 'C#'], ['F#m7', 'F#m'], ['Hm', 'Bm'], ['Asus4', 'A'], ['As7', 'G#7'], ['Es', 'Eb'], ['G/B', 'G'], ['Ddim', 'Dm'], ['C9', 'C7'], ['Bmaj7', 'B'], ['x', null], ['', null]]) assert.equal(N.akordZ(a), b, a); });
const n0 = { ...N.prazdny(), id: 'v1', nazev: '<img src=x>', takt: [4, 4], bpm: 100, noty: [{ m: 61, t: 3, d: 1, s: '<b>' }, { m: 66, t: 4, d: 2 }, { m: 68, t: 6, d: 2.5 }], akordy: [{ a: 'F#', t: 4 }] };
test('převod návrhu na píseň', () => {
  const p = N.naPisen(n0); assert.equal(p.pred, 1); assert.equal(p.delka, 12); assert.deepEqual(p.akordy, [{ a: 'F#', t: 4, d: 8 }]); assert.ok(!/[<>]/.test(p.nazev + p.noty[0].slabika)); assert.ok(p.uroven >= 1 && p.uroven <= 5);
  N.pripojVlastni([n0]); assert.equal(PISNE.v1, undefined, 'rozepsaná písnička ve zpěvníku není'); const h = N.potvrd(n0); assert.ok(!('koncept' in h) && !('tempoZ' in h)); N.pripojVlastni([h]); assert.equal(PISNE.v1.nazev, p.nazev); N.pripojVlastni([]); assert.equal(PISNE.v1, undefined); assert.ok(PISNE.ovcaci);
});
test('poloha ke hraní', () => { const o = N.hratelnyPosun(n0), n = N.posun(n0, o); assert.ok(n.noty.every(x => x.m >= 60 && x.m <= 81)); assert.ok(N.HRATELNE.includes(n.akordy[0].a)); assert.equal(N.hratelnyPosun(n), 0); });
test('tempo se odhadne podle hustoty tónů a přečte ze slovního označení', () => {
  const rada = d => ({ ...N.prazdny(), noty: Array.from({ length: 16 }, (_, i) => ({ m: 60, t: i * d, d })) }), [a, b, c] = [2, 1, 0.5].map(d => N.odhadTempa(rada(d))); assert.ok(a > b && b > c && c >= 60 && a <= 168, [a, b, c].join()); assert.equal(N.odhadTempa(N.prazdny()), 90);
  assert.equal(slovoTempa('Allegro moderato'), 132); assert.equal(slovoTempa('Moderato'), 104); assert.equal(slovoTempa('Prestodech'), 0); assert.equal(slovoTempa(''), 0);
});
test('melodie zůstane jednohlasá', () => { const n = N.uklid({ ...n0, noty: [{ m: 60, t: 0, d: 4 }, { m: 72, t: 1, d: 1 }, { m: 64, t: 1, d: 1 }] }); assert.deepEqual(n.noty, [{ m: 60, t: 0, d: 1 }, { m: 72, t: 1, d: 1 }]); });
test('soubor s písničkou', () => {
  const v = N.zeSouboru(JSON.parse(N.doSouboru(n0))); assert.deepEqual([v.noty, v.akordy, v.takt, v.bpm, v.nazev], [n0.noty, n0.akordy, n0.takt, n0.bpm, n0.nazev]); assert.notEqual(v.id, n0.id);
  assert.throws(() => N.zeSouboru({ noty: [] })); const z = N.zeSouboru({ format: 'papirova-kapela-pisnicka', takt: [99, 1], bpm: 1e9, noty: [{ m: 'x', t: 0, d: 1 }, { m: 60, t: -5, d: 1 }, { m: 60, t: 0, d: 1, s: 5 }, null], akordy: [{ a: '<b>', t: 0 }] }); assert.deepEqual([z.takt, z.bpm, z.noty, z.akordy], [[4, 4], 90, [{ m: 60, t: 0, d: 1 }], []]);
});

const nacti = async (jm, b) => zHlasu(await nactiNoty(jm, typeof b === 'string' ? new TextEncoder().encode(b).buffer : new Uint8Array(b).buffer)), tvar = n => n.noty.map(x => `${x.m}:${+x.d.toFixed(3)}`).join(' ');
test('ABC: předtaktí, repetice, volty, trioly, předznamenání', async () => {
  const n = await nacti('a.abc', 'X:1\nT:Píseň\nM:4/4\nL:1/4\nQ:120\nK:G\nD|G A B c|1 F3:|2 ^c2 =f2|(3G/A/B/ G>A z|]\n'); assert.equal(n.noty[0].t, 3); assert.equal(n.bpm, 120); assert.equal(n.nazev, 'Píseň');
  assert.equal(tvar(n), '62:1 67:1 69:1 71:1 72:1 66:3 62:1 67:1 69:1 71:1 72:1 73:2 77:2 67:0.333 69:0.333 71:0.333 67:1.5 69:0.5');
});
test('MIDI: tempo, takt, dvě stopy', async () => {
  const tr = u => [0x4D, 0x54, 0x72, 0x6B, 0, 0, 0, u.length + 4, ...u, 0, 0xFF, 0x2F, 0], nt = (k, m) => [0, 0x90 | k, m, 80, 96, 0x80 | k, m, 0];
  const n = await nacti('a.mid', [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 3, 0, 96, ...tr([0, 0xFF, 0x51, 3, 0x07, 0xA1, 0x20, 0, 0xFF, 0x58, 4, 3, 2, 24, 8]), ...tr([...[72, 74, 76, 77, 79, 72].flatMap(m => nt(0, m))]), ...tr([...[36, 36, 36, 43, 43, 36].flatMap(m => nt(1, m))])]);
  assert.equal(tvar(n), '72:1 74:1 76:1 77:1 79:1 72:1'); assert.equal(n.bpm, 120); assert.deepEqual(n.takt, [3, 4]); assert.ok(n.akordy.length);
});
test('poškozené a cizí soubory', async () => { for (const [jm, b, k] of [['a.docx', 'dokument', 'format'], ['a.mid', [0x4D, 0x54, 0x68, 0x64, 0, 0], 'poskozeny'], ['a.mxl', [0x50, 0x4B, 3, 4, 0, 0, 0, 0], 'poskozeny'], ['a.abc', 'X:1\nK:C\n', 'prazdny'], ['a.json', '{"a":1}', 'poskozeny'], ['a.json', '{', 'poskozeny']]) await assert.rejects(nactiNoty(jm, typeof b === 'string' ? new TextEncoder().encode(b).buffer : new Uint8Array(b).buffer), e => e.kod === k || (console.log(jm, e.kod), false)); });
