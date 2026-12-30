// Rozloží loutky z loutky-zdroj.js na obrysy a skupiny kloubů pro Blender. node tools/grafika/obrysy.mjs vystup.json
import { server, prohlizec } from '../../test/pomoc.mjs'; import fs from 'node:fs';
const s = await server(), { b, p } = await prohlizec(s.url), zdroj = fs.readFileSync(new URL('loutky-zdroj.js', import.meta.url), 'utf8'); await p.goto('about:blank');
const data = await p.evaluate(async zdroj => {
  const { LOUTKY, HERCI, loutka } = await import(URL.createObjectURL(new Blob([zdroj], { type: 'text/javascript' }))), ven = {};
  for (const id of [...Object.keys(LOUTKY), ...HERCI]) {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:400px'; d.innerHTML = loutka(id); document.body.append(d); const svg = d.querySelector('svg'), inv = svg.getScreenCTM().inverse(), casti = [];
    svg.querySelectorAll('path,ellipse,circle,rect,line').forEach(e => {
      const c = getComputedStyle(e); if (c.fill === 'rgb(13, 20, 48)' || c.stroke === 'rgb(13, 20, 48)') return;
      const n = e.getTotalLength(), k = Math.max(16, Math.min(260, Math.round(n / 1.4))), M = inv.multiply(e.getScreenCTM()), t = [[]]; let m = null;
      for (let i = 0; i < k; i++) { const q = e.getPointAtLength(n * i / k); if (m && Math.hypot(q.x - m.x, q.y - m.y) > n / k * 1.6 + .5) t.push([]); m = q; const r = q.matrixTransform(M); t.at(-1).push([+r.x.toFixed(2), +r.y.toFixed(2)]); }
      const kl = []; for (let g = e.closest('.kl'); g; g = g.parentElement.closest('.kl')) kl.unshift([...svg.querySelectorAll('.kl')].indexOf(g));
      casti.push({ t: t.filter(x => x.length > 2), fill: c.fill, stroke: c.stroke, w: parseFloat(c.strokeWidth) * Math.hypot(M.a, M.b), op: +c.opacity, so: +c.strokeOpacity, kl, oko: !!e.closest('.oko'), fp: e.tagName === 'path' });
    });
    ven[id] = { vb: svg.getAttribute('viewBox'), klouby: [...svg.querySelectorAll('.kl')].map(g => g.getAttribute('style')), casti }; d.remove();
  }
  return ven;
}, zdroj);
fs.writeFileSync(process.argv[2], JSON.stringify(data)); console.log(Object.entries(data).map(([k, v]) => `${k}:${v.casti.length}/${v.klouby.length}`).join(' '), data.liska.vb); await b.close(); s.konec();
