import test from 'node:test';
import assert from 'node:assert/strict';
import { odezva, ODEZVA, nacasovani } from '../app/src/main/assets/web/js/odezva.js';
import { Hrani } from '../app/src/main/assets/web/js/hrani.js';
import * as st from '../app/src/main/assets/web/js/stav.js';

test('starší profily mají původní efekty a každou volbu lze samostatně obrátit', () => {
  const zaklad = odezva({});
  assert.deepEqual(Object.keys(zaklad).filter(k => zaklad[k]), ['papirky', 'straka']);
  assert.equal(Object.keys(zaklad).length, ODEZVA.length);
  for (const [k] of ODEZVA) {
    assert.deepEqual(odezva({ odezva: { [k]: !zaklad[k] } }), { ...zaklad, [k]: !zaklad[k] });
  }
});

test('přepínače se uloží odděleně podle hráče', () => {
  let ulozeno;
  globalThis.localStorage = { getItem: () => ulozeno, setItem: (_, s) => { ulozeno = s; } };
  st.nacti();
  st.novyProfil('Eva', 'dite', 'uke', 'liska');
  st.profil().odezva = { papirky: false, hvezdy: true };
  st.uloz();
  st.novyProfil('Petr', 'dospely', 'kytara', 'jezek');
  st.uloz();
  const { profily } = st.nacti();
  assert.equal(odezva(profily.find(p => p.jmeno === 'Eva')).papirky, false);
  assert.equal(odezva(profily.find(p => p.jmeno === 'Eva')).hvezdy, true);
  assert.deepEqual(odezva(profily.find(p => p.jmeno === 'Petr')), odezva({}));
});

function zasah(volby, rezim = 'tempo', odch = 0) {
  const h = Object.assign(Object.create(Hrani.prototype), {
    efekty: odezva({ odezva: volby }), rezim, papirky: [], zablesky: [],
    misto: () => ({ x: 10, y: 20 }), hlaska(t) { this.text = t; }
  });
  h.odezvaZasahu({ tony: [60], odch });
  return h;
}

test('samostatné hvězdy, konfety i hra bez obojího', () => {
  assert.equal(zasah({ papirky: false }).papirky.length, 0);
  assert.equal(zasah({ papirky: false, hvezdy: true }).papirky.filter(p => p.hvezda).length, 2);
  assert.equal(zasah({}).papirky.filter(p => !p.hvezda).length, 14);
  assert.equal(zasah({ hvezdy: true }).papirky.filter(p => p.hvezda).length, 2);
});

test('časování se hodnotí pouze v tempu a respektuje dětskou toleranci', () => {
  const v = { papirky: false, presne: true, rytmus: true };
  assert.equal(zasah(v).zablesky.length, 1);
  assert.equal(zasah(v, 'ceka').zablesky.length, 0);
  assert.equal(zasah(v, 'ceka', -.2).text, undefined);
  assert.equal(zasah(v, 'tempo', -.12).text, 'Moc brzy');
  assert.equal(zasah(v, 'tempo', .12).text, 'Pozdě');
  assert.equal(zasah({}, 'tempo', .12).text, undefined);
  assert.equal(nacasovani(-.09, true), 0);
  assert.equal(nacasovani(-.09, false), -1);
});

test('tanec se zapíná nezávisle na strace a po chybě končí', () => {
  let straka, tanec;
  const h = Object.assign(Object.create(Hrani.prototype), {
    efekty: { straka: false },
    el: { querySelector: () => ({ classList: { toggle: (_, b) => { straka = b; } } }) },
    tanec: { classList: { toggle: (_, b) => { tanec = b; } } }
  });
  h.reakceSerie(8);
  assert.equal(straka, false);
  assert.equal(tanec, true);
  h.reakceSerie(0);
  assert.equal(tanec, false);
  h.efekty.straka = true;
  h.reakceSerie(3);
  assert.equal(straka, true);
  assert.equal(tanec, false);
});
