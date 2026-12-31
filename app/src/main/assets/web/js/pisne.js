// Písně: lidové a volné (autoři zemřeli před více než 70 lety), vlastní cvičení je označené.
// noty: TÓN:DOBY (čtvrťová = 1), R = pomlka, | taktová čára, první neúplný takt = předtaktí.
// bpm: běžné tempo písničky ve čtvrťových dobách, i v osminových taktech (6/8 s tečkovanou 48 je tedy 72).
// akordy: jeden na takt, C/F = půlka a půlka, C,F@2 = F od druhé doby. text: slabiky po notách, - na konci slabiky dělí slovo, _ drží předchozí.
import { midi, akordTridy, UKE_AKORDY, KLAVIR_AKORDY, basStruna, tonyStrun } from './nauka.js';

const D = [
  { id: 'vlny', nazev: 'Čtyři vlny', puvod: 'vlastní cvičení', takt: [4, 4], bpm: 84, uroven: 1, otevrena: true, jen: 'uke',
    noty: 'C4:1 E4:1 G4:2 | C4:1 E4:1 G4:2 | A4:1 G4:1 E4:1 G4:1 | C4:4 | C4:1 E4:1 G4:2 | C4:1 E4:1 G4:2 | A4:1 A4:1 G4:1 E4:1 | C4:4', akordy: 'C C Am C C C Am C' },
  { id: 'buchty', nazev: 'Horké buchty', puvod: 'anglická lidová', takt: [4, 4], bpm: 108, uroven: 1,
    noty: 'E4:1 D4:1 C4:2 | E4:1 D4:1 C4:2 | C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 | E4:1 D4:1 C4:2', akordy: 'C C C/G7 C',
    text: 'Hor- ké jsou, hor- ké jsou, jed- na ma- lá, dvě jsou vel- ké, hor- ké jsou.',
    sloka2: 'Vo- ní nám, vo- ní nám, jed- na s má- kem, dvě jsou s me- dem, vo- ní nám.' },
  { id: 'beranek', nazev: 'Mařenčin beránek', puvod: 'americká dětská, 19. století', takt: [4, 4], bpm: 108, uroven: 1,
    noty: 'E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:2 | D4:1 D4:1 D4:2 | E4:1 G4:1 G4:2 | E4:1 D4:1 C4:1 D4:1 | E4:1 E4:1 E4:1 E4:1 | D4:1 D4:1 E4:1 D4:1 | C4:4', akordy: 'C C G7 C C C G7 C',
    text: 'Ma- lý bí- lý be- rá- nek, be- rá- nek, be- rá- nek, cho- dil vše- ma ces- tič- ka- mi, až do ško- ly šel.',
    sloka2: 'Ve tří- dě se kaž- dý smál, kaž- dý smál, kaž- dý smál, že be- rá- nek v la- vi- ci spal a po- tom si hrál.' },
  { id: 'kocka', nazev: 'Kočka leze dírou', puvod: 'česká lidová', takt: [2, 4], bpm: 108, uroven: 2,
    noty: 'C4:.5 D4:.5 E4:.5 F4:.5 | G4:1 G4:1 | A4:1 A4:1 | G4:2 | A4:1 A4:1 | G4:2 | F4:.5 F4:.5 F4:.5 F4:.5 | E4:1 E4:1 | D4:1 D4:1 | G4:2 | F4:.5 F4:.5 F4:.5 F4:.5 | E4:1 E4:1 | D4:1 D4:1 | C4:2', akordy: 'C C F C F C G7 C G7 C G7 C G7 C',
    text: 'Koč- ka le- ze dí- rou, pes o- knem, pes o- knem, ne- bu- de- li pr- šet, ne- zmok- nem, ne- bu- de- li pr- šet, ne- zmok- nem.',
    sloka2: 'Koč- ka le- ze z dí- ry, pes se ptá, pes se ptá, jest- li do- ma ješ- tě mlí- ko má, jest- li do- ma ješ- tě mlí- ko má.' },
  { id: 'skakal', nazev: 'Skákal pes', puvod: 'česká lidová', takt: [2, 4], bpm: 108, uroven: 2,
    noty: 'G4:.5 G4:.5 E4:1 | G4:.5 G4:.5 E4:1 | G4:.5 G4:.5 A4:.5 G4:.5 | G4:1 F4:1 | F4:.5 F4:.5 D4:1 | F4:.5 F4:.5 D4:1 | F4:.5 F4:.5 G4:.5 F4:.5 | F4:1 E4:1', akordy: 'C C C G7 G7 G7 G7 C',
    text: 'Ská- kal pes přes o- ves, přes ze- le- nou lou- ku, šel za ním my- sli- vec, pé- ro na klo- bou- ku.',
    sloka2: 'Pes už spí, my- sli- vec hle- dá pé- ro v trá- vě, na- šel ho za- jí- ček, no- sí ho na hla- vě.' },
  { id: 'kubo', nazev: 'Bratře Kubo', puvod: 'francouzská lidová', takt: [4, 4], bpm: 112, uroven: 2,
    noty: 'C4:1 D4:1 E4:1 C4:1 | C4:1 D4:1 E4:1 C4:1 | E4:1 F4:1 G4:2 | E4:1 F4:1 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 | G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 | C4:1 G4:1 C4:2 | C4:1 G4:1 C4:2', akordy: 'C C C C C C C C',
    text: 'Slun- ce vstá- vá, slun- ce vstá- vá, dob- rý den, dob- rý den, ko- hout za- čal zpí- vat, ko- hout za- čal zpí- vat, pojď- me ven, pojď- me ven.',
    sloka2: 'Slun- ce za- šlo, slun- ce za- šlo, dob- rou noc, dob- rou noc, mě- síc ko- lem cho- dí, mě- síc ko- lem cho- dí, pojď- me spát, pojď- me spát.' },
  { id: 'oda', nazev: 'Óda na radost', puvod: 'Ludwig van Beethoven', takt: [4, 4], bpm: 132, uroven: 2,
    noty: 'E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | E4:1.5 D4:.5 D4:2 | E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | D4:1.5 C4:.5 C4:2', akordy: 'C G7 C G7 C G7 C G7/C',
    text: 'Ra- dost, ra- dost, kaž- dý zpí- vá, kaž- dý tón má svůj _ hlas, kdo se smě- je, ten se dí- vá, jak se vra- cí krás- ný čas.',
    sloka2: 'Ru- ka v ru- ce, tón za tó- nem, s ka- pe- lou se hez- ky hrá, kdo byl smut- ný, u- smě- je se, pís- nič- ka mu sí- lu dá.' },
  { id: 'rolnicky', nazev: 'Rolničky', puvod: 'James Pierpont', takt: [4, 4], bpm: 168, uroven: 2,
    noty: 'E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4 | F4:1 F4:1 F4:1 F4:1 | F4:1 E4:1 E4:1 E4:1 | E4:1 D4:1 D4:1 E4:1 | D4:2 G4:2 | E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4 | F4:1 F4:1 F4:1 F4:1 | F4:1 E4:1 E4:1 E4:1 | G4:1 G4:1 F4:1 D4:1 | C4:4', akordy: 'C C C C F C G7 G7 C C C C F C G7 C',
    text: 'Rol- nič- ky, rol- nič- ky, zvo- ní pod ok- nem, sa- ně le- tí bí- lou pla- ní, ko- ník klu- še s ná- mi. Rol- nič- ky, rol- nič- ky, zvo- ní pod ok- nem, kdo je sly- ší, ten se smě- je, i když fou- ká sníh.',
    sloka2: 'Rol- nič- ky, rol- nič- ky, cin- ka- jí až k nám, ces- ta bí- lá le- sem ve- de, hvěz- dy sví- tí na nás. Rol- nič- ky, rol- nič- ky, cin- ka- jí až k nám, do- ma če- ká tep- lá kam- na, klu- sej, klu- sej dál.' },
  { id: 'most', nazev: 'Londýnský most', puvod: 'anglická lidová', takt: [4, 4], bpm: 112, uroven: 2,
    noty: 'G4:1.5 A4:.5 G4:1 F4:1 | E4:1 F4:1 G4:2 | D4:1 E4:1 F4:2 | E4:1 F4:1 G4:2 | G4:1.5 A4:.5 G4:1 F4:1 | E4:1 F4:1 G4:2 | D4:2 G4:2 | E4:1 C4:3', akordy: 'C C G7 C C C G7 C',
    text: 'Lon- dýn- ský most pa- dá, hop, pa- dá, hop, pa- dá, hop, Lon- dýn- ský most pa- dá, hop, kdo ho spra- ví?',
    sloka2: 'Po- sta- ví- me no- vý most, no- vý most, no- vý most, po- sta- ví- me no- vý most, jak se pat- ří.' },
  { id: 'hvezda', nazev: 'Svítí, svítí hvězdička', puvod: 'francouzská lidová', takt: [4, 4], bpm: 104, uroven: 3,
    noty: 'C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2 | G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 | G4:1 G4:1 F4:1 F4:1 | E4:1 E4:1 D4:2 | C4:1 C4:1 G4:1 G4:1 | A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 | D4:1 D4:1 C4:2', akordy: 'C F/C F/C G7/C C/F C/G7 C/F C/G7 C F/C F/C G7/C',
    text: 'Sví- tí, sví- tí hvěz- dič- ka, vy- so- ko a ma- lič- ká. Nad stře- chou a nad le- sem ces- tu u- ká- že nám všem. Sví- tí, sví- tí hvěz- dič- ka, vy- so- ko a ma- lič- ká.',
    sloka2: 'Když se rá- no ro- zed- ní, hvěz- dič- ka jde ta- ké spát. Ve- čer za- se při- jde k nám, ok- na bu- de po- čí- tat. Když se rá- no ro- zed- ní, hvěz- dič- ka jde ta- ké spát.' },
  { id: 'vesluj', nazev: 'Vesluj, vesluj', puvod: 'americká dětská, 19. století', takt: [6, 8], bpm: 144, uroven: 3,
    noty: 'C4:1.5 C4:1.5 | C4:1 D4:.5 E4:1.5 | E4:1 D4:.5 E4:1 F4:.5 | G4:3 | C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 | E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5 | G4:1 F4:.5 E4:1 D4:.5 | C4:3', akordy: 'C C C C C C G7 C',
    text: 'Ves- luj, ves- luj dál, ře- kou po prou- du, ve- se- le, ve- se- le, ve- se- le, ve- se- le, ži- vot je jen sen.',
    sloka2: 'Ves- luj, ves- luj dál, vl- ny šplou- cha- jí, po- ma- lu, po- ma- lu, po- ma- lu, po- ma- lu, ry- by už sní též.' },
  { id: 'svati', nazev: 'Když svatí pochodují', puvod: 'americká tradiční', takt: [4, 4], bpm: 176, uroven: 3,
    noty: 'R:1 C4:1 E4:1 F4:1 | G4:4 | R:1 C4:1 E4:1 F4:1 | G4:4 | R:1 C4:1 E4:1 F4:1 | G4:2 E4:2 | C4:2 E4:2 | D4:4 | R:1 E4:1 E4:1 D4:1 | C4:3 C4:1 | E4:2 G4:1 G4:1 | F4:4 | R:2 E4:1 F4:1 | G4:2 E4:2 | C4:2 D4:2 | C4:4', akordy: 'C C C C C C C G7 C C C7 F F C G7 C',
    text: 'Když sva- tí jdou, když sva- tí jdou, a ce- lé měs- to ví- tá je, tak chci být ta- ké v je- jich řa- dě, až tu sva- tí půj- dou zas.',
    sloka2: 'A slun- ce hřát, a slun- ce hřát, a slun- ce bu- de na nás hřát, tak chci být ta- ké v je- jich řa- dě, až se slun- ce bu- de smát.' },
  { id: 'narozeniny', nazev: 'Hodně štěstí, zdraví', puvod: 'Mildred a Patty Hillovy', takt: [3, 4], bpm: 116, uroven: 4,
    noty: 'C4:.75 C4:.25 | D4:1 C4:1 F4:1 | E4:2 C4:.75 C4:.25 | D4:1 C4:1 G4:1 | F4:2 C4:.75 C4:.25 | C5:1 A4:1 F4:1 | E4:1 D4:1 Bb4:.75 Bb4:.25 | A4:1 F4:1 G4:1 | F4:2', akordy: 'F C7 C7 F F Bb F/C7 F',
    text: 'Hod- ně ště- stí, zdra- ví, hod- ně ště- stí, zdra- ví, hod- ně zdra- ví a ště- stí, hod- ně ště- stí, zdra- ví.' },
  { id: 'milost', nazev: 'Úžasná milost', puvod: 'americká tradiční', takt: [3, 4], bpm: 88, uroven: 4,
    noty: 'C4:1 | F4:2 A4:.5 F4:.5 | A4:2 G4:1 | F4:2 D4:1 | C4:2 C4:1 | F4:2 A4:.5 F4:.5 | A4:2 G4:1 | C5:3 | C5:2 A4:1 | C5:2 A4:.5 F4:.5 | A4:2 G4:1 | F4:2 D4:1 | C4:2 C4:1 | F4:2 A4:.5 F4:.5 | A4:2 G4:1 | F4:3', akordy: 'F F Bb F F Dm C7 C7 F F Bb F F C7 F',
    text: 'Ta mi- lost _ má tak slad- ký hlas, co ve- de _ do- mů nás, _ byl tma- vý _ les a dlou- hý den, teď svět- lo _ sví- tí zas.',
    sloka2: 'A kaž- dý _ tón, co do- zní- vá, nás ve- de _ o kus dál, _ a kdo si _ ti- še za- zpí- vá, ten sám už _ ne- zů- stal.' },
  { id: 'ticha', nazev: 'Tichá noc', puvod: 'Franz Xaver Gruber', takt: [6, 8], bpm: 69, uroven: 4,
    noty: 'G4:.75 A4:.25 G4:.5 E4:1.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | D5:1 D5:.5 B4:1.5 | C5:1 C5:.5 G4:1.5 | A4:1 A4:.5 C5:.75 B4:.25 A4:.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | A4:1 A4:.5 C5:.75 B4:.25 A4:.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | D5:1 D5:.5 F5:.75 D5:.25 B4:.5 | C5:1.5 E5:1.5 | C5:.75 G4:.25 E4:.5 G4:.75 F4:.25 D4:.5 | C4:3', akordy: 'C C G7 C F C F C G7 C C/G7 C',
    text: 'Ti- _ chá noc, sva- _ tá noc, všech- no spí, všech- no sní, hvěz- dič- ka jed- na sví- _ tí nám, do měk- kých pe- řin sníh _ pa- dá, ti- cho ko- lem nás má _ stří- br- ný a ti- chý hlas.',
    sloka2: 'Ti- _ chá noc, bí- _ lá noc, ztich- nul dvůr, dří- má dům, svíč- ka za ok- nem kmi- _ tá se, má- ma ti- še nám zpí- _ vá zas, ti- cho ko- lem nás má _ stří- br- ný a ti- chý hlas.' },
  { id: 'rukavy', nazev: 'Zelené rukávy', puvod: 'anglická lidová, 16. století', takt: [6, 8], bpm: 84, uroven: 5,
    noty: 'A4:.5 | C5:1 D5:.5 E5:.75 F5:.25 E5:.5 | D5:1 B4:.5 G4:.75 A4:.25 B4:.5 | C5:1 A4:.5 A4:.75 G#4:.25 A4:.5 | B4:1 G#4:.5 E4:1 A4:.5 | C5:1 D5:.5 E5:.75 F5:.25 E5:.5 | D5:1 B4:.5 G4:.75 A4:.25 B4:.5 | C5:.75 B4:.25 A4:.5 G#4:.75 F#4:.25 G#4:.5 | A4:2.5', akordy: 'Am G Am E7 Am G Am/E7 Am',
    text: 'Kdo tan- čí tam _ v ze- le- ných ru- _ ká- vech, kdo to- _ čí se u svě- tel? To hud- ba _ hra- je po- tmě, _ a ni- kdo by ne- o- de- šel.' },
  { id: 'korobuska', nazev: 'Korobuška', puvod: 'ruská lidová', takt: [4, 4], bpm: 140, uroven: 5, uke: -5,
    noty: 'E5:1 B4:.5 C5:.5 D5:1 C5:.5 B4:.5 | A4:1 A4:.5 C5:.5 E5:1 D5:.5 C5:.5 | B4:1.5 C5:.5 D5:1 E5:1 | C5:1 A4:1 A4:2 | R:.5 D5:1 F5:.5 A5:1 G5:.5 F5:.5 | E5:1.5 C5:.5 E5:1 D5:.5 C5:.5 | B4:1 B4:.5 C5:.5 D5:1 E5:1 | C5:1 A4:1 A4:2', akordy: 'E7 Am E7 Am Dm C E7 Am' },
  { id: 'sluj', nazev: 'Ve sluji krále hor', puvod: 'Edvard Grieg', takt: [4, 4], bpm: 138, uroven: 5, uke: -5,
    noty: 'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5:1 | D#5:.5 B4:.5 D#5:1 D5:.5 Bb4:.5 D5:1 | A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5:.5 A5:.5 | G5:.5 E5:.5 C5:.5 E5:.5 G5:2', akordy: 'Am B/Bb Am C' },
  { id: 'elise', nazev: 'Pro Elišku', puvod: 'Ludwig van Beethoven', takt: [3, 8], bpm: 69, uroven: 5, jen: 'klavir',
    noty: 'E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.75 C4:.25 E4:.25 A4:.25 | B4:.75 E4:.25 G#4:.25 B4:.25 | C5:.75 E4:.25 E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.75 C4:.25 E4:.25 A4:.25 | B4:.75 E4:.25 C5:.25 B4:.25 | A4:1', akordy: 'Am Am E7 Am Am Am E7 Am' },
  { id: 'houbyozvena', nazev: 'Ozvěna v houbách', puvod: 'vlastní cvičení', takt: [4, 4], bpm: 84, uroven: 2, jen: 'klavir',
    noty: 'E4:1 D4:1 C4:2 | E3:1 D3:1 C3:2 | C4:1 D4:1 E4:2 | C3:1 D3:1 E3:2 | G4:1 G4:1 E4:2 | G3:1 G3:1 E3:2 | D4:1 E4:1 D4:2 | C3:2 C4:2', akordy: 'C C C C C C G7 C' },
  { id: 'levabuchty', nazev: 'Horké buchty levou rukou', puvod: 'anglická lidová', takt: [4, 4], bpm: 100, uroven: 2, jen: 'klavir',
    noty: 'E3:1 D3:1 C3:2 | E3:1 D3:1 C3:2 | C3:.5 C3:.5 C3:.5 C3:.5 D3:.5 D3:.5 D3:.5 D3:.5 | E3:1 D3:1 C3:2', akordy: 'C C C/G7 C' },
  { id: 'stupnice', nazev: 'Stupnice C dur', puvod: 'cvičení', takt: [4, 4], bpm: 88, uroven: 3, prsty: '1 2 3 1 2 3 4 5 5 4 3 2 1 3 2 1',
    noty: 'C4:1 D4:1 E4:1 F4:1 | G4:1 A4:1 B4:1 C5:1 | C5:1 B4:1 A4:1 G4:1 | F4:1 E4:1 D4:1 C4:1', akordy: 'C G7 F/G7 G7/C' },
  { id: 'stupniceG', nazev: 'Stupnice G dur', puvod: 'cvičení', takt: [4, 4], bpm: 88, uroven: 4, prsty: '1 2 3 1 2 3 4 5 5 4 3 2 1 3 2 1', jen: 'klavir',
    noty: 'G4:1 A4:1 B4:1 C5:1 | D5:1 E5:1 F#5:1 G5:1 | G5:1 F#5:1 E5:1 D5:1 | C5:1 B4:1 A4:1 G4:1', akordy: 'G D7 G/D7 C/G' },
  { id: 'stupniceAm', nazev: 'Stupnice a moll', puvod: 'cvičení', takt: [4, 4], bpm: 84, uroven: 4, prsty: '1 2 3 1 2 3 4 5 5 4 3 2 1 3 2 1',
    noty: 'A4:1 B4:1 C5:1 D5:1 | E5:1 F5:1 G5:1 A5:1 | A5:1 G5:1 F5:1 E5:1 | D5:1 C5:1 B4:1 A4:1', akordy: 'Am Em Dm/Em E7/Am', jen: 'klavir' },
  { id: 'pec', nazev: 'Pec nám spadla', puvod: 'česká lidová', takt: [4, 4], bpm: 132, uroven: 2,
    noty: 'G4:1 E4:1 E4:1 E4:1 | G4:1 E4:1 E4:1 E4:1 | G4:1 G4:1 A4:1 G4:1 | G4:1 F4:1 F4:2 | F4:1 D4:1 D4:1 D4:1 | F4:1 D4:1 D4:1 D4:1 | F4:1 F4:1 G4:1 F4:1 | F4:1 E4:1 E4:2', akordy: 'C C C G7 G7 G7 G7 G7,C@1',
    text: 'Pec nám spad- la, pec nám spad- la, kdo- pak nám ji po- sta- ví? Sta- rý pe- cař ne- ní do- ma a mla- dý to ne- u- mí.',
    sloka2: 'Pec už sto- jí, pec už sto- jí, chléb už vo- ní po do- mě. Po- sta- vil ji zruč- ný zed- ník, v zi- mě bu- de dob- ře nám.' },
  { id: 'prsi', nazev: 'Prší, prší', puvod: 'česká lidová', takt: [4, 4], bpm: 132, uroven: 2,
    noty: 'G4:1 G4:1 A4:1 G4:1 | G4:1 G4:1 A4:1 G4:1 | G4:1 G4:1 A4:1 G4:1 | G4:1 G4:1 A4:1 G4:1 | F4:1 F4:1 F4:1 F4:1 | E4:1 E4:1 E4:2 | D4:1 D4:1 G4:1 G4:1 | C4:1 C4:1 C4:2', akordy: 'C C C C G7 C G7 C',
    text: 'Pr- ší, pr- ší, jen se le- je, kam ko- níč- ky po- je- de- me? Po- je- de- me na lu- ka, až ku- kač- ka za- ku- ká.',
    sloka2: 'Slun- ce, slun- ce vy- lé- zá ven, ko- níč- ky se vra- cí do- mů. Ku- kač- ka jim za- ku- ká, jest- li slun- ce vy- tr- vá.' },
  { id: 'holka', nazev: 'Holka modrooká', puvod: 'česká lidová', takt: [4, 4], bpm: 144, uroven: 2,
    noty: 'G4:2 A4:2 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | G4:1 G4:1 E4:1 F4:1 | G4:2 A4:2 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | E4:4 | F4:1 F4:1 D4:1 F4:1 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | G4:1 G4:1 E4:1 F4:1 | G4:2 A4:2 | G4:1 G4:1 E4:1 G4:1 | F4:1 F4:1 D4:1 F4:1 | E4:4', akordy: 'C,F@2 C G7 C C,F@2 C G7 C G7 C G7 C C,F@2 C G7 C',
    text: 'Hol- ka mod- ro- o- ká, ne- se- dá- vej u po- to- ka, hol- ka mod- ro- o- ká, ne- se- dá- vej tam. V po- to- ce se vo- da to- čí, po- de- me- le tvo- je o- či, hol- ka mod- ro- o- ká, ne- se- dá- vej tam.',
    sloka2: 'Hol- ka mod- ro- o- ká, ne- se- dá- vej u po- to- ka, hol- ka mod- ro- o- ká, ne- se- dá- vej tam. V po- to- ce je has- tr- má- nek, za- ta- há tě za co- pá- nek, hol- ka mod- ro- o- ká, ne- se- dá- vej tam.' },
  { id: 'ovcaci', nazev: 'Ovčáci, čtveráci', puvod: 'česká lidová', takt: [2, 4], bpm: 108, uroven: 1,
    noty: 'C4:1 E4:1 | G4:2 | C4:1 E4:1 | G4:2 | E4:.5 E4:.5 D4:.5 E4:.5 | F4:1 D4:1 | E4:.5 E4:.5 D4:.5 E4:.5 | F4:1 D4:1 | E4:1 D4:1 | C4:2', akordy: 'C C C C C G7 C G7 C,G7@1 C',
    text: 'Ov- čá- ci, čtve- rá- ci, vy jste na- ši vič- ku i tu čo- čo- vič- ku vy- pás- li.',
    sloka2: 'Ov- čá- ci, čtve- rá- ci, kdy- bys- te tu spa- li, tak by ov- ce sa- my u- tek- ly.' },
  { id: 'lesa', nazev: 'Já do lesa nepojedu', puvod: 'česká lidová', takt: [3, 4], bpm: 132, uroven: 3,
    noty: 'C4:.5 E4:.5 G4:1 G4:1 | C5:.5 C5:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 G4:2 | C4:.5 E4:.5 G4:1 G4:1 | C5:.5 C5:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 C4:2 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 G4:2 | C4:.5 E4:.5 G4:1 G4:1 | C5:.5 C5:.5 G4:1 G4:1 | F4:.5 F4:.5 D4:1 D4:1 | C4:.5 E4:.5 C4:2', akordy: 'C C G7 C C C G7 C G7 C G7 C C C G7 C',
    text: 'Já do le- sa ne- po- je- du, já do le- sa ne- půj- du. Kdy- by na mě haj- ný při- šel, on by mně vzal se- ke- ru. Se- ke- ra je za dva zla- tý a to- půr- ko za to- lar, kdy- by na mě haj- ný při- šel, on by mně to všec- ko vzal.' },
  { id: 'liskatabor', nazev: 'Běží liška k Táboru', puvod: 'česká lidová', takt: [4, 4], bpm: 132, uroven: 2,
    noty: 'C4:1 E4:1 C4:1 E4:1 | G4:2 G4:1 G4:1 | C4:1 E4:1 C4:1 E4:1 | D4:2 D4:1 D4:1 | C4:1 E4:1 G4:1 E4:1 | D4:1 D4:1 E4:2 | C4:1 E4:1 G4:1 E4:1 | D4:1 D4:1 C4:2', akordy: 'C C C G7 C G7,C@2 C G7,C@2',
    text: 'Bě- ží liš- ka k Tá- bo- ru, ne- se py- tel záz- vo- ru; je- žek za ní po- spí- chá, že jí py- tel roz- pí- chá.',
    sloka2: 'Bě- ží liš- ka z Tá- bo- ra, je- žek za ní do dvo- ra; py- tel je už prázd- ný zas, záz- vor vo- ní ce- lý čas.' },
  { id: 'travicka', nazev: 'Travička zelená', puvod: 'česká lidová', takt: [4, 4], bpm: 126, uroven: 2,
    noty: 'E4:1 E4:1 F4:2 | G4:1 G4:1 E4:2 | F4:1 F4:1 D4:1 D4:1 | G4:1 G4:1 E4:1 E4:1 | E4:1 E4:1 F4:2 | G4:1 G4:1 E4:2 | F4:1 F4:1 D4:1 D4:1 | C4:1 E4:1 C4:2 | F4:1 F4:1 D4:1 D4:1 | G4:1 G4:1 E4:1 E4:1 | F4:1 F4:1 D4:1 D4:1 | G4:1 G4:1 E4:1 E4:1 | E4:1 E4:1 F4:2 | G4:1 G4:1 E4:2 | F4:1 F4:1 D4:1 D4:1 | C4:1 E4:1 C4:2', akordy: 'C,G7@2 C G7 C C,G7@2 C G7 C G7 C G7 C C,G7@2 C G7 C',
    text: 'Tra- vič- ka ze- le- ná, to je mo- je po- tě- še- ní, tra- vič- ka ze- le- ná, to je mo- je pe- ři- na. Když si smys- lím, na ní sed- nu, když si smys- lím, na ní leh- nu, tra- vič- ka ze- le- ná, to je mo- je pe- ři- na.' },
  { id: 'malicka', nazev: 'Maličká su', puvod: 'česká lidová', takt: [2, 4], bpm: 100, uroven: 2,
    noty: 'E4:.5 E4:.5 D4:1 | C4:1 R:1 | E4:.5 E4:.5 D4:1 | C4:1 R:1 | C4:.5 E4:.5 C4:.5 E4:.5 | C4:1 E4:1 | F4:.5 E4:.5 D4:1 | G4:1 R:1 | C4:.5 E4:.5 C4:.5 E4:.5 | C4:1 E4:1 | F4:.5 E4:.5 D4:1 | C4:1 R:1', akordy: 'C,G7@1 C C,G7@1 C C C G7 G7 C C G7 C',
    text: 'Ma- lič- ká su, hu- sy pa- su. Tan- co- va- la bych já, až se třa- su, tan- co- va- la bych já, až se třa- su.',
    sloka2: 'Hu- sič- ky spí, mě- síc to ví. Tan- co- va- la bych já, jak se mi sní, tan- co- va- la bych já, jak se mi sní.' },
  { id: 'trebon', nazev: 'Okolo Třeboně', puvod: 'česká lidová', takt: [3, 4], bpm: 112, uroven: 4,
    noty: 'A4:1 A4:1 A4:1 | Bb4:2 E4:1 | F4:2 R:1 | C5:1 C5:1 C5:1 | D5:1 D5:1 C5:1 | Bb4:1 Bb4:1 Bb4:1 | C5:1 C5:1 Bb4:1 | A4:1 A4:1 A4:1 | Bb4:2 E4:1 | F4:2 R:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:.5 F4:.5 G4:.5 Bb4:.5 A4:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:1 F4:1 R:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:.5 F4:.5 G4:.5 Bb4:.5 A4:1 | C5:1 A4:.5 A4:.5 A4:1 | G4:1 F4:1 R:1', akordy: 'F C7 F F Bb,F@2 Bb C7 F C7 F F C7,F@2 F C,F@1 F C7,F@2 F C,F@1',
    text: 'O- ko- lo Tře- bo- ně, o- ko- lo Tře- bo- ně, pa- sou se tam ko- ně, pa- sou se tam ko- ně. Dej ko- by- lám, to ti po- ví- dám, dej ko- by- lám ov- sa, dej ko- by- lám, to ti po- ví- dám, dej ko- by- lám ov- sa.' },
  { id: 'hali', nazev: 'Halí, belí', puvod: 'česká lidová', takt: [3, 4], bpm: 96, uroven: 1,
    noty: 'B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2 | B4:1 A4:2 | B4:1 G4:2', akordy: 'G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G G,D7@1 G',
    text: 'Ha- lí, be- lí, ko- ně v ze- lí a hří- bát- ka v pe- tr- že- li. A kra- věn- ky jak pa- nen- ky šly se kou- pat do vo- děn- ky.',
    sloka2: 'Ha- lí, be- lí, hvěz- dy by chtě- ly se ta- ké kou- pat v ře- ce. Mě- síc sví- tí, tr- há kví- tí a ko- níč- ky spí už pře- ce.' },
  { id: 'slouzil', nazev: 'Když jsem já sloužil', puvod: 'česká lidová', takt: [2, 4], bpm: 116, uroven: 3,
    noty: 'G4:1 G4:.5 G4:.5 | G4:1 B4:1 | A4:.5 G4:.5 F#4:.5 G4:.5 | A4:1 R:1 | A4:1 A4:.5 A4:.5 | A4:1 C5:1 | B4:.5 B4:.5 A4:.5 A4:.5 | G4:1 R:1 | D4:.5 G4:.5 G4:.5 G4:.5 | B4:1 G4:.5 G4:.5 | A4:.5 G4:.5 F#4:.5 G4:.5 | A4:1 R:1 | A4:.5 A4:.5 A4:.5 A4:.5 | A4:1 C5:1 | B4:.5 B4:.5 A4:.5 A4:.5 | G4:1 R:1', akordy: 'G G D7 D7 D7 D7 G,D7@1 G G G D7 D7 D7 D7 G,D7@1 G',
    text: 'Když jsem já slou- žil to prv- ní lé- to, vy- slou- žil jsem si ku- řát- ko za to. A to ku- ře krá- ko- ře, bě- há po dvo- ře, má pa- nen- ka plá- če do- ma v ko- mo- ře.' },
  { id: 'synku', nazev: 'Ach synku, synku', puvod: 'česká lidová', takt: [3, 4], bpm: 96, uroven: 3,
    noty: 'C4:1 C4:1 C4:1 | C4:.5 D4:.5 E4:2 | F4:.5 E4:.5 D4:2 | C4:2 R:1 | E4:1 E4:1 E4:1 | E4:.5 F4:.5 G4:2 | A4:.5 G4:.5 F4:1 E4:1 | D4:1 D4:1 D4:1 | D4:.5 E4:.5 F4:2 | G4:.5 F4:.5 E4:1 D4:1 | C4:1 C4:1 C4:1 | C4:.5 D4:.5 E4:2 | F4:.5 E4:.5 D4:2 | C4:2 R:1', akordy: 'C C G7 C C C F,C@2 G G7 G7 C C G7 C',
    text: 'Ach, syn- ku, syn- _ ku, do- ma- li jsi? Ach, syn- ku, syn- _ ku, do- ma- li jsi? Ta- tí- ček se _ ptá, o- ral- li jsi? Ta- tí- ček se _ ptá, o- ral- li jsi?' },
];

