// Zvuk pro přepis: nahrávání mikrofonem, čtení souboru a převod na mono 22 050 Hz. Nic neopouští zařízení.
import { SR, prepis } from './prepis.js';
export const MAX_S = 600;
const A = () => window.Android, chyba = kod => { throw Object.assign(new Error(kod), { kod }); };
/** Výběr souboru: v telefonu systémový výběr, v prohlížeči běžné pole. Vrací { jmeno, buf } nebo null. */
export function vyberSoubor(druh) {
  if (A()?.vyberSoubor) return new Promise((res, rej) => { window.naSoubor = async (jmeno, stav) => { window.naSoubor = null; if (stav !== 'ok') return stav === 'velky' ? rej(Object.assign(new Error('velky'), { kod: 'velky' })) : stav === 'chyba' ? rej(Object.assign(new Error('cteni'), { kod: 'cteni' })) : res(null); try { const r = await fetch('/most/soubor?' + Date.now()); if (!r.ok) throw 0; const buf = await r.arrayBuffer(); A().uklidSoubor(); res({ jmeno, buf }); } catch { rej(Object.assign(new Error('cteni'), { kod: 'cteni' })); } }; A().vyberSoubor(druh); });
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.className = 'soubor'; if (druh === 'zvuk') i.accept = 'audio/*,video/*'; i.hidden = true; document.body.append(i); i.oncancel = () => { i.remove(); res(null); }; i.onchange = async () => { const f = i.files[0]; i.remove(); res(f ? { jmeno: f.name, buf: await f.arrayBuffer() } : null); }; i.click(); });
}
/** Uloží text do souboru, který si uživatel vybere. */
export function ulozSoubor(jmeno, text) {
  if (A()?.ulozSoubor) return new Promise(res => { window.naUlozeni = s => { window.naUlozeni = null; res(s); }; A().ulozSoubor(jmeno, text); });
  const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = jmeno; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); return Promise.resolve('ok');
}
/** Dekóduje zvuk nebo zvukovou stopu videa na mono 22 050 Hz. */
export async function dekoduj(buf) {
  const c = new OfflineAudioContext(1, 1, 44100); let b; try { b = await c.decodeAudioData(buf); } catch { chyba('zvuk'); }
  if (b.duration < 2) chyba('kratky'); const s = Math.min(b.duration, MAX_S), o = new OfflineAudioContext(1, Math.ceil(s * SR), SR), z = o.createBufferSource(); z.buffer = b; z.connect(o.destination); z.start(); return (await o.startRendering()).getChannelData(0);
}
/** Spustí přepis. Vrací { slib, zrus }. */
export function rozpoznej(x, postup) {
  let zrus = () => { }; const slib = new Promise((res, rej) => {
    let stop = false, w; const primo = () => { if (!stop) prepis(x, async p => { postup(p); await new Promise(r => setTimeout(r)); return !stop; }).then(v => stop ? res(undefined) : res(v), rej); };
    zrus = () => { stop = true; w?.terminate(); res(undefined); };
    try { w = new Worker(new URL('./prepis-prace.js', import.meta.url), { type: 'module' }); } catch { return primo(); }
    w.onmessage = e => { const d = e.data; if (d.p !== undefined) postup(d.p); else { w.terminate(); d.chyba ? rej(new Error(d.chyba)) : res(d.v); } }; w.onerror = e => { e.preventDefault?.(); w.terminate(); primo(); }; w.postMessage(x);
  }); return { slib, zrus: () => zrus() };
}

/** Nahrávání. V telefonu běží služba, která pokračuje i při přepnutí do aplikace s videem. */
export async function zacniNahravat() {
  if (A()?.nahravej) {
    const s = await new Promise(r => { window.naNahravani = x => { window.naNahravani = null; r(x); }; A().nahravej(); }); if (s !== 'ok') chyba(s === 'zakazano' ? 'zakazano' : 'mikrofon');
    return { stav: () => JSON.parse(A().stavNahravky()), stop: async () => { A().dostNahravat(); for (let i = 0; i < 40 && JSON.parse(A().stavNahravky()).bezi; i++) await new Promise(r => setTimeout(r, 100)); return posledniNahravka(); }, zahod: () => { A().dostNahravat(); setTimeout(() => A().smazNahravku(), 600); } };
  }
  let proud; try { proud = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { chyba(e.name === 'NotAllowedError' ? 'zakazano' : 'mikrofon'); }
  const c = new AudioContext(), an = c.createAnalyser(), b = new Float32Array(8192); an.fftSize = b.length; c.createMediaStreamSource(proud).connect(an); const r = new MediaRecorder(proud), ks = [], z = performance.now(); let konec = null; r.ondataavailable = e => ks.push(e.data);
  const hot = new Promise(v => { r.onstop = v; }), zavri = () => { if (r.state !== 'inactive') r.stop(); proud.getTracks().forEach(t => t.stop()); c.close().catch(() => { }); konec ||= performance.now(); }; r.start(1000);
  return { stav: () => { if (!konec) an.getFloatTimeDomainData(b); return { bezi: !konec, s: ((konec || performance.now()) - z) / 1000, h: konec ? 0 : Math.max(...b.map(Math.abs)) }; }, stop: async () => { zavri(); await hot; return new Blob(ks).arrayBuffer(); }, zahod: zavri };
}
/** Hotová nahrávka, která v telefonu čeká na rozpoznání (třeba po přerušení aplikace). */
export async function posledniNahravka() { const r = await fetch('/most/nahravka?' + Date.now()); if (!r.ok) chyba('cteni'); return r.arrayBuffer(); }
export const maNahravku = () => { try { const s = JSON.parse(A()?.stavNahravky?.() || '{}'); return !s.bezi && s.hotova; } catch { return false; } };
export const beziNahravani = () => { try { return !!JSON.parse(A()?.stavNahravky?.() || '{}').bezi; } catch { return false; } };
export const smazNahravku = () => A()?.smazNahravku?.();
