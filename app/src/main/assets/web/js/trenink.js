// Trénink: techniky jednotlivých větví, zásoba cvičení a sestavení dnešního plánu. Bez DOM, používají ho i testy.
// Větev = kapitola. Technika má několik druhů cvičení a každé se pokaždé poskládá znovu.
import { OSNOVA, VSECHNY_LEKCE } from './obsah.js';
import { PISNE, pisen } from './pisne.js';
import { jmeno, KYTARA_STRUNY } from './nauka.js';
import { HRA, hraDoTreninku } from './minihry.js';

/** Kolik různých cvičení se musí povést (aspoň 2 hvězdy), aby byla technika zvládnutá. */
export const CIL = 3;
const vyb = (r, a) => a[Math.floor(r() * a.length)];
const michej = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const T = s => s.split(' ');
const KOL = 6;

// ── Stavebnice cvičení ───────────────────────────────────
/** Ozvěna: náhodná procházka po tónech. skok = o kolik míst se smí přejít, od/po = délka prvního a posledního kola. */
const cesta = (tony, { skok = 1, od = 2, po = 4, ...x } = {}) => ({ r, u }) => ({ typ: 'ozvena', ...x, tony: Array.from({ length: KOL }, (_, k) => {
  const n = Math.round(od + (po - od) * k / (KOL - 1)) + (u > 1 ? 1 : 0); let i = Math.floor(r() * tony.length); const o = [tony[i]];
  while (o.length < n) { let j; do j = i + Math.ceil(r() * skok) * (r() < 0.5 ? -1 : 1); while (j < 0 || j >= tony.length || j === i); i = j; o.push(tony[i]); } return o;
}) });
/** Dva tóny dokola: C D C D. */
const houpacka = (tony, x = {}) => ({ r, u }) => ({ typ: 'ozvena', ...x, tony: michej(r, tony.flatMap((a, i) => tony.slice(i + 1).map(b => r() < 0.5 ? [a, b] : [b, a]))).concat([[tony[0], tony[1]], [tony[1], tony[0]], [tony[0], tony.at(-1)]]).slice(0, KOL - 1).map(([a, b]) => u ? [a, b, a, b] : [a, b, a]) });
/** Stejný vzorek posouvaný po tónech: C D E, D E F, E F G. */
const vzorek = (tony, vzorky, x = {}) => ({ r }) => { const v = vyb(r, vzorky), m = Math.max(...v), dolu = r() < 0.4, t = dolu ? [...tony].reverse() : tony, k = []; for (let i = 0; i + m < t.length; i++) k.push(v.map(j => t[i + j])); while (k.length < 4) k.push(...k.slice(0, 4 - k.length)); return { typ: 'ozvena', ...x, tony: k.slice(0, KOL) }; };
/** Tam a zpátky z různých míst. */
const vlna = (tony, x = {}) => ({ r }) => ({ typ: 'ozvena', ...x, tony: Array.from({ length: 5 }, (_, k) => { const d = Math.min(tony.length, 2 + (k >> 1)), i = Math.floor(r() * (tony.length - d + 1)), a = tony.slice(i, i + d), z = r() < 0.5 ? a : [...a].reverse(); return [...z, ...z.slice(0, -1).reverse()]; }) });
const najdi = (tony, x = {}) => ({ u }) => ({ typ: 'najdi', cas: 30 + u * 5, tony, ...x });
const noty = (tony, x = {}) => () => ({ typ: 'noty', kol: 6, tony, ...x });
/** Rytmus ze zásoby vzorů. bpm roste se zvládnutím. */
const rytmus = (vzory, { bpm = 76, ...x } = {}) => ({ r, u }) => ({ typ: 'rytmus', bpm: bpm + u * 6, ...x, vzory: michej(r, vzory).slice(0, 4) });
/** Rytmus poskládaný z dob. */
const skladany = (doby, { bpm = 76, dob = 4, ...x } = {}) => ({ r, u }) => ({ typ: 'rytmus', bpm: bpm + u * 4, ...x, vzory: Array.from({ length: 4 }, () => { const o = [doby[0]]; while (o.reduce((a, q) => a + delka(q), 0) < dob) { const zb = dob - o.reduce((a, q) => a + delka(q), 0); o.push(vyb(r, doby.filter(q => delka(q) <= zb))); } if (o.every(q => q.startsWith('R'))) o[0] = '1'; return o.join(' '); }) });
const delka = v => v.split(' ').reduce((a, q) => a + Number(q.replace('R:', '')), 0);
/** Rytmus, při kterém se po taktech mění akord. */
const doprovod = (vzory, akordy, { bpm = 72, stejny = false, ...x } = {}) => ({ r, u, ...c }) => { const m = znam(akordy, c), z = Math.floor(r() * m.length), v = vyb(r, vzory); return { typ: 'rytmus', smery: true, bpm: bpm + u * 5, ...x, vzory: Array.from({ length: 4 }, () => stejny ? v : vyb(r, vzory)), akordy: Array.from({ length: 4 }, (_, i) => m[(z + i) % m.length]) }; };
const znam = (a, c) => typeof a === 'function' ? a(c) : a;
const hmaty = (akordy, { pocet = 3, opak = 2, ...x } = {}) => ({ r, ...c }) => ({ typ: 'akord', opak, ...x, akordy: michej(r, znam(akordy, c)).slice(0, pocet) });
const vymeny = (akordy, { pocet = 2, cas = 40, ...x } = {}) => ({ r, ...c }) => ({ typ: 'akord', opak: 1, vymeny: true, cas, ...x, akordy: michej(r, znam(akordy, c)).slice(0, pocet) });
/** Pevné pořadí akordů, jak chodí v písničkách. */
const postup = (rady, x = {}) => ({ r, ...c }) => ({ typ: 'akord', opak: 1, vymeny: true, cas: 45, ...x, akordy: vyb(r, znam(rady, c)) });
/** Akord po jednotlivých tónech. vzory = pořadí strun nebo tónů akordu. */
const brnkani = (akordy, vzory, { kol = 4, stejny = false, ...x } = {}) => ({ r, ...c }) => { const a = znam(akordy, c), z = Math.floor(r() * a.length), v = vyb(r, vzory); return { typ: 'brnkani', ...x, kola: Array.from({ length: kol }, (_, i) => ({ a: a[(z + i) % a.length], v: stejny ? v : vyb(r, vzory) })) }; };
const sluch = (druh, x = {}) => ({ u }) => ({ typ: 'sluch', druh, kol: 5, tezke: u, ...x });
const dynamika = (rady, x = {}) => ({ r }) => ({ typ: 'dynamika', sily: vyb(r, rady), ...x });
const artik = (rady, kola, x = {}) => ({ r }) => ({ typ: 'artikulace', tony: vyb(r, rady), kola: vyb(r, kola), ...x });
const L = 'legato', S = 'staccato';

const c = (id, nazev, gen) => ({ id, nazev, gen });
const t = (id, nazev, ikona, po, cv) => ({ id, nazev, ikona, po, cv });
/** Teorie je ve všech větvích, otázky se berou z teorie.js podle větve. */
const teorie = (v, po) => t(`${v}-teorie`, 'Teorie', 'kniha', po, [
  c('vetev', 'Značky a názvy', () => ({ typ: 'teorie', rezim: 'vetev' })), c('mix', 'Všehochuť', () => ({ typ: 'teorie', rezim: 'mix' })),
  c('cas', 'Otázky na rychlost', () => ({ typ: 'teorie', rezim: 'cas' })), c('rada', 'Čtyři správně za sebou', () => ({ typ: 'teorie', rezim: 'rada' }))]);
const ucho = (v, po, cv) => t(`${v}-ucho`, 'Sluch', 'ucho', po, cv);
const VYSKA = c('vyska', 'Vyšší tón', sluch('vyska')), SMER = c('smer', 'Nahoru, nebo dolů', sluch('smer')), STEJNE = c('stejne', 'Stejné, nebo jiné', sluch('stejne')), POCET = c('pocet', 'Kolik tónů', sluch('pocet'));

