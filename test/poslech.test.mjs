// Poslech při různé hlasitosti nástroje a šumu místnosti, bez prohlížeče.
import test from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const J = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web/js/'), { struna, zvuk } = await import(J + 'zvuk.js'), { kmitocet } = await import(J + 'nauka.js'), { pisen } = await import(J + 'pisne.js'), { bus } = await import(J + 'util.js');
const SR = 48000; let kolikaty = 0; zvuk.hrajeDo = 0;
// Syntetické struny i šum začínají náhodou. S pevným začátkem dá zkouška pokaždé stejný výsledek.
let nahodaS = 20261228; Math.random = () => (nahodaS = (nahodaS * 16807) % 2147483647) / 2147483647;
/** Přehraje rozboru zvuk tak, jak chodí z mikrofonu. Každý běh má čistý modul bez naučené citlivosti. */
async function poslech(x, cekane = () => null) {
  const M = await import(`${J}mikrofon.js?${kolikaty++}`), tony = [], udery = [], u = [bus.na('ton', e => tony.push(e)), bus.na('uder', e => udery.push(e))];
  for (let t = 0.2; t * SR < x.length; t += 1 / 60) { const k = Math.round(t * SR); M.mik.cekane = cekane(t); M.krokRozboru(x.subarray(k - 8192, k), SR, t); }
  u.forEach(f => f()); return { tony, udery };
}
const sum = (x, a) => { for (let i = 0; i < x.length; i++) x[i] += (Math.random() - 0.5) * 2 * a; return x; };
for (const [id, n] of [['vlny', 'uke'], ['buchty', 'klavir']]) test(`melodie ${id} se pozná nahlas i velmi potichu`, async () => {
  for (const [zisk, s] of [[0.35, 0.002], [0.03, 0.0005], [0.008, 0.0003]]) {
    const ud = pisen(id, n).noty.map((q, i) => [1.2 + i * 0.62, q.m]), x = new Float32Array(Math.round((ud.at(-1)[0] + 1.5) * SR));
    for (const [t, m] of ud) { const d = new Float32Array(SR * 2), o = Math.round(t * SR); struna(d, SR, kmitocet(m), { jas: 0.5, utlum: 0.996, misto: 0.2 }); for (let i = 0; i < d.length && o + i < x.length; i++) x[o + i] += d[i] * zisk; }
    const v = await poslech(sum(x, s), t => { const q = ud.find(([a]) => t >= a && t < a + 0.62); return q ? { tony: [q[1]] } : null; });
    const ok = ud.filter(([t, m]) => v.tony.some(e => e.m === m && e.t > t - 0.05 && e.t < t + 0.6)).length; assert.ok(ok >= ud.length - 1, `síla ${zisk}: ${ok} z ${ud.length}`);
  }
});
test('šum a brum místnosti nejsou tóny ani údery', async () => {
  for (const [s, brum] of [[0.0003, 0], [0.002, 0], [0.01, 0], [0.0003, 0.001], [0.001, 0.004]]) { const x = sum(new Float32Array(SR * 8), s); for (let i = 0; i < x.length; i++) x[i] += brum * Math.sin(2 * Math.PI * 100 * i / SR); const v = await poslech(x); assert.equal(v.tony.length + v.udery.length, 0, `šum ${s}, brum ${brum}: ${v.tony.length} tónů, ${v.udery.length} úderů`); }
});
test('doznívající tón ani zavadění o strunu se nepočítá jako nově zahraný tón', async () => {
  // Struny doznívají přes sebe, stejný tón jde několikrát po sobě a mezi tóny se lehce zavadí o jinou strunu.
  const M = [[0, 60], [0, 60], [1, 64], [1, 64], [1, 64], [2, 69], [0, 62], [0, 62], [3, 67], [3, 67], [2, 71], [2, 71], [0, 60], [1, 65], [1, 65], [3, 67]], VOL = [60, 64, 69, 67];
  let sem = 5; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647; let c = 1; const T = M.map(([s, m]) => ({ t: c += 0.55 + nah() * 0.2, s, m, z: 0.25 })), Z = T.map((q, i) => ({ t: q.t + 0.33, s: (q.s + 1 + i % 3) % 4, z: 0.035 })).map(q => ({ ...q, m: VOL[q.s] }));
  const x = new Float32Array(Math.round((c + 1.5) * SR)), V = [...T, ...Z].sort((a, b) => a.t - b.t);
  V.forEach((q, i) => { const d = new Float32Array(SR * 3), o = Math.round(q.t * SR), dal = V.slice(i + 1).find(r => r.s === q.s), kon = dal ? Math.round((dal.t - 0.012) * SR) - o : 1e9; struna(d, SR, kmitocet(q.m), { jas: 0.5, utlum: 0.998, misto: 0.2 }); for (let k = 0; k < d.length && o + k < x.length; k++) x[o + k] += d[k] * q.z * (k > kon ? Math.exp(-(k - kon) / 240) : 1); });
  // Čeká se vždy na první ještě nepoznaný tón. Tón poznaný dřív, než ho hráč zahrál, je předčasný.
  let i = 0, drive = 0, cas = 0; const o = bus.na('ton', e => { if (e.m !== T[i]?.m) return; if (cas < T[i].t) drive++; else i++; });
  await poslech(sum(x, 0.001), t => { cas = t; return T[i] ? { tony: [T[i].m] } : null; }); o(); assert.equal(drive, 0, `předčasně ${drive}`); assert.equal(i, T.length, `poznáno ${i} z ${T.length}`);
});
/** Tóny [čas, midi] na strunách, které spolu doznívají. */
const struny = (ud, delka, z = 0.18) => { const x = new Float32Array(Math.round(delka * SR)); for (const [t, m] of ud) { const d = new Float32Array(SR * 3), o = Math.round(t * SR); struna(d, SR, kmitocet(m), { jas: 0.5, utlum: 0.998, misto: 0.2 }); for (let k = 0; k < d.length && o + k < x.length; k++) x[o + k] += d[k] * z; } return sum(x, 0.001); };
test('volné hraní pozná všechny struny brnknuté najednou', async () => {
  for (const hmat of [[67, 60, 64, 69], [69, 60, 65, 69], [67, 62, 65, 71], [69, 60, 64, 69]]) {
    const v = await poslech(struny(hmat.map((m, i) => [1 + i * 0.015, m]), 3)), ma = [...new Set(v.tony.map(e => e.m))].sort(), ma2 = [...new Set(hmat)].sort();
    assert.deepEqual(ma.filter(m => ma2.includes(m)), ma2, `hrálo ${ma2}, poznáno ${ma}`); assert.ok(ma.length <= ma2.length + 1 && v.tony.length === ma.length, `navíc: ${v.tony.map(e => e.m)}`);
  }
});
test('tón, který po dotyku hraje sama hra, se z reproduktoru nezapočítá', async () => {
  const x = struny([[1, 64], [3.4, 67]], 5); zvuk.vlastni = [{ m: 64, do: 3 }];
  try { assert.deepEqual((await poslech(x)).tony.map(e => e.m), [67]); assert.deepEqual((await poslech(x, () => ({ tony: [64] }))).tony.map(e => e.m).filter(m => m === 64), []); } finally { zvuk.vlastni = []; }
});
test('zaseknutý nebo pomalý telefon nepřeslechne tóny', async () => {
  const M0 = [60, 60, 64, 67, 67, 69, 64, 62, 62, 60, 65, 65, 67, 69, 60, 64], T = M0.map((m, i) => [1 + i * 0.6, m]), x = struny(T, 11.5);
  for (const [fps, zasek] of [[60, 0.06], [12, 0], [7, 0]]) {
    const M = await import(`${J}mikrofon.js?${kolikaty++}`); let i = 0, sem = 9; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647, o = bus.na('ton', e => { if (e.m === T[i]?.[1] && e.t > T[i][0] - 0.12) i++; });
    for (let t = 0.7; t * SR < x.length; t += 1 / fps + (nah() < zasek ? 0.1 + nah() * 0.3 : 0)) { const k = Math.round(t * SR); M.mik.cekane = T[i] ? { tony: [T[i][1]] } : null; M.snimek(x.subarray(k - 32768, k), SR, t); }
    o(); assert.equal(i, T.length, `${fps} snímků/s, záseky ${zasek}: ${i} z ${T.length}`);
  }
});

