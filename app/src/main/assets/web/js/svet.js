// Krajiny jako obrázky: barevná a zešedlá verze, naposledy použité zůstávají v paměti.
const pamet = new Map();
async function barevna(id) { const i = new Image(); i.src = `grafika/sceny/${id}.webp`; await i.decode(); return i; }
export function obrazSceny(id, barva = true) {
  if (!pamet.has(id)) {
    const b = barevna(id), s = b.then(z => { const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(.62) brightness(1.22)'; x.drawImage(z, 0, 0); x.filter = 'none'; x.globalCompositeOperation = 'soft-light'; x.fillStyle = '#7f8fc0'; x.globalAlpha = 0.45; x.fillRect(0, 0, 1600, 900); return c; });
    b.catch(() => pamet.delete(id)); s.catch(() => {}); pamet.set(id, { b, s }); if (pamet.size > 5) pamet.delete(pamet.keys().next().value);
  }
  return pamet.get(id)[barva ? 'b' : 's'];
}
/** Kreslí krajinu, ve které jsou barevné jen kruhy kolem dokončených zastávek. */
export async function malujSvet(platno, id, body, novy = null) {
  const [s, b] = await Promise.all([obrazSceny(id, false), obrazSceny(id, true)]);
  const w = platno.clientWidth, v = platno.clientHeight, q = Math.min(1.6, devicePixelRatio || 1); if (!w) return;
  platno.width = w * q; platno.height = v * q; const x = platno.getContext('2d'), W = platno.width, V = platno.height, k = Math.max(W / 1600, V / 900), a = [(W - 1600 * k) / 2, (V - 900 * k) / 2, 1600 * k, 900 * k];
  const m = document.createElement('canvas'); m.width = W; m.height = V; const y = m.getContext('2d');
  const snimek = (podil) => {
    x.drawImage(s, ...a);
    // Odstín kartonu jen na mapě, před vybarvením dokončených míst.
    x.save();
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = '#ffebca';
    x.fillRect(0, 0, W, V);
    x.restore();
    y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, W, V);
    body.forEach(p => { const r = W * (p.vse ? 1.3 : 0.17) * (p === novy ? podil : 1); if (r < 1) return; const g = y.createRadialGradient(p.x * W, p.y * V, 0, p.x * W, p.y * V, r); g.addColorStop(0, '#000'); g.addColorStop(0.72, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(0, 0, W, V); if (!p.vse) { const h = y.createLinearGradient(0, 0, 0, V); y.save(); y.globalCompositeOperation = 'source-over'; const e = r * 0.8, z = y.createLinearGradient(p.x * W - e, 0, p.x * W + e, 0); z.addColorStop(0, 'rgba(0,0,0,0)'); z.addColorStop(0.35, '#000'); z.addColorStop(0.65, '#000'); z.addColorStop(1, 'rgba(0,0,0,0)'); y.globalAlpha = p === novy ? podil : 1; y.fillStyle = z; y.fillRect(p.x * W - e, 0, 2 * e, V); y.restore(); } });
    y.globalCompositeOperation = 'source-in'; y.drawImage(b, ...a); x.drawImage(m, 0, 0);
  };
  if (!novy) { snimek(1); return; }
  const t0 = performance.now(); await new Promise(r => { const f = t => { const u = Math.min(1, (t - t0) / 1500); snimek(1 - (1 - u) ** 3); if (u < 1 && platno.isConnected) requestAnimationFrame(f); else r(); }; f(t0); });
}