const CTVRTKY = ['1 1 1 1', '1 1 1 R:1', '1 R:1 1 R:1', '1 1 R:1 1', '1 R:1 1 1', 'R:1 1 1 1', '1 R:1 R:1 1', 'R:1 1 R:1 1'];
const PULOVE = ['1 1 2', '2 1 1', '2 2', '1 2 1', '1 1 1 1', '3 1', '1 3', '2 1 R:1'];
const OSMINKY = ['1 1 .5 .5 1', '.5 .5 .5 .5 1 1', '1 .5 .5 1 .5 .5', '.5 .5 1 1 R:1', '1 .5 .5 .5 .5 1', '.5 .5 1 .5 .5 1', '.5 .5 R:1 .5 .5 1', '1 R:1 .5 .5 1'];
const SIPKY = ['1 1 1 1', '1 .5 .5 1 1', '.5 .5 1 .5 .5 1', '1 .5 .5 .5 .5 1', '1 1 .5 .5 1', '1 1 1 .5 .5', '.5 .5 .5 .5 1 1'];
const OSTROV = ['1 .5 1 .5 .5 .5', '1 .5 1 .5 1', '1 .5 .5 R:.5 .5 .5 .5', '1 .5 .5 1 1', '.5 .5 .5 1 .5 1', '1 .5 1 .5 .5 .5'];
// Brnkání: pořadí strun (0 = G, 1 = C, 2 = E, 3 = A).
const PRSTY_L = [[0, 2, 3, 2], [1, 2, 3, 2], [0, 1, 2, 3], [3, 2, 1, 0], [0, 2, 1, 3]], PRSTY_T = [[0, 2, 3, 2, 1, 2, 3, 2], [0, 1, 2, 3, 2, 1], [1, 3, 2, 3], [0, 3, 2, 3, 1, 3, 2, 3], [0, 2, 1, 3, 0, 2, 1, 3], [0, 1, 2, 3, 3, 2, 1, 0]], VALCIK = [[0, 2, 3], [1, 2, 3], [0, 2, 3, 1, 2, 3], [1, 3, 2]];
// Rozklady na klavír: pořadí tónů akordu odspodu.
const ROZ_L = [[0, 1, 2], [2, 1, 0], [0, 1, 2, 1], [0, 2, 1, 2]], ROZ_T = [[0, 2, 1, 2, 0, 2, 1, 2], [0, 1, 2, 1, 0, 1, 2, 1], [2, 1, 0, 1], [0, 1, 2, 2, 1, 0], [1, 0, 2, 0]];
const G4 = T('G4 C4 E4 A4'), V = { volnaG: true }, PET = T('C4 D4 E4 F4 G4'), PETL = T('C3 D3 E3 F3 G3'), OKT = T('C4 D4 E4 F4 G4 A4 B4 C5'), P = { poloha: true };
const uA = ({ hot }) => hot('u3-5') ? ['C', 'Am', 'F'] : ['C', 'Am'], u4A = ({ hot }) => hot('u4-6') ? ['C', 'F', 'G7', 'Am'] : ['C', 'G7', 'Am'], kA = ({ hot }) => ['C', ...(hot('k4-2') ? ['F'] : []), ...(hot('k4-3') ? ['G7'] : []), ...(hot('k4-6') ? ['Am', 'Dm'] : [])], kA2 = x => { const a = kA(x); return a.length > 1 ? a : ['C', 'F']; };

const E6 = T('E2 A2 D3 G3 B3 E4'), KOKT = T('C3 D3 E3 F3 G3 A3 B3 C4'), g3A = ({ hot }) => hot('g3-5') ? ['Em', 'Am', 'D'] : ['Em', 'Am'], g4A = ({ hot }) => hot('g4-6') ? ['D', 'A7', 'G', 'Em'] : ['D', 'A7', 'Em'], g5A = ['C', 'Am', 'Em', 'G'];
// Vybrnkávání na kytaře: 0 = basová struna akordu, 1–3 = struny G, H a e. Čísla od 10 jsou struny od nejtlustší.
const PRSTY_K = [[0, 1, 2, 3], [0, 3, 2, 1], [0, 2, 1, 3], [0, 1, 2, 1]], PRSTY_KT = [[0, 1, 2, 3, 2, 1], [0, 1, 2, 1, 3, 1, 2, 1], [0, 2, 1, 2, 3, 2, 1, 2], [0, 1, 2, 3, 0, 1, 2, 3]], STRUNU = [[10, 11, 12, 13, 14, 15], [15, 14, 13, 12, 11, 10]];

