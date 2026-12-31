// Vlastní písničky: zdroj (ruční zápis, poslech, soubor, noty), rozpoznání a editor.
import { $, $$, bus, h, mezi, sklon } from './util.js';
import { obr, lista, klik, pozadi, oznam, priOdchodu, esc, zpevnik } from './obrazovky.js';
import { ikona, pik } from './ikony.js';
import * as st from './stav.js';
import { spustZvuk, hrajPisen, ticho, ton, akord, kontext, cink } from './zvuk.js';
import { vypniMikrofon } from './mikrofon.js';
import { barva, tmava, nazev, nazevAkordu, akordTridy, jeStrunny } from './nauka.js';
import { vytvorNastroj } from './nastroj.js';
import { SR } from './prepis.js';
import * as N from './navrh.js';
import { nactiNoty, zHlasu } from './import.js';
import * as Z from './nahravka.js';
import { rekni, mlc } from './hlas.js';
import { RECI } from './reci.js';
import { vykoukniPoprve, mluvi } from './pruvodce.js';
const E = 1e-6, CHYBY = {
  velky: 'Soubor je příliš velký.', cteni: 'Soubor se nepodařilo přečíst.', zvuk: 'V souboru není zvuk, který by šlo přečíst.', kratky: 'Nahrávka je příliš krátká, potřebné jsou aspoň 2 sekundy.', format: 'Tento formát hra nezná. Použít lze PDF, MusicXML, MXL, MIDI, ABC nebo soubor MuseScore.',
  nenoty: 'V PDF se nepodařilo najít notovou osnovu. Číst jde tištěné noty, ne rukopis ani tabulatura.', heslo: 'PDF je chráněné heslem, bez něj přečíst nejde.',
  poskozeny: 'Soubor je poškozený nebo neúplný.', prazdny: 'V souboru nejsou žádné noty.', timewise: 'Tento zápis MusicXML hra nezná. Pomůže nové uložení v notačním programu.', zakazano: 'Přístup k mikrofonu není povolený. Povolit ho lze v nastavení telefonu.', mikrofon: 'Mikrofon nejde použít, možná ho používá jiná aplikace.' };
const rekniChybu = e => { if (!e?.kod) console.warn(e); oznam(CHYBY[e?.kod] || 'Něco se nepovedlo. Pomoci může nový pokus.'); };
const cas = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ── Uložení ──────────────────────────────────────────────
export function ulozPisen(n) { const S = st.stav(), i = S.vlastni.findIndex(x => x.id === n.id); if (n.noty.length) { if (i < 0) S.vlastni.push(n); else S.vlastni[i] = n; } else if (i >= 0) S.vlastni.splice(i, 1); const ok = st.uloz(); N.pripojVlastni(S.vlastni); return ok; }
function smazPisen(id) { const S = st.stav(); S.vlastni = S.vlastni.filter(x => x.id !== id); for (const p of S.profily) for (const k of Object.keys(p.pisne)) if (k.split(':')[1] === id) delete p.pisne[k]; st.uloz(); N.pripojVlastni(S.vlastni); }
/** Nový návrh ze zvuku nebo souboru se přenese do polohy, ve které jde hrát na oba nástroje. */
function pripravNavrh(n) { const o = N.hratelnyPosun(n); return { n: N.uklid(N.posun(n, o)), o }; }

// ── Odkud písnička vznikne ───────────────────────────────
export function pridat() {
  const e = obr(`<canvas class="svet"></canvas>${lista('Přidat písničku')}<div class="dlazdice zdroje">${[['rucne', 'rucne', 'Naťukat', 'tóny z klávesnice nebo hmatníku'], ['poslech', 'poslech', 'Poslechnout', 'rozpoznat hrající video nebo zpěv'], ['zvuk', 'film', 'Nahrávka', 'rozpoznat soubor se zvukem nebo videem'], ['noty', 'noty', 'Noty', 'PDF, MusicXML, MIDI, MuseScore']].map(([a, i, t, m]) => `<button data-a="${a}">${pik(i)}<b>${t}</b><small>${m}</small></button>`).join('')}</div>`, 'pridatO');
  pozadi(e, 'houby'); vykoukniPoprve('pridat'); $('.zpet', e).onclick = () => zpevnik(); let ceka = false;
  klik(e, async a => {
    if (ceka) return; await spustZvuk(); if (a === 'rucne') return editor(N.prazdny()); if (a === 'poslech') return poslech(); ceka = true; e.classList.add('nacita');
    try { const s = await Z.vyberSoubor(a === 'zvuk' ? 'zvuk' : 'noty'); if (!s || !e.isConnected) return; if (a === 'zvuk') { const x = await Z.dekoduj(s.buf); if (e.isConnected) rozbor(x, s.jmeno.replace(/\.[^.]+$/, ''), pridat); } else { const v = /\.pdf$/i.test(s.jmeno) ? await ctiPdf(s) : await nactiNoty(s.jmeno, s.buf); if (!v || (!e.isConnected && !v.pdf)) return; if (v.navrh) { ulozPisen(v.navrh); editor(v.navrh); } else if (v.hlasy.length > 1) hlasy(v); else otevriNavrh(zHlasu(v), zpravaPdf(v)); } }
    catch (x) { rekniChybu(x); } finally { ceka = false; e.classList.remove('nacita'); }
  });
}
function otevriNavrh(n0, zprava) { const { n, o } = pripravNavrh(n0); ulozPisen(n); editor(n); if (mluvi()) rekni(RECI.editor); oznam([zprava, o ? `Písnička je posunutá o ${sklon(Math.abs(o), 'půltón', 'půltóny', 'půltónů')} ${o > 0 ? 'výš' : 'níž'}, aby šla snadno hrát.` : ''].filter(Boolean).join(' ') || 'Noty jsou načtené.'); }