/** Rozklad akordů: vzor = pořadí tónů akordu, každý trvá krok dob. */
function rozklad(id, nazev, akordy, vzor, krok, bpm, uroven, jen, tony, struny = null) {
  const takt = [4, 4], noty = akordy.split(' ').map(a => { const t = tony(a); return vzor.map(i => ({ m: t[i], d: krok })); });
  return { id, nazev, puvod: 'vlastní cvičení', takt, bpm, uroven, jen, akordy, hotove: noty, struny: struny || (jen === 'uke' ? vzor : null) };
}
/** Vybrnkávání na kytaře: B ve vzoru je basová struna akordu, čísla jsou struny od nejtlustší. */
const kytaraR = (id, nazev, akordy, vzor, ...x) => { const s = akordy.split(' ').flatMap(a => vzor.map(v => v === 'B' ? basStruna('kytara', a) : v)); let i = -1; return rozklad(id, nazev, akordy, vzor.map((_, j) => j), ...x, 'kytara', a => { i++; return vzor.map((v, j) => tonyStrun('kytara', a)[s[i * vzor.length + j]]); }, s); };
const ukeT = a => UKE_AKORDY[a].hmat.map((p, i) => [67, 60, 64, 69][i] + p);
D.push(
  rozklad('pima', 'Čtyři prsty na strunách', 'C C Am Am F F G7 C', [0, 1, 2, 3], 1, 84, 3, 'uke', ukeT),
  rozklad('vlnobiti', 'Vlnobití', 'C Am F G7 C Am F G7 C', [0, 1, 2, 3, 0, 1, 2, 3], 0.5, 72, 4, 'uke', ukeT),
  rozklad('ohen', 'U ohně', 'Am F C G7 Am F C E7 Am', [0, 1, 2, 3, 2, 1, 2, 3], 0.5, 76, 5, 'uke', ukeT),
  { id: 'sestvln', nazev: 'Šest vln', puvod: 'vlastní cvičení', takt: [4, 4], bpm: 84, uroven: 1, jen: 'kytara', noty: 'E4:1 B3:1 G3:1 B3:1 | E4:1 B3:1 G3:2 | D3:1 G3:1 B3:1 G3:1 | A2:1 D3:1 G3:2 | E2:1 A2:1 D3:1 G3:1 | B3:1 E4:1 B3:1 G3:1 | E4:2 B3:2 | E2:4', akordy: 'Em Em G D Em Em Em Em' },
  kytaraR('kytpima', 'Palec a tři prsty', 'Em Em Am Am C G D Em', ['B', 3, 4, 5], 1, 84, 3),
  kytaraR('kytvlny', 'Struny ve větru', 'C Am Em G C Am D G', ['B', 3, 4, 5, 4, 3, 4, 3], 0.5, 66, 4),
  kytaraR('kytohen', 'Noc u ohně', 'Am C G D Am E7 Am Am', ['B', 3, 4, 3, 5, 3, 4, 3], 0.5, 72, 5),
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
  const s2 = p.sloka2?.split(' ');
  if (s2) noty.forEach((n, j) => { n.slabika2 = s2[j]; });
  return { ...p, noty, akordy: ak, vTaktu, pred, delka: Math.ceil(t / vTaktu - 1e-6) * vTaktu, taktu: takty.map(soucet), slabik: slab.length, slabik2: s2?.length || 0 };
}
export const PISNE = {};
export const pridej = p => { PISNE[p.id] = rozeber(p); };
D.forEach(pridej);

