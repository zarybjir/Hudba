// Osnova. Texty jsou neutrální a krátké (čte je i hlas); „d“ je podrobnější vysvětlení pro dospělé.
// k = kresba v kresby.js, akce = co je potřeba na kartě zahrát, aby se pokračovalo.
const K = (t, k, d, akce) => ({ t, k, d, akce });

const uke = [
  { id: 'u1', nazev: 'První brnknutí', scena: 'plaz', clen: 'krab', lekce: [
    { nazev: 'Jak držet ukulele', karty: [
      K('Ukulele se opírá o tělo. Pravé předloktí ho jemně přitiskne k hrudníku.', 'drzeni', 'Tělo nástroje leží v ohbí pravého lokte. Levá ruka krk jen podpírá, nástroj nenese. Vsedě může spodní hrana stát na stehně.'),
      K('Krk nástroje míří trochu nahoru. Ramena zůstávají volná.', 'krk', 'Hlava nástroje je zhruba ve výšce ramene. Zápěstí levé ruky je rovné, ne zlomené dovnitř.'),
      K('Palec přejede přes všechny čtyři struny shora dolů. Teď čtyřikrát brnknout.', 'palec', 'Nejlepší místo je tam, kde krk přechází v tělo, ne přímo nad otvorem. Pohyb vychází ze zápěstí.', { brnk: 4 }) ] },
    { nazev: 'Struny a ladění', typ: 'ladeni', karty: [
      K('Ukulele má čtyři struny: G, C, E a A. Struna G je nejblíž k očím.', 'struny', 'Struny se číslují odspodu: A je první, G čtvrtá. Struna G je u běžného ladění vyšší než C, říká se tomu ladění s vysokým G.'),
      K('Struny se časem povolí. Před hraním se proto ladí kolíky na hlavě nástroje.', 'koliky', 'Kolíkem se otáčí pomalu a po malých kouscích. Struna se vždy dolaďuje směrem nahoru: když je vysoko, povolit pod cíl a znovu natáhnout.') ] },
    { nazev: 'Čtyři struny', typ: 'ozvena', volnaG: true, tony: [['C4'], ['E4'], ['A4'], ['G4'], ['C4', 'E4'], ['E4', 'A4'], ['G4', 'C4'], ['C4', 'E4', 'A4'], ['A4', 'E4', 'C4']], karty: [
      K('Zahraju strunu a ukulele ji zopakuje. Stačí jemně brnknout palcem.', 'struny') ] },
    { nazev: 'Pravidelný krok', typ: 'rytmus', vzory: ['1 1 1 1', '1 1 1 R:1', '1 R:1 1 R:1', '1 1 R:1 1'], bpm: 76, karty: [
      K('Hudba má tep jako srdce. Každému úderu tepu se říká doba.', 'doba', 'Tempo se udává v dobách za minutu (BPM). Pomáhá počítat nahlas 1, 2, 3, 4 a podupávat nohou.'),
      K('Prázdné kolečko je pomlka. Struny se zlehka přikryjí dlaní a je ticho.', 'pomlka', 'Čtvrťová pomlka trvá stejně dlouho jako čtvrťová nota. Tlumí se hranou nebo prsty pravé ruky.') ] },
    { nazev: 'Vysoko, nebo nízko', typ: 'sluch', druh: 'vyska', karty: [ K('Tlustší struny znějí níž, tenčí výš. Úkolem je poznat, který tón byl vyšší.', 'vyska', 'Výška tónu závisí na délce, tloušťce a napětí struny. Zkrácením struny o pražec tón stoupne o půltón.') ] },
    { nazev: 'Honička strun', typ: 'najdi', tony: ['G4', 'C4', 'E4', 'A4'], volnaG: true },
    { nazev: 'Koncert: Čtyři vlny', typ: 'pisen', pisen: 'vlny', koncert: true } ] },

  { id: 'u2', nazev: 'První tóny', scena: 'molo', clen: 'racek', lekce: [
    { nazev: 'Prst na pražci', karty: [
      K('Prsty levé ruky mají čísla. Ukazováček je 1, prostředníček 2, prsteníček 3 a malíček 4.', 'prstyL', 'Palec je opřený zezadu krku zhruba proti ukazováčku a nečísluje se.'),
      K('Prst tiskne strunu těsně za kovovým pražcem, ne na něm.', 'prazec', 'Blízko pražce stačí menší tlak a tón nedrnčí. Tiskne se špičkou prstu, poslední článek je kolmo k hmatníku.'),
      K('Struna C, druhý pražec, prostředníček. Vznikne tón D.', 'hmat:D4', 'Prst zůstává na struně, dokud má tón znít. Když tón tlumeně cvakne, chybí tlak nebo je prst daleko od pražce.', { tony: ['D4'] }) ] },
    { nazev: 'C, D a E', typ: 'ozvena', tony: [['C4'], ['D4'], ['E4'], ['C4', 'D4'], ['D4', 'E4'], ['E4', 'D4', 'C4'], ['C4', 'D4', 'E4'], ['E4', 'E4', 'D4']] },
    { nazev: 'Horké buchty', typ: 'pisen', pisen: 'buchty', karty: [ K('Papírky plují po strunách doleva. Číslo na papírku je pražec, nula je prázdná struna.', 'tab', 'Struny leží jako při hraní: nahoře G, dole A. Podobný zápis se jmenuje tabulatura, v tištěné bývá pořadí obrácené.') ] },
    { nazev: 'F a G', typ: 'ozvena', tony: [['F4'], ['G4'], ['E4', 'F4'], ['F4', 'G4'], ['E4', 'F4', 'G4'], ['G4', 'F4', 'E4'], ['C4', 'E4', 'G4'], ['G4', 'E4', 'C4']], karty: [
      K('Na struně E je na prvním pražci F a na třetím pražci G.', 'hmat:G4', 'Každý pražec má svůj prst: první ukazováček, druhý prostředníček, třetí prsteníček. Ruka se tak nemusí posouvat.') ] },
    { nazev: 'Noty na osnově', typ: 'noty', tony: ['C4', 'D4', 'E4', 'F4', 'G4'], karty: [
      K('Noty bydlí na pěti linkách. Čím výš nota sedí, tím vyšší má tón.', 'osnova:C4 D4 E4 F4 G4', 'Houslový klíč se točí kolem druhé linky, na které leží G. Nota C pod osnovou má vlastní pomocnou linku.') ] },
    { nazev: 'Mařenčin beránek', typ: 'pisen', pisen: 'beranek' },
    { nazev: 'Koncert: Kočka leze dírou', typ: 'pisen', pisen: 'kocka', koncert: true } ] },

  { id: 'u3', nazev: 'První akordy', scena: 'majak', clen: 'zelva', lekce: [
    { nazev: 'Akord C', typ: 'akord', akordy: ['C'], karty: [
      K('Když zní víc tónů najednou, je to akord.', 'akordObr:C', 'Svislé čáry v diagramu jsou struny G, C, E, A, vodorovné jsou pražce. Číslo v kolečku je prst.'),
      K('Akord C má jediný prst: prsteníček na struně A, třetí pražec.', 'akordObr:C', 'Struny jde vyzkoušet jednu po druhé. Všechny čtyři mají znít čistě.') ] },
    { nazev: 'Akord A moll', typ: 'akord', akordy: ['Am'], karty: [ K('Akord A moll: prostředníček na struně G, druhý pražec.', 'akordObr:Am', 'Písmeno m znamená moll. Mollové akordy znějí měkčeji a tesklivěji než durové.') ] },
    { nazev: 'Výměna C a A moll', typ: 'akord', akordy: ['C', 'Am'], vymeny: true, karty: [ K('Prst pro druhý akord se připraví ve vzduchu a dopadne přesně včas.', 'vymena', 'Pomalá a plynulá výměna je lepší než rychlá s mezerou. Cíl pro začátek je 20 výměn za minutu.') ] },
    { nazev: 'Dolů a nahoru', typ: 'rytmus', smery: true, vzory: ['1 1 1 1', '1 .5 .5 1 1', '.5 .5 1 .5 .5 1', '1 .5 .5 .5 .5 1'], bpm: 76, karty: [
      K('Šipka dolů: brnknout palcem nebo ukazováčkem dolů. Šipka nahoru: vrátit se zpátky.', 'dolunahoru', 'Ruka se pohybuje pravidelně jako kyvadlo. Dolů připadá na dobu, nahoru mezi doby na „a“.') ] },
    { nazev: 'Akord F', typ: 'akord', akordy: ['F', 'Am'], vymeny: true, karty: [ K('Akord F vznikne z A moll. Přidá se ukazováček na strunu E, první pražec.', 'akordObr:F', 'Prostředníček zůstává na místě. Společný prst je při výměně opora.') ] },
    { nazev: 'Veselý, nebo smutný', typ: 'sluch', druh: 'durmoll', karty: [ K('Dur zní vesele a jasně, moll měkce a tesklivě.', 'durmoll', 'Rozdíl dělá prostřední tón akordu, tercie. V moll je o půltón níž.') ] },
    { nazev: 'Koncert: Bratře Kubo', typ: 'pisen', pisen: 'kubo', uprava: 'doprovod', koncert: true } ] },

  { id: 'u4', nazev: 'Tři akordy', scena: 'koraly', clen: 'chobotnice', lekce: [
    { nazev: 'Akord G7', typ: 'akord', akordy: ['G7'], karty: [ K('Akord G7 má tvar malého trojúhelníku. Tři prsty, špička míří k hlavě nástroje.', 'akordObr:G7', 'Číslo 7 znamená přidaný čtvrtý tón. Akord zní napjatě a táhne zpátky k C.') ] },
    { nazev: 'C a G7', typ: 'akord', akordy: ['C', 'G7'], vymeny: true },
    { nazev: 'Skákal pes s akordy', typ: 'pisen', pisen: 'skakal', uprava: 'doprovod', karty: [ K('Akordy se střídají podle barvy papírku. Zpěv k tomu je vítaný.', 'zpev', 'Stačí jedno brnknutí na každou dobu. Při zpěvu pomáhá začít pomaleji.') ] },
    { nazev: 'Osminky', typ: 'rytmus', vzory: ['1 1 .5 .5 1', '.5 .5 .5 .5 1 1', '1 .5 .5 1 .5 .5', '.5 .5 1 1 R:1'], bpm: 80, karty: [ K('Dvě osminky se vejdou do jedné doby.', 'osminky', 'Počítá se 1 a 2 a 3 a 4 a. Osminové noty jsou spojené trámcem.') ] },
    { nazev: 'Svítí hvězdička', typ: 'pisen', pisen: 'hvezda', karty: [ K('Tón A je prázdná spodní struna.', 'osnova:C4 G4 A4') ] },
    { nazev: 'C, F a G7', typ: 'akord', akordy: ['C', 'F', 'G7'], vymeny: true, karty: [ K('S těmito třemi akordy jde zahrát spousta písniček.', 'triakordy', 'Jsou to akordy prvního, čtvrtého a pátého stupně tóniny C dur, značí se I, IV a V.') ] },
    { nazev: 'Koncert: Když svatí pochodují', typ: 'pisen', pisen: 'svati', uprava: 'doprovod', koncert: true, karty: [ K('Nový akord C7 drží jediný prst: ukazováček na struně A, první pražec.', 'akordObr:C7', 'Akord C7 táhne k F, podobně jako G7 táhne k C.') ] } ] },

  { id: 'u5', nazev: 'Houpavý rytmus', scena: 'ostrov', clen: 'tulen', lekce: [
    { nazev: 'Ostrovní rytmus', typ: 'rytmus', smery: true, vzory: ['1 .5 .5 1 1', '1 .5 1 .5 1', '1 .5 1 .5 .5 .5', '1 .5 1 .5 .5 .5'], bpm: 84, karty: [
      K('Ostrovní rytmus se houpe: dolů, dolů nahoru, nahoru dolů nahoru.', 'ostrovni', 'Na třetí dobu ruka jede dolů naprázdno, struny se nedotkne. Právě to dělá houpavý pocit.') ] },
    { nazev: 'Stupnice C dur', typ: 'pisen', pisen: 'stupnice', karty: [ K('Stupnice jsou schody z tónů. C D E F G A H C, nahoru a zpátky.', 'schody', 'Mezi E a F a mezi H a C je půltón, ostatní kroky jsou celé tóny.') ] },
    { nazev: 'Akordy D moll a G', typ: 'akord', akordy: ['Dm', 'G'], vymeny: true, karty: [ K('D moll vypadá jako F s jedním prstem navíc. G je trojúhelník obráceně než G7.', 'akordObr:Dm') ] },
    { nazev: 'Vybrnkávání', typ: 'pisen', pisen: 'pima', karty: [
      K('Palec hraje strunu G a C, ukazováček E, prostředníček A.', 'pima', 'Tato technika se jmenuje vybrnkávání. Prsty se značí p, i, m, a: palec, ukazováček, prostředníček, prsteníček. Jiné rozdělení je jeden prst na každou strunu.'),
      K('Akord se drží celou dobu. Struny znějí jedna po druhé.', 'pima') ] },
    { nazev: 'Vesluj, vesluj', typ: 'pisen', pisen: 'vesluj', karty: [ K('Šestiosminový takt se houpe jako loďka na vlnách.', 'houpani', 'V taktu jsou dvě těžké doby, každá má tři osminky: 1 2 3 4 5 6.') ] },
    { nazev: 'Který akord to byl', typ: 'sluch', druh: 'akord', akordy: ['C', 'F', 'G7', 'Am'] },
    { nazev: 'Koncert: Holka modrooká', typ: 'pisen', pisen: 'holka', uprava: 'doprovod', rytmus: 'ostrov', koncert: true, karty: [ K('Ostrovní rytmus teď doprovodí písničku. Ruka se houpe pořád stejně, mění se jen akordy.', 'ostrovni', 'Hranice akordů padne vždy na těžkou dobu. Prsty se přesouvají, zatímco ruka jede naprázdno.') ] } ] },

  { id: 'u6', nazev: 'Slavnost u ohně', scena: 'nocplaz', clen: 'plamenak', lekce: [
    { nazev: 'Akordy A a D', typ: 'akord', akordy: ['A', 'D'], vymeny: true, karty: [ K('U akordu D se tři prsty vejdou do jednoho pražce těsně vedle sebe.', 'akordObr:D', 'Když se prsty nevejdou, jde akord D zahrát i jedním položeným prstem přes tři struny.') ] },
    { nazev: 'Malé barré', typ: 'akord', akordy: ['Bb', 'F'], vymeny: true, karty: [ K('Ukazováček se položí přes dvě struny najednou. Tomu se říká barré.', 'akordObr:Bb', 'V české notaci se tón o půltón nižší než H jmenuje B. Tlačí hrana ukazováčku, loket je blízko těla.') ] },
    { nazev: 'Hodně štěstí, zdraví', typ: 'pisen', pisen: 'narozeniny', uprava: 'doprovod', rytmus: 'houpave', karty: [ K('Narozeninová písnička má tři akordy: F, C7 a B.', 'akordObr:Bb', 'Takt má tři doby. Úder dolů padne na každou dobu, úder nahoru mezi ně.') ] },
    { nazev: 'Hlasitě a potichu', typ: 'dynamika', karty: [ K('Hudba umí šeptat i volat. Potichu je piano, hlasitě forte.', 'dynamika', 'V notách se píše p a f. Postupnému zesílení se říká crescendo, zeslabení decrescendo.') ] },
    { nazev: 'U ohně', typ: 'pisen', pisen: 'ohen', karty: [ K('Akord E7 má ukazováček, prostředníček a prsteníček. Struna E zůstává prázdná.', 'akordObr:E7') ] },
    { nazev: 'Úžasná milost', typ: 'pisen', pisen: 'milost' },
    { nazev: 'Koncert: Korobuška', typ: 'pisen', pisen: 'korobuska', koncert: true, karty: [ K('Vyšší tóny leží na struně A dál od hlavy nástroje. Ruka se posune celá.', 'hmat:E5', 'Při posunu zůstává palec na zadní straně krku a cestuje s rukou. Pátý a sedmý pražec bývají označené tečkou.') ] } ] },
];

