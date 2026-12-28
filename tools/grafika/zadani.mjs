// Vypíše akordy a barvy ze hry pro 3D scény.  node zadani.mjs > zadani.json
import { UKE_AKORDY, KLAVIR_AKORDY, STRUNY, barva } from '../../app/src/main/assets/web/js/nauka.js';
const uke = Object.fromEntries(Object.entries(UKE_AKORDY).map(([a, u]) => [a, u.hmat.map((p, i) => ({ s: i, p, prst: u.prsty[i], b: barva(STRUNY[i] + p) }))]));
console.log(JSON.stringify({ uke, klavir: KLAVIR_AKORDY, barvy: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i + 40, barva(i + 40)])), struny: STRUNY }));