export const TECHNIKY = {
  u1: [
    t('u1-struny', 'Brnkání strun', 'ozvena', 'u1-3', [c('poporade', 'Struny popořadě', cesta(G4, V)), c('preskoc', 'Struny na přeskáčku', cesta(G4, { skok: 3, ...V })), c('dvojice', 'Dvě struny dokola', houpacka(G4, V)), c('vlna', 'Tam a zpátky', vlna(G4, V)), c('honicka', 'Honička strun', najdi(G4, V))]),
    t('u1-tep', 'Pravidelný tep', 'buben', 'u1-4', [c('pomlky', 'Kroky a ticho', rytmus(CTVRTKY)), c('dlouhe', 'Dlouhé a krátké', rytmus(PULOVE)), c('skladany', 'Rytmus z kostek', skladany(['1', 'R:1', '2'])), c('svizne', 'Svižný krok', rytmus(CTVRTKY.slice(0, 5), { bpm: 94 })), c('valcik', 'Na tři doby', skladany(['1', '2', 'R:1'], { dob: 3 }))]),
    t('u1-palec', 'Palec po strunách', 'ruka', 'u1-6', [c('dolu', 'Struny shora dolů', brnkani([null], [[0, 1, 2, 3], [1, 2, 3], [0, 1, 2]])), c('ctyri', 'Čtyřikrát stejně', brnkani([null], PRSTY_L, { stejny: true })), c('michane', 'Pokaždé jinak', brnkani([null], PRSTY_L)), c('valcik', 'Brnkání na tři', brnkani([null], VALCIK.slice(0, 3)))]),
    ucho('u1', 'u1-5', [VYSKA, SMER, STEJNE, POCET]), teorie('u1', 'u1-2')],
  u2: [
    t('u2-cde', 'Tóny C, D a E', 'uke', 'u2-2', [c('kroky', 'Kroky C, D, E', cesta(PET.slice(0, 3))), c('skoky', 'Skoky C, D, E', cesta(PET.slice(0, 3), { skok: 2 })), c('houpacka', 'Prst dolů a pryč', houpacka(PET.slice(0, 3))), c('vlna', 'Tam a zpátky', vlna(PET.slice(0, 3))), c('honicka', 'Honička tónů', najdi(PET.slice(0, 3)))]),
    t('u2-efg', 'Tóny E, F a G', 'uke', 'u2-4', [c('kroky', 'Kroky E, F, G', cesta(PET.slice(2))), c('skoky', 'Skoky E, F, G', cesta(PET.slice(2), { skok: 2 })), c('houpacka', 'Ukazováček a prsteníček', houpacka(PET.slice(2))), c('honicka', 'Honička tónů', najdi(PET.slice(2)))]),
    t('u2-pet', 'Přechody mezi strunami', 'ozvena', 'u2-4', [c('kroky', 'Pět schodů', cesta(PET, { od: 3, po: 5 })), c('vzorek', 'Posouvaný vzorek', vzorek(PET, [[0, 1, 2], [0, 2, 1], [0, 1, 0, 1]])), c('skoky', 'Velké skoky', cesta(PET, { skok: 3 })), c('vlna', 'Vlna', vlna(PET)), c('honicka', 'Honička po celém krku', najdi(PET))]),
    t('u2-noty', 'Čtení not', 'noty', 'u2-5', [c('dolni', 'Dolní noty', noty(PET.slice(0, 3))), c('horni', 'Horní noty', noty(PET.slice(2))), c('vse', 'Pět not', noty(PET, { kol: 8 })), c('trojice', 'Noty po třech', noty(PET, { radek: 3, kol: 9 }))]),
    ucho('u2', 'u2-4', [c('ton', 'Který tón po C', sluch('ton', { tony: PET })), VYSKA, SMER, POCET, STEJNE]), teorie('u2', 'u2-1')],
  u3: [
    t('u3-hmaty', 'Čisté akordy', 'akord', 'u3-2', [c('stridave', 'Každý akord dvakrát', hmaty(uA)), c('trikrat', 'Dva akordy potřetí', hmaty(uA, { pocet: 2, opak: 3 })), c('kolecko', 'Akordy dokola', ({ r, ...x }) => { const a = michej(r, uA(x)); return { typ: 'akord', opak: 1, akordy: [...a, ...a].slice(0, 5) }; }), c('struna', 'Zkouška strunu po struně', brnkani(uA, [[0, 1, 2, 3], [3, 2, 1, 0]], { kol: 3 }))]),
    t('u3-vymeny', 'Výměny akordů', 'znovu', 'u3-3', [c('dva', 'Dva akordy', vymeny(uA)), c('sprint', 'Rychlé výměny', vymeny(uA, { cas: 25 })), c('rada', 'Akordy v řadě', postup(x => x.hot('u3-5') ? [['C', 'Am', 'F', 'Am'], ['Am', 'F', 'C'], ['F', 'C', 'Am']] : [['C', 'Am'], ['Am', 'C']])), c('vrytmu', 'Výměna s rytmem', doprovod(['1 1 1 R:1', '1 1 R:1 R:1'], uA, { smery: false }))]),
    t('u3-sipky', 'Dolů a nahoru', 'dolu', 'u3-4', [c('zaklad', 'Šipky', rytmus(SIPKY, { smery: true })), c('svizne', 'Svižné šipky', rytmus(SIPKY, { smery: true, bpm: 90 })), c('kostky', 'Šipky z kostek', skladany(['1', '.5 .5'], { smery: true })), c('pomlky', 'Šipky s tichem', skladany(['1', '.5 .5', 'R:1'], { smery: true }))]),
    t('u3-doprovod', 'Rytmus s akordy', 'buben', 'u3-4', [c('dvatakty', 'Akord na každý takt', doprovod(SIPKY.slice(0, 3), uA)), c('stejny', 'Jeden rytmus, různé akordy', doprovod(SIPKY, uA, { stejny: true })), c('pestry', 'Pestrý doprovod', doprovod(SIPKY, uA)), c('natri', 'Doprovod na tři', doprovod(['1 1 1', '1 .5 .5 1', '1 1 .5 .5'], uA))]),
    t('u3-prsty', 'Brnkání akordu', 'ruka', 'u3-3', [c('strunyC', 'Čtyři struny', brnkani(uA, PRSTY_L.slice(0, 3))), c('stejne', 'Jeden vzorek', brnkani(uA, PRSTY_L, { stejny: true })), c('michane', 'Pokaždé jiný vzorek', brnkani(uA, PRSTY_L)), c('valcik', 'Brnkání na tři', brnkani(uA, VALCIK.slice(0, 3)))]),
    teorie('u3', 'u3-1')],
  u4: [
    t('u4-g7', 'Výměny s G7', 'akord', 'u4-2', [c('cg', 'C a G7', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['C', 'G7'] })), c('amg', 'A moll a G7', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['Am', 'G7'] })), c('sprint', 'Rychlé výměny', ({ r }) => ({ typ: 'akord', opak: 1, vymeny: true, cas: 25, akordy: michej(r, ['C', 'G7']) })), c('ciste', 'Čisté G7', () => ({ typ: 'akord', opak: 2, akordy: ['G7', 'C', 'G7'] })), c('struna', 'Struny v G7', brnkani(['G7', 'C'], [[0, 1, 2, 3], [3, 2, 1, 0]]))]),
    t('u4-tri', 'Akordy dokola', 'znovu', 'u4-6', [c('cfg', 'C, F a G7', postup([['C', 'F', 'G7'], ['C', 'F', 'C', 'G7'], ['F', 'G7', 'C']])), c('ctyri', 'Čtyři akordy', postup([['C', 'Am', 'F', 'G7'], ['Am', 'F', 'C', 'G7'], ['F', 'C', 'G7', 'Am']], { cas: 50 })), c('dva', 'Vylosované akordy', vymeny(u4A)), c('ciste', 'Čisté hmaty', hmaty(u4A))]),
    t('u4-osminky', 'Osminky', 'buben', 'u4-4', [c('zaklad', 'Osminky a kroky', rytmus(OSMINKY, { bpm: 78 })), c('kostky', 'Osminky z kostek', skladany(['1', '.5 .5', 'R:1'])), c('svizne', 'Svižné osminky', rytmus(OSMINKY, { bpm: 90 })), c('natri', 'Osminky na tři', skladany(['1', '.5 .5'], { dob: 3 }))]),
    t('u4-doprovod', 'Doprovod', 'dolu', 'u4-4', [c('takty', 'Akord na každý takt', doprovod(SIPKY, u4A)), c('natri', 'Doprovod na tři', doprovod(['1 1 1', '1 .5 .5 1', '1 .5 .5 .5 .5', '1 1 .5 .5'], u4A)), c('stejny', 'Jeden rytmus, různé akordy', doprovod([...SIPKY, ...OSMINKY.slice(0, 4)], u4A, { stejny: true })), c('prsty', 'Brnkání akordů', brnkani(u4A, PRSTY_L))]),
    t('u4-melodie', 'Melodie do A', 'ozvena', 'u4-5', [c('kroky', 'Šest tónů', cesta(OKT.slice(0, 6), { od: 3, po: 5 })), c('vzorek', 'Posouvaný vzorek', vzorek(OKT.slice(0, 6), [[0, 1, 2], [0, 2, 1], [0, 2]])), c('skoky', 'Skoky', cesta(OKT.slice(0, 6), { skok: 4 })), c('noty', 'Z not', noty(OKT.slice(0, 6), { radek: 3, kol: 9 })), c('honicka', 'Honička tónů', najdi(OKT.slice(0, 6)))]),
    teorie('u4', 'u4-1')],
  u5: [
    t('u5-ostrov', 'Ostrovní rytmus', 'buben', 'u5-1', [c('zaklad', 'Houpavé vzory', rytmus(OSTROV, { smery: true })), c('svizne', 'Svižné houpání', rytmus(OSTROV, { smery: true, bpm: 90 })), c('akordy', 'Ostrov s akordy', doprovod(OSTROV.slice(0, 2), ['C', 'Am', 'F', 'G7'], { stejny: true })), c('pestre', 'Vzory a akordy', doprovod([...OSTROV, ...SIPKY.slice(1, 4)], ['C', 'Am', 'F', 'G7']))]),
    t('u5-stupnice', 'Stupnice C dur', 'pokrok', 'u5-2', [c('kroky', 'Schody', cesta(OKT, { od: 4, po: 6 })), c('tercie', 'Ob jeden tón', vzorek(OKT, [[0, 2], [0, 2, 1]])), c('trojky', 'Po třech tónech', vzorek(OKT, [[0, 1, 2], [0, 1, 2, 1], [0, 1, 2, 3]])), c('vlna', 'Tam a zpátky', vlna(OKT)), c('honicka', 'Honička tónů', najdi(OKT))]),
    t('u5-vymeny', 'Výměny s D moll a G', 'znovu', 'u5-3', [c('dmg', 'D moll a G', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['Dm', 'G'] })), c('rady', 'Písničková řada', postup([['C', 'Am', 'Dm', 'G'], ['Dm', 'G', 'C'], ['G', 'C', 'Dm'], ['F', 'Dm', 'G', 'C']], { cas: 50 })), c('los', 'Vylosované akordy', vymeny(['C', 'Am', 'F', 'G7', 'Dm', 'G'], { pocet: 3 })), c('ciste', 'Čisté hmaty', hmaty(['Dm', 'G', 'F', 'G7']))]),
    t('u5-pima', 'Vybrnkávání', 'ruka', 'u5-4', [c('jeden', 'Jeden vzorek', brnkani(['C', 'Am', 'F', 'G7'], PRSTY_T, { stejny: true })), c('michane', 'Pokaždé jiný vzorek', brnkani(['C', 'Am', 'F', 'G7'], [...PRSTY_L, ...PRSTY_T])), c('valcik', 'Vybrnkávání na tři', brnkani(['C', 'G7', 'Am', 'Dm'], VALCIK)), c('drzet', 'Jeden akord, čtyři vzorky', ({ r, ...x }) => brnkani([vyb(r, ['C', 'Am', 'F', 'G7'])], PRSTY_T)({ r, ...x }))]),
    ucho('u5', 'u5-6', [c('akord', 'Který akord', sluch('akord', { akordy: ['C', 'F', 'G7', 'Am'] })), c('durmoll', 'Dur, nebo moll', sluch('durmoll')), c('ton', 'Který tón po C', sluch('ton', { tony: PET })), SMER, POCET]), teorie('u5', 'u5-2')],
  u6: [
    t('u6-ad', 'Akordy A a D', 'akord', 'u6-1', [c('ad', 'A a D', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['A', 'D'] })), c('rada', 'Tři akordy v řadě', postup([['A', 'D', 'G'], ['D', 'G', 'A'], ['D', 'A', 'G', 'A']], { cas: 50 })), c('ciste', 'Čisté hmaty', hmaty(['A', 'D', 'G'])), c('rytmus', 'A a D s rytmem', doprovod([...SIPKY.slice(1, 5), ...OSTROV.slice(0, 1)], ['A', 'D', 'G']))]),
    t('u6-barre', 'Malé barré', 'ruka', 'u6-2', [c('bf', 'B a F', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['Bb', 'F'] })), c('struny', 'Zkouška strunu po struně', brnkani(['Bb', 'F'], [[0, 1, 2, 3], [3, 2, 1, 0], [2, 3, 2, 3]])), c('rada', 'Barré v řadě', postup([['F', 'Bb', 'C7'], ['Bb', 'F', 'C7', 'F'], ['F', 'Dm', 'Bb', 'C7']], { cas: 50 })), c('ciste', 'Čisté hmaty', hmaty(['Bb', 'Gm', 'F', 'C7']))]),
    t('u6-poloha', 'Vysoké tóny', 'ozvena', 'u6-6', [c('kroky', 'Schody k sedmému pražci', cesta(T('A4 B4 C5 D5 E5'))), c('vzorek', 'Posouvaný vzorek', vzorek(T('G4 A4 B4 C5 D5 E5'), [[0, 1, 2], [0, 2, 1], [0, 1, 0, 2]])), c('skoky', 'Skoky po krku', cesta(T('E4 G4 A4 C5 E5'), { skok: 2 })), c('honicka', 'Honička nahoře', najdi(T('A4 B4 C5 D5 E5')))]),
    t('u6-prsty', 'Brnkání s výměnami', 'znovu', 'u6-5', [c('ohen', 'Řada u ohně', brnkani(['Am', 'F', 'C', 'G7', 'E7'], PRSTY_T, { stejny: true, kol: 5 })), c('michane', 'Pokaždé jiný vzorek', brnkani(['Am', 'Dm', 'E7', 'C', 'G'], [...PRSTY_L, ...PRSTY_T])), c('valcik', 'Brnkání na tři', brnkani(['F', 'Bb', 'C7', 'Dm'], VALCIK)), c('rytmus', 'Doprovod u ohně', doprovod([...SIPKY, ...OSTROV], ['Am', 'F', 'C', 'G7', 'E7']))]),
    t('u6-dynamika', 'Hlasitě a potichu', 'hlas', 'u6-4', [c('stridat', 'Střídání', dynamika(['pfpfpf', 'fpfpfp'])), c('prekvapeni', 'Nečekané změny', dynamika(['ppfpff', 'fppffp', 'pffpfp', 'ffppfp'])), c('ozvena', 'Hlas a ozvěna', dynamika(['fpfpfpfp'])), c('potichu', 'Většinou potichu', dynamika(['pppfpp', 'ppfppp', 'pfpppp']))]),
    teorie('u6', 'u6-1')],
  g1: [
    t('g1-tenke', 'Tenké struny', 'ozvena', 'g1-3', [c('poporade', 'Struny popořadě', cesta(E6.slice(3))), c('preskoc', 'Struny na přeskáčku', cesta(E6.slice(3), { skok: 2 })), c('dvojice', 'Dvě struny dokola', houpacka(E6.slice(3))), c('vlna', 'Tam a zpátky', vlna(E6.slice(3))), c('honicka', 'Honička strun', najdi(E6.slice(3)))]),
    t('g1-tep', 'Pravidelný tep', 'buben', 'g1-4', [c('pomlky', 'Kroky a ticho', rytmus(CTVRTKY)), c('dlouhe', 'Dlouhé a krátké', rytmus(PULOVE)), c('skladany', 'Rytmus z kostek', skladany(['1', 'R:1', '2'])), c('svizne', 'Svižný krok', rytmus(CTVRTKY.slice(0, 5), { bpm: 94 })), c('valcik', 'Na tři doby', skladany(['1', '2', 'R:1'], { dob: 3 }))]),
    t('g1-tluste', 'Tlusté struny', 'ozvena', 'g1-5', [c('poporade', 'Struny popořadě', cesta(E6.slice(0, 3))), c('vsech', 'Všech šest strun', cesta(E6, { skok: 2 })), c('dvojice', 'Dvě struny dokola', houpacka(E6.slice(0, 3))), c('daleko', 'Velké skoky', cesta(E6, { skok: 4 })), c('honicka', 'Honička šesti strun', najdi(E6))]),
    t('g1-palec', 'Palec po strunách', 'ruka', 'g1-6', [c('dolu', 'Struny shora dolů', brnkani([null], [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3], [2, 3, 4, 5]])), c('tri', 'Tři a tři', brnkani([null], [[0, 1, 2], [3, 4, 5], [5, 4, 3], [2, 1, 0]])), c('bas', 'Tlustá a tenká', brnkani([null], [[0, 5, 1, 5], [0, 3, 1, 4], [0, 4, 1, 4]])), c('michane', 'Pokaždé jinak', brnkani([null], [[0, 2, 1, 3], [5, 4, 3, 2], [0, 3, 4, 5], [1, 3, 4, 5]]))]),
    ucho('g1', 'g1-5', [VYSKA, SMER, STEJNE, POCET]), teorie('g1', 'g1-2')],
  g2: [
    t('g2-cde', 'Tóny C, D a E', 'kytara', 'g2-2', [c('kroky', 'Kroky C, D, E', cesta(PET.slice(0, 3))), c('skoky', 'Skoky C, D, E', cesta(PET.slice(0, 3), { skok: 2 })), c('houpacka', 'Prst dolů a pryč', houpacka(PET.slice(0, 3))), c('vlna', 'Tam a zpátky', vlna(PET.slice(0, 3))), c('honicka', 'Honička tónů', najdi(PET.slice(0, 3)))]),
    t('g2-efg', 'Tóny E, F a G', 'kytara', 'g2-4', [c('kroky', 'Kroky E, F, G', cesta(PET.slice(2))), c('skoky', 'Skoky E, F, G', cesta(PET.slice(2), { skok: 2 })), c('houpacka', 'Ukazováček a prsteníček', houpacka(PET.slice(2))), c('honicka', 'Honička tónů', najdi(PET.slice(2)))]),
    t('g2-pet', 'Přechody mezi strunami', 'ozvena', 'g2-4', [c('kroky', 'Pět schodů', cesta(PET, { od: 3, po: 5 })), c('vzorek', 'Posouvaný vzorek', vzorek(PET, [[0, 1, 2], [0, 2, 1], [0, 1, 0, 1]])), c('skoky', 'Velké skoky', cesta(PET, { skok: 3 })), c('vlna', 'Vlna', vlna(PET)), c('honicka', 'Honička po celém krku', najdi([...E6.slice(0, 5), ...PET]))]),
    t('g2-noty', 'Čtení not', 'noty', 'g2-5', [c('dolni', 'Dolní noty', noty(PET.slice(0, 3))), c('horni', 'Horní noty', noty(PET.slice(2))), c('vse', 'Pět not', noty(PET, { kol: 8 })), c('trojice', 'Noty po třech', noty(PET, { radek: 3, kol: 9 }))]),
    ucho('g2', 'g2-4', [c('ton', 'Který tón po C', sluch('ton', { tony: PET })), VYSKA, SMER, POCET, STEJNE]), teorie('g2', 'g2-1')],
  g3: [
    t('g3-hmaty', 'Čisté akordy', 'akord', 'g3-2', [c('stridave', 'Každý akord dvakrát', hmaty(g3A)), c('trikrat', 'Dva akordy potřetí', hmaty(g3A, { pocet: 2, opak: 3 })), c('kolecko', 'Akordy dokola', ({ r, ...x }) => { const a = michej(r, g3A(x)); return { typ: 'akord', opak: 1, akordy: [...a, ...a].slice(0, 5) }; }), c('struna', 'Zkouška strunu po struně', brnkani(g3A, STRUNU, { kol: 3 }))]),
    t('g3-vymeny', 'Výměny akordů', 'znovu', 'g3-3', [c('dva', 'Dva akordy', vymeny(g3A)), c('sprint', 'Rychlé výměny', vymeny(g3A, { cas: 25 })), c('rada', 'Akordy v řadě', postup(x => x.hot('g3-5') ? [['Em', 'Am', 'D', 'Am'], ['Am', 'D', 'Em'], ['D', 'Em', 'Am']] : [['Em', 'Am'], ['Am', 'Em']])), c('vrytmu', 'Výměna s rytmem', doprovod(['1 1 1 R:1', '1 1 R:1 R:1'], g3A, { smery: false }))]),
    t('g3-sipky', 'Dolů a nahoru', 'dolu', 'g3-4', [c('zaklad', 'Šipky', rytmus(SIPKY, { smery: true })), c('svizne', 'Svižné šipky', rytmus(SIPKY, { smery: true, bpm: 90 })), c('kostky', 'Šipky z kostek', skladany(['1', '.5 .5'], { smery: true })), c('pomlky', 'Šipky s tichem', skladany(['1', '.5 .5', 'R:1'], { smery: true }))]),
    t('g3-doprovod', 'Rytmus s akordy', 'buben', 'g3-4', [c('dvatakty', 'Akord na každý takt', doprovod(SIPKY.slice(0, 3), g3A)), c('stejny', 'Jeden rytmus, různé akordy', doprovod(SIPKY, g3A, { stejny: true })), c('pestry', 'Pestrý doprovod', doprovod(SIPKY, g3A)), c('natri', 'Doprovod na tři', doprovod(['1 1 1', '1 .5 .5 1', '1 1 .5 .5'], g3A))]),
    t('g3-bas', 'Bas a akord', 'ruka', 'g3-3', [c('basy', 'Bas a tenké struny', brnkani(g3A, [[0, 1, 2, 3], [0, 3, 2, 1]])), c('stejne', 'Jeden vzorek', brnkani(g3A, PRSTY_K, { stejny: true })), c('michane', 'Pokaždé jiný vzorek', brnkani(g3A, PRSTY_K)), c('valcik', 'Brnkání na tři', brnkani(g3A, [[0, 1, 2], [0, 2, 3], [0, 3, 2]]))]),
    teorie('g3', 'g3-1')],
  g4: [
    t('g4-a7', 'Výměny s A7', 'akord', 'g4-2', [c('da', 'D a A7', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['D', 'A7'] })), c('ema', 'E moll a A7', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['Em', 'A7'] })), c('sprint', 'Rychlé výměny', ({ r }) => ({ typ: 'akord', opak: 1, vymeny: true, cas: 25, akordy: michej(r, ['D', 'A7']) })), c('ciste', 'Čisté A7', () => ({ typ: 'akord', opak: 2, akordy: ['A7', 'D', 'A7'] })), c('struna', 'Struny v A7', brnkani(['A7', 'D'], STRUNU))]),
    t('g4-tri', 'Akordy dokola', 'znovu', 'g4-6', [c('dga', 'D, G a A7', postup([['D', 'G', 'A7'], ['D', 'G', 'D', 'A7'], ['G', 'A7', 'D']])), c('ctyri', 'Čtyři akordy', postup([['D', 'Em', 'G', 'A7'], ['Em', 'G', 'D', 'A7'], ['G', 'D', 'Em', 'Am']], { cas: 50 })), c('sprint', 'Rychlé G', vymeny(['G', 'D', 'Em'], { cas: 25 })), c('ciste', 'Čistý zvuk', hmaty(['G', 'D', 'A7', 'Em'], { pocet: 3 }))]),
    t('g4-osminky', 'Osminky', 'buben', 'g4-4', [c('zaklad', 'Osminky a kroky', rytmus(OSMINKY, { bpm: 78 })), c('kostky', 'Osminky z kostek', skladany(['1', '.5 .5', 'R:1'])), c('svizne', 'Svižné osminky', rytmus(OSMINKY, { bpm: 90 })), c('natri', 'Osminky na tři', skladany(['1', '.5 .5'], { dob: 3 }))]),
    t('g4-doprovod', 'Doprovod', 'dolu', 'g4-4', [c('takty', 'Akord na každý takt', doprovod(SIPKY, g4A)), c('natri', 'Doprovod na tři', doprovod(['1 1 1', '1 .5 .5 1', '1 .5 .5 .5 .5', '1 1 .5 .5'], g4A)), c('stejny', 'Jeden rytmus, různé akordy', doprovod(SIPKY, g4A, { stejny: true })), c('osminky', 'Osminkový doprovod', doprovod(['.5 .5 .5 .5 .5 .5 .5 .5', '1 .5 .5 .5 .5 .5 .5'], g4A))]),
    t('g4-melodie', 'Hluboká melodie', 'ozvena', 'g4-5', [c('dolni', 'Schody C, D, E, F', cesta(KOKT.slice(0, 4), { od: 3, po: 4 })), c('kroky', 'Šest tónů', cesta(KOKT.slice(0, 6), { od: 3, po: 5 })), c('vzorek', 'Posouvaný vzorek', vzorek(KOKT.slice(0, 6), [[0, 1, 2], [0, 2, 1], [0, 2]])), c('skoky', 'Skoky', cesta(KOKT.slice(0, 6), { skok: 3 })), c('honicka', 'Honička na silných strunách', najdi(KOKT.slice(0, 6)))]),
    teorie('g4', 'g4-1')],
  g5: [
    t('g5-houpani', 'Houpavý rytmus', 'buben', 'g5-1', [c('zaklad', 'Houpavé vzory', rytmus(OSTROV, { smery: true })), c('svizne', 'Svižné houpání', rytmus(OSTROV, { smery: true, bpm: 90 })), c('akordy', 'Houpání s akordy', doprovod(OSTROV.slice(0, 2), ['Em', 'G', 'D', 'A7'], { stejny: true })), c('pestry', 'Pestré houpání', doprovod(OSTROV, ['D', 'G', 'A7', 'Em']))]),
    t('g5-stupnice', 'Stupnice C dur', 'pokrok', 'g5-2', [c('kroky', 'Schody', cesta(KOKT, { od: 4, po: 6 })), c('tercie', 'Ob jeden tón', vzorek(KOKT, [[0, 2], [0, 2, 1]])), c('trojky', 'Po třech tónech', vzorek(KOKT, [[0, 1, 2], [0, 1, 2, 1], [0, 1, 2, 3]])), c('vlna', 'Tam a zpátky', vlna(KOKT)), c('honicka', 'Honička po stupnici', najdi(KOKT))]),
    t('g5-c', 'Výměny s akordem C', 'znovu', 'g5-3', [c('cam', 'C a A moll', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['C', 'Am'] })), c('cg', 'C a G', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['C', 'G'] })), c('rady', 'Písničková řada', postup([['C', 'G', 'Am', 'Em'], ['G', 'D', 'Em', 'C'], ['Am', 'C', 'G', 'D']], { cas: 50 })), c('ciste', 'Čisté C', hmaty(['C', 'G', 'Am'])), c('struna', 'Struny v akordu C', brnkani(['C', 'Am'], STRUNU))]),
    t('g5-pima', 'Vybrnkávání', 'ruka', 'g5-4', [c('jeden', 'Jeden vzorek', brnkani(g5A, PRSTY_KT, { stejny: true })), c('michane', 'Pokaždé jiný vzorek', brnkani(g5A, [...PRSTY_K, ...PRSTY_KT])), c('valcik', 'Vybrnkávání na tři', brnkani(g5A, [[0, 1, 2], [0, 2, 3], [0, 1, 2, 3, 2, 1]])), c('dlouhe', 'Delší řada', brnkani(['C', 'Am', 'Em', 'G', 'D'], PRSTY_KT, { stejny: true, kol: 6 }))]),
    ucho('g5', 'g5-6', [c('akord', 'Který akord', sluch('akord', { akordy: ['C', 'G', 'D', 'Em'] })), c('durmoll', 'Dur, nebo moll', sluch('durmoll')), c('ton', 'Který tón po C', sluch('ton', { tony: PET })), SMER, POCET]), teorie('g5', 'g5-2')],
  g6: [
    t('g6-ea', 'Akordy E a A', 'akord', 'g6-1', [c('ea', 'E a A', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['E', 'A'] })), c('rada', 'Tři akordy v řadě', postup([['A', 'D', 'E'], ['D', 'E', 'A'], ['A', 'E', 'D', 'E']], { cas: 50 })), c('durmoll', 'Dur a moll', vymeny(['E', 'Em', 'A', 'Am'], { pocet: 3, cas: 50 })), c('ciste', 'Čistý zvuk', hmaty(['E', 'A', 'D'])), c('struna', 'Struny v E a A', brnkani(['E', 'A'], STRUNU))]),
    t('g6-barre', 'Malé barré', 'ruka', 'g6-3', [c('fc', 'F a C', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['F', 'C'] })), c('struny', 'Zkouška strunu po struně', brnkani(['F', 'C'], STRUNU)), c('rada', 'Řada s F', postup([['C', 'F', 'G'], ['Am', 'F', 'C', 'G'], ['F', 'C', 'Am']], { cas: 50 })), c('ciste', 'Čisté F', () => ({ typ: 'akord', opak: 2, akordy: ['F', 'Am', 'F'] }))]),
    t('g6-poloha', 'Vysoké tóny', 'ozvena', 'g6-6', [c('kroky', 'Schody k pátému pražci', cesta(T('D4 E4 F4 G4 A4'))), c('vzorek', 'Posouvaný vzorek', vzorek(T('C4 D4 E4 F4 G4 A4'), [[0, 1, 2], [0, 2, 1], [0, 1, 0, 2]])), c('skoky', 'Skoky po krku', cesta(T('E4 F4 G4 A4 B4'), { skok: 3 })), c('honicka', 'Honička po celém krku', najdi(T('E2 A2 C3 E3 A3 C4 G4 A4')))]),
    t('g6-prsty', 'Brnkání s výměnami', 'znovu', 'g6-5', [c('ohen', 'Řada u ohně', brnkani(['Am', 'C', 'G', 'D', 'E7'], PRSTY_KT, { stejny: true, kol: 5 })), c('michane', 'Pokaždé jiný vzorek', brnkani(['Am', 'Em', 'E7', 'C', 'G'], [...PRSTY_K, ...PRSTY_KT])), c('natri', 'Na tři doby', brnkani(['C', 'G', 'Am', 'Em'], [[0, 1, 2, 3, 2, 1], [0, 2, 3]], { kol: 5 })), c('dvojite', 'Akord na dva takty', brnkani(['Am', 'Am', 'E7', 'E7'], PRSTY_KT, { kol: 6 }))]),
    t('g6-dynamika', 'Hlasitě a potichu', 'hlas', 'g6-4', [c('stridat', 'Střídání', dynamika(['pfpfpf', 'fpfpfp'])), c('prekvapeni', 'Nečekané změny', dynamika(['ppfpff', 'fppffp', 'pffpfp', 'ffppfp'])), c('ozvena', 'Hlas a ozvěna', dynamika(['fpfpfpfp', 'ffppffpp'])), c('dlouhe', 'Dlouhá řada', dynamika(['pfppffpf', 'fpffppfp']))]),
    teorie('g6', 'g6-1')],
  k1: [
    t('k1-prsty', 'Prsty po řadě', 'ruka', 'k1-4', [c('cisla', 'Čísla prstů', () => ({ typ: 'prsty', kol: 8 })), c('kroky', 'Kroky C, D, E', cesta(PET.slice(0, 3), P)), c('houpacka', 'Dva prsty dokola', houpacka(PET.slice(0, 3), P)), c('skoky', 'Skoky C, D, E', cesta(PET.slice(0, 3), { skok: 2, ...P })), c('vlna', 'Tam a zpátky', vlna(PET.slice(0, 3), P))]),
    t('k1-klavesy', 'Orientace na klávesách', 'lupa', 'k1-4', [c('cerne', 'Dvojčata a trojčata', () => ({ typ: 'najdi', druh: 'cerne', cas: 35 })), c('cde', 'Honička C, D, E', najdi(PET.slice(0, 3))), c('dvec', 'Nízké a vysoké C', najdi(T('C4 C5'))), c('oktavy', 'Dvě patra kláves', najdi(T('C4 D4 E4 C5 D5 E5')))]),
    t('k1-tep', 'Pravidelný tep', 'buben', 'k1-5', [c('dlouhe', 'Dlouhé a krátké', rytmus(PULOVE)), c('pomlky', 'Kroky a ticho', rytmus(CTVRTKY)), c('kostky', 'Rytmus z kostek', skladany(['1', '2', 'R:1'])), c('svizne', 'Svižný krok', rytmus([...PULOVE, ...CTVRTKY.slice(0, 3)], { bpm: 92 })), c('natri', 'Na tři doby', skladany(['1', '2', 'R:1'], { dob: 3 }))]),
    ucho('k1', 'k1-6', [VYSKA, SMER, STEJNE, POCET]), teorie('k1', 'k1-1')],
  k2: [
    t('k2-pet', 'Pět prstů v řadě', 'ruka', 'k2-1', [c('schody', 'Pět schodů', cesta(PET, { od: 3, po: 5, ...P })), c('vzorek', 'Posouvaný vzorek', vzorek(PET, [[0, 1, 2], [0, 2, 1], [0, 1, 0, 1]], P)), c('vlna', 'Tam a zpátky', vlna(PET, P)), c('slabe', 'Čtvrtý a pátý prst', houpacka(T('E4 F4 G4'), P)), c('honicka', 'Honička kláves', najdi(PET))]),
    t('k2-skoky', 'Skoky mezi prsty', 'ozvena', 'k2-1', [c('ob', 'Ob jeden prst', cesta(T('C4 E4 G4'), P)), c('velke', 'Velké skoky', cesta(PET, { skok: 4, ...P })), c('tercie', 'Dvojice ob klávesu', vzorek(PET, [[0, 2], [2, 0], [0, 2, 0]], P)), c('houpacka', 'Palec a ostatní', ({ r }) => ({ typ: 'ozvena', poloha: true, tony: michej(r, T('D4 E4 F4 G4')).concat('G4').map(q => ['C4', q, 'C4', q]) }))]),
    t('k2-noty', 'Čtení not', 'noty', 'k2-3', [c('dolni', 'Dolní noty', noty(PET.slice(0, 3))), c('horni', 'Horní noty', noty(PET.slice(2))), c('vse', 'Pět not', noty(PET, { kol: 8 })), c('trojice', 'Noty po třech', noty(PET, { radek: 3, kol: 9 }))]),
    t('k2-artik', 'Vázaně a krátce', 'nota', 'k2-4', [c('tri', 'Tři tóny', artik([T('C4 D4 E4'), T('E4 D4 C4'), T('E4 F4 G4')], [[L, S, L, S], [S, L, S, L]])), c('vazane', 'Hlavně vázaně', artik([T('C4 D4 E4 F4'), T('G4 F4 E4 D4')], [[L, L, L], [L, L, S, L]])), c('kratce', 'Hlavně krátce', artik([T('C4 E4 G4'), T('G4 E4 C4'), T('C4 C4 G4')], [[S, S, S], [S, S, L, S]])), c('pet', 'Celá ruka', artik([PET, [...PET].reverse()], [[L, S, L], [S, L, S]]))]),
    ucho('k2', 'k2-6', [c('ton', 'Který tón po C', sluch('ton', { tony: PET })), VYSKA, SMER, POCET, STEJNE]), teorie('k2', 'k2-3')],
  k3: [
    t('k3-leva', 'Levá ruka', 'ruka', 'k3-1', [c('schody', 'Schody levou rukou', cesta(PETL, { od: 3, po: 5, ...P })), c('skoky', 'Skoky levou rukou', cesta(PETL, { skok: 3, ...P })), c('vzorek', 'Posouvaný vzorek', vzorek(PETL, [[0, 1, 2], [0, 2, 1], [0, 1, 0, 1]], P)), c('basy', 'Malíček a palec', houpacka(T('C3 E3 G3'), P)), c('honicka', 'Honička v basu', najdi(PETL))]),
    t('k3-basnoty', 'Basový klíč', 'noty', 'k3-3', [c('dolni', 'Dolní noty', noty(PETL.slice(0, 3), { klic: 'F' })), c('horni', 'Horní noty', noty(PETL.slice(2), { klic: 'F' })), c('vse', 'Pět not', noty(PETL, { klic: 'F', kol: 8 })), c('trojice', 'Noty po třech', noty(PETL, { klic: 'F', radek: 3, kol: 9 }))]),
    t('k3-osminky', 'Osminky a pomlky', 'buben', 'k3-4', [c('zaklad', 'Osminky a kroky', rytmus(OSMINKY, { bpm: 78 })), c('kostky', 'Rytmus z kostek', skladany(['1', '.5 .5', 'R:1'])), c('dlouhe', 'Osminky a půlové', skladany(['2', '.5 .5', '1'])), c('svizne', 'Svižné osminky', rytmus(OSMINKY, { bpm: 90 }))]),
    t('k3-ruce', 'Střídání rukou', 'znovu', 'k3-5', [c('ozvena', 'Pravá volá, levá odpovídá', ({ r }) => ({ typ: 'ozvena', poloha: true, tony: Array.from({ length: 5 }, () => { const i = Math.floor(r() * 3), k = r() < 0.5 ? [i, i + 1] : [i + 2, i + 1]; return [...k.map(j => PET[j]), ...k.map(j => PETL[j])]; }) })), c('stejne', 'Stejný tón oběma rukama', ({ r }) => ({ typ: 'ozvena', poloha: true, tony: michej(r, [0, 1, 2, 3, 4]).map(i => [PETL[i], PET[i], PETL[i]]) })), c('bas', 'Bas a melodie', ({ r }) => ({ typ: 'ozvena', poloha: true, tony: Array.from({ length: 5 }, () => [vyb(r, ['C3', 'G3']), vyb(r, PET), vyb(r, PET.slice(1, 4))]) })), c('honicka', 'Honička oběma rukama', najdi([...PETL.slice(0, 3), ...PET.slice(0, 3)]))]),
    t('k3-dynamika', 'Hlasitě a potichu', 'hlas', 'k3-6', [c('stridat', 'Střídání', dynamika(['pfpfpf', 'fpfpfp'])), c('prekvapeni', 'Nečekané změny', dynamika(['ppfpff', 'fppffp', 'pffpfp', 'ffppfp'])), c('ozvena', 'Hlas a ozvěna', dynamika(['fpfpfpfp'])), c('potichu', 'Většinou potichu', dynamika(['pppfpp', 'ppfppp', 'pfpppp']))]),
    teorie('k3', 'k3-3')],
  k4: [
    t('k4-hmaty', 'Tři klávesy najednou', 'akord', 'k4-2', [c('stridave', 'Každý akord dvakrát', hmaty(kA2)), c('trikrat', 'Dva akordy potřetí', hmaty(kA2, { pocet: 2, opak: 3 })), c('kolecko', 'Akordy dokola', ({ r, ...x }) => { const a = michej(r, kA2(x)); return { typ: 'akord', opak: 1, akordy: [...a, ...a, ...a].slice(0, 5) }; }), c('poton', 'Akord tón po tónu', brnkani(kA2, [[0, 1, 2], [2, 1, 0]], { kol: 3 }))]),
    t('k4-vymeny', 'Výměny akordů', 'znovu', 'k4-3', [c('dva', 'Dva akordy', vymeny(['C', 'F', 'G7'])), c('rada', 'Písničková řada', postup([['C', 'F', 'C', 'G7'], ['C', 'F', 'G7'], ['F', 'G7', 'C']])), c('sprint', 'Rychlé výměny', vymeny(['C', 'F', 'G7'], { cas: 25 })), c('rytmus', 'Akordy v rytmu', doprovod(['1 1 1 1', '2 1 1', '1 1 2', '2 2'], ['C', 'F', 'G7'], { smery: false }))]),
    t('k4-rozklady', 'Rozložené akordy', 'ozvena', 'k4-4', [c('jeden', 'Jeden vzorek', brnkani(['C', 'F', 'G7'], ROZ_L, { stejny: true })), c('michane', 'Pokaždé jiný vzorek', brnkani(['C', 'F', 'G7'], ROZ_L)), c('alberti', 'Houpavý bas', brnkani(['C', 'F', 'G7'], [[0, 2, 1, 2], [0, 2, 1, 2, 0, 2, 1, 2]], { stejny: true })), c('natri', 'Rozklady na tři', brnkani(['C', 'F', 'G7'], [[0, 1, 2], [2, 1, 0], [0, 2, 1]]))]),
    t('k4-moll', 'Mollové akordy', 'akord', 'k4-6', [c('amdm', 'A moll a D moll', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['Am', 'Dm'] })), c('durmoll', 'Dur a moll', vymeny(['C', 'Am', 'F', 'Dm'], { pocet: 3 })), c('rada', 'Čtyři akordy v řadě', postup([['C', 'Am', 'F', 'G7'], ['Am', 'Dm', 'G7', 'C'], ['Am', 'F', 'C', 'G7']], { cas: 50 })), c('rozklad', 'Moll po tónech', brnkani(['Am', 'Dm', 'C'], ROZ_L))]),
    ucho('k4', 'k4-5', [c('durmoll', 'Dur, nebo moll', sluch('durmoll')), c('akord', 'Který akord', sluch('akord', { akordy: ['C', 'F', 'G7'] })), c('ton', 'Který tón po C', sluch('ton', { tony: PET })), POCET, SMER]), teorie('k4', 'k4-1')],
  k5: [
    t('k5-palec', 'Palec pod dlaní', 'ruka', 'k5-1', [c('tunel', 'Tunelem tam a zpátky', vlna(T('D4 E4 F4 G4'))), c('schody', 'Přes E a F', cesta(T('C4 D4 E4 F4 G4 A4'), { od: 4, po: 6 })), c('houpacka', 'Prostředníček a palec', houpacka(T('D4 E4 F4'))), c('vzorek', 'Posouvaný vzorek', vzorek(OKT, [[0, 1, 2, 3], [0, 1, 2]]))]),
    t('k5-stupnice', 'Stupnice', 'pokrok', 'k5-2', [c('kroky', 'Schody C dur', cesta(OKT, { od: 4, po: 6 })), c('tercie', 'Ob jeden tón', vzorek(OKT, [[0, 2], [0, 2, 1]])), c('gdur', 'Schody G dur', cesta(T('G4 A4 B4 C5 D5 E5 F#5 G5'), { od: 3, po: 5 })), c('fdur', 'Schody F dur', cesta(T('F4 G4 A4 Bb4 C5 D5 E5 F5'), { od: 3, po: 5 })), c('honicka', 'Honička tónů', najdi(OKT))]),
    t('k5-cerne', 'Černé klávesy', 'klavir', 'k5-5', [c('fis', 'F a Fis', cesta(T('E4 F4 F#4 G4'))), c('be', 'H a B', cesta(T('A4 Bb4 B4 C5'))), c('honicka', 'Honička černých', najdi(T('F#4 Bb4 C#5 Eb5'))), c('pulton', 'Půltóny', houpacka(T('F4 F#4 G4 G#4')))]),
    t('k5-rozklady', 'Rozklady', 'ozvena', 'k5-3', [c('jeden', 'Jeden vzorek', brnkani(['C', 'Am', 'F', 'G7'], ROZ_T, { stejny: true })), c('michane', 'Pokaždé jiný vzorek', brnkani(['C', 'Am', 'F', 'G7'], [...ROZ_L, ...ROZ_T])), c('gdur', 'Rozklady v G dur', brnkani(['G', 'C', 'D7'], ROZ_T, { stejny: true })), c('natri', 'Rozklady na tři', brnkani(['F', 'Bb', 'C7'], [[0, 1, 2], [2, 1, 0], [0, 2, 1]]))]),
    ucho('k5', 'k5-6', [c('akord', 'Který akord', sluch('akord', { akordy: ['C', 'F', 'G7', 'Am'] })), c('durmoll', 'Dur, nebo moll', sluch('durmoll')), c('ton', 'Který tón po C', sluch('ton', { tony: PET })), STEJNE, POCET]), teorie('k5', 'k5-2')],
  k6: [
    t('k6-stupnice', 'Stupnice v moll', 'pokrok', 'k6-1', [c('kroky', 'Schody a moll', cesta(T('A3 B3 C4 D4 E4 F4 G4 A4'), { od: 4, po: 6 })), c('tercie', 'Ob jeden tón', vzorek(T('A3 B3 C4 D4 E4 F4 G4 A4'), [[0, 2], [0, 2, 1]])), c('vodici', 'S tónem Gis', cesta(T('E4 F4 G#4 A4'))), c('vlna', 'Tam a zpátky', vlna(T('A3 B3 C4 D4 E4')))]),
    t('k6-noty', 'Noty bez nápovědy', 'noty', 'k6-4', [c('linky', 'Noty na linkách', noty(T('E4 G4 B4 D5 F5'), { kol: 8 })), c('mezery', 'Noty v mezerách', noty(T('F4 A4 C5 E5'), { kol: 8 })), c('trojice', 'Noty po třech', noty([...OKT, 'D5', 'E5'], { radek: 3, kol: 9 })), c('bas', 'Noty v basu', noty(PETL, { klic: 'F', kol: 8 }))]),
    t('k6-akordy', 'Akordy v moll', 'akord', 'k6-3', [c('ame', 'A moll a E7', () => ({ typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: ['Am', 'E7'] })), c('rada', 'Noční řada', postup([['Am', 'Dm', 'Am', 'E7'], ['Am', 'G', 'F', 'E7'], ['Dm', 'Am', 'E7']], { cas: 50 })), c('ciste', 'Čisté hmaty', hmaty(['Am', 'Dm', 'E7', 'Em'])), c('los', 'Vylosované akordy', vymeny(['Am', 'Dm', 'E7', 'C', 'F', 'G'], { pocet: 3 }))]),
    t('k6-rozklady', 'Rozklady v moll', 'ozvena', 'k6-3', [c('jeden', 'Jeden vzorek', brnkani(['Am', 'Dm', 'E7'], ROZ_T, { stejny: true })), c('michane', 'Pokaždé jiný vzorek', brnkani(['Am', 'Dm', 'E7', 'F'], [...ROZ_L, ...ROZ_T])), c('natri', 'Rozklady na tři', brnkani(['Am', 'G', 'F', 'E7'], [[0, 1, 2], [2, 1, 0], [0, 2, 1]])), c('drzet', 'Jeden akord, čtyři vzorky', ({ r, ...x }) => brnkani([vyb(r, ['Am', 'Dm', 'E7'])], ROZ_T)({ r, ...x }))]),
    t('k6-vyraz', 'Výraz', 'hlas', 'k6-1', [c('prekvapeni', 'Hlasitě a potichu', dynamika(['ppfpff', 'fppffp', 'pffpfp'])), c('vazane', 'Vázaně a krátce', artik([T('A4 B4 C5'), T('C5 B4 A4'), T('E4 F4 G4 A4')], [[L, S, L, S], [S, L, S, L]])), c('ozvena', 'Hlas a ozvěna', dynamika(['fpfpfpfp'])), c('dlouhe', 'Dlouhé oblouky', artik([PET, [...PET].reverse()], [[L, L, L]]))]),
    teorie('k6', 'k6-1')],
};
export const VSECHNY_TECHNIKY = {};
for (const [v, ts] of Object.entries(TECHNIKY)) for (const q of ts) VSECHNY_TECHNIKY[q.id] = { ...q, vetev: v, nastroj: { u: 'uke', g: 'kytara', k: 'klavir' }[v[0]] };