const kytara = [
  { id: 'g1', nazev: 'Šest strun', scena: 'statek', clen: 'pes', lekce: [
    { nazev: 'Jak držet kytaru', karty: [
      K('Kytara leží na pravém stehně a opírá se o tělo. Pravé předloktí ji přidržuje shora.', 'kyDrzeni', 'Sedí se na přední části židle s rovnými zády. Levá ruka krk jen podpírá, nástroj nenese. Dětem sedí lépe menší kytara, poloviční nebo tříčtvrteční.'),
      K('Krk nástroje míří trochu nahoru. Ramena zůstávají volná.', 'kyKrk', 'Hlava nástroje je zhruba ve výšce ramene. Zápěstí levé ruky je rovné, ne zlomené dovnitř.'),
      K('Palec přejede přes všech šest strun shora dolů. Teď čtyřikrát brnknout.', 'kyPalec', 'Nejlepší místo je nad otvorem nebo kousek za ním. Pohyb vychází ze zápěstí a lokte.', { brnk: 4 }) ] },
    { nazev: 'Struny a ladění', typ: 'ladeni', karty: [
      K('Kytara má šest strun: E, A, D, G, H a E. Nejtlustší je nejblíž k očím.', 'kyStruny', 'Struny se číslují odspodu: nejtenčí e je první, nejtlustší E šestá. Mezi nimi jsou dvě oktávy.'),
      K('Struny se časem povolí. Před hraním se proto ladí kolíky na hlavě nástroje.', 'kyKoliky', 'Kolíkem se otáčí pomalu a po malých kouscích. Struna se vždy dolaďuje směrem nahoru: když je vysoko, povolit pod cíl a znovu natáhnout.') ] },
    { nazev: 'Tři tenké struny', typ: 'ozvena', tony: [['G3'], ['B3'], ['E4'], ['G3', 'B3'], ['B3', 'E4'], ['E4', 'G3'], ['G3', 'B3', 'E4'], ['E4', 'B3', 'G3']], karty: [
      K('Zahraju strunu a kytara ji zopakuje. Stačí jemně brnknout palcem.', 'kyStruny') ] },
    { nazev: 'Pravidelný krok', typ: 'rytmus', vzory: ['1 1 1 1', '1 1 1 R:1', '1 R:1 1 R:1', '1 1 R:1 1'], bpm: 76, karty: [
      K('Hudba má tep jako srdce. Každému úderu tepu se říká doba.', 'doba', 'Tempo se udává v dobách za minutu (BPM). Pomáhá počítat nahlas 1, 2, 3, 4 a podupávat nohou.'),
      K('Prázdné kolečko je pomlka. Struny se zlehka přikryjí dlaní a je ticho.', 'pomlka', 'Čtvrťová pomlka trvá stejně dlouho jako čtvrťová nota. Tlumí se hranou nebo prsty pravé ruky.') ] },
    { nazev: 'Tři tlusté struny', typ: 'ozvena', tony: [['E2'], ['A2'], ['D3'], ['E2', 'A2'], ['A2', 'D3'], ['D3', 'E2'], ['E2', 'A2', 'D3'], ['D3', 'A2', 'E2']], karty: [ K('Tlustší struny znějí níž, tenčí výš. Úkolem je poznat, který tón byl vyšší.', 'vyska', 'Výška tónu závisí na délce, tloušťce a napětí struny. Zkrácením struny o pražec tón stoupne o půltón.') ] },
    { nazev: 'Honička strun', typ: 'najdi', tony: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
    { nazev: 'Koncert: Šest vln', typ: 'pisen', pisen: 'sestvln', koncert: true } ] },

  { id: 'g2', nazev: 'První tóny', scena: 'rybnik', clen: 'kocka', lekce: [
    { nazev: 'Prst na pražci', karty: [
      K('Prsty levé ruky mají čísla. Ukazováček je 1, prostředníček 2, prsteníček 3 a malíček 4.', 'prstyL', 'Palec je opřený zezadu krku zhruba proti ukazováčku a nečísluje se.'),
      K('Prst tiskne strunu těsně za kovovým pražcem, ne na něm.', 'kyPrazec', 'Blízko pražce stačí menší tlak a tón nedrnčí. Tiskne se špičkou prstu, poslední článek je kolmo k hmatníku.'),
      K('Struna H, první pražec, ukazováček. Vznikne tón C.', 'hmatKy:C4', 'Prst zůstává na struně, dokud má tón znít. Když tón tlumeně cvakne, chybí tlak nebo je prst daleko od pražce.', { tony: ['C4'] }) ] },
    { nazev: 'C, D a E', typ: 'ozvena', tony: [['C4'], ['D4'], ['E4'], ['C4', 'D4'], ['D4', 'E4'], ['E4', 'D4', 'C4'], ['C4', 'D4', 'E4'], ['E4', 'E4', 'D4']], karty: [ K('Na struně H je na prvním pražci C a na třetím pražci D. Tón E je prázdná tenká struna.', 'hmatKy:D4', 'Každý pražec má svůj prst: první ukazováček, druhý prostředníček, třetí prsteníček. Ruka se tak nemusí posouvat.') ] },
    { nazev: 'Horké buchty', typ: 'pisen', pisen: 'buchty', karty: [ K('Papírky plují po strunách doleva. Číslo na papírku je pražec, nula je prázdná struna.', 'kyTab', 'Struny leží jako při hraní: nahoře nejtlustší E, dole nejtenčí. Podobný zápis se jmenuje tabulatura, v tištěné bývá pořadí obrácené.') ] },
    { nazev: 'F a G', typ: 'ozvena', tony: [['F4'], ['G4'], ['E4', 'F4'], ['F4', 'G4'], ['E4', 'F4', 'G4'], ['G4', 'F4', 'E4'], ['C4', 'E4', 'G4'], ['G4', 'E4', 'C4']], karty: [
      K('Na struně E je na prvním pražci F a na třetím pražci G.', 'hmatKy:G4', 'Stejné prsty jako u tónů C a D, jen o strunu níž.') ] },
    { nazev: 'Noty na osnově', typ: 'noty', tony: ['C4', 'D4', 'E4', 'F4', 'G4'], karty: [
      K('Noty bydlí na pěti linkách. Čím výš nota sedí, tím vyšší má tón.', 'osnova:C4 D4 E4 F4 G4', 'Houslový klíč se točí kolem druhé linky, na které leží G. Kytara zní o oktávu níž, než se v notách píše. Tady jsou noty tam, kde opravdu znějí.') ] },
    { nazev: 'Mařenčin beránek', typ: 'pisen', pisen: 'beranek' },
    { nazev: 'Koncert: Óda na radost', typ: 'pisen', pisen: 'oda', koncert: true } ] },

  { id: 'g3', nazev: 'První akordy', scena: 'zima', clen: 'zajic', lekce: [
    { nazev: 'Akord E moll', typ: 'akord', akordy: ['Em'], karty: [
      K('Když zní víc tónů najednou, je to akord.', 'akordKy:Em', 'Svislé čáry v diagramu jsou struny E, A, D, G, H, e, vodorovné jsou pražce. Číslo v kolečku je prst.'),
      K('E moll drží dva prsty vedle sebe na druhém pražci. Zní všech šest strun.', 'akordKy:Em', 'Prostředníček je na struně A, prsteníček na struně D. Struny jde vyzkoušet jednu po druhé, všechny mají znít čistě.') ] },
    { nazev: 'Akord A moll', typ: 'akord', akordy: ['Am'], karty: [ K('Křížek nad strunou znamená, že se struna nehraje. U A moll se brnká od struny A.', 'akordKy:Am', 'Písmeno m znamená moll. Mollové akordy znějí měkčeji a tesklivěji než durové. Špička palce levé ruky může nehranou strunu lehce tlumit.') ] },
    { nazev: 'Výměna E moll a A moll', typ: 'akord', akordy: ['Em', 'Am'], vymeny: true, karty: [ K('Prst pro druhý akord se připraví ve vzduchu a dopadne přesně včas.', 'kyVymena', 'Pomalá a plynulá výměna je lepší než rychlá s mezerou. Prostředníček a prsteníček se přesouvají společně. Cíl pro začátek je 20 výměn za minutu.') ] },
    { nazev: 'Dolů a nahoru', typ: 'rytmus', smery: true, vzory: ['1 1 1 1', '1 .5 .5 1 1', '.5 .5 1 .5 .5 1', '1 .5 .5 .5 .5 1'], bpm: 76, karty: [
      K('Šipka dolů: brnknout palcem nebo ukazováčkem dolů. Šipka nahoru: vrátit se zpátky.', 'dolunahoru', 'Ruka se pohybuje pravidelně jako kyvadlo. Dolů připadá na dobu, nahoru mezi doby na „a“. Nahoru stačí zavadit o tři tenčí struny.') ] },
    { nazev: 'Akord D', typ: 'akord', akordy: ['D', 'Em'], vymeny: true, karty: [ K('Akord D je malý trojúhelník na třech tenkých strunách. Brnká se od struny D.', 'akordKy:D', 'Prsteníček je na třetím pražci struny H, ukazováček a prostředníček na druhém pražci strun G a e.') ] },
    { nazev: 'Veselý, nebo smutný', typ: 'sluch', druh: 'durmoll', karty: [ K('Dur zní vesele a jasně, moll měkce a tesklivě.', 'durmoll', 'Rozdíl dělá prostřední tón akordu, tercie. V moll je o půltón níž.') ] },
    { nazev: 'Koncert: Bratře Kubo', typ: 'pisen', pisen: 'kubo', uprava: 'doprovod', koncert: true } ] },

  { id: 'g4', nazev: 'Písničky na dva hmaty', scena: 'vesnice', clen: 'mys', lekce: [
    { nazev: 'Akord A7', typ: 'akord', akordy: ['A7'], karty: [ K('Akord A7 drží dva prsty na druhém pražci. Struna mezi nimi zůstává prázdná.', 'akordKy:A7', 'Ukazováček je na struně D, prostředníček na struně H. Číslo 7 znamená přidaný čtvrtý tón. Akord zní napjatě a táhne zpátky k D.') ] },
    { nazev: 'D a A7', typ: 'akord', akordy: ['D', 'A7'], vymeny: true },
    { nazev: 'Skákal pes s akordy', typ: 'pisen', pisen: 'skakal', uprava: 'doprovod', karty: [ K('Akordy se střídají podle barvy papírku. Zpěv k tomu je vítaný.', 'zpev', 'Stačí jedno brnknutí na každou dobu. Při zpěvu pomáhá začít pomaleji.') ] },
    { nazev: 'Osminky', typ: 'rytmus', vzory: ['1 1 .5 .5 1', '.5 .5 .5 .5 1 1', '1 .5 .5 1 .5 .5', '.5 .5 1 1 R:1'], bpm: 80, karty: [ K('Dvě osminky se vejdou do jedné doby.', 'osminky', 'Počítá se 1 a 2 a 3 a 4 a. Osminové noty jsou spojené trámcem.') ] },
    { nazev: 'Kočka leze dírou', typ: 'pisen', pisen: 'kocka', karty: [ K('Melodie se umí schovat i na silnější struny. Tón C je na struně A, třetí pražec.', 'hmatKy:C3', 'Na struně D leží D, E a F, na struně G tóny G a A. Prsty drží stejné pražce jako předtím.') ] },
    { nazev: 'Akord G', typ: 'akord', akordy: ['G', 'D'], vymeny: true, karty: [ K('Akord G sahá na obě krajní struny. Zní všech šest strun.', 'akordKy:G', 'Prostředníček je na třetím pražci tlusté struny E, ukazováček na struně A, prsteníček na třetím pražci tenké struny e.') ] },
    { nazev: 'Koncert: Holka modrooká', typ: 'pisen', pisen: 'holka', uprava: 'doprovod', koncert: true, karty: [ K('S těmito třemi akordy jde zahrát spousta písniček.', 'kyTriakordy', 'Jsou to akordy prvního, čtvrtého a pátého stupně tóniny D dur, značí se I, IV a V.') ] } ] },

  { id: 'g5', nazev: 'Prsty na strunách', scena: 'hrad', clen: 'drak', lekce: [
    { nazev: 'Houpavý rytmus', typ: 'rytmus', smery: true, vzory: ['1 .5 .5 1 1', '1 .5 1 .5 1', '1 .5 1 .5 .5 .5', '1 .5 1 .5 .5 .5'], bpm: 84, karty: [
      K('Ostrovní rytmus se houpe: dolů, dolů nahoru, nahoru dolů nahoru.', 'ostrovni', 'Na třetí dobu ruka jede dolů naprázdno, struny se nedotkne. Právě to dělá houpavý pocit. Ke kytaře u ohně patří stejně dobře jako k ukulele.') ] },
    { nazev: 'Stupnice C dur', typ: 'pisen', pisen: 'stupnice', karty: [ K('Stupnice jsou schody z tónů. C D E F G A H C, nahoru a zpátky.', 'schody', 'Mezi E a F a mezi H a C je půltón, ostatní kroky jsou celé tóny.') ] },
    { nazev: 'Akord C', typ: 'akord', akordy: ['C', 'Am'], vymeny: true, karty: [ K('Akord C a A moll se liší jediným prstem. Prsteníček přeskočí na strunu A.', 'akordKy:C', 'Ukazováček a prostředníček zůstávají na místě. Společné prsty jsou při výměně opora.') ] },
    { nazev: 'Vybrnkávání', typ: 'pisen', pisen: 'kytpima', karty: [
      K('Palec hraje basovou strunu, ukazováček G, prostředníček H a prsteníček tenké E.', 'kyPima', 'Tato technika se jmenuje vybrnkávání. Prsty se značí p, i, m, a: palec, ukazováček, prostředníček, prsteníček. Basová struna je nejhlubší struna akordu.'),
      K('Akord se drží celou dobu. Struny znějí jedna po druhé.', 'kyPima') ] },
    { nazev: 'Úžasná milost s akordy', typ: 'pisen', pisen: 'milost', uprava: 'doprovod', karty: [ K('Akord D7 je trojúhelník D otočený špičkou k hlavě nástroje.', 'akordKy:D7', 'Ukazováček je na prvním pražci struny H, prostředníček a prsteníček na druhém pražci strun G a e. D7 táhne ke G.') ] },
    { nazev: 'Který akord to byl', typ: 'sluch', druh: 'akord', akordy: ['C', 'G', 'D', 'Em'] },
    { nazev: 'Koncert: Prší, prší', typ: 'pisen', pisen: 'prsi', uprava: 'doprovod', rytmus: 'ostrov', koncert: true } ] },

  { id: 'g6', nazev: 'U táboráku', scena: 'tabor', clen: 'vlk', lekce: [
    { nazev: 'Akordy E a A', typ: 'akord', akordy: ['E', 'A'], vymeny: true, karty: [ K('Akord E má stejný tvar jako A moll, jen o strunu výš k očím.', 'akordKy:E', 'U akordu A se tři prsty vejdou do druhého pražce těsně vedle sebe. Když se nevejdou, jde ho zahrát i jedním položeným prstem.') ] },
    { nazev: 'Hvězdička s akordy', typ: 'pisen', pisen: 'hvezda', uprava: 'doprovod', karty: [ K('Akord E7 je E bez prsteníčku. O jeden prst míň a zní napjatě.', 'akordKy:E7', 'E7 táhne k akordu A. Spolu s D tvoří tři základní akordy tóniny A dur.') ] },
    { nazev: 'Malé barré', typ: 'akord', akordy: ['F', 'C'], vymeny: true, karty: [ K('Ukazováček se položí přes dvě struny najednou. Tomu se říká barré.', 'akordKy:F', 'Malé F zní na čtyřech tenčích strunách. Tlačí hrana ukazováčku, loket je blízko těla. Velké barré přes všech šest strun přijde až s větší silou.') ] },
    { nazev: 'Hlasitě a potichu', typ: 'dynamika', karty: [ K('Hudba umí šeptat i volat. Potichu je piano, hlasitě forte.', 'dynamika', 'V notách se píše p a f. Postupnému zesílení se říká crescendo, zeslabení decrescendo.') ] },
    { nazev: 'Struny ve větru', typ: 'pisen', pisen: 'kytvlny' },
    { nazev: 'Korobuška', typ: 'pisen', pisen: 'korobuska', karty: [ K('Vyšší tóny leží na tenké struně E dál od hlavy nástroje. Ruka se posune celá.', 'hmatKy:A4', 'Při posunu zůstává palec na zadní straně krku a cestuje s rukou. Pátý a sedmý pražec bývají označené tečkou.') ] },
    { nazev: 'Koncert: Noc u ohně', typ: 'pisen', pisen: 'kytohen', koncert: true } ] },
];

const klavir = [
  { id: 'k1', nazev: 'Seznámení s klávesami', scena: 'louka', clen: 'jezek', lekce: [
    { nazev: 'Jak sedět u klavíru', karty: [
      K('Záda jsou rovná, nohy pevně na zemi nebo na stoličce.', 'sezeni', 'Sedí se na přední polovině židle uprostřed klaviatury. Loket je o kousek výš než klávesy.'),
      K('Ruka je kulatá, jako by držela míček. Klávesy se dotýkají bříška prstů.', 'ruka', 'Zápěstí je volné a v rovině s předloktím. Palec leží na své vnější hraně.'),
      K('Prsty mají čísla. Palec je 1 a malíček 5, na obou rukách.', 'prstyP', 'Čísla nad notami se jmenují prstoklad. Dobrý prstoklad ušetří zbytečné skoky.') ] },
    { nazev: 'Prstová rozcvička', typ: 'prsty' },
    { nazev: 'Dvojčata a trojčata', typ: 'najdi', druh: 'cerne', karty: [
      K('Černé klávesy tvoří skupiny po dvou a po třech. Podle nich se hledají všechny tóny.', 'cerne', 'Vzorek dvanácti kláves se po celé klaviatuře opakuje. Každému opakování se říká oktáva.') ] },
    { nazev: 'Kde bydlí C', typ: 'ozvena', tony: [['C4'], ['C4', 'C4'], ['C5'], ['C4', 'C5'], ['D4'], ['E4'], ['C4', 'D4'], ['C4', 'D4', 'E4'], ['E4', 'D4', 'C4']], karty: [
      K('Tón C je bílá klávesa hned vlevo od dvojice černých.', 'najdiC', 'C uprostřed klaviatury se jmenuje jednočárkované C a leží nejblíž zámku nebo názvu značky.', { tony: ['C4'] }) ] },
    { nazev: 'Pravidelný krok', typ: 'rytmus', vzory: ['1 1 1 1', '1 1 1 R:1', '1 1 2', '2 1 1'], bpm: 76, karty: [
      K('Hudba má tep jako srdce. Každému úderu tepu se říká doba.', 'doba', 'Tempo se udává v dobách za minutu (BPM). Pomáhá počítat nahlas 1, 2, 3, 4.'),
      K('Některé tóny trvají jednu dobu, jiné dvě.', 'delky', 'Čtvrťová nota trvá jednu dobu, půlová dvě, celá čtyři.') ] },
    { nazev: 'Vysoko, nebo nízko', typ: 'sluch', druh: 'vyska', karty: [ K('Vlevo jsou hluboké tóny, vpravo vysoké.', 'vyskaK') ] },
    { nazev: 'Koncert: Horké buchty', typ: 'pisen', pisen: 'buchty', koncert: true, karty: [ K('Papírky padají na klávesy. Klávesa se stiskne, když se jí papírek dotkne.', 'padani', 'Délka papírku ukazuje, jak dlouho tón drží.') ] } ] },

  { id: 'k2', nazev: 'Pět prstů', scena: 'haj', clen: 'liska', lekce: [
    { nazev: 'Od C do G', typ: 'ozvena', tony: [['C4', 'D4', 'E4'], ['F4'], ['G4'], ['E4', 'F4', 'G4'], ['G4', 'F4', 'E4'], ['C4', 'E4', 'G4'], ['G4', 'E4', 'C4'], ['C4', 'D4', 'E4', 'F4', 'G4']], karty: [
      K('Pět prstů má pět kláves: C, D, E, F a G. Každý prst zůstává na svém místě.', 'petprstu', 'Této poloze se říká pětiprstová. Slabší čtvrtý a pátý prst potřebují víc trpělivosti.') ] },
    { nazev: 'Mařenčin beránek', typ: 'pisen', pisen: 'beranek' },
    { nazev: 'Noty na osnově', typ: 'noty', tony: ['C4', 'D4', 'E4', 'F4', 'G4'], karty: [
      K('Noty bydlí na pěti linkách. Čím výš nota sedí, tím vyšší má tón.', 'osnova:C4 D4 E4 F4 G4', 'Houslový klíč se točí kolem druhé linky, na které leží G. Nota C pod osnovou má vlastní pomocnou linku.') ] },
    { nazev: 'Vázaně a krátce', typ: 'artikulace', karty: [
      K('Legato: tóny se drží za ruce. Další klávesa se stiskne dřív, než první vyskočí.', 'legato', 'V notách je legato označené obloučkem nad notami.'),
      K('Staccato: krátký poskok, jako kapka na plechové střeše.', 'staccato', 'Staccato značí tečka nad notou nebo pod ní. Pohyb vychází ze zápěstí, prst klávesu rychle pustí.') ] },
    { nazev: 'Rolničky', typ: 'pisen', pisen: 'rolnicky' },
    { nazev: 'Zopakovat po sluchu', typ: 'sluch', druh: 'ton', tony: ['C4', 'D4', 'E4', 'F4', 'G4'], karty: [ K('Zazní C a potom ještě jeden tón. Úkolem je poznat který.', 'ucho', 'Vzdálenost dvou tónů se jmenuje interval. Pomáhá si tón nejdřív zazpívat.') ] },
    { nazev: 'Koncert: Óda na radost', typ: 'pisen', pisen: 'oda', koncert: true } ] },

  { id: 'k3', nazev: 'Levá ruka', scena: 'houby', clen: 'medved', lekce: [
    { nazev: 'Levá se představuje', typ: 'ozvena', ruka: 'L', tony: [['C3'], ['D3'], ['E3'], ['C3', 'D3', 'E3'], ['F3'], ['G3'], ['G3', 'F3', 'E3'], ['C3', 'E3', 'G3'], ['G3', 'F3', 'E3', 'D3', 'C3']], karty: [
      K('Levá ruka hraje o kus níž. Malíček je na C a palec na G.', 'levaruka', 'Prstoklad levé ruky je zrcadlový: C 5, D 4, E 3, F 2, G 1.') ] },
    { nazev: 'Buchty levou rukou', typ: 'pisen', pisen: 'levabuchty' },
    { nazev: 'Basový klíč', typ: 'noty', klic: 'F', tony: ['C3', 'D3', 'E3', 'F3', 'G3'], karty: [ K('Hluboké tóny se píšou do osnovy s basovým klíčem.', 'osnovaF:C3 D3 E3 F3 G3', 'Dvě tečky basového klíče objímají čtvrtou linku, na které leží F.') ] },
    { nazev: 'Osminky a pomlky', typ: 'rytmus', vzory: ['1 1 .5 .5 1', '.5 .5 .5 .5 1 1', '1 R:1 .5 .5 1', '.5 .5 1 R:1 1'], bpm: 80, karty: [ K('Dvě osminky se vejdou do jedné doby.', 'osminky', 'Počítá se 1 a 2 a 3 a 4 a. Osminové noty jsou spojené trámcem.') ] },
    { nazev: 'Ozvěna v houbách', typ: 'pisen', pisen: 'houbyozvena', karty: [ K('Pravá ruka zavolá a levá jí odpoví.', 'oberuce') ] },
    { nazev: 'Hlasitě a potichu', typ: 'dynamika', karty: [ K('Hudba umí šeptat i volat. Potichu je piano, hlasitě forte.', 'dynamika', 'Odtud pochází jméno pianoforte. Sílu tónu určuje rychlost, s jakou klávesa klesne, ne tlak po dopadu.') ] },
    { nazev: 'Koncert: Kočka leze dírou', typ: 'pisen', pisen: 'kocka', uprava: 'obe', koncert: true, karty: [ K('Pravá hraje melodii, levá přidá jeden hluboký tón na začátku taktu.', 'oberuce', 'Levá ruka hraje základní tóny akordů: C, F a G. Nejdřív každou ruku zvlášť, potom dohromady.') ] } ] },

  { id: 'k4', nazev: 'Barvy akordů', scena: 'podzim', clen: 'sova', lekce: [
    { nazev: 'Akord C', typ: 'akord', akordy: ['C'], karty: [ K('Tři klávesy najednou jsou akord. C, E a G hrají prsty 1, 3 a 5.', 'akordK:C', 'Akord ze tří tónů se jmenuje kvintakord. Všechny tři klávesy mají klesnout ve stejný okamžik.') ] },
    { nazev: 'C a F', typ: 'akord', akordy: ['C', 'F'], vymeny: true, karty: [ K('U akordu F zůstává palec na C. Ostatní prsty se posunou na F a A.', 'akordK:F', 'Je to obrat akordu F. Obraty drží ruku na místě a výměna je plynulejší.') ] },
    { nazev: 'Akord G7', typ: 'akord', akordy: ['C', 'G7'], vymeny: true, karty: [ K('Akord G7: palec sklouzne na H, čtvrtý prst je na F a malíček zůstává na G.', 'akordK:G7', 'Je to zkrácený dominantní septakord bez kvinty. Napětí se rozvede zpátky do C.') ] },
    { nazev: 'Padá listí', typ: 'pisen', pisen: 'listi', karty: [ K('Akord jde rozložit. Tóny padají jeden po druhém jako listí.', 'rozlozeny') ] },
    { nazev: 'Veselý, nebo smutný', typ: 'sluch', druh: 'durmoll', karty: [ K('Dur zní vesele a jasně, moll měkce a tesklivě.', 'durmoll', 'Rozdíl dělá prostřední tón akordu, tercie. V moll je o půltón níž.') ] },
    { nazev: 'A moll a D moll', typ: 'akord', akordy: ['Am', 'Dm'], vymeny: true, karty: [ K('Mollové akordy: A moll z tónů C, E, A a D moll z tónů D, F, A.', 'akordK:Am') ] },
    { nazev: 'Koncert: Skákal pes', typ: 'pisen', pisen: 'skakal', uprava: 'obe', koncert: true, karty: [ K('Pravá hraje melodii, levá přidá jeden hluboký tón na začátku taktu.', 'oberuce', 'Levá ruka hraje základní tón akordu, tedy C nebo G. Nejdřív každou ruku zvlášť, potom dohromady.') ] } ] },

  { id: 'k5', nazev: 'Po schodech do hor', scena: 'hory', clen: 'veverka', lekce: [
    { nazev: 'Palec leze tunelem', typ: 'ozvena', tony: [['C4', 'D4', 'E4', 'F4'], ['E4', 'F4', 'G4'], ['F4', 'E4', 'D4'], ['G4', 'A4', 'B4', 'C5'], ['C5', 'B4', 'A4'], ['F4', 'G4', 'A4', 'B4', 'C5']], karty: [
      K('Po tónu E palec podleze pod dlaní na F. Ruka tak může jít dál.', 'palecpod', 'Palec se připravuje už ve chvíli, kdy hraje druhý prst. Loket zůstává klidný. Dolů naopak třetí prst překročí palec.') ] },
    { nazev: 'Stupnice C dur', typ: 'pisen', pisen: 'stupnice', karty: [ K('Stupnice jsou schody z tónů. Prsty jdou 1 2 3, 1 2 3 4 5.', 'schody', 'Mezi E a F a mezi H a C je půltón, ostatní kroky jsou celé tóny.') ] },
    { nazev: 'Svítí hvězdička', typ: 'pisen', pisen: 'hvezda', uprava: 'obe' },
    { nazev: 'Černá klávesa Fis', typ: 'pisen', pisen: 'stupniceG', karty: [ K('Křížek zvýší tón o půltón. Z F se stane Fis, černá klávesa vpravo.', 'krizek', 'Stupnice G dur má jeden křížek. Píše se na začátek osnovy a platí pro všechna F.') ] },
    { nazev: 'Hodně štěstí, zdraví', typ: 'pisen', pisen: 'narozeniny', uprava: 'obe', karty: [ K('Béčko sníží tón o půltón. Z H se stane B, černá klávesa vlevo.', 'becko', 'Písnička je v F dur, která má jedno béčko. V anglických notách se české H značí B a české B jako B flat.') ] },
    { nazev: 'Který akord to byl', typ: 'sluch', druh: 'akord', akordy: ['C', 'F', 'G7', 'Am'] },
    { nazev: 'Koncert: Tichá noc', typ: 'pisen', pisen: 'ticha', uprava: 'obe', koncert: true, karty: [ K('Tichá noc se houpe na tři. Tečka za notou ji o polovinu prodlouží.', 'houpani') ] } ] },

  { id: 'k6', nazev: 'Noční divadlo', scena: 'divadlo', clen: 'jelen', lekce: [
    { nazev: 'Stupnice a moll', typ: 'pisen', pisen: 'stupniceAm', karty: [ K('A moll má stejné klávesy jako C dur, ale začíná na A. Zní tajemněji.', 'schody', 'Říká se jí aiolská neboli přirozená. Paralelní durová stupnice leží o tři půltóny výš.') ] },
    { nazev: 'Pedál', pedal: true, karty: [
      K('Pravý pedál nechá tóny znít dál, i když prsty klávesy pustí.', 'pedal', 'Pedál se vymění těsně po stisku nového akordu, aby se harmonie neslily. Patou se stojí na zemi.'),
      K('Zahrát C, E a G s pedálem a poslechnout, jak se tóny spojí.', 'pedal', '', { tony: ['C4', 'E4', 'G4'] }) ] },
    { nazev: 'Zelené rukávy', typ: 'pisen', pisen: 'rukavy', uprava: 'obe' },
    { nazev: 'Noty bez nápovědy', typ: 'noty', tony: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'], karty: [ K('Noty na linkách jsou E, G, H, D, F. V mezerách F, A, C, E.', 'osnova:E4 G4 B4 D5 F5') ] },
    { nazev: 'Korobuška', typ: 'pisen', pisen: 'korobuska' },
    { nazev: 'Úžasná milost oběma rukama', typ: 'pisen', pisen: 'milost', uprava: 'obe' },
    { nazev: 'Koncert: Pro Elišku', typ: 'pisen', pisen: 'elise', koncert: true } ] },
];

for (const ks of [uke, kytara, klavir]) for (const k of ks) k.lekce.forEach((l, i) => { l.id = `${k.id}-${i + 1}`; l.typ ||= 'karty'; l.kapitola = k.id; });
/** Co má hráč doma, nastavuje stav.js. Bez pedálu se lekce o pedálu v osnově neukáže, čísla ostatních lekcí zůstávají. */
export const vybava = { pedal: () => true };
for (const k of klavir) { const vse = k.lekce; if (vse.some(l => l.pedal)) Object.defineProperty(k, 'lekce', { enumerable: true, get: () => vybava.pedal() ? vse : vse.filter(l => !l.pedal) }); }
export const OSNOVA = { uke, kytara, klavir };
export const VSECHNY_LEKCE = {};
for (const [n, ks] of Object.entries(OSNOVA)) for (const k of ks) for (const l of k.lekce) VSECHNY_LEKCE[l.id] = { ...l, nastroj: n };

/** Krátké pokyny k činnostem, také namluvené. */
/** Kterou radou se ozve struna, která mlčí: co = nezni nebo prazdna, s = pořadí struny. */
export const radaStruna = (n, co, s) => POKYNY[co + (n === 'uke' ? s : ['kE', 3, 'kD', 0, 'kH', 'ktenka'][s])];
/** Přesnější znění pokynů pro strunné nástroje. Dokud nemají vlastní nahrávku, zazní obecný pokyn stejného jména. */
export const POKYNY_UKE = {
  ozvena: 'Nejdřív poslouchat, potom zahrát stejné tóny, vždy jen jednu strunu.', rytmus: 'Nejdřív poslouchat, potom brnkat palcem přes všechny struny najednou.',
  rytmusAkord: 'Držet akord a brnkat ve stejném rytmu přes všechny struny najednou.', akord: 'Položit prsty podle obrázku a brnknout přes všechny struny najednou.',
};
export const POKYNY = {
  ozvena: 'Nejdřív poslouchat, potom zopakovat.', najdi: 'Najít co nejvíc tónů, než dohoří svíčka.', rytmus: 'Nejdřív poslouchat, potom zahrát stejný rytmus.',
  akord: 'Položit prsty podle obrázku a zahrát všechny tóny najednou.', vymeny: 'Střídat akordy podle obrázku, než dohoří svíčka.', noty: 'Zahrát notu, která je na osnově.',
  vyska: 'Který tón byl vyšší?', durmoll: 'Zní to vesele, nebo smutně?', akordSluch: 'Který akord zazněl?', ton: 'Který tón zazněl po C?',
  ladeni: 'Brnknout na strunu a otáčet kolíkem, dokud není ručička uprostřed.', prsty: 'Klepnout na prst s číslem, které se ukáže.', cerneDva: 'Najít dvojici černých kláves.', cerneTri: 'Najít trojici černých kláves.',
  potichu: 'Teď zahrát potichu.', nahlas: 'Teď zahrát hlasitě.', legato: 'Zahrát C, D, E vázaně, bez mezer.', staccato: 'Zahrát C, D, E krátce a odskočit.',
  znovu: 'Jde to zkusit znovu a pomaleji.', pisen: 'Hra čeká na každý tón. Není kam spěchat.', tempo: 'Teď v tempu. Kapela odpočítá čtyři doby.',
  smer: 'Jde melodie nahoru, nebo dolů?', stejne: 'Jsou oba tóny stejné, nebo jiné?', pocet: 'Kolik tónů zaznělo?', notyRadek: 'Zahrát noty jednu po druhé zleva doprava.',
  brnkani: 'Držet akord a brnkat struny jednu po druhé.', brnkaniPrazdne: 'Brnkat struny palcem jednu po druhé.', rozklad: 'Zahrát tóny akordu jeden po druhém.', rytmusAkord: 'Držet akord a zopakovat jeho rytmus.',
  legato2: 'Zahrát vyznačené tóny vázaně, bez mezer.', staccato2: 'Zahrát vyznačené tóny krátce a odskočit.',
  // Rada k akordu na ukulele: struna 0–3, prst na pražci (nezni) nebo prázdná struna (prazdna)
  nezni0: 'Struna G nezní. Prst patří těsně k pražci a musí přitlačit.', nezni1: 'Struna C nezní. Prst patří těsně k pražci a musí přitlačit.', nezni2: 'Struna E nezní. Prst patří těsně k pražci a musí přitlačit.', nezni3: 'Struna A nezní. Prst patří těsně k pražci a musí přitlačit.',
  prazdna0: 'Struna G má znít prázdná. Nejspíš se jí dotýká vedlejší prst.', prazdna1: 'Struna C má znít prázdná. Nejspíš se jí dotýká vedlejší prst.', prazdna2: 'Struna E má znít prázdná. Nejspíš se jí dotýká vedlejší prst.', prazdna3: 'Struna A má znít prázdná. Nejspíš se jí dotýká vedlejší prst.',
  neznikD: 'Struna D nezní. Prst patří těsně k pražci a musí přitlačit.', neznikH: 'Struna H nezní. Prst patří těsně k pražci a musí přitlačit.', neznikE: 'Tlustá struna E nezní. Prst patří těsně k pražci a musí přitlačit.', nezniktenka: 'Tenká struna E nezní. Prst patří těsně k pražci a musí přitlačit.',
  prazdnakD: 'Struna D má znít prázdná. Nejspíš se jí dotýká vedlejší prst.', prazdnakH: 'Struna H má znít prázdná. Nejspíš se jí dotýká vedlejší prst.', prazdnakE: 'Tlustá struna E má znít prázdná. Nejspíš se jí dotýká vedlejší prst.', prazdnaktenka: 'Tenká struna E má znít prázdná. Nejspíš se jí dotýká vedlejší prst.',
  jinyAkord: 'Zní jiný akord. Prsty zkontrolovat podle obrázku.',
  vitej: 'Hledám hudebníky do papírové kapely. Svět nám zešedl a barvy se vracejí, když někdo hraje.',
};