/** Čtení PDF trvá podle počtu stránek, proto má vlastní obrazovku s průběhem. Po odchodu vrací null. */
async function ctiPdf(s) {
  const e = obr(`<canvas class="svet"></canvas>${lista('Čtení not z PDF')}<div class="karta rozborK cteniK"><b class="kde">Otevírá se soubor</b><div class="prubeh"><i></i></div><small>Nejlépe se čtou noty uložené přímo z notačního programu. U naskenovaných stránek je potřeba počítat s opravami.</small></div>`, 'stred rozborO');
  pozadi(e, 'houby'); let zije = true; priOdchodu(() => { zije = false; }); $('.zpet', e).onclick = () => pridat();
  try { const v = await nactiNoty(s.jmeno, s.buf, (p, i, n) => { if (!e.isConnected) return; $('.prubeh i', e).style.width = Math.max(4, p * 100) + '%'; $('.kde', e).textContent = n > 1 ? `Čte se strana ${i} z ${n}` : 'Čtou se noty'; }, () => zije); return zije ? { ...v, pdf: true } : null; } catch (x) { if (!zije) return null; pridat(); throw x; }
}
const zpravaPdf = v => !v.pdf ? '' : v.obraz && !v.nejiste ? 'Noty, akordy i slova jsou přečtené z obrázku, mohou v nich být chyby. Vyplatí se je přehrát a porovnat s předlohou.' : v.nejiste ? `Noty jsou přečtené. ${v.nejiste < 5 ? `${sklon(v.nejiste, 'takt', 'takty', 'taktů')} ${v.nejiste === 1 ? 'nemá' : 'nemají'}` : `${v.nejiste} taktů nemá`} správný počet dob, podle předlohy je potřeba je zkontrolovat.` : 'Noty jsou přečtené. Vyplatí se je přehrát a porovnat s předlohou.';
/** Noty s více hlasy: vybrat ten, který nese melodii. */
function hlasy(v) {
  const e = obr(`<canvas class="svet"></canvas>${lista('Který hlas je melodie')}<div class="seznam hlasyS">${v.hlasy.map((x, i) => `<article class="pisnicka ${i === v.vyber ? 'u3' : ''}"><div class="hlp"><b>${esc(x.nazev)}</b><small>${sklon(x.noty.length, 'nota', 'noty', 'not')}${x.noty.some(q => q.s) ? ', s textem' : ''}${i === v.vyber ? ', nejspíš melodie' : ''}</small></div><div class="upravy"><button data-a="p:${i}">${ikona('ucho')}<span>Poslechnout</span></button><button data-a="v:${i}">${ikona('fajfka')}<span>Vybrat</span></button></div></article>`).join('')}</div>`, 'zpevnikO');
  pozadi(e, 'houby'); let H = null; const stop = () => { H?.stop(); H = null; }; priOdchodu(stop); $('.zpet', e).onclick = () => pridat();
  klik(e, a => { const [q, i] = a.split(':'), n = zHlasu(v, +i); stop(); if (q === 'v') otevriNavrh(n, zpravaPdf(v)); else { const p = N.naPisen(n); H = hrajPisen({ ...p, noty: p.noty.slice(0, 24), akordy: [], delka: Math.min(p.delka, 32) }, { nastroj: 'klavir' }); } });
}

