// Prstoklad na klavír: úplný, hratelný a u stupnic stejný jako v učebnici.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const js = f => import(new URL('../app/src/main/assets/web/js/' + f, import.meta.url));
const { prsty } = await js('prstoklad.js'), { KLAVIR_AKORDY } = await js('nauka.js'), { skupiny } = await js('hrani.js'), { PISNE, pisen, delsi } = await js('pisne.js');
const rada = (ms, d = 1) => ms.map((m, i) => ({ m, t: i * d, d })), hra = (id, uprava) => skupiny(pisen(id, 'klavir'), 'klavir', uprava, false), KL = Object.keys(PISNE).filter(id => (PISNE[id].jen || 'klavir') === 'klavir');

test('stupnice vyjdou jako v učebnici i bez předepsaných prstů', () => { for (const id of ['stupnice', 'stupniceG', 'stupniceAm']) assert.deepEqual(prsty(pisen(id, 'klavir').noty.map(({ m, t, d }) => ({ m, t, d }))), [1, 2, 3, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 3, 2, 1], id); });
test('levá ruka je zrcadlová', () => { assert.deepEqual(prsty(rada([48, 50, 52, 53, 55]), true), [5, 4, 3, 2, 1]); assert.deepEqual(prsty(rada([48, 50, 52, 53, 55, 57, 59, 60]), true), [5, 4, 3, 2, 1, 3, 2, 1]); });
test('melodie na pěti klávesách nechá ruku na místě', () => { const P = ['', 60, 62, 64, 65, 67]; for (const id of ['buchty', 'beranek', 'oda']) hra(id, 'melodie').forEach(s => assert.equal(P[s.prsty[0]], s.tony[0], id)); });
test('každý tón každé písničky má ruku a prst, stejný prst neskáče na sousední klávesu', () => {
  for (const id of KL) for (const u of ['melodie', ...(PISNE[id].akordy.length && PISNE[id].akordy.every(a => KLAVIR_AKORDY[a.a]) && !PISNE[id].hotove && pisen(id, 'klavir').noty.every(n => n.m >= 60) ? ['obe', 'doprovod'] : [])]) {
    const g = hra(id, u), posl = {}; let skoku = 0;
    for (const s of g) { assert.equal(s.prsty.length, s.tony.length, id); assert.equal(s.ruce.length, s.tony.length, id); s.tony.forEach((m, j) => { const f = s.prsty[j], r = s.ruce[j]; assert.ok(f >= 1 && f <= 5, `${id} ${u}: prst ${f}`); assert.ok(r === 'P' || r === 'L'); if (u === 'obe') assert.equal(r, m >= 60 ? 'P' : 'L'); if (!s.akord) { const p = posl[r]; if (p && p.f === f && p.m !== m) { skoku++; assert.ok(Math.abs(p.m - m) > 2 || s.t - p.t >= 2, `${id} ${u}: ${p.m}→${m} prstem ${f}`); } posl[r] = { f, m, t: s.t }; } }); }
    assert.ok(u === 'doprovod' || skoku <= g.length * 0.12, `${id} ${u}: ${skoku} skoků stejným prstem`);
  }
});
test('jednotlivé tóny pod střední C zůstanou v pravé ruce, levá melodie v levé', () => { assert.ok(hra('listi', 'melodie').every(s => s.ruce[0] === 'P')); assert.ok(hra('levabuchty', 'melodie').every(s => s.ruce[0] === 'L')); assert.deepEqual([...new Set(hra('houbyozvena', 'melodie').map(s => s.ruce[0]))].sort(), ['L', 'P']); });
test('delší verze písničky má prsty také celé', () => { for (const id of ['skakal', 'ticha']) { const g = skupiny(delsi(pisen(id, 'klavir')), 'klavir', 'obe', true); assert.ok(g.every(s => s.prsty.every(Boolean))); } });
test('ukulele prsty klavíru nedostane', () => { assert.ok(skupiny(pisen('skakal', 'uke'), 'uke', 'melodie', true).every(s => !s.ruce)); });
