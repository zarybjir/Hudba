// Vystřihovánky: zvířátka z kapely k vytištění. Stránka A4 se skládá na plátně a ukládá jako PDF, nic neopouští zařízení.
import { STRIHY } from './vystrihovanky-data.js';
import { LOUTKY } from './loutky.js';
import { OSNOVA } from './obsah.js';

const DPI = 200, A4 = [Math.round(8.2677 * DPI), Math.round(11.6929 * DPI)], MM = DPI / 25.4, INK = '#2a2440';
export const PORADI = ['straka', ...[0, 1, 2, 3, 4, 5].flatMap(i => Object.values(OSNOVA).map(k => k[i].clen))];
const JM = { uke: 'ukulele', kytara: 'kytara', klavir: 'klavír' };
/** Straka je k dispozici hned, vlastní postavička taky. Ostatní přijdou s hudebníkem, kterého přivede koncert na konci kapitoly. */
export const odemcena = (p, id) => id === 'straka' || id === p.tvar || p.clenove.includes(id);
export const odkud = id => { for (const [n, K] of Object.entries(OSNOVA)) { const i = K.findIndex(k => k.clen === id); if (i >= 0) return `${JM[n]}, ${i + 1}. kapitola`; } return ''; };

const svg = (vnitrek, [x, y, w, v], sir, vys) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${v}" width="${sir}" height="${vys}">${vnitrek}</svg>`;
const obraz = async s => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await i.decode(); return i; };
/** Podoba k vybarvení: bílé plochy s tmavým obrysem. Široké tahy (nohy, ruce) dostanou obrys dvojím tahem. */
export function obrysy(s) {
  const d = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${s}</svg>`, 'image/svg+xml').documentElement;
  for (const e of [...d.querySelectorAll('path,ellipse,circle,rect')]) {
    if (e.closest('[data-oko]')) continue; const sir = +e.getAttribute('stroke-width') || 0; e.removeAttribute('opacity');
    if (e.getAttribute('fill') === 'none') { if (sir > 3.2) { const z = e.cloneNode(); z.setAttribute('stroke', INK); z.setAttribute('stroke-width', sir); e.before(z); e.setAttribute('stroke', '#fff'); e.setAttribute('stroke-width', sir - 2.4); } else { e.setAttribute('stroke', INK); e.setAttribute('stroke-width', 1.3); } }
    else { e.setAttribute('fill', '#fff'); e.setAttribute('stroke', INK); e.setAttribute('stroke-width', 1.3); e.setAttribute('stroke-linejoin', 'round'); }
  }
  return d.innerHTML;
}
function ramec(s) {
  const o = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); o.setAttribute('viewBox', '0 0 240 240'); o.style.cssText = 'position:fixed;left:-999px;top:0;width:240px;height:240px'; o.innerHTML = `<g>${s}</g>`; document.body.append(o);
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const M0 = o.getScreenCTM().inverse();
  for (const e of o.querySelectorAll('path,ellipse,circle,rect')) { const q = e.getBBox(), M = M0.multiply(e.getScreenCTM()), t = e.getAttribute('fill') === 'none' ? (+e.getAttribute('stroke-width') || 1) / 2 : 0; for (const [x, y] of [[q.x, q.y], [q.x + q.width, q.y], [q.x, q.y + q.height], [q.x + q.width, q.y + q.height]]) { const r = new DOMPoint(x, y).matrixTransform(M); a = Math.min(a, r.x - t); b = Math.min(b, r.y - t); c = Math.max(c, r.x + t); d = Math.max(d, r.y + t); } }
  o.remove(); return [a, b, c - a, d - b];
}
/** Rozmístí obdélníky na plochu: největší první, každý co nejvýš a co nejvíc vlevo. Vrací null, když se nevejdou. */
export function rozmisti(casti, W, H) {
  const hot = [];
  for (const c of casti.map((q, i) => ({ ...q, i })).sort((a, b) => b.w * b.v - a.w * a.v)) {
    let nej = null;
    for (const [w, v, oto] of [[c.w, c.v, false], [c.v, c.w, true]]) for (let y = 0; y + v <= H && (!nej || y < nej.y); y += 8) for (let x = 0; x + w <= W; x += 8) { const s = hot.find(q => x < q.x + q.w && x + w > q.x && y < q.y + q.v && y + v > q.y); if (s) { x = Math.max(x, Math.floor((s.x + s.w) / 8) * 8); continue; } nej = { i: c.i, x, y, w, v, oto }; break; }
    if (!nej) return null; hot.push(nej);
  }
  return hot.sort((a, b) => a.i - b.i);
}
/** Krytí předlohy v rastru 1 bod na jednotku. */
async function kryti(s) { const c = document.createElement('canvas'); c.width = 260; c.height = 260; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(await obraz(svg(s, [-20, -10, 260, 260], 260, 260)), 0, 0); const d = x.getImageData(0, 0, 260, 260).data; return (px, py) => d[((Math.round(py) + 10) * 260 + Math.round(px) + 20) * 4 + 3] > 200; }
/** Místo pro nýtek: co nejblíž kloubu, ale uvnitř obou dílů, aby se papír u okraje neprotrhl. */
async function nytek(telo, d) {
  const dil = await kryti(d.s), u = (x, y, r) => { for (let i = 0; i < 12; i++) { const a = x + r * Math.cos(i * Math.PI / 6), b = y + r * Math.sin(i * Math.PI / 6); if (!telo(a, b) || !dil(a, b)) return false; } return telo(x, y) && dil(x, y); };
  for (const r of [5.5, 4.5, 3.5, 2.5]) for (let v = 0; v <= 22; v += 1) for (let i = 0; i < (v ? 24 : 1); i++) { const x = d.x + v * Math.cos(i * Math.PI / 12), y = d.y + v * Math.sin(i * Math.PI / 12); if (u(x, y, r)) return [x, y]; }
  // Hlava se s tělem nepřekrývá: tělo dostane krček, který vede pod ni.
  const blizko = (f, r) => { for (let v = 0; v <= 40; v++) for (let i = 0; i < (v ? 24 : 1); i++) { const x = d.x + v * Math.cos(i * Math.PI / 12), y = d.y + v * Math.sin(i * Math.PI / 12); let ok = f(x, y); for (let k = 0; ok && k < 12; k++) ok = f(x + r * Math.cos(k * Math.PI / 6), y + r * Math.sin(k * Math.PI / 6)); if (ok) return [x, y]; } return [d.x, d.y]; };
  const m = blizko(dil, 6.5), t = blizko(telo, 7); return [...m, `<path d="M${t[0]} ${t[1] + 4} L${m[0]} ${m[1]}" fill="none" stroke="#e6dac0" stroke-width="19" stroke-linecap="round"/>`];
}
/** Díly: tělo je první, ostatní mají písmeno nýtku. */
async function dilyStrihu(id) {
  const S0 = STRIHY[id], telo = await kryti(S0.telo), P = 'ABCDEFGH', S = { telo: S0.telo, dily: await Promise.all(S0.dily.map(async d => { const [x, y, krk = ''] = await nytek(telo, d); return { ...d, x, y, krk }; })) }; S.telo = S.dily.map(d => d.krk).join('') + S.telo; return [{ s: S.telo, nyty: S.dily.map((d, i) => [d.x, d.y, P[i]]) }, ...S.dily.map((d, i) => ({ s: d.s, nyty: [[d.x, d.y, P[i]]] }))].map(d => ({ ...d, r: ramec(d.s) }));
}
/** Celá postavička pohromadě, díly za tělem jdou první. */
export const slozena = (id, barevna = true) => { const S = STRIHY[id], s = [...S.dily.filter(d => d.za).map(d => d.s), S.telo, ...S.dily.filter(d => !d.za).map(d => d.s)].join(''); return barevna ? s : obrysy(s); };
export const NAVOD = ['Vytisknout na tvrdší papír, nejlépe 160 až 200\u00a0g.', 'Vystřihnout všechny díly podle šedé čáry.', 'Propíchnout kolečka s písmeny, stejná písmena patří na sebe.', 'Spojit díly papírovými nýtky, aby se hýbaly.', 'Zezadu přilepit špejli a loutka může hrát.'];

/** Nástroj, který stojí vedle zvířátka, nemá nýtek a lepí se. */
const LEPI = ['chobotnice', 'plamenak', 'jelen'];

/** Nakreslí stránku A4. Vrací plátno, měřítko v milimetrech na jednotku předlohy a kontrolu nýtků. */
export async function stranka(id, barevna = true) {
  const c = document.createElement('canvas'), [W, H] = A4; c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); await Promise.all([document.fonts.load('90px Bagel'), document.fonts.load('30px Andika')]);
  const okraj = 12 * MM, leva = okraj, sirka = W - 2 * okraj, y0 = 30 * MM, vyska = H - y0 - 66 * MM, D = await dilyStrihu(id), OB = 2.2 * MM, mez = 2 * MM;
  let s = MM * 1.05, R; for (; s > 1; s *= 0.97) { R = rozmisti(D.map(d => ({ w: d.r[2] * s + 2 * OB + mez, v: d.r[3] * s + 2 * OB + mez })), sirka, vyska); if (R) break; }
  const dole = Math.max(...R.map(q => q.y + q.v)), vpravo = Math.max(...R.map(q => q.x + q.w)), dx = leva + (sirka - vpravo) / 2, dy = y0 + (vyska - dole) / 2;
  for (const [i, d] of D.entries()) {
    const q = R[i], w = d.r[2] * s, v = d.r[3] * s, im = await obraz(svg(barevna ? d.s : obrysy(d.s), d.r, Math.ceil(w), Math.ceil(v)));
    // Obrys pro nůžky: tvar rozšířený do všech stran, nejdřív šedě a na něm o kousek užší bílý.
    const n = document.createElement('canvas'), k = Math.ceil(OB + 4); n.width = Math.ceil(w) + 2 * k; n.height = Math.ceil(v) + 2 * k; const t = n.getContext('2d'), sil = (r, b) => { const z = document.createElement('canvas'); z.width = n.width; z.height = n.height; const x = z.getContext('2d'); for (let u = 0; u < 40; u++) x.drawImage(im, k + Math.cos(u * Math.PI / 20) * r, k + Math.sin(u * Math.PI / 20) * r); x.globalCompositeOperation = 'source-in'; x.fillStyle = b; x.fillRect(0, 0, z.width, z.height); t.drawImage(z, 0, 0); };
    sil(OB + 2.2, '#8d8d96'); sil(OB, '#fff'); t.drawImage(im, k, k);
    g.save(); g.translate(dx + q.x + q.w / 2, dy + q.y + q.v / 2); if (q.oto) g.rotate(Math.PI / 2); g.drawImage(n, -n.width / 2, -n.height / 2);
    for (const [x, y, p] of d.nyty) { g.save(); g.translate((x - d.r[0]) * s - w / 2, (y - d.r[1]) * s - v / 2); if (q.oto) g.rotate(-Math.PI / 2); g.beginPath(); g.arc(0, 0, 1.9 * MM, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.font = `bold ${2.7 * MM}px Andika`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p, 0, 1); g.restore(); }
    g.restore();
  }
  // Záhlaví a návod se složeným obrázkem.
  g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `${11 * MM}px Bagel`; g.fillText(LOUTKY[id].jmeno, leva, 22 * MM); g.textAlign = 'right'; g.font = `${4 * MM}px Andika`; g.fillStyle = '#6a5f52'; g.fillText(`Papírová kapela · nástroj: ${LOUTKY[id].nastroj}`, W - okraj, 21 * MM);
  const yN = H - 60 * MM, vN = 50 * MM; g.strokeStyle = '#c9bfae'; g.lineWidth = 2; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(leva, yN - 3 * MM); g.lineTo(W - okraj, yN - 3 * MM); g.stroke(); g.setLineDash([]);
  g.drawImage(await obraz(svg(slozena(id, barevna), [-10, 0, 226, 240], Math.round(vN * 226 / 240), Math.round(vN))), leva, yN);
  const xN = leva + vN + 6 * MM, sN = W - okraj - xN; g.textAlign = 'left'; let y = yN + 6 * MM;
  for (const [i, r0] of NAVOD.entries()) { const r = i === 3 && LEPI.includes(id) ? 'Spojit díly papírovými nýtky, nástroj bez písmene přilepit podle obrázku.' : r0; g.font = `${5 * MM}px Bagel`; g.fillStyle = '#d8432f'; g.fillText(`${i + 1}`, xN, y); g.font = `${4.2 * MM}px Andika`; g.fillStyle = INK; let radek = ''; for (const s1 of r.split(' ')) { if (g.measureText(radek + s1).width > sN - 9 * MM) { g.fillText(radek, xN + 8 * MM, y); y += 5.6 * MM; radek = ''; } radek += s1 + ' '; } g.fillText(radek, xN + 8 * MM, y); y += 8.6 * MM; }
  const kr = await Promise.all(D.map(d => kryti(d.s))), nytky = D[0].nyty.map(([x, y, p], i) => ({ p, uvnitr: kr[0](x, y) && kr[i + 1](x, y) }));
  return { platno: c, meritko: s / MM, nytky };
}

/** Nejmenší PDF: každá stránka A4 je jeden obrázek JPEG. */
export async function pdf(platna) {
  const kod = new TextEncoder(), casti = [], mista = []; let delka = 0; const pis = x => { const b = typeof x === 'string' ? kod.encode(x) : x; casti.push(b); delka += b.length; }, obj = (n, f) => { mista[n] = delka; pis(`${n} 0 obj\n`); f(); pis('\nendobj\n'); };
  pis('%PDF-1.4\n%'); pis(new Uint8Array([0xe2, 0xe3, 0xcf, 0xd3, 10])); const N = platna.length;
  obj(1, () => pis('<< /Type /Catalog /Pages 2 0 R >>')); obj(2, () => pis(`<< /Type /Pages /Count ${N} /Kids [${platna.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
  for (const [i, c] of platna.entries()) {
    const j = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92))).arrayBuffer()), o = 3 + i * 3, t = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(o, () => pis(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /I ${o + 2} 0 R >> >> /Contents ${o + 1} 0 R >>`)); obj(o + 1, () => pis(`<< /Length ${t.length} >>\nstream\n${t}\nendstream`));
    obj(o + 2, () => { pis(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`); pis(j); pis('\nendstream'); });
  }
  const x = delka, n = mista.length; pis(`xref\n0 ${n}\n0000000000 65535 f \n${mista.slice(1).map(m => String(m).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
  const v = new Uint8Array(delka); let k = 0; for (const b of casti) { v.set(b, k); k += b.length; } return v;
}
const base64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
/** Uloží nebo vytiskne PDF. V telefonu přes systém, v prohlížeči se soubor stáhne nebo otevře. */
export function predej(jmeno, data, tisk) {
  const A = window.Android; if (A?.pdf) return new Promise(r => { window.naUlozeni = s => { window.naUlozeni = null; r(s); }; A.pdf(jmeno, base64(data), tisk); });
  const u = URL.createObjectURL(new Blob([data], { type: 'application/pdf' })); setTimeout(() => URL.revokeObjectURL(u), 60000);
  if (tisk) { const f = document.createElement('iframe'); f.hidden = true; f.src = u; f.onload = () => { try { f.contentWindow.print(); } catch { window.open(u); } }; document.body.append(f); setTimeout(() => f.remove(), 60000); } else { const a = document.createElement('a'); a.href = u; a.download = jmeno; a.click(); } return Promise.resolve('ok');
}
