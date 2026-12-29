// Rozbor písničky, výřez úseku, rytmy doprovodu, delší podoba, slabá místa a rady k hmatu.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const J = '../app/src/main/assets/web/js/';
const { takty, tezke, tendence, vyrez, znamka, kolikTaktu, cisty, udery, rytmy, vzorRytmu, RYTMY, usek } = await import(J + 'rozbor.js');
const { PISNE, pisen, delsi, maDelsi, zakladniTakt } = await import(J + 'pisne.js');
const { skupiny } = await import(J + 'hrani.js');
const tr = await import(J + 'trenink.js');
const { VSECHNY_LEKCE } = await import(J + 'obsah.js');
const { UKE_AKORDY, STRUNY } = await import(J + 'nauka.js');
const { radaAkordu, spektrum } = await import(J + 'dsp.js');

const hra = id => { const p = pisen(id, 'uke'); return { p, g: skupiny(p, 'uke', 'melodie', false).map(s => ({ ...s, ok: true, om: 0, cek: 0, odch: 0 })) }; };
test('rozbor najde takty, které drhly, a čistou hru nechá být', () => {
  const { p, g } = hra('holka'); assert.equal(tezke(p, takty(p, g, 'tempo')), null); assert.equal(tezke(p, takty(p, g, 'ceka')), null);
  g.filter(s => Math.floor(s.t / p.vTaktu) === 9).forEach(s => { s.ok = false; }); const ts = takty(p, g, 'tempo'), i = tezke(p, ts);
  assert.ok(i <= 9 && i + kolikTaktu(p) > 9); assert.equal(znamka(ts[9].podil), 'spatne'); assert.equal(znamka(ts[2].podil), 'dobre');
});
test('jeden omyl v pomalé hře se počítá, krátké zaváhání ne', () => { const { p, g } = hra('holka'); g[3].cek = 1; assert.equal(tezke(p, takty(p, g, 'ceka')), null); g[3].om = 1; assert.equal(tezke(p, takty(p, g, 'ceka')), 0); });
test('úsek k procvičení není nikdy jen pár tónů a drží se kolem těžkého místa', () => {
  let n = 0; for (const id of Object.keys(PISNE)) for (const [nas, u] of [['kytara', 'melodie'], ['kytara', 'doprovod'], ['uke', 'melodie'], ['uke', 'doprovod'], ['klavir', 'melodie'], ['klavir', 'doprovod']]) {
    const p = pisen(id, nas); let g; try { g = skupiny(p, nas, u, true); } catch { continue; } if (!g.length) continue; const N = Math.round(p.delka / p.vTaktu), klic = s => s.akord || s.tony.join(), vse = new Set(g.map(klic)).size;
    for (let i = 0; i < N; i++) { const q = usek(p, g, i), v = vyrez(p, g, q.od, q.kolik).g, co = `${id} ${nas} ${u} ${i}`; n++; assert.ok(q.od >= 0 && q.od <= i && q.od + q.kolik > i && q.od + q.kolik <= N, co); assert.ok(v.length >= Math.min(6, g.length), co); assert.ok(q.kolik * p.vTaktu >= Math.min(8, p.delka) - 1e-6, co); assert.ok(new Set(v.map(klic)).size >= Math.min(u === 'doprovod' ? 2 : 3, vse), co); }
  } assert.ok(n > 500);
});
test('spěchání a zpožďování se pozná z prostřední odchylky', () => {
  assert.equal(tendence([-.1, -.09, -.11, -.08, .3, -.1, -.1]), 'spech'); assert.equal(tendence(Array(8).fill(0.09)), 'zpozdeni'); assert.equal(tendence([.02, -.03, .01, .05, -.05, 0]), null); assert.equal(tendence(Array(5).fill(1)), null); assert.equal(tendence(Array(8).fill(0.08), true), null);
});
test('výřez úseku začíná od nuly a drží akordy, v každé písničce a na každém místě', () => {
  for (const id of Object.keys(PISNE)) { const p = pisen(id, 'uke'), g = skupiny(p, 'uke', 'melodie', false), n = Math.round(p.delka / p.vTaktu), k = Math.min(n, kolikTaktu(p)); let c = 0; for (let i = 0; i + k <= n; i += k) { const u = vyrez(p, g, i, k); c += u.g.length; assert.ok(u.g.every(s => s.t > -1e-6 && s.t + s.d <= u.p.delka + 1e-6), id); assert.ok(u.p.akordy.every(a => a.t >= 0 && a.d > 0 && a.t + a.d <= u.p.delka + 1e-6), id); } if (n % k === 0) assert.equal(c, g.length, id); }
});
test('průchod úsekem: čekání chce čistou hru, po třech pokusech se uleví', () => { assert.ok(cisty({ n: 6, chyb: 0, rezim: 'ceka' })); assert.ok(!cisty({ n: 6, chyb: 1, rezim: 'ceka' })); assert.ok(cisty({ n: 6, chyb: 1, rezim: 'ceka', spatne: 3 })); assert.ok(!cisty({ n: 8, trefy: 7, rezim: 'tempo' })); assert.ok(cisty({ n: 8, trefy: 7, rezim: 'tempo', spatne: 3 })); });
test('rytmus nevynechá žádný akord, údery se nepřekrývají a mezi dobami jdou nahoru', () => {
  for (const id of Object.keys(PISNE)) { const p = pisen(id, 'uke'); if (!p.akordy.length) continue; for (const r of rytmy(p)) { if (r === 'dolu') continue; assert.ok(RYTMY[r]); const u = udery(p, r); if (!vzorRytmu(r, p)) continue;
    for (const a of p.akordy) assert.ok(u.some(x => x.akord === a.a && x.t >= a.t - 1e-6 && x.t < a.t + a.d - 1e-6), `${id} ${r} ${a.a} ${a.t}`); for (let i = 1; i < u.length; i++) assert.ok(u[i].t >= u[i - 1].t + u[i - 1].d - 1e-6 && u[i].d > 0, `${id} ${r}`); } }
  const o = udery(pisen('holka', 'uke'), 'ostrov').slice(0, 6); assert.deepEqual(o.map(x => x.t), [0, 1, 1.5, 2.5, 3, 3.5]); assert.deepEqual(o.map(x => x.nahoru), [false, false, true, true, false, true]);
});
test('druhá sloka má na každý tón jednu slabiku a delší podoba se nikde nepřekrývá', () => {
  for (const p of Object.values(PISNE)) {
    if (p.slabik2) assert.equal(p.slabik2, p.noty.length, p.id); if (!maDelsi(p)) continue; const d = delsi(p);
    for (const [j, x] of [['noty', d.noty], ['akordy', d.akordy]]) for (let i = 1; i < x.length; i++) assert.ok(x[i].t >= x[i - 1].t + x[i - 1].d - 1e-6 || x[i].t === x[i - 1].t, `${p.id} ${j} ${i}`);
    assert.ok(Math.abs(d.delka / p.vTaktu - Math.round(d.delka / p.vTaktu)) < 1e-6, p.id); assert.ok(d.noty.length > p.noty.length * 2); for (let i = 0; i < d.delka / p.vTaktu; i++) { const z = zakladniTakt(d, i); assert.ok(z >= 0 && z < p.delka / p.vTaktu, `${p.id} ${i} → ${z}`); }
  }
});
test('vlastní písnička bez akordů a s předtaktím jde prodloužit, rozebrat i vyříznout', () => { const p = { ...pisen('svati', 'uke'), akordy: [], sloka2: undefined }, d = delsi(p); assert.ok(d.delka > p.delka * 2 - p.vTaktu); assert.equal(d.akordy.length, 0); assert.ok(vyrez(d, skupiny(d, 'uke', 'melodie', false), 3, 2).g.length); });
test('slabé místo vznikne z opakovaných potíží, dostane cvičení a čistou hrou zmizí', () => {
  const p = { hvezdy: {}, techniky: {}, vetve: {}, dny: {}, repertoar: [] }; Object.values(VSECHNY_LEKCE).filter(l => /^u[1-4]/.test(l.id)).forEach(l => { p.hvezdy[l.id] = 2; });
  tr.pripisSlabiny(p, 'uke', { 'a:C>G7': 1, 't:64': 1 }); assert.deepEqual(tr.slabiny(p, 'uke'), []); for (let i = 0; i < 3; i++) tr.pripisSlabiny(p, 'uke', { 'a:C>G7': 1, 't:64': 0.5 }); assert.deepEqual(tr.slabiny(p, 'uke'), ['a:C>G7', 't:64']);
  const t = tr.naplanuj(p, 'uke', '2026-05-01'), s = t.kroky.filter(k => k.cast === 'slabina'); assert.equal(s.length, 1); assert.deepEqual(s[0].l.akordy, ['C', 'G7']); const o = tr.naSlabinu(p, 'uke', 't:64').l; assert.equal(o.typ, 'ozvena'); assert.ok(o.tony.every(k => k.includes('E4') && k.length > 2));
  for (let i = 0; i < 12; i++) tr.pripisSlabiny(p, 'uke', { 'a:C>G7': 0, 't:64': 0 }); assert.deepEqual(tr.slabiny(p, 'uke'), []); assert.ok(tr.jistoty(p, 'uke').includes('t:64'));
});
test('zpěvník pozná, co jde zahrát a které akordy ještě chybí', () => {
  const p = { hvezdy: {}, techniky: {}, vetve: {} }; assert.ok(!tr.zvladne(p, 'uke', 'beranek').jde); Object.values(VSECHNY_LEKCE).filter(l => /^u[1-3]/.test(l.id)).forEach(l => { p.hvezdy[l.id] = 2; });
  assert.ok(tr.zvladne(p, 'uke', 'beranek').jde); const z = tr.zvladne(p, 'uke', 'skakal', 'doprovod'); assert.ok(!z.jde && z.chybi.length); Object.values(VSECHNY_LEKCE).forEach(l => { p.hvezdy[l.id] = 2; }); for (const id of Object.keys(PISNE)) for (const n of ['klavir', 'kytara']) if (id !== 'pima' && (PISNE[id].jen || n) === n) assert.ok(tr.zvladne(p, n, id).jde, `${n} ${id}`);
});
test('rada k hmatu ukáže na strunu, která mlčí, a u čistého akordu nic netvrdí', () => {
  const SR = 48000, zvuk = tony => { const x = new Float32Array(8192); tony.forEach((m, j) => { const f = 440 * 2 ** ((m - 69) / 12); for (let h = 1; h < 7; h++) for (let i = 0; i < x.length; i++) x[i] += 0.05 / h ** 1.6 * Math.sin(2 * Math.PI * f * h * i / SR + j * 1.3 + h); }); return spektrum(x, SR); };
  for (const [a, { hmat }] of Object.entries(UKE_AKORDY)) { const t = hmat.map((p, i) => STRUNY[i] + p); assert.equal(radaAkordu(zvuk(t), t), null, a); for (let i = 0; i < 4; i++) { const r = radaAkordu(zvuk(t.filter((_, j) => j !== i)), t); assert.ok(r === null || r.nezni === i, `${a} ${i} ${JSON.stringify(r)}`); } }
  const c = [67, 60, 64, 72]; assert.equal(radaAkordu(zvuk([67, 60, 72]), c).nezni, 2); assert.ok(radaAkordu(zvuk([67, 62, 65, 71]), c).jiny);
});