// ── Poslech ──────────────────────────────────────────────
function poslech() {
  const tel = !!window.Android?.nahravej;
  const e = obr(`<canvas class="svet"></canvas>${lista('Poslechnout')}<div class="karta poslechK"><ol><li>Spustit nahrávání.</li><li>${tel ? 'Pustit video nahlas, v tomto telefonu nebo na jiném zařízení.' : 'Pustit video nebo písničku nahlas.'}</li><li>Po skončení se vrátit sem a nahrávání zastavit.</li></ol><div class="nahr"><button class="kulate velke" data-a="rec" aria-label="Nahrávat">${ikona('mikrofon')}</button><output>0:00</output><div class="hlad"><i></i></div></div>
    <div class="volby radek">${tel ? `<button class="tl" data-a="yt" disabled>${ikona('film')}Otevřít YouTube</button>` : ''}<button class="tl" data-a="posl" ${Z.maNahravku() ? '' : 'hidden'}>Rozpoznat poslední nahrávku</button></div><small>Nejlépe se pozná jasný zpěv nebo jeden melodický nástroj. Nahrávka zůstává v zařízení a po rozpoznání se smaže.</small></div>`, 'stred poslechO');
  pozadi(e, 'houby'); let R = null, iv = null, ceka = false, sila = 0; const T = $('output', e), L = $('.hlad i', e), B = $('[data-a=rec]', e), yt = $('[data-a=yt]', e);
  const vzhled = b => { B.classList.toggle('bezi', b); B.innerHTML = ikona(b ? 'stop' : 'mikrofon'); B.setAttribute('aria-label', b ? 'Zastavit' : 'Nahrávat'); if (yt) yt.disabled = !b; $('[data-a=posl]', e).hidden = b || !Z.maNahravku(); };
  const sleduj = () => { clearInterval(iv); iv = setInterval(() => { const s = R?.stav(); if (!s) return; T.textContent = cas(s.s); sila = Math.max(s.h, sila * 0.9); L.style.width = mezi(sila * 160, 2, 100) + '%'; if (!s.bezi) dost(); else if (s.s > Z.MAX_S) dost(); }, 150); };
  const dost = async () => { if (!R || ceka) return; ceka = true; clearInterval(iv); const r = R; R = null; vzhled(false); await zpracuj(() => r.stop()); ceka = false; };
  const zpracuj = async f => { e.classList.add('nacita'); try { const x = await Z.dekoduj(await f()); Z.smazNahravku(); if (e.isConnected) rozbor(x, '', poslech); } catch (x) { rekniChybu(x); } finally { e.classList.remove('nacita'); } };
  priOdchodu(() => { clearInterval(iv); if (R) { R.zahod(); R = null; } }); $('.zpet', e).onclick = () => pridat();
  klik(e, async a => {
    if (a === 'yt') return window.Android.otevri('https://m.youtube.com/'); if (a === 'posl') return zpracuj(() => Z.posledniNahravka()); if (a !== 'rec' || ceka) return; if (R) return dost();
    ceka = true; ticho(); vypniMikrofon(true); try { const r = await Z.zacniNahravat(); if (!e.isConnected) r.zahod(); else { R = r; vzhled(true); sleduj(); } } catch (x) { rekniChybu(x); } ceka = false;
  });
  if (Z.beziNahravani()) { Z.zacniNahravat().then(r => { if (e.isConnected) { R = r; vzhled(true); sleduj(); } }).catch(rekniChybu); }
}

// ── Rozpoznání ───────────────────────────────────────────
function rozbor(x, jmeno, zpet) {
  const S = x.length / SR; let od = 0, po = S, H = null, P = null;
  const e = obr(`<canvas class="svet"></canvas>${lista('Rozpoznat písničku')}<div class="karta rozborK"><div class="vlna"><canvas></canvas><i class="mimoL"></i><i class="mimoP"></i><i class="hlava" hidden></i></div><label class="usek"><span>Začátek <b class="od"></b></span><input type="range" min="0" max="${S}" step="0.5" value="0" data-k="od"></label><label class="usek"><span>Konec <b class="po"></b></span><input type="range" min="0" max="${S}" step="0.5" value="${S}" data-k="po"></label>
    <div class="prubeh" hidden><i></i></div><div class="volby radek"><button class="tl" data-a="hraj">${ikona('hraj')}Přehrát úsek</button><button class="tl hlavni" data-a="ano">${ikona('noty')}Rozpoznat</button></div><small>Vynechat jde předehra, mluvené slovo i opakování. Stačí jedna sloka s refrénem.</small></div>`, 'stred rozborO');
  pozadi(e, 'houby'); const C = $('.vlna canvas', e); C.width = 900; C.height = 150; const g = C.getContext('2d'), k = x.length / 300; g.fillStyle = '#0f8f93'; let max = 0.01; const v = Array.from({ length: 300 }, (_, i) => { let m = 0; for (let j = Math.floor(i * k); j < (i + 1) * k; j += 5) m = Math.max(m, Math.abs(x[j])); max = Math.max(max, m); return m; }); v.forEach((m, i) => { const q = Math.max(3, m / max * 140); g.fillRect(i * 3, 75 - q / 2, 2, q); });
  const uk = () => { $('.od', e).textContent = cas(od); $('.po', e).textContent = cas(po); $('.mimoL', e).style.width = od / S * 100 + '%'; $('.mimoP', e).style.width = (1 - po / S) * 100 + '%'; }; uk();
  const stop = () => { if (H) { try { H.z.stop(); } catch { /* dohrálo */ } cancelAnimationFrame(H.f); H = null; } $('.hlava', e).hidden = true; $('[data-a=hraj]', e).innerHTML = ikona('hraj') + 'Přehrát úsek'; };
  $$('input', e).forEach(i => { i.oninput = () => { stop(); if (i.dataset.k === 'od') od = Math.min(+i.value, po - 2); else po = Math.max(+i.value, od + 2); i.value = i.dataset.k === 'od' ? od : po; uk(); }; });
  priOdchodu(() => { stop(); P?.zrus(); }); $('.zpet', e).onclick = () => zpet();
  klik(e, async a => {
    if (a === 'hraj') { if (H) return stop(); await spustZvuk(); const c = kontext(), b = c.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); const z = c.createBufferSource(); z.buffer = b; z.connect(c.destination); z.start(0, od, po - od); const t = c.currentTime, q = $('.hlava', e); q.hidden = false; $('[data-a=hraj]', e).innerHTML = ikona('pauza') + 'Zastavit'; const f = () => { if (!H) return; const p = od + c.currentTime - t; if (p >= po) return stop(); q.style.left = p / S * 100 + '%'; H.f = requestAnimationFrame(f); }; H = { z, f: 0 }; f(); return; }
    if (P) { P.zrus(); P = null; return; } stop(); const J = $('.prubeh', e), A = $('[data-a=ano]', e); J.hidden = false; $('i', J).style.width = '3%'; A.innerHTML = ikona('krizek') + 'Zrušit'; $$('input,[data-a=hraj]', e).forEach(q => { q.disabled = true; });
    P = Z.rozpoznej(x.slice(Math.floor(od * SR), Math.ceil(po * SR)), p => { $('i', J).style.width = Math.max(3, p * 100) + '%'; }); let r; try { r = await P.slib; } catch (q) { rekniChybu(q); } P = null; if (!e.isConnected) return;
    if (r) { const n = { ...N.prazdny(), nazev: jmeno.slice(0, 60), takt: r.takt, bpm: r.bpm, tempoZ: 'nahravka', noty: r.noty, akordy: r.akordy }; return otevriNavrh(N.uklid({ ...n, akordy: N.slouc(n.akordy) }), 'Návrh je hotový, některé tóny mohou být špatně. Opraví je klepnutí na notu a pak na správný tón.'); }
    J.hidden = true; A.innerHTML = ikona('noty') + 'Rozpoznat'; $$('input,[data-a=hraj]', e).forEach(q => { q.disabled = false; }); if (r === null) oznam('Melodie se nepodařila najít. Pomoci může hlasitější nahrávka nebo jiný úsek.');
  });
}

