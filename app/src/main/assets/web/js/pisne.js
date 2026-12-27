// Písně: lidové a volné (autoři zemřeli před více než 70 lety), vlastní cvičení je označené.
// noty: TÓN:DOBY (čtvrťová = 1), R = pomlka, | taktová čára, první neúplný takt = předtaktí.
// akordy: jeden na takt, C/F = půlka a půlka, C,F@2 = F od druhé doby. text: slabiky po notách, - na konci slabiky dělí slovo, _ drží předchozí.
import { midi, akordTridy, UKE_AKORDY, KLAVIR_AKORDY } from './nauka.js';

const D = [
  { id: 'vlny', nazev: 'Čtyři vlny', puvod: 'vlastní cvičení', takt: [4, 4], bpm: 84, uroven: 1, otevrena: true, jen: 'uke',
    noty: 'C4:1 E4:1 G4:2 | C4:1 E4:1 G4:2 | A4:1 G4:1 E4:1 G4:1 | C4:4 | C4:1 E4:1 G4:2 | C4:1 E4:1 G4:2 | A4:1 A4:1 G4:1 E4:1 | C4:4', akordy: 'C C Am C C C Am C' },
  { id: 'buchty', nazev: 'Horké buchty', puvod: 'anglická lidová', takt: [4, 4], bpm: 84, uroven: 1,
    noty: 'E4:1 D4:1 C4:2 | E4:1 D4:1 C4:2 | C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 | E4:1 D4:1 C4:2', akordy: 'C C C/G7 C',
    text: 'Hor- ké jsou, hor- ké jsou, jed- na ma- lá, dvě jsou vel- ké, hor- ké jsou.' },
  { id: 'beranek', nazev: 'Mařenčin beránek', puvod: 'americká dětská, 19. století', takt: [4, 4], bpm: 92, uroven: 1,
    noty: 'E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:2 | D4:1 D4:1 D4:2 | E4:1 G4:1 G4:2 | E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:1 E4:1 | D4:1 D4:1 E4:1 D4:1 | C4:4', akordy: 'C C G7 C C C G7 C',
    text: 'Ma- lý bí- lý be- rá- nek, be- rá- nek, be- rá- nek, cho- dil vše- ma ces- tič- ka- mi, až do ško- ly šel.' },
  { id: 'kocka', nazev: 'Kočka leze dírou', puvod: 'česká lidová', takt: [2, 4], bpm: 96, uroven: 2,
    noty: 'C4:.5 D4:.5 E4:.5 F4:.5 | G4:1 G4:1 | A4:1 A4:1 | G4:2 | A4:1 A4:1 | G4:2 | F4:.5 F4:.5 F4:.5 F4:.5 | E4:1 E4:1 | D4:1 D4:1 | G4:2 | F4:.5 F4:.5 F4:.5 F4:.5 | E4:1 E4:1 | D4:1 D4:1 | C4:2', akordy: 'C C F C F C G7 C G7 C G7 C G7 C',
    text: 'Koč- ka le- ze dí- rou, pes o- knem, pes o- knem, ne- bu- de- li pr- šet, ne- zmok- nem, ne- bu- de- li pr- šet, ne- zmok- nem.' },
  { id: 'skakal', nazev: 'Skákal pes', puvod: 'česká lidová', takt: [2, 4], bpm: 88, uroven: 2,
    noty: 'G4:.5 G4:.5 E4:1 | G4:.5 G4:.5 E4:1 | G4:.5 G4:.5 A4:.5 G4:.5 | G4:1 F4:1 | F4:.5 F4:.5 D4:1 | F4:.5 F4:.5 D4:1 | F4:.5 F4:.5 G4:.5 F4:.5 | F4:1 E4:1', akordy: 'C C C G7 G7 G7 G7 C',
    text: 'Ská- kal pes přes o- ves, přes ze- le- nou lou- ku, šel za ním my- sli- vec, pé- ro na klo- bou- ku.' },
  { id: 'kubo', nazev: 'Bratře Kubo', puvod: 'francouzská lidová', takt: [4, 4], bpm: 96, uroven: 2,
    noty: 'C4:1 D4:1 E4:1 C4:1 | C4:1 D4:1 E4:1 C4:1 | E4:1 F4:1 G4:2 | E4:1 F4:1 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 | G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 | C4:1 G4:1 C4:2 | C4:1 G4:1 C4:2', akordy: 'C C C C C C C C',
    text: 'Slun- ce vstá- vá, slun- ce vstá- vá, dob- rý den, dob- rý den, ko- hout za- čal zpí- vat, ko- hout za- čal zpí- vat, pojď- me ven, pojď- me ven.' },
  { id: 'oda', nazev: 'Óda na radost', puvod: 'Ludwig van Beethoven', takt: [4, 4], bpm: 100, uroven: 2,
    noty: 'E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | E4:1.5 D4:.5 D4:2 | E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | D4:1.5 C4:.5 C4:2', akordy: 'C G7 C G7 C G7 C G7/C' },
  { id: 'rolnicky', nazev: 'Rolničky', puvod: 'James Pierpont', takt: [4, 4], bpm: 120, uroven: 2,
    noty: 'E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4 | F4:1 F4:1 F4:1 F4:1 | F4:1 E4:1 E4:1 E4:1 | E4:1 D4:1 D4:1 E4:1 | D4:2 G4:2 | E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4 | F4:1 F4:1 F4:1 F4:1 | F4:1 E4:1 E4:1 E4:1 | G4:1 G4:1 F4:1 D4:1 | C4:4', akordy: 'C C C C F C G7 G7 C C C C F C G7 C' },
  { id: 'most', nazev: 'Londýnský most', puvod: 'anglická lidová', takt: [4, 4], bpm: 104, uroven: 2,
    noty: 'G4:1.5 A4:.5 G4:1 F4:1 | E4:1 F4:1 G4:2 | D4:1 E4:1 F4:2 | E4:1 F4:1 G4:2 | G4:1.5 A4:.5 G4:1 F4:1 | E4:1 F4:1 G4:2 | D4:2 G4:2 | E4:1 C4:3', akordy: 'C C G7 C C C G7 C' },
  { id: 'hvezda', nazev: 'Svítí, svítí hvězdička', puvod: 'francouzská lidová', takt: [4, 4], bpm: 96, uroven: 3,
    noty: 'C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2 | G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 | G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 | C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2', akordy: 'C F/C F/C G7/C C/F C/G7 C/F C/G7 C F/C F/C G7/C',
    text: 'Sví- tí, sví- tí hvěz- dič- ka, vy- so- ko a ma- lič- ká. Nad stře- chou a nad le- sem ces- tu u- ká- že nám všem. Sví- tí, sví- tí hvěz- dič- ka, vy- so- ko a ma- lič- ká.' },
  { id: 'vesluj', nazev: 'Vesluj, vesluj', puvod: 'americká dětská, 19. století', takt: [6, 8], bpm: 72, uroven: 3,
    noty: 'C4:1.5 C4:1.5 | C4:1 D4:.5 E4:1.5 | E4:1 D4:.5 E4:1 F4:.5 | G4:3 | C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 | E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5 | G4:1 F4:.5 E4:1 D4:.5 | C4:3', akordy: 'C C C C C C G7 C' },
  { id: 'svati', nazev: 'Když svatí pochodují', puvod: 'americká tradiční', takt: [4, 4], bpm: 132, uroven: 3,
    noty: 'R:1 C4:1 E4:1 F4:1 | G4:4 | R:1 C4:1 E4:1 F4:1 | G4:4 | R:1 C4:1 E4:1 F4:1 | G4:2 E4:2 | C4:2 E4:2 | D4:4 | R:1 E4:1 E4:1 D4:1 | C4:3 C4:1 | E4:2 G4:1 G4:1 | F4:4 | R:2 E4:1 F4:1 | G4:2 E4:2 | C4:2 D4:2 | C4:4', akordy: 'C C C C C C C G7 C C C7 F F C G7 C' },
  { id: 'narozeniny', nazev: 'Hodně štěstí, zdraví', puvod: 'Mildred a Patty Hillovy', takt: [3, 4], bpm: 96, uroven: 4,
    noty: 'C4:.75 C4:.25 | D4:1 C4:1 F4:1 | E4:2 C4:.75 C4:.25 | D4:1 C4:1 G4:1 | F4:2 C4:.75 C4:.25 | C5:1 A4:1 F4:1 | E4:1 D4:1 Bb4:.75 Bb4:.25 | A4:1 F4:1 G4:1 | F4:2', akordy: 'F C7 C7 F F Bb F/C7 F',
    text: 'Hod- ně ště- stí, zdra- ví, hod- ně ště- stí, zdra- ví, hod- ně zdra- ví a ště- stí, hod- ně ště- stí, zdra- ví.' },
  { id: 'milost', nazev: 'Úžasná milost', puvod: 'americká tradiční', takt: [3, 4], bpm: 80, uroven: 4,
    noty: 'C4:1 | F4:2 A4:.5 F4:.5 | A4:2 G4:1 | F4:2 D4:1 | C4:2 C4:1 | F4:2 A4:.5 F4:.5 | A4:2 G4:1 | C5:3 | C5:2 A4:1 | C5:2 A4:.5 F4:.5 | A4:2 G4:1 | F4:2 D4:1 | C4:2 C4:1 | F4:2 A4:.5 F4:.5 | A4:2 G4:1 | F4:3', akordy: 'F F Bb F F Dm C7 C7 F F Bb F F C7 F' },
  { id: 'ticha', nazev: 'Tichá noc', puvod: 'Franz Xaver Gruber', takt: [6, 8], bpm: 60, uroven: 4,
    noty: 'G4:.75 A4:.25 G4:.5 E4:1.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | D5:1 D5:.5 B4:1.5 | C5:1 C5:.5 G4:1.5 | A4:1 A4:.5 C5:.75 B4:.25 A4:.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | A4:1 A4:.5 C5:.75 B4:.25 A4:.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | D5:1 D5:.5 F5:.75 D5:.25 B4:.5 | C5:1.5 E5:1.5 | C5:.75 G4:.25 E4:.5 G4:.75 F4:.25 D4:.5 | C4:3', akordy: 'C C G7 C F C F C G7 C C/G7 C' },
  { id: 'rukavy', nazev: 'Zelené rukávy', puvod: 'anglická lidová, 16. století', takt: [6, 8], bpm: 66, uroven: 5,
    noty: 'A4:.5 | C5:1 D5:.5 E5:.75 F5:.25 E5:.5 | D5:1 B4:.5 G4:.75 A4:.25 B4:.5 | C5:1 A4:.5 A4:.75 G#4:.25 A4:.5 | B4:1 G#4:.5 E4:1 A4:.5 | C5:1 D5:.5 E5:.75 F5:.25 E5:.5 | D5:1 B4:.5 G4:.75 A4:.25 B4:.5 | C5:.75 B4:.25 A4:.5 G#4:.75 F#4:.25 G#4:.5 | A4:2.5', akordy: 'Am G Am E7 Am G Am/E7 Am' },
  { id: 'korobuska', nazev: 'Korobuška', puvod: 'ruská lidová', takt: [4, 4], bpm: 112, uroven: 5, uke: -5,
    noty: 'E5:1 B4:.5 C5:.5 D5:1 C5:.5 B4:.5 | A4:1 A4:.5 C5:.5 E5:1 D5:.5 C5:.5 | B4:1.5 C5:.5 D5:1 E5:1 | C5:1 A4:1 A4:2 | R:.5 D5:1 F5:.5 A5:1 G5:.5 F5:.5 | E5:1.5 C5:.5 E5:1 D5:.5 C5:.5 | B4:1 B4:.5 C5:.5 D5:1 E5:1 | C5:1 A4:1 A4:2', akordy: 'E7 Am E7 Am Dm C E7 Am' },
  { id: 'sluj', nazev: 'Ve sluji krále hor', puvod: 'Edvard Grieg', takt: [4, 4], bpm: 104, uroven: 5, uke: -5,
    noty: 'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5:1 | D#5:.5 B4:.5 D#5:1 D5:.5 Bb4:.5 D5:1 | A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5:.5 A5:.5 | G5:.5 E5:.5 C5:.5 E5:.5 G5:2', akordy: 'Am B/Bb Am C' },
  { id: 'elise', nazev: 'Pro Elišku', puvod: 'Ludwig van Beethoven', takt: [3, 8], bpm: 58, uroven: 5, jen: 'klavir',
    noty: 'E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.75 C4:.25 E4:.25 A4:.25 | B4:.75 E4:.25 G#4:.25 B4:.25 | C5:.75 E4:.25 E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.75 C4:.25 E4:.25 A4:.25 | B4:.75 E4:.25 C5:.25 B4:.25 | A4:1', akordy: 'Am Am E7 Am Am Am E7 Am' },
  { id: 'houbyozvena', nazev: 'Ozvěna v houbách', puvod: 'vlastní cvičení', takt: [4, 4], bpm: 84, uroven: 2, jen: 'klavir',
    noty: 'E4:1 D4:1 C4:2 | E3:1 D3:1 C3:2 | C4:1 D4:1 E4:2 | C3:1 D3:1 E3:2 | G4:1 G4:1 E4:2 | G3:1 G3:1 E3:2 | D4:1 E4:1 D4:2 | C3:2 C4:2', akordy: 'C C C C C C G7 C' },
  { id: 'levabuchty', nazev: 'Horké buchty levou rukou', puvod: 'anglická lidová', takt: [4, 4], bpm: 80, uroven: 2, jen: 'klavir',
    noty: 'E3:1 D3:1 C3:2 | E3:1 D3:1 C3:2 | C3:.5 C3:.5 C3:.5 C3:.5 D3:.5 D3:.5 D3:.5 D3:.5 | E3:1 D3:1 C3:2', akordy: 'C C C/G7 C' },
  { id: 'stupnice', nazev: 'Stupnice C dur', puvod: 'cvičení', takt: [4, 4], bpm: 88, uroven: 3, prsty: '1 2 3 1 2 3 4 5 5 4 3 2 1 3 2 1',
    noty: 'C4:1 D4:1 E4:1 F4:1 | G4:1 A4:1 B4:1 C5:1 | C5:1 B4:1 A4:1 G4:1 | F4:1 E4:1 D4:1 C4:1', akordy: 'C G7 F/G7 G7/C' },
  { id: 'stupniceG', nazev: 'Stupnice G dur', puvod: 'cvičení', takt: [4, 4], bpm: 88, uroven: 4, prsty: '1 2 3 1 2 3 4 5 5 4 3 2 1 3 2 1', jen: 'klavir',
    noty: 'G4:1 A4:1 B4:1 C5:1 | D5:1 E5:1 F#5:1 G5:1 | G5:1 F#5:1 E5:1 D5:1 | C5:1 B4:1 A4:1 G4:1', akordy: 'G D7 G/D7 C/G' },
  { id: 'stupniceAm', nazev: 'Stupnice a moll', puvod: 'cvičení', takt: [4, 4], bpm: 84, uroven: 4, prsty: '1 2 3 1 2 3 4 5 5 4 3 2 1 3 2 1',
    noty: 'A4:1 B4:1 C5:1 D5:1 | E5:1 F5:1 G5:1 A5:1 | A5:1 G5:1 F5:1 E5:1 | D5:1 C5:1 B4:1 A4:1', akordy: 'Am Em Dm/Em E7/Am', jen: 'klavir' },
  { id: 'pec', nazev: 'Pec nám spadla', puvod: 'česká lidová', takt: [4, 4], bpm: 112, uroven: 2,
    noty: 'G4:1 E4:1 E4:1 E4:1 | G4:1 E4:1 E4:1 E4:1 | G4:1 G4:1 A4:1 G4:1 | G4:1 F4:1 F4:2 | F4:1 D4:1 D4:1 D4:1 | F4:1 D4:1 D4:1 D4:1 | F4:1 F4:1 G4:1 F4:1 | F4:1 E4:1 E4:2', akordy: 'C C C G7 G7 G7 G7 G7,C@1',
    text: 'Pec nám spad- la, pec nám spad- la, kdo- pak nám ji po- sta- ví? Sta- rý pe- cař ne- ní do- ma a mla- dý to ne- u- mí.' },
  { id: 'prsi', nazev: 'Prší, prší', puvod: 'česká lidová', takt: [4, 4], bpm: 112, uroven: 2,
    noty: 'G4:1 G4:1 A4:1 G4:1 | G4:1 G4:1 A4:1 G4:1 | G4:1 G4:1 A4:1 G4:1 | G4:1 G4:1 A4:1 G4:1 | F4:1 F4:1 F4:1 F4:1 | E4:1 E4:1 E4:2 | D4:1 D4:1 G4:1 G4:1 | C4:1 C4:1 C4:2', akordy: 'C C C C G7 C G7 C',
    text: 'Pr- ší, pr- ší, jen se le- je, kam ko- níč- ky po- je- de- me? Po- je- de- me na lu- ka, až ku- kač- ka za- ku- ká.' },
  { id: 'holka', nazev: 'Holka modrooká', puvod: 'česká lidová', takt: [4, 4], bpm: 120, uroven: 2,
    noty: 'G4:2 A4:2 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | G4:1 G4:1 E4:1 F4:1 | G4:2 A4:2 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | E4:4 | F4:1 F4:1 D4:1 F4:1 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | G4:1 G4:1 E4:1 F4:1 | G4:2 A4:2 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | E4:4', akordy: 'C,F@2 C G7 C C,F@2 C G7 C G7 C G7 C C,F@2 C G7 C',
    text: 'Hol- ka mod- ro- o- ká, ne- se- dá- vej u po- to- ka, hol- ka mod- ro- o- ká, ne- se- dá- vej tam. V po- to- ce se vo- da to- čí, po- de- me- le tvo- je o- či, hol- ka mod- ro- o- ká, ne- se- dá- vej tam.' },
  { id: 'ovcaci', nazev: 'Ovčáci, čtveráci', puvod: 'česká lidová', takt: [2, 4], bpm: 92, uroven: 1,
    noty: 'C4:1 E4:1 | G4:2 | C4:1 E4:1 | G4:2 | E4:.5 E4:.5 D4:.5 E4:.5 | F4:1 D4:1 | E4:.5 E4:.5 D4:.5 E4:.5 | F4:1 D4:1 | E4:1 D4:1 | C4:2', akordy: 'C C C C C G7 C G7 C,G7@1 C',
    text: 'Ov- čá- ci, čtve- rá- ci, vy jste na- ši vič- ku i tu čo- čo- vič- ku vy- pás- li.' },
  { id: 'lesa', nazev: 'Já do lesa nepojedu', puvod: 'česká lidová', takt: [3, 4], bpm: 120, uroven: 3,
    noty: 'C4:.5 E4:.5 G4:1 G4:1 | C5:.5 C5:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 G4:2 | C4:.5 E4:.5 G4:1 G4:1 | C5:.5 C5:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 C4:2 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 G4:2 | C4:.5 E4:.5 G4:1 G4:1 | C5:.5 C5:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 C4:2', akordy: 'C C G7 C C C G7 C G7 C G7 C C C G7 C',
    text: 'Já do le- sa ne- po- je- du, já do le- sa ne- půj- du. Kdy- by na mě haj- ný při- šel, on by mně vzal se- ke- ru. Se- ke- ra je za dva zla- tý a to- půr- ko za to- lar, kdy- by na mě haj- ný při- šel, on by mně to všec- ko vzal.' },
  { id: 'liskatabor', nazev: 'Běží liška k Táboru', puvod: 'česká lidová', takt: [4, 4], bpm: 112, uroven: 2,
    noty: 'C4:1 E4:1 C4:1 E4:1 | G4:2 G4:1 G4:1 | C4:1 E4:1 C4:1 E4:1 | D4:2 D4:1 D4:1 | C4:1 E4:1 G4:1 E4:1 | D4:1 D4:1 E4:2 | C4:1 E4:1 G4:1 E4:1 | D4:1 D4:1 C4:2', akordy: 'C C C G7 C G7,C@2 C G7,C@2',
    text: 'Bě- ží liš- ka k Tá- bo- ru, ne- se py- tel záz- vo- ru; je- žek za ní po- spí- chá, že jí py- tel roz- pí- chá.' },
  { id: 'travicka', nazev: 'Travička zelená', puvod: 'česká lidová', takt: [4, 4], bpm: 104, uroven: 2,
    noty: 'E4:1 E4:1 F4:2 | G4:1 G4:1 E4:2 | F4:1 F4:1 D4:1 D4:1 | G4:1 G4:1 E4:1 E4:1 | E4:1 E4:1 F4:2 | G4:1 G4:1 E4:2 | F4:1 F4:1 D4:1 D4:1 | C4:1 E4:1 C4:2 | F4:1 F4:1 D4:1 D4:1 | G4:1 G4:1 E4:1 E4:1 | F4:1 F4:1 D4:1 D4:1 | G4:1 G4:1 E4:1 E4:1 | E4:1 E4:1 F4:2 | G4:1 G4:1 E4:2 | F4:1 F4:1 D4:1 D4:1 | C4:1 E4:1 C4:2', akordy: 'C,G7@2 C G7 C C,G7@2 C G7 C G7 C G7 C C,G7@2 C G7 C',
    text: 'Tra- vič- ka ze- le- ná, to je mo- je po- tě- še- ní, tra- vič- ka ze- le- ná, to je mo- je pe- ři- na. Když si smys- lím, na ní sed- nu, když si smys- lím, na ní leh- nu, tra- vič- ka ze- le- ná, to je mo- je pe- ři- na.' },
  { id: 'malicka', nazev: 'Maličká su', puvod: 'česká lidová', takt: [2, 4], bpm: 88, uroven: 2,
    noty: 'E4:.5 E4:.5 D4:1 | C4:1 R:1 | E4:.5 E4:.5 D4:1 | C4:1 R:1 | C4:.5 E4:.5 C4:.5 E4:.5 | C4:1 E4:1 | F4:.5 E4:.5 D4:1 | G4:1 R:1 | C4:.5 E4:.5 C4:.5 E4:.5 | C4:1 E4:1 | F4:.5 E4:.5 D4:1 | C4:1 R:1', akordy: 'C,G7@1 C C,G7@1 C C C G7 G7 C C G7 C',
    text: 'Ma- lič- ká su, hu- sy pa- su. Tan- co- va- la bych já, až se třa- su, tan- co- va- la bych já, až se třa- su.' },
  { id: 'trebon', nazev: 'Okolo Třeboně', puvod: 'česká lidová', takt: [3, 4], bpm: 100, uroven: 4,
    noty: 'A4:1 A4:1 A4:1 | Bb4:2 E4:1 | F4:2 R:1 | C5:1 C5:1 C5:1 | D5:1 D5:1 C5:1 | Bb4:1 Bb4:1 Bb4:1 | C5:1 C5:1 Bb4:1 | A4:1 A4:1 A4:1 | Bb4:2 E4:1 | F4:2 R:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:.5 F4:.5 G4:.5 Bb4:.5 A4:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:1 F4:1 R:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:.5 F4:.5 G4:.5 Bb4:.5 A4:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:1 F4:1 R:1', akordy: 'F C7 F F Bb,F@2 Bb C7 F C7 F F C7,F@2 F C,F@1 F C7,F@2 F C,F@1',
    text: 'O- ko- lo Tře- bo- ně, o- ko- lo Tře- bo- ně, pa- sou se tam ko- ně, pa- sou se tam ko- ně. Dej ko- by- lám, to ti po- ví- dám, dej ko- by- lám ov- sa, dej ko- by- lám, to ti po- ví- dám, dej ko- by- lám ov- sa.' },
  { id: 'hali', nazev: 'Halí, belí', puvod: 'česká lidová', takt: [3, 4], bpm: 92, uroven: 1,
    noty: 'B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2', akordy: 'G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G',
    text: 'Ha- lí, be- lí, ko- ně v ze- lí a hří- bát- ka v pe- tr- že- li. A kra- věn- ky jak pa- nen- ky šly se kou- pat do vo- děn- ky.' },
  { id: 'slouzil', nazev: 'Když jsem já sloužil', puvod: 'česká lidová', takt: [2, 4], bpm: 108, uroven: 3,
    noty: 'G4:1 G4:.5 G4:.5 | G4:1 B4:1 | A4:.5 G4:.5 F#4:.5 G4:.5 | A4:1 R:1 | A4:1 A4:.5 A4:.5 | A4:1 C5:1 | B4:.5 B4:.5 A4:.5 A4:.5 | G4:1 R:1 | D4:.5 G4:.5 G4:.5 G4:.5 | B4:1 G4:.5 G4:.5 | A4:.5 G4:.5 F#4:.5 G4:.5 | A4:1 R:1 | A4:.5 A4:.5 A4:.5 A4:.5 | A4:1 C5:1 | B4:.5 B4:.5 A4:.5 A4:.5 | G4:1 R:1', akordy: 'G G D7 D7 D7 D7 G,D7@1 G G G D7 D7 D7 D7 G,D7@1 G',
    text: 'Když jsem já slou- žil to prv- ní lé- to, vy- slou- žil jsem si ku- řát- ko za to. A to ku- ře krá- ko- ře, bě- há po dvo- ře, má pa- nen- ka plá- če do- ma v ko- mo- ře.' },
  { id: 'synku', nazev: 'Ach synku, synku', puvod: 'česká lidová', takt: [3, 4], bpm: 96, uroven: 3,
    noty: 'C4:1 C4:1 C4:1 | C4:.5 D4:.5 E4:2 | F4:.5 E4:.5 D4:2 | C4:2 R:1 | E4:1 E4:1 E4:1 | E4:.5 F4:.5 G4:2 | A4:.5 G4:.5 F4:1 E4:1 | D4:1 D4:1 D4:1 | D4:.5 E4:.5 F4:2 | G4:.5 F4:.5 E4:1 D4:1 | C4:1 C4:1 C4:1 | C4:.5 D4:.5 E4:2 | F4:.5 E4:.5 D4:2 | C4:2 R:1', akordy: 'C C G7 C C C F,C@2 G G7 G7 C C G7 C',
    text: 'Ach, syn- ku, syn- _ ku, do- ma- li jsi? Ach, syn- ku, syn- _ ku, do- ma- li jsi? Ta- tí- ček se _ ptá, o- ral- li jsi? Ta- tí- ček se _ ptá, o- ral- li jsi?' },
];

