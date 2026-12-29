// Kontrola učiva, písní, namluvených vět a rozpoznávání tónů bez prohlížeče: node --test test/
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '../app/src/main/assets/web'); globalThis.localStorage = { getItem: () => null, setItem() {} };
const js = f => import(path.join(W, 'js', f));
const { PISNE, pisen } = await js('pisne.js'), { OSNOVA, VSECHNY_LEKCE, POKYNY, POKYNY_UKE } = await js('obsah.js'), { UKE_AKORDY, KLAVIR_AKORDY, akordTridy, naHmatnik, STRUNY, STRUNNE, NASTROJE, akordyNastroje, mistoTonu, kmitocet, midi } = await js('nauka.js'), { kresba, diagram } = await js('kresby.js'), { otisk } = await js('hlas.js'), { RECI, vsechnyReci } = await js('reci.js'), { struna, part, PAN } = await js('zvuk.js'), { vyska } = await js('dsp.js'), { LOUTKY, loutka } = await js('loutky.js'), { AKTIVITY } = await js('aktivity.js');
const jeSoubor = f => assert.ok(fs.statSync(new URL(`../app/src/main/assets/web/grafika/${f}.webp`, import.meta.url)).size > 200, f);

test('každá lekce má známý typ, písničku a obrázky', () => {
  assert.equal(Object.keys(VSECHNY_LEKCE).length, 126);
  for (const l of Object.values(VSECHNY_LEKCE)) {
    assert.ok(['karty', 'pisen'].includes(l.typ) || AKTIVITY[l.typ], `${l.id}: ${l.typ}`);
    if (l.typ === 'pisen') assert.ok(PISNE[l.pisen], `${l.id}: ${l.pisen}`);
    for (const k of l.karty || []) { assert.match(kresba(k.k), /<svg/, `${l.id}: ${k.k}`); assert.doesNotMatch(kresba(k.k), /NaN|undefined/, `${l.id}: popisek ${k.k} nemá místo`); jeSoubor(kresba(k.k).match(/grafika\/(kresby\/[\w-]+)\.webp/)[1]); }
    for (const a of l.akordy || []) assert.ok(akordyNastroje(l.nastroj)[a], `${l.id}: ${a}`);
  }
});
test('kapitola končí koncertem a přivádí hudebníka', () => {
  const clenove = Object.values(OSNOVA).flat().map(k => { assert.equal(k.lekce.length, 7); assert.ok(k.lekce[6].koncert, k.id); jeSoubor(`sceny/${k.scena}`); assert.match(loutka(k.clen), /<svg/); return k.clen; });
  assert.equal(new Set(clenove).size, 18); assert.deepEqual(Object.keys(LOUTKY).sort(), ['straka', ...clenove].sort()); for (const c of clenove) assert.ok(PAN[c] !== undefined, `${c} nemá místo ve zvuku`);
});
test('písně sedí do taktů, mají akordy po celé délce a jdou zahrát', () => {
  for (const id in PISNE) for (const n of NASTROJE) {
    if (PISNE[id].jen && PISNE[id].jen !== n) continue; const p = pisen(id, n);
    let konec = null; for (const x of p.noty) { assert.ok(x.d > 0); if (konec !== null) assert.ok(x.t >= konec - 1e-6, `${id}: tóny se překrývají`); konec = x.t + x.d; }
    let t = p.akordy[0].t; assert.ok(t <= p.vTaktu, `${id}: předtaktí`); for (const a of p.akordy) { assert.ok(Math.abs(a.t - t) < 1e-6, `${id}: mezera v akordech`); t = a.t + a.d; assert.ok(akordTridy(a.a).length >= 3); } assert.ok(Math.abs(t - p.delka) < 1e-6, `${id}: akordy ${t}, délka ${p.delka}`);
    if (n === 'uke') for (const x of p.noty) { const h = x.struna !== undefined ? { prazec: x.m - STRUNY[x.struna] } : naHmatnik(x.m, p.otevrena); assert.ok(h && h.prazec >= 0 && h.prazec <= 12, `${id}: tón ${x.m} není na hmatníku`); }
    for (const c of Object.keys(LOUTKY)) if (c !== 'straka') assert.ok(part(c, p).every(e => Number.isFinite(e[0])), `${id}: part ${c}`);
  }
});
test('hmaty ukulele dávají tóny akordu', () => { for (const [a, v] of Object.entries(UKE_AKORDY)) { const tr = new Set(v.hmat.map((p, i) => (STRUNY[i] + p) % 12)), cil = akordTridy(a); assert.ok([...tr].every(x => cil.includes(x)), a); assert.ok(cil.includes([...tr][0]) && cil.filter(x => tr.has(x)).length >= 3, a); } });
test('hmaty kytary dávají tóny akordu a jdou chytit prsty jedné ruky', () => {
  const { struny, akordy } = STRUNNE.kytara; for (const [a, v] of Object.entries(akordy)) {
    const cil = akordTridy(a), tr = v.hmat.flatMap((p, i) => p < 0 ? [] : [(struny[i] + p) % 12]); assert.ok(v.hmat.length === 6 && v.prsty.length === 6 && tr.length >= 4, a); assert.ok(tr.every(x => cil.includes(x)), a); if (!['Bb', 'Gm'].includes(a)) assert.equal(tr[0], cil[0], `${a}: nejhlubší struna hraje základní tón`); assert.ok(new Set(tr).size >= 3, a);
    const h = v.hmat.filter(p => p > 0); assert.ok(Math.max(...h) - Math.min(...h) <= 3, a); v.hmat.forEach((p, i) => assert.equal(p > 0, v.prsty[i] > 0, `${a}: struna ${i}`)); assert.match(diagram(a, 'kytara'), /<svg/); assert.doesNotMatch(diagram(a, 'kytara'), /NaN|undefined/, a);
  }
  for (const id in PISNE) { if (PISNE[id].jen && PISNE[id].jen !== 'kytara') continue; const p = pisen(id, 'kytara'); for (const x of p.noty) { const m = x.struna !== undefined ? { prazec: x.m - struny[x.struna] } : mistoTonu('kytara', x.m); assert.ok(m && m.prazec >= 0 && m.prazec <= 7, `${id}: ${x.m}`); } }
});
test('klavírní akordy obsahují správné tóny', () => { for (const [a, v] of Object.entries(KLAVIR_AKORDY)) { assert.ok(v.tony.every(m => akordTridy(a).includes(m % 12)), a); assert.equal(v.tony.length, v.prsty.length, a); } });
test('všechny pokyny a karty jsou namluvené', () => {
  const s = new Set(JSON.parse(fs.readFileSync(path.join(W, 'hlas/seznam.json')))), t = [...Object.values(POKYNY), ...vsechnyReci()]; for (const l of Object.values(VSECHNY_LEKCE)) for (const k of l.karty || []) t.push(k.t);
  for (const x of t) { assert.ok(s.has(otisk(x)), `chybí hlas: ${x}`); assert.ok(fs.statSync(path.join(W, 'hlas', otisk(x) + '.ogg')).size > 1500, x); }
});
test('pokyny pro ukulele mají nahrávku nebo namluvenou náhradu', () => { const s = new Set(JSON.parse(fs.readFileSync(path.join(W, 'hlas/seznam.json')))); for (const [k, x] of Object.entries(POKYNY_UKE)) assert.ok(s.has(otisk(x)) || s.has(otisk(POKYNY[k])), k); });
test('tóny ukulele v aplikaci ladí na 3 centy', () => { for (let m = 60; m <= 81; m++) for (let k = 0; k < 12; k++) { const d = new Float32Array(48000); struna(d, 48000, kmitocet(m), {}); const v = vyska(d.subarray(9600, 9600 + 4096), 48000); assert.ok(v && Math.abs(v.midi - m) < 0.03, `${m}: ${v?.midi}`); } });
test('struny kytary v aplikaci ladí na 4 centy', () => { for (let m = 40; m <= 76; m += 3) for (let k = 0; k < 4; k++) { const d = new Float32Array(48000); struna(d, 48000, kmitocet(m), {}); const v = vyska(d.subarray(9600, 9600 + 8192), 48000, 72); assert.ok(v && Math.abs(v.midi - m) < 0.04, `${m}: ${v?.midi}`); } });
test('převod názvů tónů', () => { assert.equal(midi('C4'), 60); assert.equal(midi('A4'), 69); });
test('bez pedálu zmizí jen lekce a otázka o pedálu, ostatní lekce si nechají čísla', async () => {
  const { vybava } = await js('obsah.js'), { pro } = await js('teorie.js'), k6 = OSNOVA.klavir[5], puv = vybava.pedal; assert.equal(k6.lekce.length, 7); vybava.pedal = () => false;
  assert.deepEqual(k6.lekce.map(l => l.id), ['k6-1', 'k6-3', 'k6-4', 'k6-5', 'k6-6', 'k6-7']); const { TECHNIKY } = await js('trenink.js'); assert.ok(TECHNIKY.k6.every(q => k6.lekce.some(l => l.id === q.po) || q.po < 'k6'), 'každou techniku odemkne lekce, která je v osnově'); assert.ok(!pro('klavir', 5, true).some(q => q.id === 'pedal')); assert.ok(pro('klavir', 5).length > 3); vybava.pedal = puv; assert.ok(pro('klavir', 5, true).some(q => q.id === 'pedal'));
});
test('texty nemají tykání ani vykání v rozkazu', () => { const t = [...Object.values(POKYNY), ...Object.values(POKYNY_UKE), ...Object.values(VSECHNY_LEKCE).flatMap(l => (l.karty || []).flatMap(k => [k.t, k.d || '']))].join(' '); assert.doesNotMatch(t, /(?<!\p{L})(zahraj|polož|zkus|stiskni|poslouchej|podívej|zahrajte|zkuste|tvůj|tvoje|vaše)(?!\p{L})/iu); });
test('soubory zmíněné ve stylu a stránce existují', () => { for (const f of ['styl.css', 'index.html']) for (const [, u] of fs.readFileSync(path.join(W, f), 'utf8').matchAll(/(?:url\(|href="|src=")((?!data:)[\w./-]+)/g)) assert.ok(fs.existsSync(path.join(W, u)), u); });
test('všechny obrázky z kódu a stylů existují', () => {
  const W = new URL('../app/src/main/assets/web/', import.meta.url), texty = ['index.html', 'styl.css', 'material.css', ...fs.readdirSync(new URL('js/', W)).filter(f => f.endsWith('.js')).map(f => 'js/' + f)].map(f => fs.readFileSync(new URL(f, W), 'utf8')).join('\n');
  const nalez = new Set([...texty.matchAll(/grafika\/([\w/-]+)\.webp/g)].map(m => m[1])); assert.ok(nalez.size > 20); for (const f of nalez) jeSoubor(f);
  for (const k of ['legato', 'staccato']) assert.doesNotMatch(kresba(k), /NaN|undefined/, k);
  for (const s of ['jeviste', 'dlanL', 'dlanP', 'legato', 'staccato']) jeSoubor(s === 'jeviste' ? 'sceny/jeviste' : 'kresby/' + s);
});
test('průvodkyně má větu ke každé kapitole a hudebníkovi a mluví neutrálně', () => {
  for (const ks of Object.values(OSNOVA)) for (const k of ks) { assert.ok(RECI.kapitola[k.id], k.id); assert.ok(RECI.prisel[k.clen], k.clen); }
  assert.equal(RECI.hvezdy.length, 4); assert.equal(new Set(vsechnyReci()).size, vsechnyReci().length, 'věta je dvakrát');
  for (const t of vsechnyReci()) { assert.ok(t.length <= 95, `dlouhé: ${t}`); assert.doesNotMatch(t, /(?<![\p{L}])(tě|tebe|tobě|tvůj|tvoje|tvou|vy|vás|vám|váš|vaše|jsi|jste|zkus|zkuste|zahraj|zahrajte)(?![\p{L}])/iu, t); }
});
