// Trénink bez prohlížeče: zásoba cvičení, otázky, postup po větvích a sestavení plánu.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web'); let ulozeno = null; globalThis.localStorage = { getItem: () => ulozeno, setItem(_, v) { ulozeno = v; } };
const js = f => import(path.join(W, 'js', f));
const tr = await js('trenink.js'), { OSNOVA, VSECHNY_LEKCE, POKYNY } = await js('obsah.js'), { OTAZKY, pro, zasoba } = await js('teorie.js'), { AKTIVITY } = await js('aktivity.js'), { UKE_AKORDY, KLAVIR_AKORDY, midi, mistoTonu, strunyVzoru, akordyNastroje, STRUNNE, NASTROJE } = await js('nauka.js'), { PISNE } = await js('pisne.js'), { otisk } = await js('hlas.js'), { ikona } = await js('ikony.js'), st = await js('stav.js');
const nahoda = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }, hrac = (x = {}) => ({ hvezdy: {}, dny: {}, pisne: {}, techniky: {}, vetve: {}, repertoar: [], ...x }), D = i => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
const T = Object.values(tr.VSECHNY_TECHNIKY), delka = v => v.split(' ').reduce((a, q) => a + Number(q.replace('R:', '')), 0);

test('každá větev má 5 až 6 technik, teorii a u každé techniky aspoň čtyři druhy cvičení', () => {
  for (const ks of Object.values(OSNOVA)) for (const k of ks) { const ts = tr.TECHNIKY[k.id]; assert.ok(ts.length >= 5 && ts.length <= 6, k.id); assert.ok(ts.some(q => q.id.endsWith('-teorie')), k.id); for (const q of ts) { assert.ok(q.cv.length >= 4, q.id); assert.equal(new Set(q.cv.map(c => c.id)).size, q.cv.length, q.id); assert.ok(ikona(q.ikona), q.id); } }
  assert.equal(new Set(T.map(q => q.id)).size, T.length);
});
test('techniku odemyká lekce ze stejné nebo dřívější větve', () => { for (const q of T) { assert.ok(VSECHNY_LEKCE[q.po], q.id); assert.ok(q.po[0] === q.id[0] && q.po.slice(0, 2) <= q.vetev, `${q.id}: ${q.po}`); } });
test('všechna vygenerovaná cvičení jdou zahrát', () => {
  for (const q of T) for (const c of q.cv) for (const vse of [false, true]) for (let s = 0; s < 40; s++) {
    const p = hrac(); for (const l of Object.values(VSECHNY_LEKCE)) if (l.id <= q.po || vse && l.id[0] === q.id[0]) p.hvezdy[l.id] = 1; if (s % 3) p.techniky[q.id] = { ok: q.cv.slice(0, s % 3).map(x => x.id) };
    const l = tr.sestav(p, q, c, { r: nahoda(s * 7919 + 13) }), kde = `${l.id} ${s}`, n0 = q.nastroj, uke = n0 !== 'klavir', S = STRUNNE[n0]; assert.ok(AKTIVITY[l.typ], kde); assert.deepEqual(JSON.parse(JSON.stringify(l)), Object.fromEntries(Object.entries(l).filter(([, v]) => v !== undefined)), kde);
    const tony = (l.tony || []).flat(); for (const t of tony) { const m = midi(t); assert.ok(m >= (n0 === 'kytara' ? 40 : 48) && m <= 84, `${kde}: ${t}`); if (uke) { const h = mistoTonu(n0, m, l.volnaG); assert.ok(h && h.prazec <= 7, `${kde}: ${t}`); } }
    if (l.typ === 'ozvena') for (const k of l.tony) assert.ok(k.length >= 2 && k.length <= 8, `${kde}: ${k}`);
    for (const a of l.akordy || []) assert.ok(akordyNastroje(n0)[a], `${kde}: ${a}`); if (l.typ === 'akord') { assert.ok(l.akordy.length >= 2 || !l.vymeny, kde); if (l.vymeny) l.akordy.forEach((a, i) => assert.notEqual(a, l.akordy[(i + 1) % l.akordy.length], `${kde}: ${l.akordy}`)); }
    if (l.typ === 'rytmus') { assert.equal(l.vzory.length, 4); for (const v of l.vzory) { assert.ok([3, 4].includes(delka(v)), `${kde}: ${v}`); assert.ok(v.split(' ').some(x => !x.startsWith('R')), kde); } if (l.akordy) assert.equal(l.akordy.length, 4); }
    if (l.typ === 'brnkani') for (const { a, v } of l.kola) { const n = uke ? S.struny.length : KLAVIR_AKORDY[a].tony.length; assert.ok(a ? akordyNastroje(n0)[a] : uke, kde); assert.ok(v.length >= 3 && v.length <= 8 && (n0 === 'kytara' ? strunyVzoru(n0, a, v) : v).every(x => x >= 0 && x < n), kde); }
    if (l.typ === 'dynamika') assert.match(l.sily, /^[pf]{6,8}$/); if (l.typ === 'sluch' && l.druh === 'ton') assert.equal(l.tony.length, 5);
  }
});
test('cvičení stejného druhu se pokaždé liší', () => { for (const [id, cv] of [['u1-struny', 'preskoc'], ['u3-doprovod', 'pestry'], ['k5-rozklady', 'michane'], ['k3-osminky', 'kostky']]) { const q = tr.VSECHNY_TECHNIKY[id], c = q.cv.find(x => x.id === cv), v = new Set(); for (let s = 0; s < 20; s++) v.add(JSON.stringify(tr.sestav(hrac(), q, c, { r: nahoda(s * 31 + 5) }))); assert.ok(v.size >= 15, `${id}: ${v.size}`); } });

