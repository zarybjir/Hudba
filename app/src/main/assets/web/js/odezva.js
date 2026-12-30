// Odezva při hraní písničky. Volby má každý hráč svoje, výchozí hodnota platí i pro starší hráče.
export const ODEZVA = [
  ['papirky', 'Papírky a záblesky', 'Po správném tónu vyletí papírky, přesný zásah v tempu zlatě blikne.', () => true],
  ['tanec', 'Tančící hudebníci', 'Po osmi správných tónech v řadě se přidají dva hudebníci z kapely.', () => true],
  ['potlesk', 'Potlesk publika', 'Po dohrané písničce krátce zatleská publikum.', () => true],
  ['rytmus', 'Dřív, nebo později', 'Při hraní v tempu se ukáže, jestli tón přišel dřív, nebo později.', p => p?.rezim === 'dospely'],
];
export const odezva = p => Object.fromEntries(ODEZVA.map(([id, , , vychozi]) => [id, p?.odezva?.[id] ?? vychozi(p)]));
/** Jak tón seděl v tempu: 0 = přesně, -1 = dřív, 1 = později. Dětem se odpustí víc. */
export const nacasovani = (odchylka, deti) => Math.abs(odchylka) <= (deti ? 0.1 : 0.075) ? 0 : Math.sign(odchylka);
