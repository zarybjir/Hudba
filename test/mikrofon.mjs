// Hraní přes mikrofon: prohlížeč dostane místo mikrofonu nahrávku strun a hra ji musí poznat.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { server, prohlizec, hrac, KOREN } from './pomoc.mjs';
const { struna, hmatAkordu } = await import(path.join(KOREN, 'js/zvuk.js')), { pisen } = await import(path.join(KOREN, 'js/pisne.js')), { kmitocet } = await import(path.join(KOREN, 'js/nauka.js'));
const SR = 48000, slozka = fs.mkdtempSync(path.join(os.tmpdir(), 'kapela-'));

/** Udělá WAV. udalosti: [čas, midi, odchylka v centech]. Přidá šum místnosti. */
function wav(jmeno, udalosti, delka) {
  const x = new Float32Array(Math.round(delka * SR));
  for (const [t, m, centy = 0] of udalosti) { const d = new Float32Array(SR * 2); struna(d, SR, kmitocet(m) * 2 ** (centy / 1200), { jas: 0.5, utlum: 0.996, misto: 0.2 }); const o = Math.round(t * SR); for (let i = 0; i < d.length && o + i < x.length; i++) x[o + i] += d[i] * 0.35; }
  const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.max(-1, Math.min(1, v + (Math.random() - 0.5) * 0.004)) * 32000, 44 + i * 2)); const f = path.join(slozka, jmeno + '.wav'); fs.writeFileSync(f, b); return f;
}
const s = await server(); let spatne = 0;
const zprava = (jm, ok, d) => { if (!ok) spatne++; console.log(`${ok ? 'ok   ' : 'CHYBA'} ${jm}: ${d}`); };
async function otevri(f, nastroj) { const r = await prohlizec(s.url, { wav: f, mikrofon: true }); await hrac(r.p, { nastroj }); await r.p.evaluate(async () => { const z = await import('/js/zvuk.js'); await z.spustZvuk(); document.querySelector('#app').replaceChildren(); }); return r; }

/** Zahraje píseň v režimu „Pomalu“ jen z mikrofonu. */
async function zahraj(jm, id, nastroj, uprava, max) {
  const p0 = pisen(id, nastroj); let ud = [], t = 1.2;
  if (uprava === 'obe') { const { skupiny } = await import(path.join(KOREN, 'js/hrani.js')); for (const g of skupiny(p0, nastroj, uprava, true)) { g.tony.forEach(m => ud.push([t, m])); t += 0.75; } }
  else if (uprava === 'doprovod') { const { skupiny } = await import(path.join(KOREN, 'js/hrani.js')); for (const g of skupiny(p0, nastroj, uprava, true)) { hmatAkordu(nastroj, g.akord).forEach((m, i) => ud.push([t + i * 0.02, m])); t += 1.1; } }
  else for (const n of p0.noty) { ud.push([t, n.m]); t += 0.62; }
  const { b, p } = await otevri(wav(jm, ud, t + 0.8), nastroj);
  await p.evaluate(async ([id, nastroj, uprava]) => { const { Hrani } = await import('/js/hrani.js'); window.__h = new Hrani(document.querySelector('#app'), { pisen: id, nastroj, uprava }); window.__v = null; window.__h.slib.then(v => { window.__v = v; }); document.querySelector('[data-r=ceka]').click(); await (await import('/js/mikrofon.js')).zapniMikrofon(); }, [id, nastroj, uprava]);
  let ok = true; await p.waitForSelector('.konec', { timeout: max * 1000 }).catch(() => { ok = false; });
  const v = await p.evaluate(() => ({ i: window.__h.i, n: window.__h.g.length, chyb: window.__h.chyb })); zprava(jm, ok && v.chyb <= v.n * 0.15, `${v.i}/${v.n} tónů, omylů ${v.chyb}`); if (p.chyby.length) zprava(jm + ' konzole', false, p.chyby[0]); await b.close();
}
async function ladicka(centy, cekane) {
  const { b, p } = await otevri(wav('lad' + centy, [[0.2, 69, centy], [2.1, 69, centy], [4, 69, centy]], 6), 'uke');
  await p.evaluate(async () => { const { AKTIVITY } = await import('/js/aktivity.js'); AKTIVITY.ladeni(document.querySelector('#app'), { nazev: 'Ladička', volne: true }); window.__t = []; setInterval(() => window.__t.push(document.querySelector('.tonL')?.innerText.replace('\n', ' ')), 40); await (await import('/js/mikrofon.js')).zapniMikrofon(); });
  await p.waitForTimeout(5000); const t = await p.evaluate(() => window.__t); const n = t.filter(x => x?.includes(cekane)).length, jine = t.filter(x => x && !x.includes('čeká') && !x.includes('vypnutý') && !x.includes(cekane)).length; zprava(`ladička ${centy} centů`, n > 20 && n > jine * 5, `„${cekane}“ ${n}×, jinak ${jine}×`); await b.close();
}
async function ticho() { const { b, p } = await otevri(wav('ticho', [], 4), 'uke'); await p.evaluate(async () => { const { bus } = await import('/js/util.js'); window.__n = 0; for (const u of ['ton', 'uder', 'akord']) bus.na(u, () => window.__n++); await (await import('/js/mikrofon.js')).zapniMikrofon(); }); await p.waitForTimeout(4000); const n = await p.evaluate(() => window.__n); zprava('ticho v místnosti', n === 0, `${n} falešných událostí`); await b.close(); }
await Promise.all([zahraj('ukulele melodie', 'vlny', 'uke', 'melodie', 45), zahraj('ukulele akordy', 'kubo', 'uke', 'doprovod', 60), zahraj('klavír melodie', 'buchty', 'klavir', 'melodie', 45)]);
await Promise.all([zahraj('klavír akordy', 'kubo', 'klavir', 'doprovod', 45), zahraj('klavír obě ruce', 'kubo', 'klavir', 'obe', 50)]);
await Promise.all([ladicka(-30, 'natáhnout'), ladicka(0, 'naladěno'), ladicka(35, 'povolit'), ticho()]);
s.konec(); console.log(spatne ? `Selhalo: ${spatne}` : 'Mikrofon v pořádku'); process.exit(spatne ? 1 : 0);