// ── Stav větví ───────────────────────────────────────────
export const uroven = (p, id) => Math.min(CIL, p.techniky?.[id]?.ok?.length || 0);
export const hotova = (p, id) => (p.hvezdy[id] || 0) > 0;
export const odemcena = (p, q) => hotova(p, q.po);
/** Větev je zvládnutá, když jsou hotové všechny lekce a každá technika. */
export const splnena = (p, k) => k.lekce.every(l => hotova(p, l.id)) && TECHNIKY[k.id].every(q => uroven(p, q.id) >= CIL);
export const zvladnuta = (p, k) => !!p.vetve?.[k.id] || splnena(p, k);
/** Pořadí nejnovější větve: první, která ještě není zvládnutá. Když jsou všechny, vrací poslední. */
export function vetev(p, n) { const i = OSNOVA[n].findIndex(k => !zvladnuta(p, k)); return i < 0 ? OSNOVA[n].length - 1 : i; }
export const vseZvladnuto = (p, n) => OSNOVA[n].every(k => zvladnuta(p, k));
/** Starší hráči: kapitoly před tou, kam už došli, se počítají za zvládnuté. */
export function doplnVetve(p, dnes) { if (p.vetve) return; p.vetve = {}; p.techniky ||= {}; for (const ks of Object.values(OSNOVA)) { let m = -1; ks.forEach((k, i) => { if (k.lekce.some(l => hotova(p, l.id))) m = i; }); for (let i = 0; i < m; i++) p.vetve[ks[i].id] = dnes; } }

