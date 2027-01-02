import { uvod, domov, aktualizace, ukazAktualizaci, popisAktualizace } from './obrazovky.js';
import { nacti } from './stav.js';
import { pripravHlas } from './hlas.js';
import { nastaveniNazvu } from './nauka.js';
import { zvuk, kontext } from './zvuk.js';
import { mik, zapniMikrofon, vypniMikrofon, mikrofonSeZapina } from './mikrofon.js';
import { $ } from './util.js';
import { prednacti } from './loutky.js';
import { pripojVlastni } from './navrh.js';
const S = nacti(); zvuk.hlasitost = S.hlasitost; nastaveniNazvu.ceske = S.nazvy !== 'en';
pripojVlastni(S.vlastni); pripravHlas(); uvod(); prednacti();
/** Tlačítko Zpět v Androidu. Vrací false, když už není kam jít. */
window.zpet = () => { const b = $('.zpet') || $('.preskoc') || $('.odmena .tl') || $('.dotaz [data-a=ne]'); if (b) { b.click(); return true; } return false; };
window.naAktualizaci = (stav, verze) => { aktualizace.stav = stav; aktualizace.verze = verze; ukazAktualizaci(); const e = $('.stavA'); if (e) e.textContent = popisAktualizace(); const o = $('[data-a=over]'); if (o && stav === 'pripravena' && !$('[data-a=instaluj]')) o.insertAdjacentHTML('afterend', '<button class="tl hlavni" data-a="instaluj">Nainstalovat</button>'); };
// Mimo aplikaci se neposlouchá ani nehraje.
let poslouchalo = false;
// Telefon umí zvuk uspat i za běhu (hovor, jiná aplikace, sluchátka). Cvičení se řídí jeho hodinami, proto ho každý dotyk probudí.
addEventListener('pointerdown', () => { const c = kontext(); if (c && c.state !== 'running' && !document.hidden) c.resume().catch(() => {}); }, true);
document.addEventListener('visibilitychange', async () => {
  const c = kontext(); if (!c) return;
  if (document.hidden) { poslouchalo ||= mik.zapnuty || mikrofonSeZapina(); vypniMikrofon(true); c.suspend(); } else { await c.resume(); if (poslouchalo && !document.hidden) { poslouchalo = false; zapniMikrofon(); } }
});
document.addEventListener('contextmenu', e => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
window.Android?.pripraveno?.();
