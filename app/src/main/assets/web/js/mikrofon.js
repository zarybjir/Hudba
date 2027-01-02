// Mikrofon: z nahrávaného zvuku dělá události tónů, úderů a akordů. Zvuk neopouští zařízení.
import { mlc } from './hlas.js';
import { vyska, spektrum, vrcholy, zni, jeAkord, novyTon, drziVysku, ustalenost, rms, radaAkordu } from './dsp.js';
import { kontext, zvuk, spustZvuk } from './zvuk.js';
import { akordTridy, kmitocet, STRUNNE, tonyStrun } from './nauka.js';
import { bus } from './util.js';

const N = 8192, NV = 32768, NT = 2048, NL = 4096;
/** Kytara sahá o oktávu a půl níž než ukulele, proto potřebuje delší periody i hlubší pásmo. */
const hluboko = () => mik.dolni === STRUNNE.kytara.dolni, fVyska = () => hluboko() ? 72 : 118, fSpektrum = () => hluboko() ? 72 : 110;
let an, anL, filtry, bL, zdroj, proud, krokL = 0, zvukKdy = 0, bezUprav = false, b, bez = false, posl = 0, pozadi = 0.002, uderCas = -9, uderSila = 0, stab = 0, stabM = null, stabOd = 0, stabDo = 0, stabJ = 0, vyslano = null, vyslanoCas = -9;
/** cekane.strun: strunný nástroj, u kterého se má poradit s hmatem. */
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
  const c = kontext(); zdroj = c.createMediaStreamSource(proud); an = c.createAnalyser(); an.fftSize = NV; an.smoothingTimeConstant = 0; zdroj.connect(an);
  // Ladička má vlastní cestu: propustí jen pásmo strun, takže slyší i tiché brnknutí a hluk místnosti jí nevadí.
  const horni = c.createBiquadFilter(), dolni = c.createBiquadFilter(); horni.type = 'highpass'; horni.frequency.value = 170; dolni.type = 'lowpass'; dolni.frequency.value = 1100; anL = c.createAnalyser(); anL.fftSize = NL; anL.smoothingTimeConstant = 0; zdroj.connect(horni); horni.connect(dolni); dolni.connect(anL); filtry = [horni, dolni]; bL = new Float32Array(NL);
  const stopa = proud.getAudioTracks()[0]; stopa.onended = () => { if (proud?.getAudioTracks()[0] === stopa) znovu(); }; zvukKdy = c.currentTime; mik.mrtvy = false;
  b = new Float32Array(NV); mik.zapnuty = true; mik.stav = 'zapnuty'; bez = true; requestAnimationFrame(smycka); return true;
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
  posl = t; an.getFloatTimeDomainData(b); snimek(b, c.sampleRate, t); if (mik.ladi) ladit(c.sampleRate, t);
  // Skutečný mikrofon vždy trochu šumí. Úplné ticho znamená, že telefon zvuk nedodává.
  if (rms(b, NV - N) > 1e-6) { zvukKdy = t; mik.mrtvy = false; } else if (t - zvukKdy > 2.5) { if (!bezUprav) { bezUprav = true; znovu(); } else mik.mrtvy = true; }
}
/** Výška pro ladičku. Nerozhoduje hlasitost, ale jak pravidelně zvuk kmitá. */
function ladit(sr, t) {
  if (t < zvuk.hrajeDo) { mik.ladeni = null; return; } if (++krokL % 2) return;
  const k = hluboko(); if (filtry[0].frequency.value !== (k ? 55 : 170)) { filtry[0].frequency.value = k ? 55 : 170; filtry[1].frequency.value = k ? 620 : 1100; }
  anL.getFloatTimeDomainData(bL); const v = rms(bL, 0) > 0.00025 ? vyska(bL, sr, k ? 65 : 175, k ? 480 : 1000) : null; mik.ladeni = v && v.jistota > 0.8 && v.midi > (k ? 35 : 53) && v.midi < (k ? 70 : 82) ? v : null;
}
/** Tichý nástroj nebo mikrofon: jistý tón po novém brnknutí sníží práh, hlasitá hra ho zase zvedne. */
let zaklad = 0.006, hlasiteKdy = -9, nabehKdy = -9, ucK = 0, ucM = null, ucS = 0;
function prizpusob(b, sr, t, kratky, pred) {
  if (kratky > 0.0096) { hlasiteKdy = t; zaklad = Math.min(0.006, Math.max(zaklad, kratky * 0.1)); ucK = 0; return; }
  if (zaklad <= 0.0013 || kratky < Math.max(0.0008, pozadi * 3)) { ucK = 0; return; }
  if (kratky > pred * 1.6) { nabehKdy = t; ucS = 0; } if (t - nabehKdy > 0.7 || t - hlasiteKdy < 3) { ucK = 0; return; }
  ucS = Math.max(ucS, kratky); const v = vyska(b.subarray(b.length - NT), sr, fVyska(), 1250), m = v && v.jistota > 0.92 ? Math.round(v.midi) : null;
  if (m !== null && m === ucM) ucK++; else { ucM = m; ucK = m === null ? 0 : 1; }
  if (ucK >= 6) { zaklad = Math.max(0.0012, Math.min(zaklad, ucS * 0.3)); ucK = 0; if (t - uderCas > 0.7) { uderCas = nabehKdy; uderSila = ucS; novyUder((t - nabehKdy) * sr); bus.vysli('uder', { t: nabehKdy - 0.012, sila: ucS, zdroj: 'mik' }); } } // první tón se nesmí ztratit
}
/** Síla vysokých složek: nové drnknutí v nich vynikne i přes znějící struny. */
function ostrost(b, od, po) { let s = 0; for (let i = od + 2; i < po; i++) { const d = b[i] - 2 * b[i - 1] + b[i - 2]; s += d * d; } return Math.sqrt(s / (po - od)); }
/** Nejslabší místo za posledních asi 70 ms. Opakovaný tón se pozná podle krátkého utlumení struny před novým úderem. */
function nejtissi(b, D) { let n = Infinity; for (let o = 768 * 2; o <= 768 + 3300; o += 192) n = Math.min(n, rms(b, D - o, D - o + 768)); return n; }
/** Obvyklá ostrost zvuku v posledních asi 80 ms, bez právě začínajícího úderu. */
function obvykla(b, D) { const o = [2, 3, 4, 5].map(k => ostrost(b, D - 768 * k, D - 768 * (k - 1))).sort((x, y) => x - y); return (o[1] + o[2]) / 2; }
/** Souvislá historie zvuku. Snímky z mikrofonu se překrývají, posun mezi nimi se hledá přesnou shodou vzorků. */
const DH = 49152, H = new Float32Array(DH); let hKon = 0, hOd = 0;
/** Kolik vzorků přibylo od minule. Bez shody (začátek, ticho, dlouhý výpadek) vrací -1. */
function pribylo(b) {
  const D = b.length, k = 24;
  if (hKon) for (let q = 0; q <= D - k; q++) { let i = 0; while (i < k && b[D - q - 1 - i] === H[DH - 1 - i]) i++; if (i === k && b[D - q - 1] !== b[D - q - 2]) return q; }
  return -1;
}
function pripis(b) {
  const D = b.length; let p = pribylo(b); if (p < 0) { p = D; hOd = hKon; } // na začátku nebo po výpadku se navazovat nedá
  if (p) { H.copyWithin(0, p); H.set(b.subarray(D - p), DH - p); hKon += p; }
}
/** Zpracuje zvuk od minulého snímku. Když se telefon na chvíli zasekne, dožene ho po krátkých krocích, aby neutekl začátek tónu. */
export function snimek(b, sr, t) {
  const D = b.length, q = pribylo(b); let z = q < 0 ? 0 : Math.min(q, D - N); const krok = Math.max(1, Math.ceil(z / 1100)), d = z / krok;
  for (let i = krok - 1; i >= 0; i--) { const e = D - Math.round(i * d); krokRozboru(b.subarray(e - N, e), sr, t - (D - e) / sr); }
}
/** Začátek úderu: odtud se počítá, co zaznělo nově. */
function novyUder(pred = 0) { vyslano = null; stab = 0; hotovo = false; vysl = []; poslK = 0; uderK = hKon - Math.round(pred); uderH = uderK - 1200; }
const NP = 4096; /** Stáří úderu v sekundách podle vzorků, ne podle hodin: při záseku telefonu se rozcházejí a do ověření by se připletl zvuk před úderem. */
const stari = (k, sr) => (hKon - k) / sr, overeni = sr => (NP + 2400) / sr + 0.025; let uderK = 0, odlozene = new Map(), rychle = 0, rychleK = -1, ustal = 0, ustalK = -1, brnkH = 0, jiste = [], uderH = 0, hotovo = true, poslK = 0, sily = [], slaby = null, vysl = [];
/** Posoudí tón po úderu: opravdu nově zazněl, nebo jen doznívá? Vrací sílu nového zvuku, jinak 0. */
function posud(m, sr, n = NP) {
  const po = DH - n, z = DH - (hKon - uderH) - n, pred = z < 0 || uderH - n < hOd ? null : z; if (hKon - n < uderH - 400 || z < 0) return 0; // bez navazující historie stačí, že tón zní
  return nove(m, sr, pred, po, n)?.sila || 0;
}
/** Drží celý zvuk výšku jako nástroj? Událost brnk takhle ověří úder tam, kde nezáleží na rychlosti, a slabiky nepočítá. */
function jeNastroj(sr) { if (ustalK !== hKon) { ustalK = hKon; ustal = ustalenost(H, DH - NP, NP, 2400, sr, fSpektrum()); } return ustal > 0.5; }
/** Poslední údery byly prokazatelně z nástroje. Hluboké struny spolu dělají tak silné rázy, že samy výšku neudrží. */
const hrajeSe = t => { const q = jiste.filter(x => t - x.t < 2.5).slice(-4); return q.length > 1 && q.filter(x => x.ano).length * 2 >= q.length; };
/** Je to tón nástroje, nebo hlas? Jeden čistý tón to prozradí hned, souzvuk až po chvíli. */
function nastroj(m, sr, t, u = uderK) {
  if (stab >= 3 && stabM === m && stabJ > 0.93 && stabDo - stabOd < 0.2) return true;
  // Struny znějící přes sebe: nejdřív přísnější zkouška na krátkém úseku, aby se na tón nečekalo.
  const k = 2048, e = 1024; const od = stari(u, sr); if (od > (k + e) / sr + 0.02 && od < overeni(sr) && DH - k - e > DH - (hKon - hOd)) {
    if (rychleK !== hKon) { rychleK = hKon; rychle = ustalenost(H, DH - k, k, e, sr, fSpektrum()); } return rychle > 0.7 || (rychle > 0.5 && drziVysku(H, DH - k, k, e, m, sr, hluboko() && m < 53)); }
  const n = NP, d = 2400; /* úsek i jeho posun musí ležet celé za úderem */ if (od < overeni(sr) || DH - n - d < DH - (hKon - hOd)) return false;
  return jeNastroj(sr) || drziVysku(H, DH - n, n, d, m, sr, hluboko() && m < 53) || (m < 53 && hrajeSe(t));
}
/** Obvyklá síla posledních zahraných tónů. */
const obvykle = () => sily.length ? [...sily].sort((a, b) => a - b)[sily.length >> 1] : 0;
function nove(m, sr, pred, po, n) {
  const hl = hluboko() && m < 53, v = novyTon(H, pred, po, n, m, sr, hl); if (!v || (v.rust < 1.15 && (v.rustS < 1.3 || v.podil < 0.5))) return null; /* držený tón po cizím úderu nezesílí */ if (hl && v.slozky && v.podil > 0.45 && v.nove >= 0.6) return v; if (v.zaklad <= 0.1) return null;
  if (v.rust > 1.45 && v.podil > 0.8 && v.zaklad > 0.5 && v.zakladNovy > 0.9) return v; // vyšší složky patří i znějícím strunám, základ je ale celý nový
  if (v.podil > 0.4 && v.nove >= 0.6 && v.zakladNovy > 0.3) return v;
  if (v.podil > 0.7 && v.nove >= 0.5 && v.zakladNovy > 0.7) return v; // nový tón se slabými vyššími složkami
  const o = obvykle(); return o && v.nove > 0.65 && v.podil > 0.25 && v.sila > o * 0.2 ? v : null; // stejná struna se občas rozezní náhodou v téměř stejné fázi, prozradí ji vyšší složky
}
/** Je tón m vyšší složkou hlubšího tónu q? Klavír má v hloubce složky silnější než základ, proto se tam nepočítají nikdy. */
const slozkou = (m, q, am, aq) => m > q && [2, 3, 4, 5, 6, 7, 8, 9, 10].some(h => Math.abs(m - q - 12 * Math.log2(h)) < 0.5) && (mik.dolni < 60 || am < aq * 4);
/** Všechny tóny, které po úderu nově zazněly, i několik strun najednou. Vyšší složky hlubšího tónu se nepočítají. */
function vsechnyNove(sr) {
  const n = NP, po = DH - n, z = DH - (hKon - uderH) - n, pred = z < 0 || uderH - n < hOd ? null : z; if (hKon - n < uderH - 400 || z < 0) return [];
  // Sousední hluboké struny splynou v krátkém úseku do jednoho vrcholu, proto se u kytary hledají v dvakrát delším.
  const hl = hluboko() ? vrcholy(spektrum(H.slice(DH - 2 * n), sr), fSpektrum(), 180) : [], kand = [...new Set([...hl, ...vrcholy(spektrum(H.slice(po), sr), fSpektrum())].filter(v => v.a > 0.04).map(v => Math.round(v.m)))].filter(m => m >= Math.max(hluboko() ? 40 : 46, mik.dolni) && m < (mik.dolni < 60 ? 97 : 82)).sort((a, b) => a - b), ma = [];
  for (const m of kand) { const v = nove(m, sr, pred, po, n); if (v && v.zakladNovy > 0.7 && v.podil > 0.7 && !ma.some(q => slozkou(m, q.m, v.a, q.a))) ma.push({ m, sila: v.sila, a: v.a }); }
  const max = Math.max(0, ...ma.map(q => q.sila)); return ma.filter(q => q.sila > max * 0.35);
}
/** Mnohem slabší tón než obvykle je zavadění o strunu. Když přijde znovu, platí: hraje se potichu. */
function zavadeni(m, sila, t) {
  const o = obvykle();
  if (sila < o * 0.28) { slaby = slaby && slaby.m === m && t - slaby.t < 4 ? { m, t, n: slaby.n + 1 } : { m, t, n: 1 }; if (slaby.n < (sila > o * 0.12 ? 2 : 4)) return true; sily = []; }
  slaby = null; sily.push(sila); if (sily.length > 5) sily.shift(); return false;
}
/** Akord platí, když po úderu nově zazněly aspoň dva jeho různé tóny. Zavadění o jednu strunu nestačí. */
function novyAkord(tridy, sr, t) { const nove = new Set(); for (let m = Math.max(52, mik.dolni); m < 80 && nove.size < 2; m++) if (tridy.includes(m % 12) && !nove.has(m % 12) && posud(m, sr) && nastroj(m, sr, t)) nove.add(m % 12); return nove.size > 1; }
/** Zní právě tenhle tón (nebo jeho vyšší složka) z reproduktoru po dotyku? */
const ozvena = (m, t) => zvuk.vlastni?.some(v => t < v.do && [0, 12, 19, 24, -12].includes(m - v.m));
function posli(m, t, u = uderCas, sila = uderSila) { odlozene.delete(m); if (u === uderCas) { vyslano = m; vysl.push(m); } if (ozvena(m, t)) return; bus.vysli('ton', { m, t: Math.min(t - 0.05, Math.max(u, t - 0.12)), sila, uder: u, zdroj: 'mik' }); }
/** Nový tón, u kterého ještě není jisté, že je z nástroje. Když ho předběhne další úder (klapnutí klávesy, jiná struna), ověří se i tak. */
const silaUderu = (m, s) => { const q = odlozene.get(m); return q && q.k === uderK ? Math.max(s, q.s) : s; }; // tón se během ověřování ztiší, platí síla z jeho začátku
const odloz = (m, s) => { if (!odlozene.has(m)) odlozene.set(m, { s, u: uderCas, k: uderK, sila: uderSila }); };
function dover(sr, t) {
  for (const [m, q] of odlozene) { const od = stari(q.k, sr); if (od < overeni(sr)) continue; if (q.k === uderK && od < 0.75) continue; if (od > 0.42 || (mik.cekane && !mik.cekane.tony?.includes(m))) { odlozene.delete(m); continue; } if (!nastroj(m, sr, t, q.k)) { if (m > 52) odlozene.delete(m); continue; } /* jen hluboké tóny dostanou víc pokusů, jinak by se chytala i řeč */ odlozene.delete(m); if (!zavadeni(m, q.s, t)) posli(m, t, q.u, q.sila); }
}
/** Nic konkrétního se nečeká: jeden jasný tón se ohlásí hned, souzvuk strun po krátkém odstupu. */
function volne(sr, t, od) {
  if (od > 0.4) { hotovo = true; return; }
  if (!vysl.length && od > 0.045 && od < 0.1 && stab >= 3 && stabM >= mik.dolni && !(hluboko() && stabM < 53) && !ozvena(stabM, t) && nastroj(stabM, sr, t)) { const s = posud(stabM, sr, 2048); if (s) { if (zavadeni(stabM, s, t)) { hotovo = true; return; } posli(stabM, t); } }
  if (od < (mik.dolni < 60 ? 0.15 : 0.1) || t - poslK < 0.05) return; poslK = t;
  // Kdo právě prokazatelně hraje, tomu se při rychlém drnkání věří i souzvuk, který se nestihne ověřit.
  jiste = jiste.filter(x => t - x.t < 4).slice(-8); const verit = jiste.length > 2 && jiste.filter(x => x.ano).length >= jiste.length * 0.7, N = vsechnyNove(sr).filter(q => { const j = nastroj(q.m, sr, t) && (ustal > 0.5 || stabM === q.m); if (!j && !verit) odloz(q.m, q.sila); return j || verit; }); if (!N.length) return; const nej = N.reduce((a, b) => b.sila > a.sila ? b : a);
  if (!vysl.length && zavadeni(nej.m, silaUderu(nej.m, nej.sila), t)) { hotovo = true; return; }
  for (const q of N) if (!vysl.includes(q.m) && !vysl.some(v => slozkou(q.m, v, q.a, N.find(x => x.m === v)?.a ?? 1e9))) posli(q.m, t);
}
/** Vybere tón, který po posledním úderu nově zazněl. Čekaný tón má přednost, omyl se hlásí až s odstupem. */
function rozhodni(sr, t) {
  if (hotovo) return; const od = t - uderCas; if (!mik.cekane) return volne(sr, t, od); if (od > 0.75) { hotovo = true; return; }
  const c = mik.cekane?.tony?.length === 1 ? mik.cekane.tony[0] : null, mpm = stab >= 3 && stabM >= mik.dolni ? stabM : null, zkus = (m, n) => { const s = posud(m, sr, n); if (!s) return false; if (!nastroj(m, sr, t)) { if (m === c) odloz(m, s); return false; } if (zavadeni(m, silaUderu(m, s), t)) { hotovo = true; return false; } posli(m, t); if (c !== null) hotovo = true; return true; };
  if (c === null) { if (mpm !== null && !vysl.includes(mpm)) zkus(mpm); return; }
  if (c !== null) {
    if (mpm === c && od > 0.045 && od < 0.09 && !(hluboko() && c < 53)) { if (zkus(c, 2048) || hotovo) return; }
    if (od > 0.09 && t - poslK > 0.028) { poslK = t; if (zkus(c) || hotovo) return; }
    if (od > 0.22 && mpm !== null && mpm !== c && !odlozene.has(c)) zkus(mpm); // dokud se čekaný tón ověřuje, nic jiného není omyl
  }
}
/** Tónové třídy, které hmat opravdu hraje. Na kytaře některým akordům chybí kvinta. */
const tridyHmatu = ({ akord, strun }) => strun ? [...new Set(tonyStrun(strun, akord).filter(x => x !== null).map(x => x % 12))] : akordTridy(akord);
let hmat = null, uznany = -9;
/** Jeden krok rozboru nad posledními vzorky. Oddělený od smyčky kvůli testům. */
export function krokRozboru(b, sr, t) {
  pripis(b);
  const D = b.length, kratky = rms(b, D - 768), pred = nejtissi(b, D), os = ostrost(b, D - 768, D), osP = obvykla(b, D);
  mik.hladina = kratky;
  if (t < zvuk.hrajeDo) { vyslano = null; stab = 0; hotovo = true; odlozene.clear(); mik.vyska = null; return; }
  // Dolů se šum místnosti sleduje rychle, nahoru pomalu, aby se za něj nezačala považovat tichá hra.
  if (kratky < pozadi * 2) pozadi += (kratky - pozadi) * (kratky < pozadi ? 0.05 : 0.002); else pozadi *= 1.0004;
  pozadi = Math.min(0.01, Math.max(0.0002, pozadi)); prizpusob(b, sr, t, kratky, pred);
  const prah = Math.max(zaklad, pozadi * 3.2) * mik.prah;
  // Dvě hluboké struny spolu dělají rázy, hlasitost kolísá i bez úderu. U kytary proto musí přibýt i ostrost nebo hlasitost přes celý ráz.
  if (kratky > prah && t - uderCas > 0.11 && ((kratky > pred * 1.55 && (!hluboko() || os > osP * 1.2 || rms(b, D - 2048) > rms(b, D - 5120, D - 2048) * 1.4)) || (os > osP * 1.7 && os > kratky * 0.004 && kratky > pred * 0.9))) {
    // Druhý úder těsně po prvním, který ještě nic neohlásil (rázy strun, klapnutí): porovnává se dál se zvukem před prvním.
    const puvodni = stari(uderH, sr) < 0.19 && !vysl.length && !hotovo ? uderH : null; uderCas = t; uderSila = kratky; novyUder(); if (puvodni !== null) uderH = puvodni; // stáří se měří od prvního z nich, řada úderů ho tedy neprodlouží
    bus.vysli('uder', { t: t - 0.012, sila: kratky, zdroj: 'mik' });
  }
  if (t - uderCas < 0.12) uderSila = Math.max(uderSila, kratky);
  if (kratky < prah * 0.55) { mik.vyska = null; stab = 0; stabM = null; vyslano = null; return; }
  const v = vyska(b.subarray(b.length - NT), sr, fVyska(), 1250);
  mik.vyska = v && v.jistota > 0.86 ? v : null;
  if (mik.vyska) {
    const m = Math.round(v.midi);
    if (m === stabM && Math.abs(v.midi - m) < 0.42) stab++; else { stabM = m; stab = 1; }
    if (stab <= 1) stabOd = stabDo = v.midi; else { stabOd = Math.min(stabOd, v.midi); stabDo = Math.max(stabDo, v.midi); } stabJ = v.jistota;
  }
  rozhodni(sr, t); dover(sr, t); if (brnkH !== uderK && stari(uderK, sr) > overeni(sr)) { brnkH = uderK; const ano = jeNastroj(sr); jiste = [...jiste.slice(-7), { t, ano }]; if (ano) bus.vysli('brnk', { t: uderCas, zdroj: 'mik' }); }
  // Víc tónů najednou: ověřuje se jen to, na co se čeká.
  const od = t - uderCas;
  // Rada k hmatu na strunách: posuzuje se akord, který se čekal při úderu, až když doběhly všechny struny.
  if (mik.cekane?.strun && mik.cekane.akord && od < 0.1) hmat = { a: mik.cekane.akord, n: mik.cekane.strun, u: uderCas };
  if (hmat && hmat.u !== uderCas) hmat = null;
  if (hmat && od > 0.45) { const { a, n } = hmat; hmat = null; if (!zvuk.vlastni?.some(v => t - 0.5 < v.do) && STRUNNE[n].akordy[a]) { const r = radaAkordu(spektrum(b, sr), tonyStrun(n, a), fSpektrum()); if (r) bus.vysli('hmat', { ...r, a, uder: uderCas, uznan: uznany === uderCas }); } }
  if (mik.cekane && od > 0.09 && od < 0.75) {
    const ted = Math.floor(od / 0.07);
    if (ted !== mik._k) {
      mik._k = ted; const sp = spektrum(b, sr);
      if (mik.cekane.akord) { const T = tridyHmatu(mik.cekane), r = jeAkord(sp, T, (mik.cekane.ostatni || []).map(akordTridy), fSpektrum()); if (r.ano && !T.every(x => zvuk.vlastni?.some(v => t < v.do && v.m % 12 === x)) && novyAkord(T, sr, t)) { uznany = uderCas; bus.vysli('akord', { a: mik.cekane.akord, t: uderCas, zdroj: 'mik', uder: uderCas }); } }
      else if (mik.cekane.tony?.length > 1) { const w = vrcholy(sp, fSpektrum()); for (const m of mik.cekane.tony) if (zni(w, m) > 0.62 && !vysl.includes(m) && posud(m, sr) && nastroj(m, sr, t) && vysl.push(m) && !ozvena(m, t)) bus.vysli('ton', { m, t: uderCas, sila: uderSila, zdroj: 'mik', soucasne: true }); }
    }
  } else mik._k = -1;
}
