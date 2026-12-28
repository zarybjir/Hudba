// Mikrofon: z nahrávaného zvuku dělá události tónů, úderů a akordů. Zvuk neopouští zařízení.
import { mlc } from './hlas.js';
import { vyska, spektrum, vrcholy, zni, jeAkord, rms } from './dsp.js';
import { kontext, zvuk, spustZvuk } from './zvuk.js';
import { akordTridy, kmitocet } from './nauka.js';
import { bus } from './util.js';

const N = 8192, NT = 2048, NL = 4096;
let an, anL, filtry, bL, zdroj, proud, krokL = 0, zvukKdy = 0, bezUprav = false, b, bez = false, posl = 0, pozadi = 0.002, uderCas = -9, uderSila = 0, stab = 0, stabM = null, vyslano = null, vyslanoCas = -9;
export const mik = { zapnuty: false, stav: 'vypnuty', hladina: 0, vyska: null, cekane: null, prah: 1, dolni: 21, ladi: false, ladeni: null, mrtvy: false };

let cekani = null, nechci = false;
/** Zapne poslech. Souběžná volání sdílejí jeden pokus, po odchodu z aplikace se proud hned pustí. */
export function zapniMikrofon() {
  nechci = false; if (mik.zapnuty) return Promise.resolve(true);
  return cekani ||= otevri().finally(() => { cekani = null; });
}
export const mikrofonSeZapina = () => !!cekani;
async function otevri() {
  mlc(); await spustZvuk(); // na Androidu se mikrofon při znějící řeči otevírá pomalu
  try {
    // Některé telefony bez úprav zvuku dodávají jen ticho, potom se zkusí jejich výchozí nastavení.
    proud = await navigator.mediaDevices.getUserMedia({ audio: bezUprav ? true : { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) { mik.stav = e.name === 'NotAllowedError' ? 'zakazany' : 'chybi'; return false; }
  if (nechci || document.hidden) { proud.getTracks().forEach(t => t.stop()); proud = null; return nechci !== 'ne'; } // povolení platí, jen je zrovna aplikace skrytá
  const c = kontext(); zdroj = c.createMediaStreamSource(proud); an = c.createAnalyser(); an.fftSize = N; an.smoothingTimeConstant = 0; zdroj.connect(an);
  // Ladička má vlastní cestu: propustí jen pásmo strun, takže slyší i tiché brnknutí a hluk místnosti jí nevadí.
  const horni = c.createBiquadFilter(), dolni = c.createBiquadFilter(); horni.type = 'highpass'; horni.frequency.value = 170; dolni.type = 'lowpass'; dolni.frequency.value = 1100; anL = c.createAnalyser(); anL.fftSize = NL; anL.smoothingTimeConstant = 0; zdroj.connect(horni); horni.connect(dolni); dolni.connect(anL); filtry = [horni, dolni]; bL = new Float32Array(NL);
  const stopa = proud.getAudioTracks()[0]; stopa.onended = () => { if (proud?.getAudioTracks()[0] === stopa) znovu(); }; zvukKdy = c.currentTime; mik.mrtvy = false;
  b = new Float32Array(N); mik.zapnuty = true; mik.stav = 'zapnuty'; bez = true; requestAnimationFrame(smycka); return true;
}
/** docasne: aplikace je jen na chvíli skrytá (třeba kvůli dotazu systému), volba hráče se nemění. */
export function vypniMikrofon(docasne = false) { nechci = docasne ? 'skryta' : 'ne'; bez = false; pustProud(); mik.zapnuty = false; if (mik.stav === 'zapnuty') mik.stav = 'vypnuty'; mik.hladina = 0; mik.vyska = mik.ladeni = null; }
function pustProud() { proud?.getTracks().forEach(t => t.stop()); proud = null; zdroj?.disconnect(); filtry?.forEach(f => f.disconnect()); }
/** Telefon proud ukončil nebo dodává jen ticho: otevře se znovu. */
async function znovu() { bez = false; pustProud(); mik.zapnuty = false; mik.vyska = mik.ladeni = null; mik.hladina = 0; if (!document.hidden) await zapniMikrofon(); }

function smycka() {
  if (!bez) return;
  requestAnimationFrame(smycka);
  const c = kontext(), t = c.currentTime;
  if (t - posl < 0.014) return;
  posl = t; an.getFloatTimeDomainData(b); krokRozboru(b, c.sampleRate, t); if (mik.ladi) ladit(c.sampleRate, t);
  // Skutečný mikrofon vždy trochu šumí. Úplné ticho znamená, že telefon zvuk nedodává.
  if (rms(b, 0) > 1e-6) { zvukKdy = t; mik.mrtvy = false; } else if (t - zvukKdy > 2.5) { if (!bezUprav) { bezUprav = true; znovu(); } else mik.mrtvy = true; }
}
/** Výška pro ladičku. Nerozhoduje hlasitost, ale jak pravidelně zvuk kmitá. */
function ladit(sr, t) {
  if (t < zvuk.hrajeDo) { mik.ladeni = null; return; } if (++krokL % 2) return;
  anL.getFloatTimeDomainData(bL); const v = rms(bL, 0) > 0.00025 ? vyska(bL, sr, 175, 1000) : null; mik.ladeni = v && v.jistota > 0.8 && v.midi > 53 && v.midi < 82 ? v : null;
}
/** Tichý nástroj nebo mikrofon: jistý tón po novém brnknutí sníží práh, hlasitá hra ho zase zvedne. */
let zaklad = 0.006, hlasiteKdy = -9, nabehKdy = -9, ucK = 0, ucM = null, ucS = 0;
function prizpusob(b, sr, t, kratky, pred) {
  if (kratky > 0.0096) { hlasiteKdy = t; zaklad = Math.min(0.006, Math.max(zaklad, kratky * 0.1)); ucK = 0; return; }
  if (zaklad <= 0.0013 || kratky < Math.max(0.0008, pozadi * 3)) { ucK = 0; return; }
  if (kratky > pred * 1.6) { nabehKdy = t; ucS = 0; } if (t - nabehKdy > 0.7 || t - hlasiteKdy < 3) { ucK = 0; return; }
  ucS = Math.max(ucS, kratky); const v = vyska(b.subarray(b.length - NT), sr, 118, 1250), m = v && v.jistota > 0.92 ? Math.round(v.midi) : null;
  if (m !== null && m === ucM) ucK++; else { ucM = m; ucK = m === null ? 0 : 1; }
  if (ucK >= 6) { zaklad = Math.max(0.0012, Math.min(zaklad, ucS * 0.3)); ucK = 0; if (t - uderCas > 0.7) { uderCas = nabehKdy; uderSila = ucS; vyslano = null; stab = 0; bus.vysli('uder', { t: nabehKdy - 0.012, sila: ucS, zdroj: 'mik' }); } } // první tón se nesmí ztratit
}
/** Síla vysokých složek: nové drnknutí v nich vynikne i přes znějící struny. */
function ostrost(b, od, po) { let s = 0; for (let i = od + 2; i < po; i++) { const d = b[i] - 2 * b[i - 1] + b[i - 2]; s += d * d; } return Math.sqrt(s / (po - od)); }
/** Nejslabší místo za posledních asi 70 ms. Opakovaný tón se pozná podle krátkého utlumení struny před novým úderem. */
function nejtissi(b, D) { let n = Infinity; for (let o = 768 * 2; o <= 768 + 3300; o += 192) n = Math.min(n, rms(b, D - o, D - o + 768)); return n; }
/** Obvyklá ostrost zvuku v posledních asi 80 ms, bez právě začínajícího úderu. */
function obvykla(b, D) { const o = [2, 3, 4, 5].map(k => ostrost(b, D - 768 * k, D - 768 * (k - 1))).sort((x, y) => x - y); return (o[1] + o[2]) / 2; }
let pred_ = null; // spektrum těsně před úderem
/** Největší složka spektra v okolí tónu. */
function slozka(sp, m) { let a = 0; const f = kmitocet(m), k = sp.n / sp.sr, od = Math.floor(f * 0.977 * k), po = Math.ceil(f * 1.023 * k); for (let i = od; i <= po; i++) a = Math.max(a, sp.mag[i] || 0); return a; }
function zesilil(pred, ted, m) { const p = slozka(pred, m) + slozka(pred, m + 12) * 0.5, n = slozka(ted, m) + slozka(ted, m + 12) * 0.5; return n > p * 1.5; }
/** Jeden krok rozboru nad posledními vzorky. Oddělený od smyčky kvůli testům. */
export function krokRozboru(b, sr, t) {
  const D = b.length, kratky = rms(b, D - 768), pred = nejtissi(b, D), os = ostrost(b, D - 768, D), osP = obvykla(b, D);
  mik.hladina = kratky;
  if (t < zvuk.hrajeDo) { vyslano = null; stab = 0; mik.vyska = null; return; }
  // Dolů se šum místnosti sleduje rychle, nahoru pomalu, aby se za něj nezačala považovat tichá hra.
  if (kratky < pozadi * 2) pozadi += (kratky - pozadi) * (kratky < pozadi ? 0.05 : 0.002); else pozadi *= 1.0004;
  pozadi = Math.min(0.01, Math.max(0.0002, pozadi)); prizpusob(b, sr, t, kratky, pred);
  const prah = Math.max(zaklad, pozadi * 3.2) * mik.prah;
  if (kratky > prah && t - uderCas > 0.11 && (kratky > pred * 1.55 || (os > osP * 1.7 && os > kratky * 0.004 && kratky > pred * 0.9))) {
    uderCas = t; uderSila = kratky; vyslano = null; stab = 0; pred_ = mik.cekane?.tony?.length === 1 ? spektrum(b, sr) : null;
    bus.vysli('uder', { t: t - 0.012, sila: kratky, zdroj: 'mik' });
  }
  if (t - uderCas < 0.12) uderSila = Math.max(uderSila, kratky);
  if (kratky < prah * 0.55) { mik.vyska = null; stab = 0; stabM = null; vyslano = null; return; }
  const v = vyska(b.subarray(b.length - NT), sr, 118, 1250);
  mik.vyska = v && v.jistota > 0.86 ? v : null;
  if (mik.vyska) {
    const m = Math.round(v.midi);
    if (m === stabM && Math.abs(v.midi - m) < 0.42) stab++; else { stabM = m; stab = 1; }
    if (stab >= 3 && vyslano !== m && t - uderCas < 1.2 && m >= mik.dolni) { vyslano = m; vyslanoCas = t; bus.vysli('ton', { m, t: Math.min(t - 0.05, Math.max(uderCas, t - 0.12)), sila: uderSila, zdroj: 'mik' }); }
  }
  // Víc tónů najednou: ověřuje se jen to, na co se čeká.
  const od = t - uderCas;
  if (mik.cekane && od > 0.09 && od < 0.75) {
    const ted = Math.floor(od / 0.07);
    if (ted !== mik._k) {
      mik._k = ted; const sp = spektrum(b, sr);
      if (mik.cekane.akord) { const r = jeAkord(sp, akordTridy(mik.cekane.akord), (mik.cekane.ostatni || []).map(akordTridy)); if (r.ano) bus.vysli('akord', { a: mik.cekane.akord, t: uderCas, zdroj: 'mik', uder: uderCas }); }
      else if (mik.cekane.tony?.length > 1) { const w = vrcholy(sp); for (const m of mik.cekane.tony) if (zni(w, m) > 0.62) bus.vysli('ton', { m, t: uderCas, sila: uderSila, zdroj: 'mik', soucasne: true }); }
    }
    // Jeden tón přes doznívající struny: jeho složky musí po úderu výrazně zesílit.
    if (pred_ && od > 0.15 && mik.cekane?.tony?.length === 1 && vyslano !== mik.cekane.tony[0]) {
      const m = mik.cekane.tony[0], sp = spektrum(b, sr); if (zesilil(pred_, sp, m) && zni(vrcholy(sp), m) > 0.5) { vyslano = m; bus.vysli('ton', { m, t: uderCas, sila: uderSila, zdroj: 'mik', soucasne: true }); } pred_ = null;
    }
  } else mik._k = -1;
}