// ── Kytara: hluboké struny a akordy na šesti strunách ──
const { hmatAkordu } = await import(J + 'zvuk.js'), { STRUNNE } = await import(J + 'nauka.js');
/** Jako poslech, ale s rozsahem kytary. Vrací i poznané akordy. */
async function kytara(x, cekane = () => null) {
  const M = await import(`${J}mikrofon.js?${kolikaty++}`), tony = [], akordy = [], u = [bus.na('ton', e => tony.push(e)), bus.na('akord', e => akordy.push(e))]; M.mik.dolni = 40;
  for (let t = 0.2; t * SR < x.length; t += 1 / 60) { const k = Math.round(t * SR); M.mik.cekane = cekane(t); M.krokRozboru(x.subarray(k - 8192, k), SR, t); }
  u.forEach(f => f()); return { tony, akordy };
}
test('kytara: melodie od nejtlustší struny po tenkou se pozná', async () => {
  for (const [M, z] of [[pisen('sestvln', 'kytara').noty.map(n => n.m), 0.2], [pisen('oda', 'kytara').noty.map(n => n.m), 0.2], [[40, 45, 50, 55, 59, 64, 40, 43, 45, 48, 52, 53], 0.05]]) {
    const ud = M.map((m, i) => [1 + i * 0.62, m]), v = await kytara(struny(ud, ud.at(-1)[0] + 1.6, z), t => { const q = ud.find(([a]) => t >= a && t < a + 0.62); return q ? { tony: [q[1]] } : null; });
    const ok = ud.filter(([t, m]) => v.tony.some(e => e.m === m && e.t > t - 0.05 && e.t < t + 0.6)).length; assert.ok(ok >= ud.length - 1, `síla ${z}: ${ok} z ${ud.length}`);
  }
});
test('kytara: prázdné struny se poznají i bez nápovědy', async () => {
  const T = STRUNNE.kytara.struny.map((m, i) => [1 + i * 1.2, m]), v = await kytara(struny(T, 9)); for (const [t, m] of T) assert.ok(v.tony.some(e => e.m === m && e.t > t - 0.05 && e.t < t + 0.9), `struna ${m}: ${v.tony.map(e => `${e.m}@${e.t.toFixed(1)}`)}`);
});
test('kytara: každý hmat se pozná a jiný akord ho nezastoupí', async () => {
  const A = Object.keys(STRUNNE.kytara.akordy), rozlozi = a => struny(hmatAkordu('kytara', a).map((m, i) => [1 + i * 0.018, m]), 2.6, 0.12), ces = (a, x) => kytara(x, () => ({ akord: a, strun: 'kytara', ostatni: A.filter(b => b !== a) }));
  for (const a of A) assert.ok((await ces(a, rozlozi(a))).akordy.some(e => e.a === a), `${a} se nepoznal`);
  for (const [chci, hraje] of [['Em', 'Am'], ['Am', 'C'], ['D', 'A7'], ['G', 'Em'], ['C', 'Am'], ['E', 'Am'], ['A7', 'D'], ['F', 'C']]) assert.ok(!(await ces(chci, rozlozi(hraje))).akordy.some(e => e.a === chci), `${hraje} prošel jako ${chci}`);
});