const DEN = 864e5, dni = (a, b) => Math.round((new Date(b) - new Date(a)) / DEN);
/** Kolik dní uplynulo od posledního hraní. 0 = dnes už se hrálo, null = ještě nikdy. */
export function pauza(p, dnes) { if (p.dny[dnes] && hral(p.dny[dnes])) return 0; const d = Object.keys(p.dny).filter(x => x < dnes && hral(p.dny[x])).sort().at(-1); return d ? dni(d, dnes) : null; }
const hral = d => !!(d.lekce || d.pisne || d.cviceni || d.s >= 60);

// ── Výběr cvičení ────────────────────────────────────────
/** Nejdřív druhy, které se ještě nepovedly, potom ty nejdéle nehrané. */
export function druhy(p, q, pocet, r = Math.random) {
  const s = p.techniky?.[q.id] || {}, h = s.hist || [], stari = x => { const i = h.lastIndexOf(x.id); return i < 0 ? 99 : h.length - i; };
  return michej(r, q.cv).sort((a, b) => ((s.ok || []).includes(a.id) - (s.ok || []).includes(b.id)) || stari(b) - stari(a)).filter((x, _, a) => a.length <= pocet || stari(x) > 1 || (s.ok || []).length < CIL && !(s.ok || []).includes(x.id)).slice(0, pocet);
}
export function sestav(p, q, cv, { r = Math.random, lehce = false } = {}) {
  const l = cv.gen({ r, u: lehce ? 0 : Math.min(2, uroven(p, q.id)), hot: id => hotova(p, id) });
  return { ...l, nazev: cv.nazev, id: `${q.id}-${cv.id}`, nastroj: VSECHNY_TECHNIKY[q.id].nastroj, vetev: VSECHNY_TECHNIKY[q.id].vetev, trenink: true };
}
const krok = (p, cast, q, cv, o) => ({ cast, tech: q.id, cv: cv.id, l: sestav(p, q, cv, o) });

