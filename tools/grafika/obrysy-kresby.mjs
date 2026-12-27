// Rozloží kresby z js/kresby.js na barevné obrysy pro Blender. node tools/grafika/obrysy-kresby.mjs vystup.json
import { server, prohlizec } from '../../test/pomoc.mjs'; import fs from 'node:fs';
const s = await server(), { b, p } = await prohlizec(s.url);
p.on('console', m => console.log(m.text())); const data = await p.evaluate(async () => {
  const { obsahKresby, souborKresby, ruka } = await import('/js/kresby.js'), { OSNOVA } = await import('/js/obsah.js'), klice = new Set(['legato', 'staccato']), ven = {};
  for (const n in OSNOVA) for (const k of OSNOVA[n]) for (const l of k.lekce) for (const c of l.karty || []) klice.add(c.k);
  const zdroje = [...klice].map(k => [souborKresby(k), obsahKresby(k), '0 0 640 360']); for (const l of [true, false]) zdroje.push([l ? 'dlanL' : 'dlanP', ruka(l, false), '-100 -160 200 280']);
  for (const [id, obsah, vb] of zdroje) {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:640px'; d.innerHTML = `<svg class="kresba" viewBox="${vb}" style="width:640px;height:auto">${obsah}</svg>`; document.body.append(d); const svg = d.querySelector('svg'), inv = svg.getScreenCTM().inverse(), casti = [];
    svg.querySelectorAll('path:not(.dotek),ellipse,circle,rect,line').forEach(e => {
      const c = getComputedStyle(e), M = inv.multiply(e.getScreenCTM()), w = parseFloat(c.strokeWidth) * Math.hypot(M.a, M.b); if (c.fill === 'rgb(13, 20, 48)' || c.stroke === 'rgb(13, 20, 48)' || c.strokeDasharray !== 'none') return;
      const jenCara = c.fill === 'none' || e.tagName === 'line'; if (jenCara && (c.stroke === 'none' || !w)) return;
      const n = e.getTotalLength(), k = Math.max(16, Math.min(220, Math.round(n / 2))), t = [[]]; let m = null; if (!n) return;
      for (let i = 0; i <= k; i++) { const q = e.getPointAtLength(n * i / k); if (m && Math.hypot(q.x - m.x, q.y - m.y) > n / k * 1.6 + .5) t.push([]); if (i === k && !jenCara && t.length === 1 && Math.hypot(q.x - e.getPointAtLength(0).x, q.y - e.getPointAtLength(0).y) < .5) break; m = q; const r = q.matrixTransform(M); t.at(-1).push([+r.x.toFixed(2), +r.y.toFixed(2)]); }
      // Rovná čára bez fill="none" má výplň s nulovou plochou, vidět je z ní jen tah.
      const plocha = q => Math.abs(q.reduce((a, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return a + x * v - u * y; }, 0)) / 2, rovna = t.every(q => plocha(q) < Math.max(1, n * 0.02)); if (rovna && !jenCara && (c.stroke === 'none' || !w)) return;
      casti.push({ t: t.filter(x => x.length > 1), f: jenCara || rovna ? null : c.fill, s: c.stroke, w, o: +c.opacity * +c.fillOpacity });
      // Vyplněný tvar s barevným obrysem (duté noty): obrys jako druhý díl.
      if (!jenCara && !rovna && c.stroke !== 'none' && w > 1.5 && !/^rgb\((2[3-5]\d), (2[2-5]\d), /.test(c.stroke) && c.stroke !== c.fill) { casti.push({ t: t.map(q => [...q, q[0], q[1]]), f: null, s: c.stroke, w, o: 1 }); ven.obrysy = (ven.obrysy || new Set()).add(id); }
    });
    ven[id] = { vb, casti }; d.remove();
  }
  if (ven.obrysy) { console.log('S obrysem: ' + [...ven.obrysy].join(' ')); delete ven.obrysy; }
  return ven;
});
fs.writeFileSync(process.argv[2], JSON.stringify(data)); const barvy = new Set(Object.values(data).flatMap(v => v.casti.map(c => c.f || c.s)));
console.log(Object.keys(data).length, 'kreseb', Object.values(data).reduce((a, v) => a + v.casti.length, 0), 'tvarů'); console.log([...barvy].filter(x => !/^rgb\(/.test(x)), Object.entries(data).flatMap(([k, v]) => v.casti.filter(c => c.o < 1).map(c => k + c.o)).slice(0, 12)); await b.close(); s.konec();