/** Rozklad akordů: vzor = pořadí tónů akordu, každý trvá krok dob. */
function rozklad(id, nazev, akordy, vzor, krok, bpm, uroven, jen, tony) {
  const takt = [4, 4], noty = akordy.split(' ').map(a => { const t = tony(a); return vzor.map(i => ({ m: t[i], d: krok })); });
  return { id, nazev, puvod: 'vlastní cvičení', takt, bpm, uroven, jen, akordy, hotove: noty, struny: jen === 'uke' ? vzor : null };
}
const ukeT = a => UKE_AKORDY[a].hmat.map((p, i) => [67, 60, 64, 69][i] + p);
D.push(
  rozklad('pima', 'Čtyři prsty na strunách', 'C C Am Am F F G7 C', [0, 1, 2, 3], 1, 84, 3, 'uke', ukeT),
  rozklad('vlnobiti', 'Vlnobití', 'C Am F G7 C Am F G7 C', [0, 1, 2, 3, 0, 1, 2, 3], 0.5, 72, 4, 'uke', ukeT),
  rozklad('ohen', 'U ohně', 'Am F C G7 Am F C E7 Am', [0, 1, 2, 3, 2, 1, 2, 3], 0.5, 76, 5, 'uke', ukeT),
  rozklad('listi', 'Padá listí', 'C Am F G7 C Am F G7 C', [0, 1, 2, 1], 1, 88, 3, 'klavir', a => KLAVIR_AKORDY[a].tony),
);

