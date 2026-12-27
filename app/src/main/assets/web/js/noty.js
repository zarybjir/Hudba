// Notová osnova jako SVG.
import { stupen, cerna, barva, nazev, trida } from './nauka.js';
const G_KLIC = '\u{1D11E}', F_KLIC = '\u{1D122}';
/**
 * noty: [{m, d, stav, jmeno}] nebo [{m: null, d}] pro pomlku a {cara: true} pro taktovou čáru.
 * vyska v px odpovídá výšce celého obrázku; mezera linek je 10 jednotek.
 */
export function osnova(noty, { klic = 'G', sirka = 420, barevne = true, jmena = false, becka = false, takt = null, trida: tr = '' } = {}) {
  const dolni = klic === 'G' ? 37 : 25, y = s => 80 - (s - dolni) * 5, V = 128;
  let s = '';
  for (let i = 0; i < 5; i++) s += `<path d="M8 ${40 + i * 10}H${sirka - 8}" stroke="#4b5578" stroke-width="1.300"/>`;
  s += klic === 'G' ? `<text x="12" y="80" class="klic" font-size="40">${G_KLIC}</text>` : `<text x="14" y="80" class="klic" font-size="40">${F_KLIC}</text>`;
  let x0 = 62;
  if (takt) { s += `<text x="56" y="59" class="takt">${takt[0]}</text><text x="56" y="79" class="takt">${takt[1]}</text>`; x0 = 84; }
  const vah = noty.map(n => n.cara ? 0.45 : 0.75 + Math.sqrt(n.d || 1) * 0.45), sum = vah.reduce((a, b) => a + b, 0) || 1, k = (sirka - x0 - 14) / sum;
  let x = x0;
  noty.forEach((n, i) => {
    const w = vah[i] * k, c = x + Math.min(w * 0.5, 30); x += w;
    if (n.cara) { s += `<path d="M${c} 40V80" stroke="#4b5578" stroke-width="1.500"/>`; return; }
    if (n.m === null) { s += n.d >= 2 ? `<rect x="${c - 7}" y="55" width="14" height="5" fill="#1a2138"/>` : n.d >= 1 ? `<path d="M${c - 3} 47 l7 9 q-6 5 1 13 q-9 -4 -7 5" fill="none" stroke="#1a2138" stroke-width="3" stroke-linecap="round"/>` : `<circle cx="${c - 3}" cy="55" r="3" fill="#1a2138"/><path d="M${c - 3} 57 q6 2 8 -4 l-5 18" fill="none" stroke="#1a2138" stroke-width="2"/>`; return; }
    const zdvih = cerna(n.m), dolu = zdvih && (becka || trida(n.m) === 10), st = stupen(n.m) + (zdvih && dolu ? 1 : 0), yy = y(st);
    const f = n.stav === 'hotovo' ? '#9aa3bd' : barevne ? barva(n.m) : '#1a2138', nahoru = st < dolni + 4;
    for (let l = dolni - 2; l >= st; l -= 2) s += `<path d="M${c - 12} ${y(l)}h24" stroke="#4b5578" stroke-width="1.500"/>`;
    for (let l = dolni + 10; l <= st; l += 2) s += `<path d="M${c - 12} ${y(l)}h24" stroke="#4b5578" stroke-width="1.500"/>`;
    if (n.stav === 'ted') s += `<rect x="${c - 15}" y="12" width="30" height="104" rx="9" fill="#F9D56B" opacity=".5"/>`;
    const zakl = n.d >= 4 ? 4 : n.d >= 2 ? 2 : n.d >= 1 ? 1 : n.d >= 0.5 ? 0.5 : 0.25, tecka = Math.abs(n.d - zakl * 1.5) < 0.01;
    if (zdvih) s += `<text x="${c - 21}" y="${yy + 5.500}" class="posuvka">${dolu ? '♭' : '♯'}</text>`;
    s += `<ellipse cx="${c}" cy="${yy}" rx="6.600" ry="4.700" transform="rotate(-20 ${c} ${yy})" fill="${zakl >= 2 ? '#fff' : f}" stroke="${f}" stroke-width="${zakl >= 2 ? 2.4 : 1}"/>`;
    if (zakl < 4) {
      const sx = nahoru ? c + 6 : c - 6, sy = nahoru ? yy - 32 : yy + 32;
      s += `<path d="M${sx} ${yy + (nahoru ? -2 : 2)}V${sy}" stroke="${f}" stroke-width="2"/>`;
      for (let q = 0; q < (zakl === 0.5 ? 1 : zakl === 0.25 ? 2 : 0); q++) { const o = nahoru ? q * 8 : -q * 8; s += `<path d="M${sx} ${sy + o}q2 ${nahoru ? 9 : -9} 9 ${nahoru ? 12 : -12}q2 ${nahoru ? 5 : -5} -1 ${nahoru ? 9 : -9}" fill="none" stroke="${f}" stroke-width="2.200" stroke-linecap="round"/>`; }
    }
    if (tecka) s += `<circle cx="${c + 12}" cy="${yy - (st % 2 === dolni % 2 ? 4 : 0)}" r="2" fill="${f}"/>`;
    if (jmena || n.jmeno) s += `<text x="${c}" y="124" class="jm" fill="${f}">${nazev(n.m)}</text>`;
  });
  return `<svg class="osnova ${tr}" viewBox="0 0 ${sirka} ${V}" aria-hidden="true">${s}</svg>`;
}