/** Tóny a akordy, které už hráč z lekcí zná. Podle nich se vybírá písnička. */
export function umi(p, n) {
  const h = id => hotova(p, id), a = new Set(); for (const k of OSNOVA[n]) for (const l of k.lekce) if (h(l.id)) (l.typ === 'akord' ? l.akordy : []).forEach(x => a.add(x)); if (n === 'uke' && h('u4-7')) a.add('C7'); if (n === 'uke' && h('u6-5')) a.add('E7');
  if (n === 'kytara') { if (h('g5-5')) a.add('D7'); if (h('g6-2')) a.add('E7'); return { akordy: a, tony: h('g6-6') ? [40, 71] : h('g4-5') ? [48, 67] : h('g2-4') ? [60, 67] : h('g2-2') ? [60, 64] : null, cerne: h('g6-6') }; }
  const m = n === 'uke' ? (h('u6-7') ? [60, 81] : h('u5-2') ? [60, 72] : h('u4-5') ? [60, 69] : h('u2-4') ? [60, 67] : h('u2-2') ? [60, 64] : null) : (h('k5-2') ? [48, 81] : h('k3-5') ? [48, 69] : h('k2-1') ? [60, 69] : null);
  return { akordy: a, tony: m, cerne: n === 'uke' ? h('u6-7') : h('k5-5') };
}
/** Zvládne hráč písničku s tím, co už umí? Vrací { jde, chybi: akordy, které ještě nezná }. */
export function zvladne(p, n, id, uprava = 'melodie', u = umi(p, n)) {
  const q = pisen(id, n, uprava), mel = q.noty.every(x => u.tony && x.m >= u.tony[0] && x.m <= u.tony[1] && (u.cerne || ![1, 3, 6, 8, 10].includes(x.m % 12))), chybi = [...new Set(q.akordy.map(x => x.a))].filter(a => !u.akordy.has(a));
  if (uprava === 'doprovod') return { jde: !!q.akordy.length && !chybi.length, chybi }; if (n === 'kytara' && q.struny) return { jde: hotova(p, 'g5-4') && !chybi.length, chybi }; if (n === 'kytara' && q.noty.every(x => KYTARA_STRUNY.includes(x.m))) return { jde: hotova(p, 'g1-5'), chybi: [] }; if (n === 'uke' && q.otevrena) return { jde: hotova(p, 'u1-3'), chybi: [] };
  return { jde: mel && (uprava !== 'obe' || hotova(p, 'k3-6')), chybi: [] };
}

