// Hudební nauka: názvy tónů, akordy, hmatník. Bez DOM, používají ji i testy.
export const NAZVY = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
const NAZVY_EN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
export const BARVY = ['#E5432D', '#EC6426', '#F28A1E', '#F5A822', '#F4C326', '#58B043', '#2FA673', '#14A3A6', '#2690C4', '#3E79DB', '#6A64D6', '#9A5AD0'];
// Tmavší odstíny na boky a stíny papírků.
export const TMAVE = ['#A92A19', '#B14515', '#B5620C', '#B87A0D', '#B98F0E', '#37802A', '#1B7650', '#0A7173', '#186A94', '#2655A8', '#4742A3', '#6D369F'];

const PORADI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
/** "F#4" → 66, "Bb4" → 70. Zápis v datech je mezinárodní (B = české H). */
export function midi(s) {
  const m = /^([A-GH])([#b]?)(-?\d)$/.exec(s);
  if (!m) throw new Error('Neplatný tón: ' + s);
  return PORADI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}
export const trida = m => ((m % 12) + 12) % 12;
export const nastaveniNazvu = { ceske: true };
export const nazev = m => (nastaveniNazvu.ceske ? NAZVY : NAZVY_EN)[trida(m)];
/** Název akordu pro zobrazení: v datech Bb a Bm, česky B a Hm. */
export function nazevAkordu(a) {
  if (!nastaveniNazvu.ceske) return a.replace('b', '♭');
  return a.startsWith('Bb') ? 'B' + a.slice(2) : a.startsWith('B') ? 'H' + a.slice(1) : a;
}
export const barva = m => BARVY[trida(m)];
export const tmava = m => TMAVE[trida(m)];
export const cerna = m => [1, 3, 6, 8, 10].includes(trida(m));
export const kmitocet = m => 440 * 2 ** ((m - 69) / 12);
export const zKmitoctu = f => 69 + 12 * Math.log2(f / 440);
/** Pořadí bílé klávesy od C0, pro notovou osnovu a polohy prstů. */
export const stupen = m => Math.floor(m / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][trida(m)];

// ── Ukulele ──────────────────────────────────────────────
// Struny v pořadí G C E A (4. až 1.), jak se čtou v diagramu zleva doprava.
export const STRUNY = [67, 60, 64, 69];
export const JMENA_STRUN = ['G', 'C', 'E', 'A'];
/** Jméno tónu s oktávou, jak ho čte midi(): 60 → C4. */
export const jmeno = m => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'][trida(m)] + (Math.floor(m / 12) - 1);
/** hmat: pražce strun G C E A; prsty: 1 ukazováček až 4 malíček, 0 prázdná. */
export const UKE_AKORDY = {
  C: { hmat: [0, 0, 0, 3], prsty: [0, 0, 0, 3] },
  Am: { hmat: [2, 0, 0, 0], prsty: [2, 0, 0, 0] },
  F: { hmat: [2, 0, 1, 0], prsty: [2, 0, 1, 0] },
  C7: { hmat: [0, 0, 0, 1], prsty: [0, 0, 0, 1] },
  G7: { hmat: [0, 2, 1, 2], prsty: [0, 2, 1, 3] },
  G: { hmat: [0, 2, 3, 2], prsty: [0, 1, 3, 2] },
  Dm: { hmat: [2, 2, 1, 0], prsty: [2, 3, 1, 0] },
  Em: { hmat: [0, 4, 3, 2], prsty: [0, 3, 2, 1] },
  A: { hmat: [2, 1, 0, 0], prsty: [2, 1, 0, 0] },
  A7: { hmat: [0, 1, 0, 0], prsty: [0, 1, 0, 0] },
  D: { hmat: [2, 2, 2, 0], prsty: [1, 2, 3, 0] },
  D7: { hmat: [2, 2, 2, 3], prsty: [1, 1, 1, 2] },
  E7: { hmat: [1, 2, 0, 2], prsty: [1, 2, 0, 3] },
  Bb: { hmat: [3, 2, 1, 1], prsty: [3, 2, 1, 1] },
  Gm: { hmat: [0, 2, 3, 1], prsty: [0, 2, 3, 1] },
};
export const ukeTony = a => UKE_AKORDY[a].hmat.map((p, i) => STRUNY[i] + p);

/** Kde se tón na ukulele hraje. volnaG: tón G na prázdné struně G místo E3. */
export function naHmatnik(m, volnaG = false) {
  if (volnaG && m === 67) return { struna: 0, prazec: 0 };
  if (m >= 69) return { struna: 3, prazec: m - 69 };
  if (m >= 64) return { struna: 2, prazec: m - 64 };
  if (m >= 60) return { struna: 1, prazec: m - 60 };
  return null;
}
/** Prst pro první polohu: pražec = prst, prázdná struna bez prstu. */
export const prstUke = prazec => (prazec === 0 ? 0 : Math.min(4, prazec));

// ── Klavír ───────────────────────────────────────────────
export const KLAVIR_AKORDY = {
  C: { tony: [60, 64, 67], prsty: [1, 3, 5] },
  F: { tony: [60, 65, 69], prsty: [1, 3, 5] },
  G: { tony: [62, 67, 71], prsty: [1, 3, 5] },
  G7: { tony: [59, 65, 67], prsty: [1, 4, 5] },
  Am: { tony: [60, 64, 69], prsty: [1, 2, 5] },
  Dm: { tony: [62, 65, 69], prsty: [1, 3, 5] },
  Em: { tony: [64, 67, 71], prsty: [1, 3, 5] },
  D: { tony: [62, 66, 69], prsty: [1, 3, 5] },
  D7: { tony: [60, 62, 66], prsty: [1, 2, 4] },
  E7: { tony: [62, 64, 68], prsty: [1, 2, 4] },
  E: { tony: [64, 68, 71], prsty: [1, 3, 5] },
  A: { tony: [61, 64, 69], prsty: [1, 2, 5] },
  A7: { tony: [61, 64, 67], prsty: [1, 3, 5] },
  C7: { tony: [58, 60, 64], prsty: [1, 2, 4] },
  Bb: { tony: [62, 65, 70], prsty: [1, 2, 5] },
  Gm: { tony: [62, 67, 70], prsty: [1, 3, 5] },
};

const TVARY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10] };
export function akordTridy(a) {
  const m = /^([A-G])([#b]?)(m7|m|7|)$/.exec(a);
  if (!m) throw new Error('Neplatný akord: ' + a);
  const z = PORADI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return TVARY[m[3]].map(x => (z + x + 12) % 12);
}
export const zaklad = a => akordTridy(a)[0];