function rozeber(p) {
  const takty = p.hotove || p.noty.split('|').map(t => t.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return { m: n === 'R' ? null : midi(n), d: Number(d) }; }));
  const vTaktu = p.takt[0] * 4 / p.takt[1], soucet = t => t.reduce((s, n) => s + n.d, 0);
  const pred = soucet(takty[0]) < vTaktu - 1e-6 ? soucet(takty[0]) : 0;
  const prst = p.prsty?.split(' ').map(Number), slab = p.text?.split(' ') || [];
  let t = pred ? vTaktu - pred : 0, i = 0;
  const noty = [];
  takty.forEach(tk => tk.forEach(n => {
    if (n.m !== null) { noty.push({ m: n.m, t, d: n.d, prst: prst?.[i], slabika: slab[i], struna: p.struny ? p.struny[noty.length % p.struny.length] : undefined }); i++; }
    t += n.d;
  }));
  const ak = [];
  p.akordy.split(' ').forEach((a, k) => {
    const z = (k + (pred ? 1 : 0)) * vTaktu, c = a.split('/'), at = a.split(','), pul = vTaktu === 3 && p.takt[1] === 4 ? 2 : vTaktu / 2;
    if (at.length > 1) { const u = at.map(q => q.split('@')).map(([q, o]) => [q, Number(o || 0)]); u.forEach(([q, o], j) => ak.push({ a: q, t: z + o, d: (u[j + 1]?.[1] ?? vTaktu) - o })); }
    else if (c.length === 1) ak.push({ a, t: z, d: vTaktu }); else ak.push({ a: c[0], t: z, d: pul }, { a: c[1], t: z + pul, d: vTaktu - pul });
  });
  return { ...p, noty, akordy: ak, vTaktu, pred, delka: Math.ceil(t / vTaktu - 1e-6) * vTaktu, taktu: takty.map(soucet), slabik: slab.length };
}
export const PISNE = {};
export const pridej = p => { PISNE[p.id] = rozeber(p); };
D.forEach(pridej);

/** Píseň posunutá pro daný nástroj (některé jsou na ukulele níž). */
export function pisen(id, nastroj) {
  const p = PISNE[id], o = nastroj === 'uke' ? p.uke || 0 : 0;
  if (!o) return p;
  const J = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
  return { ...p, noty: p.noty.map(n => ({ ...n, m: n.m + o })), akordy: p.akordy.map(x => ({ ...x, a: J[(akordTridy(x.a)[0] + o + 24) % 12] + x.a.replace(/^[A-G][#b]?/, '') })) };
}
