// Prstoklad na klavír: která ruka a kterým prstem hraje. Bez obrazovky, jde zkoušet v Node.
import { cerna, stupen } from './nauka.js';

/** Pohodlné rozpětí dvojic prstů v půltónech. */
const ROZPETI = { 12: [1, 5], 13: [3, 7], 14: [5, 9], 15: [7, 12], 23: [1, 3], 24: [3, 5], 25: [4, 8], 34: [1, 2], 35: [2, 4], 45: [1, 3] };
/** Kde leží prsty v klidné poloze, v půltónech od palce. */
const MISTO = [0, 0, 2, 4, 5, 7];
/** Cena přechodu z prstu a na prst b. d je vzdálenost v půltónech, kladná směrem od palce k malíčku. */
function prechod(a, b, d) {
  if (!d) return a === b ? 0 : 3;
  const posun = Math.max(0, Math.abs(d - (MISTO[b] - MISTO[a])) - 1) * 0.3;
  if (a === b) return (Math.abs(d) <= 2 ? 7 : 3.5) + Math.abs(d) * 0.35;
  if (Math.sign(d) === Math.sign(b - a)) { const [lo, hi] = ROZPETI[Math.min(a, b) * 10 + Math.max(a, b)], x = Math.abs(d); return (x > hi ? (x - hi) * 1.6 : x < lo ? (lo - x) * 1.1 : 0) + posun; }
  const druhy = a === 1 ? b : b === 1 ? a : 0, x = Math.abs(d); if (!druhy) return 9 + x; // křížit jde jen přes palec
  return (druhy === 5 ? 7 : druhy === 4 ? 2.6 : 1.8) + Math.max(0, x - 2) * 1.4 + posun * 0.3;
}
const sam = (f, m) => cerna(m) ? (f === 1 ? 1.6 : f === 5 ? 0.6 : 0) : 0;

/** Prsty pro řadu tónů jedné ruky. tony: [{m, t, d, prst?}], předepsaný prst zůstane. */
export function prsty(tony, leva = false) {
  if (!tony.length) return [];
  // Celá melodie na pěti sousedních bílých klávesách: ruka se vůbec nehne.
  const st = tony.map(n => stupen(n.m)), lo = Math.min(...st), hi = Math.max(...st);
  if (hi - lo <= 4 && !tony.some(n => cerna(n.m) || n.prst)) {
    const palec = leva ? (hi <= 32 && lo >= 28 ? 32 : hi) : lo >= 35 && hi <= 39 ? 35 : lo; return st.map(s => leva ? palec - s + 1 : s - palec + 1);
  }
  const smer = leva ? -1 : 1, V = [1, 2, 3, 4, 5], jde = n => n.prst ? [n.prst] : V; let cena = [], cesta = [];
  tony.forEach((n, i) => {
    const c = [], z = []; for (const b of jde(n)) {
      if (!i) { c[b] = sam(b, n.m); continue; }
      // Po dlouhém tónu nebo pomlce je čas ruku přenést.
      const p = tony[i - 1], volno = n.t - p.t >= 2 ? 0.55 : 1; let nej = Infinity; for (const a of jde(p)) { const x = cena[a] + prechod(a, b, (n.m - p.m) * smer) * volno; if (x < nej) { nej = x; z[b] = a; } } c[b] = nej + sam(b, n.m);
    }
    cena = c; cesta.push(z);
  });
  let f = V.filter(x => cena[x] !== undefined).reduce((a, b) => cena[b] < cena[a] ? b : a); const out = []; for (let i = tony.length - 1; i >= 0; i--) { out[i] = f; f = cesta[i][f]; } return out;
}

/** Doplní skupinám tónů pole prsty a ruce (P pravá, L levá). Akordy mají prsty předepsané. */
export function doplnPrsty(g) {
  const jedno = g.every(s => s.tony.length < 2), vse = g.flatMap(s => s.tony), nizko = vse.filter(m => m < 60).length;
  // Melodie, která jen občas sejde pod střední C, zůstane celá v pravé ruce.
  const vpravo = jedno && nizko / vse.length < 0.3 && Math.min(...vse) >= 53, rady = { P: [], L: [] };
  for (const s of g) { if (s.akord) { s.ruce = s.tony.map(() => 'P'); continue; } s.ruce = s.tony.map(m => vpravo || m >= 60 ? 'P' : 'L'); s.tony.forEach((m, j) => rady[s.ruce[j]].push({ s, j, m, t: s.t, d: s.d, prst: s.prsty?.[j] })); s.prsty = []; }
  for (const r of 'PL') prsty(rady[r], r === 'L').forEach((f, i) => { const q = rady[r][i]; q.s.prsty[q.j] = f; });
  return g;
}
