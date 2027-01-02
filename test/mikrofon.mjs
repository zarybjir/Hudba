// Hraní přes mikrofon: prohlížeč dostane místo mikrofonu nahrávku strun a hra ji musí poznat.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { server, prohlizec, hrac, KOREN } from './pomoc.mjs';
const { struna, hmatAkordu } = await import(path.join(KOREN, 'js/zvuk.js')), { pisen } = await import(path.join(KOREN, 'js/pisne.js')), { kmitocet, STRUNNE } = await import(path.join(KOREN, 'js/nauka.js'));
const SR = 48000, slozka = fs.mkdtempSync(path.join(os.tmpdir(), 'kapela-'));

/** Udělá WAV. udalosti: [čas, midi, odchylka v centech]. Přidá šum místnosti. */
function wav(jmeno, udalosti, delka, zisk = 0.35, sum = 0.002) {
  const x = new Float32Array(Math.round(delka * SR));
  for (const [t, m, centy = 0] of udalosti) { const d = new Float32Array(SR * 2); struna(d, SR, kmitocet(m) * 2 ** (centy / 1200), { jas: 0.5, utlum: 0.996, misto: 0.2 }); const o = Math.round(t * SR); for (let i = 0; i < d.length && o + i < x.length; i++) x[o + i] += d[i] * zisk; }
  const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.max(-1, Math.min(1, v + (Math.random() - 0.5) * 2 * sum)) * 32000, 44 + i * 2)); const f = path.join(slozka, jmeno + '.wav'); fs.writeFileSync(f, b); return f;
}
// node test/mikrofon.mjs [část názvu zkoušky]
const s = await server(), jen = process.argv[2]; let spatne = 0;
const zprava = (jm, ok, d) => { if (!ok) spatne++; console.log(`${ok ? 'ok   ' : 'CHYBA'} ${jm}: ${d}`); };
async function otevri(f, nastroj) { const r = await prohlizec(s.url, { wav: f, mikrofon: true }); await hrac(r.p, { nastroj }); await r.p.evaluate(async () => { const z = await import('/js/zvuk.js'); await z.spustZvuk(); document.querySelector('#app').replaceChildren(); }); return r; }