// ── Slabá místa ──────────────────────────────────────────
// p.slabiny[nástroj][klíč] = { e: podíl potíží 0–1, n: kolikrát }. Klíč 't:64' je tón, 'a:C>G7' výměna akordů.
export function pripisSlabiny(p, n, o) { const S = (p.slabiny ||= {})[n] ||= {}; for (const [k, x] of Object.entries(o)) { const s = S[k] ||= { e: 0, n: 0 }; s.n++; s.e = Math.round((s.e + (x - s.e) * Math.max(0.25, 1 / s.n)) * 1000) / 1000; } }
export function slabiny(p, n) { return Object.entries(p.slabiny?.[n] || {}).filter(([, s]) => s.n >= 3 && s.e >= 0.3).sort((a, b) => b[1].e - a[1].e).map(([k]) => k); }
export const jistoty = (p, n) => Object.entries(p.slabiny?.[n] || {}).filter(([, s]) => s.n >= 6 && s.e < 0.08).sort((a, b) => b[1].n - a[1].n).map(([k]) => k);
/** Krátké cvičení na jedno slabé místo: tón se sousedy, nebo výměna dvou akordů. */
export function naSlabinu(p, n, k, { r = Math.random } = {}) {
  const [d, x] = k.split(':'), spol = { nastroj: n, vetev: OSNOVA[n][vetev(p, n)].id, trenink: true, id: 'slabina-' + k };
  if (d === 'a') return { cast: 'slabina', slab: k, l: { ...spol, typ: 'akord', opak: 1, vymeny: true, cas: 40, akordy: x.split('>'), nazev: 'Výměna, která drhne' } };
  const m = +x, z = umi(p, n).tony || [m - 2, m + 2], bile = []; for (let i = Math.min(z[0], m); i <= Math.max(z[1], m); i++) if (i === m || ![1, 3, 6, 8, 10].includes(i % 12)) bile.push(i);
  const j = bile.indexOf(m), okoli = [j - 1, j + 1, j - 2, j + 2].map(i => bile[i]).filter(v => v !== undefined).slice(0, 3), kola = okoli.flatMap(o => [[o, m, o], [m, o, m, o]]); if (!kola.length) kola.push([m, m]);
  return { cast: 'slabina', slab: k, l: { ...spol, typ: 'ozvena', tony: michej(r, kola).slice(0, 5).map(t => t.map(jmeno)), nazev: 'Tón, který zlobí' } };
}
export function pisne(p, n) {
  const { akordy, tony, cerne } = umi(p, n), i = vetev(p, n), o = [];
  for (const [id, s] of Object.entries(PISNE)) {
    if ((s.jen && s.jen !== n) || s.uroven > i + 1) continue; const q = pisen(id, n), mel = n === 'kytara' && (q.struny || q.noty.every(x => KYTARA_STRUNY.includes(x.m))) ? zvladne(p, n, id).jde : q.noty.every(x => tony && x.m >= tony[0] && x.m <= tony[1] && (cerne || ![1, 3, 6, 8, 10].includes(x.m % 12)));
    if (mel && !q.otevrena) o.push({ pisen: id }); if (akordy.size > 1 && !id.startsWith('stupnice') && pisen(id, n, 'doprovod').akordy.every(x => akordy.has(x.a))) o.push({ pisen: id, uprava: 'doprovod' });
  }
  return o.map(x => ({ ...x, klic: `${n}:${x.pisen}:${x.uprava || 'melodie'}` }));
}
const nedavno = (p, x) => (p.repertoar || []).lastIndexOf(x);