test('otázky mají právě jednu správnou odpověď, obrázek a namluvené znění', () => {
  const s = new Set(JSON.parse(fs.readFileSync(path.join(W, 'hlas/seznam.json')))); assert.equal(new Set(OTAZKY.map(q => q.id)).size, OTAZKY.length);
  for (const q of OTAZKY) {
    for (const x of [q.t, q.p]) { assert.ok(s.has(otisk(x)), `chybí hlas: ${x}`); assert.doesNotMatch(x, /(?<!\p{L})(zahraj|vyber|zkus|tvůj|tvoje|vaše|vyberte)(?!\p{L})/iu); }
    for (const n of Object.keys(q.od)) for (let i = q.od[n]; i < 6; i++) for (let k = 0; k < 40; k++) { const o = q.gen({ n, i, r: nahoda(k * 101 + i) }), t = o.volby.map(v => String(v.t)); assert.equal(o.volby.filter(v => v.ok).length, 1, `${q.id}: ${t}`); assert.equal(new Set(t).size, t.length, `${q.id}: ${t}`); assert.ok(t.length >= 2 && t.length <= 5, q.id); assert.doesNotMatch(o.obr, /undefined|NaN/, q.id); }
  }
});
test('teorie je v každé větvi pestrá a otázky se hned neopakují', () => { for (const n of NASTROJE) for (let i = 0; i < 6; i++) { assert.ok(pro(n, i).length >= 3, `${n} ${i}: ${pro(n, i).map(q => q.id)}`); const d = zasoba(n, i, true, nahoda(i + 1)), v = Array.from({ length: 6 }, d); assert.equal(new Set(v.map(o => o.id + o.obr)).size, 6, `${n} ${i}`); for (let k = 1; k < 6; k++) assert.notEqual(v[k].id, v[k - 1].id); } });