/** Zahraje píseň v režimu „Pomalu“ jen z mikrofonu. */
async function zahraj(jm, id, nastroj, uprava, max, zisk, sum) {
  if (jen && !jm.includes(jen)) return;
  const p0 = pisen(id, nastroj, uprava); let ud = [], t = 1.2;
  if (uprava === 'obe') { const { skupiny } = await import(path.join(KOREN, 'js/hrani.js')); for (const g of skupiny(p0, nastroj, uprava, true)) { g.tony.forEach(m => ud.push([t, m])); t += 0.75; } }
  else if (uprava === 'doprovod') { const { skupiny } = await import(path.join(KOREN, 'js/hrani.js')); for (const g of skupiny(p0, nastroj, uprava, true)) { hmatAkordu(nastroj, g.akord).forEach((m, i) => ud.push([t + i * 0.02, m])); t += 1.1; } }
  else for (const n of p0.noty) { ud.push([t, n.m]); t += 0.62; }
  const { b, p } = await otevri(wav(jm, ud, t + 0.8, zisk, sum), nastroj);
  await p.evaluate(async ([id, nastroj, uprava]) => { const { Hrani } = await import('/js/hrani.js'), { STRUNNE } = await import('/js/nauka.js'); (await import('/js/mikrofon.js')).mik.dolni = STRUNNE[nastroj]?.dolni ?? 21; window.__h = new Hrani(document.querySelector('#app'), { pisen: id, nastroj, uprava }); window.__v = null; window.__h.slib.then(v => { window.__v = v; }); document.querySelector('[data-r=ceka]').click(); await (await import('/js/mikrofon.js')).zapniMikrofon(); }, [id, nastroj, uprava]);
  let ok = true; await p.waitForSelector('.konec', { timeout: max * 1000 }).catch(() => { ok = false; });
  const v = await p.evaluate(() => ({ i: window.__h.i, n: window.__h.g.length, chyb: window.__h.chyb })); zprava(jm, ok && v.chyb <= v.n * 0.15, `${v.i}/${v.n} tónů, omylů ${v.chyb}`); if (p.chyby.length) zprava(jm + ' konzole', false, p.chyby[0]); await b.close();
}
async function ladicka(centy, cekane, nastroj = 'uke', m = 69) {
  if (jen && !'ladička'.includes(jen)) return;
  const { b, p } = await otevri(wav('lad' + centy + m, [[0.2, m, centy], [2.1, m, centy], [4, m, centy]], 6), nastroj);
  await p.evaluate(async n => { const { AKTIVITY } = await import('/js/aktivity.js'); AKTIVITY.ladeni(document.querySelector('#app'), { nazev: 'Ladička', volne: true }, n); window.__t = []; setInterval(() => window.__t.push(document.querySelector('.tonL')?.innerText.replace('\n', ' ')), 40); await (await import('/js/mikrofon.js')).zapniMikrofon(); }, nastroj);
  await p.waitForTimeout(5000); const t = await p.evaluate(() => window.__t); const n = t.filter(x => x?.includes(cekane)).length, jine = t.filter(x => x && !x.includes('čeká') && !x.includes('vypnutý') && !x.includes('poslouchá') && !x.includes('zapíná') && !x.includes(cekane)).length; zprava(`ladička ${nastroj} ${m}, ${centy} centů`, n > 20 && n > jine * 5, `„${cekane}“ ${n}×, jinak ${jine}×`); await b.close();
}
/** Vedené ladění z tréninku: všechny struny po sobě, tiše nebo v hluku. */
async function vedene(jm, zisk, sum, nastroj = 'uke') {
  if (jen && !jm.includes(jen)) return; const STR = STRUNNE[nastroj].struny, N = STR.length;
  const { b, p } = await otevri(wav('vedene' + nastroj + zisk, STR.flatMap((m, i) => [[1.6 + i * 3.4, m], [2.9 + i * 3.4, m]]), 2 + N * 3.4, zisk, sum), nastroj);
  await p.evaluate(async n => { const M = await import('/js/mikrofon.js'); const { AKTIVITY } = await import('/js/aktivity.js'); await M.zapniMikrofon(); window.__v = null; AKTIVITY.ladeni(document.querySelector('#app'), { typ: 'ladeni', nazev: 'Ladění' }, n).then(v => { window.__v = v; }); }, nastroj);
  await p.waitForFunction(n => window.__v !== null || document.querySelectorAll('.struny4 .ma').length === n, N, { timeout: 45000 }).catch(() => {}); const n = await p.evaluate(n => document.querySelectorAll('.struny4 .ma').length || (window.__v ? n : 0), N); zprava(jm, n === N && !p.chyby.length, `${n} z ${N} strun, ${p.chyby[0] || 'bez chyb'}`); await b.close();
}
/** Ladička řekne, proč neposlouchá, zapne mikrofon, pozná cizí strunu a probere němý proud. */
async function stavy() {
  if (jen && !'ladička'.includes(jen)) return;
  const { b, p } = await otevri(wav('cizi', [[0.3, 69], [1.6, 69]], 3), 'uke'), T = () => p.$eval('.tonL small', e => e.textContent), ceka = async t => { await p.waitForFunction(t => document.querySelector('.tonL small')?.textContent.includes(t), t, { timeout: 7000 }).catch(() => {}); return (await T()).includes(t); };
  await p.evaluate(async () => { const { AKTIVITY } = await import('/js/aktivity.js'); AKTIVITY.ladeni(document.querySelector('#app'), { typ: 'ladeni', nazev: 'Ladění' }); }); zprava('ladička bez mikrofonu', await ceka('mikrofon je vypnutý') && await p.isVisible('.zapM'), await T());
  await p.click('.zapM'); zprava('zapnutí mikrofonu z ladičky', await ceka('zní struna A, na řadě je G') && !await p.isVisible('.zapM'), await T());
  const v = await p.evaluate(async () => { const M = await import('/js/mikrofon.js'), puv = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); M.vypniMikrofon(); let n = 0; navigator.mediaDevices.getUserMedia = async o => { n++; return o.audio === true ? puv(o) : new AudioContext().createMediaStreamDestination().stream; }; await M.zapniMikrofon(); await new Promise(r => setTimeout(r, 4500)); return { n, zapnuty: M.mik.zapnuty, mrtvy: M.mik.mrtvy, hladina: M.mik.hladina }; });
  zprava('němý mikrofon se otevře jinak', v.n === 2 && v.zapnuty && !v.mrtvy && v.hladina > 0, JSON.stringify(v)); if (p.chyby.length) zprava('ladička konzole', false, p.chyby[0]); await b.close();
}
/** Minihra jen z mikrofonu. Nahrávka hraje pořád dokola ve stálém tempu, hra dostane kroky přesně na její tóny. */
async function minihra(id, nastroj, tony, D = 1.2, akordy = null) {
  const jm = `minihra ${id} ${nastroj}`; if (jen && !jm.includes(jen)) return; const N = (akordy || tony).length;
  const { b, p } = await otevri(wav('hra' + id + nastroj, akordy ? akordy.flatMap((a, i) => hmatAkordu(nastroj, a).map((m, j) => [0.05 + i * D + j * 0.015, m])) : tony.map((m, i) => [0.05 + i * D, m]), N * D), nastroj);
  await p.evaluate(async ([id, n, tony, D, N, akordy]) => {
    const { bus } = await import('/js/util.js'), M = await import('/js/mikrofon.js'), { minihra, minihraTed } = await import('/js/arena.js'), st = await import('/js/stav.js'), { STRUNNE } = await import('/js/nauka.js'), ud = []; st.stav().pruvodce = false; M.mik.dolni = STRUNNE[n]?.dolni ?? 21; window.V = undefined;
    const o = bus.na('ton', e => ud.push(e)); await M.zapniMikrofon(); if (!akordy) { await new Promise(r => setTimeout(r, N * D * 1000 + 1500)); } o();
    minihra(document.querySelector('#app'), id, n, { uroven: 0 }).then(v => { window.V = v; }); const A = window.A = minihraTed.A; A.start(); if (akordy) return;
    // Podle zaslechnutých tónů se najde, kdy v nahrávce co zní.
    const t0 = ud.map(e => { let nej = null; for (let i = 0; i < N; i++) { const z = e.t - i * D, sh = ud.filter(q => { const k = Math.round((q.t - z) / D); return Math.abs(q.t - z - k * D) < 0.12 && tony[((k % N) + N) % N] === q.m; }).length; if (!nej || sh > nej[1]) nej = [z, sh]; } return nej; }).sort((x, y) => y[1] - x[1])[0][0];
    let k = Math.ceil((A.z + 1.6 - t0) / D); A.q.kroky.splice(10); A.celkem = 10; for (const q of A.q.kroky) { q.s = t0 + k * D - A.z + (id === 'racek' ? 0.7 : 0); q.m = tony[((k % N) + N) % N]; k++; }
  }, [id, nastroj, tony, D, N, akordy]);
  await p.waitForFunction(() => window.A.hotovo >= window.A.celkem || window.V !== undefined, null, { timeout: 60000 }).catch(() => {}); const v = await p.evaluate(() => [window.A.dobre, window.A.celkem, window.A.navic]); zprava(jm, v[0] >= v[1] - 1 && v[2] <= 2 && !p.chyby.length, `${v[0]} z ${v[1]}, navíc ${v[2]} ${p.chyby[0] || ''}`); await b.close();
}
async function ticho() { if (jen && jen !== 'ticho') return; const { b, p } = await otevri(wav('ticho', [], 4), 'uke'); await p.evaluate(async () => { const { bus } = await import('/js/util.js'); window.__n = 0; for (const u of ['ton', 'uder', 'akord']) bus.na(u, () => window.__n++); await (await import('/js/mikrofon.js')).zapniMikrofon(); }); await p.waitForTimeout(4000); const n = await p.evaluate(() => window.__n); zprava('ticho v místnosti', n === 0, `${n} falešných událostí`); await b.close(); }
await Promise.all([zahraj('ukulele melodie', 'vlny', 'uke', 'melodie', 45), zahraj('ukulele akordy', 'kubo', 'uke', 'doprovod', 60), zahraj('klavír melodie', 'buchty', 'klavir', 'melodie', 45)]);
await Promise.all([zahraj('klavír akordy', 'kubo', 'klavir', 'doprovod', 45), zahraj('klavír obě ruce', 'kubo', 'klavir', 'obe', 50)]);
await Promise.all([vedene('vedené ladění', 0.35), vedene('vedené ladění potichu', 0.012, 0.0004), stavy()]);
await Promise.all([zahraj('ukulele potichu', 'vlny', 'uke', 'melodie', 45, 0.015, 0.0004), vedene('vedené ladění v hluku', 0.1, 0.02)]);
await Promise.all([ladicka(-30, 'natáhnout'), ladicka(0, 'naladěno'), ladicka(35, 'povolit'), ticho()]);
await Promise.all([zahraj('kytara melodie', 'sestvln', 'kytara', 'melodie', 50), zahraj('kytara prsty', 'oda', 'kytara', 'melodie', 50), zahraj('kytara akordy', 'kubo', 'kytara', 'doprovod', 60)]);
await Promise.all([vedene('kytara vedené ladění', 0.35, 0.002, 'kytara'), ladicka(-30, 'natáhnout', 'kytara', 40), ladicka(0, 'naladěno', 'kytara', 45)]);
await Promise.all([minihra('zajic', 'uke', [60, 64, 69, 64]), minihra('jablka', 'kytara', [55, 59, 64, 59, 55, 64]), minihra('drak', 'klavir', [60, 62, 64, 62, 60, 64])]);
await Promise.all([minihra('racek', 'uke', [60, 69, 64, 69, 60, 64], 1.6), minihra('zajic', 'kytara', [55, 59, 64, 40]), minihra('vlak', 'uke', null, 1.7, ['C', 'Am'])]);
s.konec(); console.log(spatne ? `Selhalo: ${spatne}` : 'Mikrofon v pořádku'); process.exit(spatne ? 1 : 0);
