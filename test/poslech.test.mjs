// Poslech při různé hlasitosti nástroje a šumu místnosti, bez prohlížeče.
import test from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const J = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web/js/'), { struna, zvuk } = await import(J + 'zvuk.js'), { kmitocet } = await import(J + 'nauka.js'), { pisen } = await import(J + 'pisne.js'), { bus } = await import(J + 'util.js');
const SR = 48000; let kolikaty = 0; zvuk.hrajeDo = 0;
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
