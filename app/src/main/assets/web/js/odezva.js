// Poslední položka nastavuje výchozí hodnotu i pro starší profily.
export const ODEZVA = [
  ['papirky', 'Konfety', 'Po správném tónu vyletí barevné papírky.', true],
  ['hvezdy', 'Zlaté hvězdičky', 'Při zásahu vyskočí dvě hvězdičky. Fungují i bez konfet.'],
  ['rada', 'Rada při chybě', 'Při pomalém hraní s plnou nápovědou se ukáže, který tón zkusit.'],
  ['pohyb', 'Zachvění při chybě', 'Zpráva o chybném tónu se krátce zavlní.'],
  ['hladina', 'Ukazatel hlasitosti', 'Sloupečky u mikrofonu reagují na zvuk.'],
  ['daleko', 'Ztlumit vzdálenější tóny', 'První dva tóny zůstanou výrazné, ostatní mají 75 % krytí. Zvuk se nemění.'],
  ['presne', 'Zlatý záblesk', 'V režimu V tempu se u přesného zásahu objeví zlatý kroužek.'],
  ['rytmus', 'Dřív nebo později', 'V režimu V tempu se ukáže, jestli tón přišel moc brzy nebo pozdě.'],
  ['straka', 'Dirigující straka', 'Po třech správných zásazích v řadě začne straka dirigovat.', true],
  ['tanec', 'Tančící zvířátka', 'Po osmi správných zásazích v řadě si zvířátka zatančí.'],
  ['potlesk', 'Potlesk publika', 'Po úspěšném dohrání celé písničky krátce zatleská publikum.']
];

export function odezva(hrac) {
  return Object.fromEntries(ODEZVA.map(([id, , , zapnuto = false]) =>
    [id, hrac?.odezva?.[id] ?? zapnuto]));
}

export function nacasovani(odchylka, deti) {
  const mez = deti ? .1 : .075;
  return Math.abs(odchylka) <= mez ? 0 : Math.sign(odchylka);
}