// ── Editor ───────────────────────────────────────────────
const D = [[0.25, '¼'], [0.5, '½'], [1, '1'], [2, '2'], [4, '4']];
export function editor(n) {
  let vyb = -1, k = n.noty.length ? 0 : 0, d = 1, tecka = false, okt = 0, H = null, raf = 0; const hist = [], nas = st.profil().nastroj, delka = () => d * (tecka ? 1.5 : 1);
  const e = obr(`<canvas class="svet"></canvas><header class="lista"><button class="kulate zpet" aria-label="Zpět">${ikona('zpet')}</button><input class="jmenoP" maxlength="60" placeholder="Název písničky" autocomplete="off" aria-label="Název písničky"><button class="tl" data-a="text">${ikona('text')}Text</button><button class="tl" data-a="vic">${ikona('nastaveni')}Úpravy</button><button class="kulate" data-a="hraj" aria-label="Přehrát">${ikona('hraj')}</button><button class="tl hlavni hotovoE" data-a="${n.koncept ? 'pridej' : 'hotovo'}">${ikona('fajfka')}<span>${n.koncept ? 'Přidat' : 'Hotovo'}</span></button></header>
    <div class="papirE"><div class="pasE"></div></div>
    <div class="nastrE"><div class="sk delky">${D.map(([x, t]) => `<button data-a="d:${x}" aria-label="Délka ${t}">${t}</button>`).join('')}<button data-a="tecka" aria-label="S tečkou, o polovinu delší">+½</button></div><div class="sk"><button data-a="pomlka">Pomlka</button><button data-a="smaz" aria-label="Smazat tón">${ikona('smazat')}</button></div><div class="sk posun" title="Posunout zbytek písně"><button data-a="s:-1" aria-label="Zbytek písně dřív">${ikona('zpet')}</button><small>zbytek</small><button data-a="s:1" aria-label="Zbytek písně později">${ikona('dal')}</button></div><div class="sk"><button data-a="krok" aria-label="Vrátit poslední změnu">${ikona('vratit')}</button></div>${nas === 'klavir' ? `<div class="sk"><button data-a="o:-1" aria-label="Klávesnice níž">${ikona('dolu')}</button><button data-a="o:1" aria-label="Klávesnice výš">${ikona('nahoru')}</button></div>` : ''}</div>
    <div class="nastrojPole"></div><div class="vrstva"><div class="karta"></div></div>`, `editO ${nas} ${jeStrunny(nas) ? 'strun' : ''}`);
  pozadi(e, 'houby'); const papirE = $('.papirE', e), pas = $('.pasE', e), V = $('.vrstva', e), J = $('.jmenoP', e); J.value = n.nazev; let U;
  const nastroj = () => { $('.nastrojPole', e).replaceChildren(); U = jeStrunny(nas) ? vytvorNastroj(nas, $('.nastrojPole', e), { prazcu: 9 }) : vytvorNastroj('klavir', $('.nastrojPole', e), { od: 55 + okt * 12, po: 79 + okt * 12 }); };
  const zmen = f => { stop(); const p = N.kopie(n); hist.push({ n: p, k, vyb }); if (hist.length > 80) hist.shift(); f(); n = N.uklid(n); uloz(); };
  const uloz = () => { if (!ulozPisen(n)) oznam('Úložiště zařízení je plné, písnička se neuložila.'); };
  const S = () => parseFloat(getComputedStyle(document.documentElement).fontSize) * 3.1; // šířka doby
  // Buňky akordů: půlka taktu, u třídobého celý takt.
  const bunka = () => { const v = N.vTaktu(n); return v === 4 ? 2 : n.takt[1] === 8 && v % 1.5 === 0 ? 1.5 : v; };

  function kresli(doStredu) {
    const v = N.vTaktu(n), tk = Math.max(4, Math.ceil(Math.max(N.konec(n), k) / v + E) + 1), s = S(), ms = n.noty.map(x => x.m), lo = Math.min(60, ...ms), hi = Math.max(lo + 12, ...ms), y = m => (hi - m) / (hi - lo) * 100, ak = N.slouc(n.akordy), bu = bunka();
    let t = ''; for (let i = 0; i < tk; i++) { t += `<div class="taktE" style="left:${i * v * s}px;width:${v * s}px"><b>${i + 1}</b>${Array.from({ length: Math.round(v / (n.takt[1] === 8 ? 0.5 : 1)) - 1 }, (_, j) => `<i style="left:${(j + 1) * (n.takt[1] === 8 ? 0.5 : 1) / v * 100}%"></i>`).join('')}</div>`; }
    for (let b = 0; b < tk * v - E; b += bu) { const a = ak.filter(q => q.t >= b - E && q.t < b + bu - E); t += `<button class="akE ${a.length ? '' : 'nic'}" data-a="ak:${b}" style="left:${b * s}px;width:${bu * s}px" aria-label="Akord">${a.length ? a.map(q => `<span style="--b:${barva(60 + akordTridy(q.a)[0])}" class="${N.HRATELNE.includes(q.a) ? '' : 'cizi'}">${nazevAkordu(q.a)}</span>`).join('') : ''}</button>`; }
    t += `<div class="rollE">${n.noty.map((x, i) => `<button class="notaE ${i === vyb ? 'je' : ''}" data-n="${i}" style="left:${x.t * s}px;width:${Math.max(6, x.d * s - 2)}px;top:${y(x.m)}%;--b:${barva(x.m)};--t:${tmava(x.m)}">${x.d * s > 17 ? nazev(x.m) : ''}</button>`).join('')}</div>`;
    t += `<div class="slovaE">${n.noty.map(x => x.s ? `<span style="left:${x.t * s}px">${esc(x.s)}</span>` : '').join('')}</div><div class="kurzE" style="left:${k * s}px" ${vyb >= 0 ? 'hidden' : ''}></div><div class="hraE" hidden></div>`;
    pas.style.width = tk * v * s + 'px'; pas.innerHTML = t; $$('.delky button', e).forEach(b => b.classList.toggle('je', b.dataset.a === 'tecka' ? tecka : b.dataset.a === 'd:' + d)); $('[data-a=krok]', e).disabled = !hist.length; $('.posun', e).classList.toggle('ne', !n.noty.length);
    U.ukaz(vyb >= 0 ? [{ m: n.noty[vyb].m }] : []); if (doStredu) naMisto(vyb >= 0 ? n.noty[vyb].t : k);
  }
  const naMisto = t => { const s = S(), x = t * s, w = papirE.clientWidth; if (x < papirE.scrollLeft + w * 0.12 || x > papirE.scrollLeft + w * 0.75) papirE.scrollLeft = x - w * 0.5; };
  const zmenDelku = x => { if (vyb < 0) return; const t = n.noty[vyb], dal = n.noty[vyb + 1]?.t ?? Infinity; zmen(() => { n.noty[vyb].d = Math.min(x, dal - t.t); }); if (x > dal - t.t + E) oznam('Hned po tomto tónu začíná další. Místo udělá šipka u slova zbytek.'); };
  function vloz(m) {
    if (V.classList.contains('je') || H) return;
    if (vyb >= 0) { zmen(() => { n.noty[vyb].m = m; }); return kresli(); }
    const x = delka(); zmen(() => { uvolni(k, k + x); n.noty.push({ m, t: k, d: x }); }); k += x; kresli(true);
  }
  /** Uvolní místo v melodii mezi dvěma časy. */
  const uvolni = (a, b) => { n.noty = n.noty.filter(q => q.t < a - E || q.t >= b - E); for (const q of n.noty) if (q.t < a && q.t + q.d > a) q.d = a - q.t; };
  const stop = () => { if (!H) return; H.stop(); H = null; cancelAnimationFrame(raf); const b = $('[data-a=hraj]', e); if (b) b.innerHTML = ikona('hraj'); const q = $('.hraE', e); if (q) q.hidden = true; };
  function hraj() {
    if (H) return stop(); if (!n.noty.length) return oznam('Zatím není co přehrát.'); const p = N.naPisen(n), v = p.vTaktu, z = k >= N.konec(n) - E && vyb < 0 ? 0 : Math.floor((vyb >= 0 ? n.noty[vyb].t : k) / v + E) * v;
    const cast = { ...p, delka: p.delka - z, noty: p.noty.filter(x => x.t >= z - E).map(x => ({ ...x, t: x.t - z })), akordy: p.akordy.filter(a => a.t + a.d > z + E).map(a => { const t = Math.max(0, a.t - z); return { a: a.a, t, d: a.t + a.d - z - t }; }) };
    mlc(); H = hrajPisen(cast, { nastroj: 'klavir', clenove: ['plamenak', 'medved'], naKonec: () => stop() }); $('[data-a=hraj]', e).innerHTML = ikona('pauza'); const f = () => { if (!H) return; const q = $('.hraE', e), t = z + Math.max(0, H.pozice()); q.hidden = false; q.style.left = t * S() + 'px'; naMisto(t); raf = requestAnimationFrame(f); }; f();
  }
  // ── Okna ──
  let TP = null; const okno = (html, trida = '') => { stop(); TP?.stop(); TP = null; const K = $('.karta', V); K.className = 'karta oknoE ' + trida; K.innerHTML = html; V.classList.add('je'); return K; }, zavri = () => { TP?.stop(); TP = null; V.classList.remove('je'); kresli(); };
  V.onclick = x => { if (x.target === V) zavri(); };
  function oknoAkord(b) {
    const bu = bunka(), ted = N.slouc(n.akordy).filter(q => q.t >= b - E && q.t < b + bu - E)[0]?.a;
    okno(`<h2>Akord v taktu ${Math.floor(b / N.vTaktu(n) + E) + 1}</h2><div class="mrizka">${N.HRATELNE.map(a => `<button data-a="ka:${b}:${a}" class="${a === ted ? 'je' : ''}" style="--b:${barva(60 + akordTridy(a)[0])}">${nazevAkordu(a)}</button>`).join('')}</div><div class="volby radek"><button class="tl" data-a="ka:${b}:">Bez změny akordu</button><button class="tl" data-a="dopln">Doplnit celou písničku</button></div>`, 'sakordy');
  }
  function oknoText() {
    const K = okno(`<h2>Text písničky</h2><textarea rows="4" spellcheck="false" placeholder="Slova písničky"></textarea><small>Slova se rozdělí na slabiky sama a přiřadí k notám popořadě. Jiné dělení určí spojovník uvnitř slova. Podtržítko nechá notu bez slabiky.</small><p class="kolik"></p><div class="volby radek"><button class="tl" data-a="zavri">Zrušit</button><button class="tl hlavni" data-a="textok">Použít</button></div>`, 'stextem'), T = $('textarea', K), f = () => { const s = N.slabiky(T.value).length; $('.kolik', K).textContent = `${sklon(s, 'slabika', 'slabiky', 'slabik')}, ${sklon(n.noty.length, 'nota', 'noty', 'not')}`; }; T.value = N.dejText(n); T.oninput = f; f(); T.focus();
  }
  function oknoVic() {
    const y = $('.karta', V).scrollTop; okno(`<h2>Úpravy písničky</h2><div class="dvaE"><div><div class="prep"><span>Takt</span><div class="sk">${N.TAKTY.map(t => `<button data-a="takt:${t.join('/')}" class="${t.join() === n.takt.join() ? 'je' : ''}">${t.join('/')}</button>`).join('')}</div></div>
      <div class="prep"><span>Tempo <b>${n.bpm}</b></span><div class="sk"><button data-a="bpm:-4">−</button><button data-a="bpm:4">+</button></div></div><div class="prep"><span>Délky všech tónů</span><div class="sk"><button data-a="kr:0.5">poloviční</button><button data-a="kr:2">dvojité</button></div></div><div class="prep"><span>Začátky taktů</span><div class="sk"><button data-a="car:-1">dřív</button><button data-a="car:1">později</button></div></div></div>
      <div><div class="prep"><span>Výška</span><div class="sk"><button data-a="tr:-1">níž</button><button data-a="tr:1">výš</button></div></div><div class="volby"><button class="tl" data-a="poloha">Nejsnazší poloha ke hraní</button><button class="tl" data-a="dopln">Doplnit akordy k melodii</button><button class="tl" data-a="soubor">${ikona('dolu')}Uložit do souboru</button><button class="tl" data-a="smazat">${ikona('smazat')}Smazat písničku</button></div></div></div><button class="tl hlavni" data-a="zavri">Hotovo</button>`, 'svic'); $('.karta', V).scrollTop = y;
  }
  // ── Potvrzení nové písničky: název, tempo a jedno jasné tlačítko ──
  const TZ = { odhad: 'Předloha tempo neurčuje, tohle je odhad podle délek tónů. Upřesní ho posuvník nebo vyťukání.', noty: 'Tempo je přečtené z not.', nahravka: 'Tempo je odhadnuté z nahrávky.', rucne: 'Tempo je nastavené ručně.' };
  function oknoPridat() {
    if (!n.noty.length) return oznam('Zatím není co přidat. Nejdřív je potřeba aspoň jeden tón.'); if (n.tempoZ === 'odhad') { n.bpm = N.odhadTempa(n); uloz(); }
    const K = okno(`<h2>Přidat do zpěvníku</h2><label class="poleP"><span>Název</span><input class="jmenoP" maxlength="60" placeholder="Název písničky" autocomplete="off"></label>
      <div class="poleP"><span>Tempo</span><div class="tempoP"><input type="range" min="40" max="220" aria-label="Tempo"><output></output></div></div><div class="volby radek"><button class="tl" data-a="tpHraj"></button><button class="tl" data-a="tpTuk">${ikona('metronom')}Vyťukat tempo</button></div><small class="zdrojT"></small>
      <div class="volby radek"><button class="tl" data-a="zavri">Zpět k úpravám</button><button class="tl hlavni" data-a="pridejOk">${ikona('fajfka')}Přidat do zpěvníku</button></div>`, 'spridat'), I = $('input[type=range]', K), M = $('.jmenoP', K);
    M.value = n.nazev; M.oninput = () => { n.nazev = J.value = M.value.trim(); uloz(); }; M.onkeydown = x => { if (x.key === 'Enter') M.blur(); };
    ukT = () => { I.value = n.bpm; $('output', K).textContent = `${n.bpm} BPM`; $('.zdrojT', K).textContent = TZ[n.tempoZ] || TZ.rucne; $('[data-a=tpHraj]', K).innerHTML = TP ? ikona('pauza') + 'Zastavit' : ikona('hraj') + 'Poslechnout'; };
    tuky = []; I.oninput = () => nastavT(+I.value, false); I.onchange = () => nastavT(+I.value); ukT();
  }
  let ukT = () => {}, tuky = []; const hrajT = () => { mlc(); const H1 = TP = hrajPisen(N.naPisen(n), { nastroj: 'klavir', clenove: ['plamenak', 'medved'], naKonec: () => { if (TP === H1) { TP = null; ukT(); } } }); ukT(); };
  /** Změna tempa v okně. Když ukázka hraje, začne znovu v novém tempu. */
  const nastavT = (b, hned = true) => { n.bpm = mezi(Math.round(b), 40, 220); n.tempoZ = 'rucne'; uloz(); if (TP && hned) { TP.stop(); hrajT(); } else ukT(); };
  priOdchodu(() => { TP?.stop(); TP = null; });
  /** Odchod od nepřidané písničky: návrh se neztratí, ale je jasné, že ve zpěvníku ještě není. */
  const oknoOdchod = () => okno(`<h2>Písnička ještě není ve zpěvníku</h2><p>Rozepsaná zůstane nahoře ve zpěvníku a jde dokončit později.</p><div class="volby radek"><button class="tl" data-a="zahod">${ikona('smazat')}Zahodit</button><button class="tl" data-a="nechat">Nechat rozepsanou</button><button class="tl hlavni" data-a="pridej">${ikona('fajfka')}Přidat</button></div>`, 'sodchod');
  const jmenuj = () => { if (n.nazev) return; n.nazev = `Písnička ${st.stav().vlastni.findIndex(q => q.id === n.id) + 1}`; uloz(); };
  const oba = f => { zmen(f); oknoVic(); kresli(); };
  const AKCE = {
    d: x => { d = +x; tecka = false; zmenDelku(delka()); kresli(); }, tecka: () => { tecka = !tecka; zmenDelku(delka()); kresli(); }, o: x => { okt = mezi(okt + +x, -1, 1); nastroj(); kresli(); }, hraj, text: oknoText, vic: oknoVic, zavri, ak: b => oknoAkord(+b),
    pomlka: () => { if (vyb >= 0) { const t = n.noty[vyb]; zmen(() => { n.noty.splice(vyb, 1); }); k = t.t + t.d; vyb = -1; } else { const x = delka(); zmen(() => uvolni(k, k + x)); k += x; } kresli(true); },
    smaz: () => { const i = vyb >= 0 ? vyb : n.noty.reduce((s, x, j) => x.t < k - E ? j : s, -1); if (i < 0) return; const t = n.noty[i].t; zmen(() => { n.noty.splice(i, 1); }); k = t; vyb = -1; kresli(true); },
    s: x => { const t = vyb >= 0 ? n.noty[vyb].t : k, o = +x * (d < 0.5 ? 0.25 : 0.5), i = n.noty.findIndex(q => q.t >= t - E); if (i < 0) return; const pr = n.noty[i - 1]; if (n.noty[i].t + o < (pr ? pr.t + 0.25 : 0) - E) return oznam('Dřív už zbytek písně nejde posunout.'); zmen(() => { for (const q of n.noty) if (q.t >= t - E) q.t += o; if (pr && pr.t + pr.d > n.noty[i].t) pr.d = n.noty[i].t - pr.t; }); kresli(); },
    krok: () => { const p = hist.pop(); if (!p) return; stop(); n = { ...p.n, nazev: n.nazev }; k = p.k; vyb = p.vyb; uloz(); kresli(true); },
    ka: (b, a) => { const bu = bunka(); zmen(() => { n.akordy = n.akordy.filter(q => q.t < +b - E || q.t >= +b + bu - E); if (a) n.akordy.push({ a, t: +b }); }); if (a) akord('klavir', a); zavri(); }, dopln: () => { if (!n.noty.length) return oznam('Akordy se doplňují k melodii, ta je zatím prázdná.'); zmen(() => { n = N.doplnAkordy(n); }); zavri(); oznam('Akordy jsou doplněné podle melodie.'); },
    textok: () => { const t = $('textarea', V).value; zmen(() => { n = N.nastavText(n, t); }); zavri(); }, takt: x => oba(() => { n.takt = x.split('/').map(Number); }), bpm: x => { n.bpm = mezi(n.bpm + +x, 40, 220); if (n.koncept) n.tempoZ = 'rucne'; uloz(); oknoVic(); },
    kr: x => { if (+x < 1 && n.noty.some(q => q.d < 0.2)) return oznam('Tóny už jsou příliš krátké.'); oba(() => { for (const q of n.noty) { q.t *= +x; q.d *= +x; } for (const q of n.akordy) q.t *= +x; k *= +x; }); }, car: x => { const v = N.vTaktu(n), o = -x * (n.takt[1] === 8 ? 0.5 : 1); if (!n.noty.length) return; oba(() => { const p = n.noty[0].t + o < -E ? o + v : o; for (const q of n.noty) q.t += p; for (const q of n.akordy) q.t = Math.max(0, Math.round((q.t + p) / v) * v); n = N.odZacatku(n); k = 0; vyb = -1; }); },
    tr: x => { if (n.noty.some(q => q.m + +x < 36 || q.m + +x > 96)) return; oba(() => { n = N.posun(n, +x); }); if (n.noty.length) ton('klavir', n.noty[0].m); }, poloha: () => { const o = N.hratelnyPosun(n); if (!o) return oznam('Písnička už v nejsnazší poloze je.'); oba(() => { n = N.posun(n, o); }); },
    soubor: async () => { if (!n.noty.length) return oznam('Prázdná písnička se neukládá.'); const s = await Z.ulozSoubor((n.nazev || 'pisnicka').replace(/[^\p{L}\p{N} _-]/gu, '').trim() + '.pisnicka.json', N.doSouboru(n)); if (s === 'ok') oznam('Písnička je uložená v souboru. Na jiném zařízení se přidá volbou Noty.'); else if (s === 'chyba') oznam('Soubor se nepodařilo uložit.'); },
    smazat: () => { okno(`<h2>Smazat písničku?</h2><p>Smazání nejde vrátit.</p><div class="volby radek"><button class="tl" data-a="zavri">Ponechat</button><button class="tl hlavni" data-a="smazano">Smazat</button></div>`); }, smazano: () => { smazPisen(n.id); zpevnik(); },
    pridej: () => oknoPridat(), hotovo: () => { if (n.noty.length) jmenuj(); zpevnik(); }, zahod: () => { smazPisen(n.id); zpevnik(); }, nechat: () => { jmenuj(); zpevnik(); },
    tpHraj: () => { if (TP) { TP.stop(); TP = null; ukT(); } else hrajT(); },
    tpTuk: () => { const t = performance.now(); if (TP) { TP.stop(); TP = null; } if (tuky.length && t - tuky.at(-1) > 2200) tuky = []; tuky.push(t); if (tuky.length > 8) tuky.shift(); if (tuky.length > 2) nastavT((n.takt[1] === 8 ? 1.5 : 1) * 60000 * (tuky.length - 1) / (t - tuky[0])); else { ukT(); $('.zdrojT', V).textContent = 'Ťuká se v rytmu písničky, na každou dobu jednou.'; } },
    pridejOk: () => { jmenuj(); n = N.potvrd(n); if (!ulozPisen(n)) return oznam('Úložiště zařízení je plné, písnička se nepřidala.'); cink(3); zpevnik(); const c = $(`[data-pisen="${n.id}"]`); c?.scrollIntoView({ block: 'center' }); c?.classList.add('pridana'); oznam(`Písnička ${esc(n.nazev)} je ve zpěvníku.`); },
  };
  klik(e, a => { const [q, x, y] = a.split(':'); AKCE[q]?.(x, y); });
  papirE.addEventListener('click', x => { if (x.target.closest('[data-a]')) return; stop(); const b = x.target.closest('[data-n]'); if (b) { const i = +b.dataset.n; if (i === vyb) { k = n.noty[i].t + n.noty[i].d; vyb = -1; } else { vyb = i; k = n.noty[i].t; ton('klavir', n.noty[i].m); } } else { const kr = d < 0.5 ? 0.25 : 0.5; k = Math.max(0, Math.round((x.clientX - pas.getBoundingClientRect().left) / S() / kr) * kr); vyb = -1; } kresli(); });
  J.oninput = () => { n.nazev = J.value.trim(); uloz(); }; J.onkeydown = x => { if (x.key === 'Enter') J.blur(); };
  priOdchodu(bus.na('ton', t => { if (t.zdroj === 'dotyk') vloz(t.m); })); priOdchodu(stop); const zm = () => kresli(); addEventListener('resize', zm); priOdchodu(() => removeEventListener('resize', zm));
  $('.zpet', e).onclick = () => { if (V.classList.contains('je')) return zavri(); if (n.noty.length && n.koncept) return void oknoOdchod(); if (n.noty.length) jmenuj(); zpevnik(); };
  nastroj(); kresli(); return e;
}
