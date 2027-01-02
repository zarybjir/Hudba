// Mluvený doprovod: předem namluvené věty, náhradně hlas systému Android.
import { kontext, zvuk } from './zvuk.js';
import { stav } from './stav.js';
/** Stejný otisk počítá i skript, který věty namlouvá. */
export function otisk(t) { let a = 0x811c9dc5; for (const c of t) { a ^= c.codePointAt(0); a = Math.imul(a, 0x01000193) >>> 0; } return a.toString(36); }
let seznam = null, hraje = null, poradi = 0;
export async function pripravHlas() { try { seznam = new Set(await (await fetch('hlas/seznam.json')).json()); } catch { seznam = new Set(); } }
/** Zobák straky se otevírá podle hlasitosti řeči. */
function hybej(zdroj, c, me) {
  const a = c.createAnalyser(), d = new Float32Array(a.fftSize = 512); zdroj.connect(a); let v = 0;
  const f = () => {
    const L = document.querySelectorAll('.l-straka'); if (hraje !== me) { if (!hraje) L.forEach(x => { x.style.removeProperty('--usta'); x.classList.remove('rika'); }); a.disconnect(); return; }
    a.getFloatTimeDomainData(d); let s = 0; for (const q of d) s += q * q; const cil = Math.min(1, Math.max(0, Math.sqrt(s / 512) - 0.012) * 6); v += (cil - v) * (cil > v ? 0.65 : 0.4);
    L.forEach(x => { x.style.setProperty('--usta', v.toFixed(2)); x.classList.add('rika'); }); requestAnimationFrame(f);
  }; f();
}
export function mlc() { poradi++; if (hraje) { try { hraje.stop(); } catch { /* dohrál */ } hraje = null; zvuk.hrajeDo = Math.min(zvuk.hrajeDo, kontext()?.currentTime ?? 0); } window.Android?.mlc?.(); }
/** nahrada: věta, která zazní, když t ještě nemá nahrávku. */
export async function rekni(t, vzdy = false, nahrada = '') {
  if (nahrada && !seznam?.has(otisk(t))) t = nahrada;
  mlc(); if (!t || (!stav().hlas && !vzdy)) return;
  const me = ++poradi, c = kontext(), o = otisk(t); if (!c) return;
  if (!seznam?.has(o)) { window.Android?.rekni?.(t); return; }
  try {
    const b = await c.decodeAudioData(await (await fetch(`hlas/${o}.ogg`)).arrayBuffer());
    if (me !== poradi) return;
    const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = 1.15 * zvuk.hlasitost; s.connect(g); g.connect(c.destination); s.start(); hraje = s; hybej(s, c, s);
    zvuk.hrajeDo = Math.max(zvuk.hrajeDo, c.currentTime + b.duration + 0.1);
    await new Promise(r => { s.onended = r; setTimeout(r, b.duration * 1000 + 1500); }); if (hraje === s) hraje = null; // přerušený zvuk konec nehlásí, hra na něj nesmí čekat napořád
  } catch { /* bez hlasu, text je na obrazovce */ }
}