test('základů je víc po delší pauze', () => {
  const p = hrac({ vetve: { u1: D(0), u2: D(0) }, dny: { [D(0)]: { lekce: 1 } } }); for (const l of Object.values(VSECHNY_LEKCE)) if (l.id < 'u3-6' && l.id[0] === 'u') p.hvezdy[l.id] = 2;
  const z = (d, deti) => tr.naplanuj(p, 'uke', D(d), { r: nahoda(d + 3), deti }).kroky.filter(k => k.cast === 'zaklady' && k.tech); assert.deepEqual([0, 1, 3, 8, 30].map(d => z(d).length), [0, 1, 2, 3, 4]); assert.equal(z(30, true).length, 3);
  for (const k of z(30)) assert.ok(['u1', 'u2'].includes(tr.VSECHNY_TECHNIKY[k.tech].vetev), 'základy jsou ze starších větví');
  assert.equal(tr.pauza(p, D(8)), 8); assert.equal(tr.pauza(p, D(0)), 0); assert.equal(tr.pauza(hrac(), D(0)), null);
});
test('trénink zůstává v nejnovější větvi, dokud není zvládnutá celá', () => {
  const p = hrac(), k = OSNOVA.uke[0]; for (const l of k.lekce) p.hvezdy[l.id] = 3; assert.equal(tr.vetev(p, 'uke'), 0);
  for (const q of tr.TECHNIKY.u1) for (const c of q.cv.slice(0, 2)) assert.equal(tr.zapis(p, { tech: q.id, cv: c.id }, 3, D(0)).vetev, null); assert.equal(tr.vetev(p, 'uke'), 0);
  const pl = tr.naplanuj(p, 'uke', D(1)); assert.ok(pl.kroky.every(x => !x.tech || tr.VSECHNY_TECHNIKY[x.tech].vetev === 'u1')); assert.ok(!pl.kroky.some(x => x.cast === 'lekce'));
  let hot = null; tr.TECHNIKY.u1.forEach((q, i, a) => { const x = { tech: q.id, cv: q.cv[2].id }; assert.equal(tr.zapis(p, x, 1, D(1)).po, 2, 'jedna hvězda nestačí'); hot = tr.zapis(p, x, 2, D(1)).vetev; assert.equal(!!hot, i === a.length - 1); });
  assert.equal(hot.id, 'u1'); assert.equal(tr.vetev(p, 'uke'), 1); assert.ok(tr.naplanuj(p, 'uke', D(2)).kroky.some(x => x.cast === 'lekce' && x.l.id === 'u2-1'));
});
test('stejné cvičení se nepočítá dvakrát', () => { const p = hrac(); for (let i = 0; i < 5; i++) tr.zapis(p, { tech: 'u1-tep', cv: 'pomlky' }, 3, D(i)); assert.equal(tr.uroven(p, 'u1-tep'), 1); });
test('celou cestu jde projít, plány se neopakují a písničky odpovídají tomu, co hráč umí', () => {
  for (const n of NASTROJE) for (const deti of [true, false]) {
    const p = hrac(), r = nahoda(n.length + deti); let d = 0, predtim = [], opak = 0, cvic = 0; const vet = [];
    for (; d < 400 && !tr.vseZvladnuto(p, n); d++) {
      const pl = tr.naplanuj(p, n, D(d), { r, deti }), ted = pl.kroky.filter(k => k.tech && k.cast === 'technika').map(k => k.l.id); assert.ok(pl.kroky.length >= 3 && pl.kroky.length <= 11, `${n} den ${d}: ${pl.kroky.length}`); assert.ok(tr.minut(pl.kroky) <= 18, `${tr.minut(pl.kroky)} min`);
      if (vet.at(-1) !== pl.vetev) vet.push(pl.vetev); opak += ted.filter(x => predtim.includes(x)).length; cvic += ted.length; predtim = ted;
      for (const k of pl.kroky) { if (k.tech) { assert.equal(k.l.vetev, k.tech.slice(0, 2)); assert.equal(k.l.nastroj, n); assert.ok(tr.odemcena(p, tr.VSECHNY_TECHNIKY[k.tech]), k.tech); tr.zapis(p, k, r() < 0.8 ? 2 : 1, D(d)); } else if (k.cast === 'lekce') { p.hvezdy[k.l.id] = 2; tr.dokonci(p, n, D(d)); } else if (k.klic) { assert.ok(PISNE[k.l.pisen]); assert.ok(tr.pisne(p, n).some(x => x.klic === k.klic)); p.repertoar.push(k.klic); } }
      p.dny[D(d)] = { cviceni: 3 };
    }
    assert.deepEqual(vet, OSNOVA[n].map(k => k.id), 'větve jdou po sobě'); assert.ok(d > 15 && d < 150, `${n}: ${d} tréninků`); assert.ok(opak / cvic < 0.12, `opakování ${opak} z ${cvic}`); assert.ok(tr.naplanuj(p, n, D(d + 1), { r }).kroky.length >= 5, 'po dokončení se dál trénuje');
  }
});
test('starší profil o otevřené kapitoly nepřijde a další kapitola čeká na zvládnutou větev', () => {
  const p = { id: 'x', jmeno: 'A', rezim: 'dite', nastroj: 'uke', tvar: 'liska', hvezdy: { 'u1-1': 2, 'u2-1': 1, 'u3-1': 1 }, pisne: {}, dny: {}, rekordy: {}, clenove: [], odznaky: [], vyber: {} }; ulozeno = JSON.stringify({ aktivni: 'x', profily: [p] }); st.nacti();
  assert.deepEqual(Object.keys(st.profil().vetve), ['u1', 'u2']); assert.deepEqual([0, 1, 2, 3, 4].map(i => st.kapitolaOtevrena('uke', i)), [true, true, true, false, false]); st.stav().volno = true; assert.ok(st.kapitolaOtevrena('uke', 5)); st.stav().volno = false;
  const t = st.dnesniTrenink('uke'); assert.equal(st.dnesniTrenink('uke'), t, 'plán na dnešek zůstává'); st.posunTrenink(t); st.nacti(); assert.equal(st.dnesniTrenink('uke').i, 1, 'rozehraný trénink přežije zavření'); assert.notEqual(st.dnesniTrenink('uke', true).i, 1);
});
test('každý pokyn, který cvičení používají, existuje', () => { const a = fs.readFileSync(path.join(W, 'js/aktivity.js'), 'utf8'); for (const [, k] of a.matchAll(/POKYNY\.(\w+)/g)) assert.ok(POKYNY[k], k); for (const k of ['legato2', 'staccato2']) assert.ok(POKYNY[k]); });
