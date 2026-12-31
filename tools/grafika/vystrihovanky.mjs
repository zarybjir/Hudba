// Z předlohy loutek udělá díly k vystřižení: tělo a každý pohyblivý díl zvlášť, s místem pro nýtek.
// node tools/grafika/vystrihovanky.mjs → app/src/main/assets/web/js/vystrihovanky-data.js
import fs from 'node:fs';
import { LOUTKY, loutka } from './loutky-zdroj.js';
const STIN = /<(path|ellipse|rect|circle)\b[^>]*(?:fill|stroke)="#0d1430"[^>]*\/>/g, SPONA = /<circle [^>]*fill="#D9A32B"\/><circle [^>]*fill="#FFE9A8"\/>/g;
const cisty = s => s.replace(STIN, '').replace(SPONA, '').replace(/ stroke="#fff" stroke-opacity="\.3" stroke-width="1"/g, '').replace(/ transform="\s*"/g, '').replace(/<g class="oko"[^>]*>/g, '<g data-oko="1">').replace(/\s+\/>/g, '/>');
const ven = {};
for (const id of Object.keys(LOUTKY)) {
  const s = loutka(id), uvnitr = s.slice(s.indexOf('<g class="telo">') + 16, s.lastIndexOf('</g></svg>')); let telo = '', i = 0, pred = 0; const dily = [];
  // Skupiny kloubů nejvyšší úrovně jsou samostatné díly, vnořené (spodní zobák) zůstávají v nich.
  while (i < uvnitr.length) {
    const k = uvnitr.indexOf('<g class="kl"', i); if (k < 0) { telo += uvnitr.slice(i); break; } telo += uvnitr.slice(i, k); let j = k, h = 0; const re = /<g\b[^>]*>|<\/g>/g; re.lastIndex = k;
    for (let m; (m = re.exec(uvnitr));) { h += m[0] === '</g>' ? -1 : 1; if (!h) { j = re.lastIndex; break; } }
    const cast = uvnitr.slice(k, j), [, x, y] = /--x:([\d.-]+)px;--y:([\d.-]+)px/.exec(cast); dily.push({ x: +x, y: +y, za: !cisty(telo).trim(), s: cisty(cast.slice(cast.indexOf('>') + 1, -4)).replace(/<g class="kl"[^>]*>/g, '<g>') }); i = j;
  }
  // Medvědovy uši jsou ve hře za hlavou samostatně, na papíře patří k ní.
  let T = cisty(telo); if (id === 'medved') { const usi = T.match(/<ellipse[^>]* cy="4[45]"[^>]*\/>/g).join(''); T = T.replace(/<ellipse[^>]* cy="4[45]"[^>]*\/>/g, ''); dily[0].s = usi + dily[0].s; }
  ven[id] = { telo: T, dily };
}
fs.writeFileSync(new URL('../../app/src/main/assets/web/js/vystrihovanky-data.js', import.meta.url), '// Vytvořil tools/grafika/vystrihovanky.mjs, neupravovat ručně.\nexport const STRIHY = ' + JSON.stringify(ven) + ';\n');
console.log(Object.entries(ven).map(([k, v]) => `${k}:${v.dily.length}${v.dily.some(d => d.za) ? ' za' : ''}`).join(', '));