// ── Dnešní plán ──────────────────────────────────────────
const MINUT = { ladeni: 0.7, ozvena: 1.1, rytmus: 1.4, sluch: 0.8, najdi: 0.9, noty: 0.9, akord: 1.4, brnkani: 1.2, teorie: 1, dynamika: 0.8, artikulace: 1, prsty: 0.6, karty: 0.8, pisen: 2, minihra: 1.2 };
export const minut = kroky => Math.max(1, Math.round(kroky.reduce((a, k) => a + (MINUT[k.l.typ] || 1) + (k.l.karty ? 0.4 : 0) + (k.cast === 'lekce' ? 0.6 : 0), 0)));
/**
 * Sestaví trénink: základy podle délky pauzy, techniky nejnovější větve, teorie, nová lekce a písnička.
 * Základy jsou ze starších větví, nejdéle netrénované první. Další větev přijde, až je tahle zvládnutá.
 */
export function naplanuj(p, n, dnes, { r = Math.random, deti = false } = {}) {
  const i = vetev(p, n), k = OSNOVA[n][i], pz = pauza(p, dnes), kroky = [], uz = new Set(), vse = vseZvladnuto(p, n);
  const stari = q => { const d = p.techniky?.[q.id]?.posl; return d ? dni(d, dnes) : 999; }, pridej = (cast, q, pocet, o = {}) => druhy(p, q, pocet, r).forEach(cv => { if (uz.has(`${q.id}-${cv.id}`)) return; uz.add(`${q.id}-${cv.id}`); kroky.push(krok(p, cast, q, cv, { r, ...o })); });
  const podle = (a, f) => michej(r, a).sort((x, y) => f(x) - f(y)), jeT = q => q.id.endsWith('-teorie');
  const mam = TECHNIKY[k.id].filter(q => odemcena(p, q)), pilovat = podle(mam.filter(q => !jeT(q) && uroven(p, q.id) < CIL), q => uroven(p, q.id) * 100 - Math.min(99, stari(q)));
  const drive = OSNOVA[n].slice(0, vse ? i + 1 : i).flatMap(x => TECHNIKY[x.id]).filter(q => !jeT(q) && odemcena(p, q));
  const dvojice = (vse || !pilovat.length ? podle(mam.filter(q => !jeT(q)), q => -stari(q)) : pilovat).slice(0, 2), jsou = new Set(dvojice);
  // Základy
  const lad = { uke: 'u1-2', kytara: 'g1-2' }[n]; if (lad && pz !== 0 && hotova(p, lad)) kroky.push({ cast: 'zaklady', l: { ...VSECHNY_LEKCE[lad], karty: undefined, nazev: 'Naladit struny', trenink: true } });
  let zakladu = pz === null || pz === 0 ? 0 : pz < 2 ? 1 : pz < 7 ? 2 : pz < 21 ? 3 : 4; if (deti) zakladu = Math.min(3, zakladu);
  const zpet = podle((drive.length ? drive : mam.filter(q => !jeT(q))).filter(q => !jsou.has(q)), q => -Math.min(60, stari(q))); zpet.slice(0, zakladu).forEach(q => pridej('zaklady', q, 1, { lehce: pz >= 7 }));
  // Co minule drhlo
  const sl = slabiny(p, n)[0]; if (sl) kroky.push(naSlabinu(p, n, sl, { r }));
  // Techniky: víc cvičení po sobě, děti o jedno méně
  dvojice.forEach((q, j) => pridej('technika', q, deti && j ? 1 : 2));
  if (dvojice.length === 1 && zpet.length > zakladu) pridej('technika', zpet[zakladu], 1);
  // Teorie: dokud není z větve otevřená, opakuje se předchozí
  const teo = mam.find(jeT) || (i ? TECHNIKY[OSNOVA[n][i - 1].id].find(jeT) : null); if (teo) pridej('teorie', teo, 1);
  // Nová lekce, na začátku cesty i víc
  const nove = k.lekce.filter(l => !hotova(p, l.id)), kolik = dvojice.length === 0 ? 3 : dvojice.length === 1 ? 2 : 1;
  nove.slice(0, kolik).forEach(l => kroky.push({ cast: 'lekce', l: { ...VSECHNY_LEKCE[l.id] } }));
  // Písnička: nejdéle nehraná z těch, které jdou zahrát
  const pi = nove.slice(0, kolik).some(l => l.typ === 'pisen') ? null : podle(pisne(p, n), x => nedavno(p, x.klic))[0];
  if (pi) kroky.push({ cast: 'pisen', klic: pi.klic, l: { typ: 'pisen', pisen: pi.pisen, uprava: pi.uprava, nazev: PISNE[pi.pisen].nazev, nastroj: n, vetev: k.id, trenink: true } });
  // Na konec minihra z už otevřených zastávek, nejdéle nehraná. Jde přeskočit.
  const hr = hraDoTreninku(p, n, OSNOVA[n].slice(0, i + 1), { r }); if (hr) kroky.push({ cast: 'hra', hra: hr.hra, u: hr.u, l: { typ: 'minihra', nazev: HRA[hr.hra].nazev, nastroj: n, vetev: k.id, trenink: true } });
  return { den: dnes, nastroj: n, vetev: k.id, pauza: pz, kroky, i: 0 };
}
/** Zapíše cvičení. Vrací úroveň předtím a potom a zda se tím dokončila větev. */
export function zapis(p, kr, h, dnes) {
  const q = VSECHNY_TECHNIKY[kr.tech], s = (p.techniky ||= {})[q.id] ||= { ok: [], hist: [] }, pred = uroven(p, q.id); s.posl = dnes; s.hist = [...s.hist, kr.cv].slice(-8); if (h >= 2 && !s.ok.includes(kr.cv)) s.ok.push(kr.cv);
  return { pred, po: uroven(p, q.id), vetev: dokonci(p, q.nastroj, dnes) };
}
/** Když je nejnovější větev splněná, uloží to a vrátí ji. */
export function dokonci(p, n, dnes) { p.vetve ||= {}; const k = OSNOVA[n].find(x => !p.vetve[x.id]); if (!k || !splnena(p, k)) return null; p.vetve[k.id] = dnes; return k; }