/** Jak těžko se akordy chytají na kytaru. Podle toho se vybírá tónina doprovodu. */
const TEZKE = { Em: 0.5, E: 1, Am: 1, A: 1, D: 1, E7: 1, A7: 1, D7: 1, G: 1.2, C: 1.3, Dm: 1.6, G7: 1.7, C7: 2.4, B7: 2.4, F: 5, Bb: 7, Gm: 7 }, posunuty = (a, o) => J[(akordTridy(a)[0] + o + 24) % 12] + a.replace(/^[A-G][#b]?/, '');
/** Posun pro kytaru: melodie zní v první poloze, doprovod v tónině se snadnými hmaty. */
function proKytaru(p, uprava) {
  if (p.hotove || p.jen) return 0; const ms = p.noty.map(n => n.m), min = Math.min(...ms), max = Math.max(...ms); if (uprava !== 'doprovod') return max <= 67 && min >= 59 ? 0 : min - 12 >= 40 ? -12 : 0;
  let nej = null; for (let o = -6; o < 6; o++) { const c = p.akordy.reduce((a, x) => a + (TEZKE[posunuty(x.a, o)] ?? 99) * x.d, 0) / p.akordy.reduce((a, x) => a + x.d, 0) + Math.abs(o) * 0.02; if (!nej || c < nej.c) nej = { c, o }; }
  while (max + nej.o > 71 && min + nej.o - 12 >= 40) nej.o -= 12; return nej.o;
}
const J = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
/** Píseň posunutá pro daný nástroj. Na kytaře má doprovod vlastní tóninu, proto je potřeba znát i úpravu. */
export function pisen(id, nastroj, uprava = 'melodie') {
  const p = PISNE[id], o = nastroj === 'uke' ? p.uke || 0 : nastroj === 'kytara' ? proKytaru(p, uprava) : 0;
  if (!o) return p;
  return { ...p, noty: p.noty.map(n => ({ ...n, m: n.m + o })), akordy: p.akordy.map(x => ({ ...x, a: posunuty(x.a, o) })) };
}

/** Delší podoba: předehra z posledních taktů, dvě sloky a dozvuk závěrečného akordu. Cvičení zůstávají krátká. */
export const maDelsi = p => !/cvičení/.test(p.puvod) && !p.struny;
export function delsi(p) {
  const T = p.vTaktu, I = p.pred ? 0 : T >= 3 ? 2 : 4, i0 = p.delka - I * T, noty = [], akordy = [];
  const vloz = (od, o, jak) => { for (const n of p.noty) if (n.t >= od - 1e-6) noty.push({ ...n, t: n.t - od + o, ...jak(n) }); for (const a of p.akordy) if (a.t >= od - 1e-6) akordy.push({ ...a, t: a.t - od + o }); };
  if (I) vloz(i0, 0, () => ({ slabika: undefined }));
  const z1 = I * T, konec1 = Math.max(...p.noty.map(n => n.t + n.d)), prekryv = p.pred && konec1 <= p.delka - T + (T - p.pred) + 1e-6 ? T : 0, z2 = z1 + p.delka - prekryv; // předtaktí druhé sloky doplní poslední takt první
  vloz(0, z1, () => ({})); vloz(0, z2, n => ({ slabika: n.slabika2 || n.slabika }));
  const k = z2 + p.delka, u = p.akordy.at(-1), n = p.noty.at(-1); if (u) akordy.push({ a: u.a, t: k, d: T }); noty.push({ m: n.m, t: k, d: T, prst: n.prst });
  noty.sort((a, b) => a.t - b.t); return { ...p, noty, akordy, delka: k + T, taktu: null, slabik2: 0, delsi: true, predehra: I, sloka: Math.round(p.delka / T), druha: z2 / T };
}
/** Takt delší podoby přepočítaný na takt základní písničky, aby si hra pamatovala těžké místo jen jednou. */
export const zakladniTakt = (p, i) => !p.delsi ? i : i < p.predehra ? p.sloka - p.predehra + i : i >= p.druha + p.sloka ? p.sloka - 1 : i >= p.druha ? i - p.druha : Math.min(p.sloka - 1, i - p.predehra);
