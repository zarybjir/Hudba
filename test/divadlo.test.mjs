import test from 'node:test';
import assert from 'node:assert/strict';
import { bezHacku, muzikanti, vybavaPodia, nastroj } from '../app/src/main/assets/web/js/divadlo.js';
import { OSNOVA } from '../app/src/main/assets/web/js/obsah.js';
import { NASTROJE } from '../app/src/main/assets/web/js/nauka.js';
import * as st from '../app/src/main/assets/web/js/stav.js';

test('vyhledání názvu bez háčků, čárek a velkých písmen', () => {
  assert.equal(bezHacku('  BĚŽÍ liška k Táboru '), 'bezi liska k taboru');
  assert.equal(bezHacku('Kůň'), bezHacku('kun'));
});

test('na lístku jsou jen získaní hráči správného nástroje', () => {
  for (const n of NASTROJE) {
    const k = OSNOVA[n];
    const cizi = OSNOVA[NASTROJE.find(j => j !== n)][0].clen;
    assert.ok(nastroj(n).includes('<svg'));
    const vystup = muzikanti(k, [k[0].clen, cizi]);
    assert.ok(vystup.includes('l-' + k[0].clen));
    assert.ok(!vystup.includes('l-' + cizi));
    assert.ok(!vystup.includes('l-' + k[1].clen));
  }
});

test('výzdoba přibývá s kapelou', () => {
  assert.doesNotMatch(vybavaPodia(0), /<i>|publikum|vlajky/);
  assert.match(vybavaPodia(3), /publikum/);
  assert.match(vybavaPodia(6), /vlajky/);
  assert.equal(vybavaPodia(18).match(/<i>/g).length, 6);
});

test('oblíbené zůstávají u profilu po opětovném načtení', () => {
  let ulozeno;
  globalThis.localStorage = { getItem: () => ulozeno, setItem: (_, s) => { ulozeno = s; } };
  st.nacti();
  st.novyProfil('Eva', 'dite', 'uke', 'liska');
  st.profil().oblibene = ['skakal'];
  st.uloz();
  st.novyProfil('Jan', 'dite', 'klavir', 'jezek');
  st.uloz();
  const { profily } = st.nacti();
  assert.deepEqual(profily.find(p => p.jmeno === 'Eva').oblibene, ['skakal']);
  assert.ok(!profily.find(p => p.jmeno === 'Jan').oblibene?.length);
});
