// Co říká průvodkyně straka. Mluví v první osobě, k hráči neutrálně. Každá věta musí být namluvená (tools/namluv.py).
// Pole = obměny, střídají se bez opakování.
export const RECI = {
  // Vítání
  novy: 'Haló, haló! Tady straka. Kdo bude hrát? Stačí vybrat zvířátko a nástroj.',
  mikrofon: 'Umím poslouchat skutečný nástroj. Potřebuju k tomu jen mikrofon.',
  domov: ['Tady straka! Taktovka už čeká.', 'Kapela ladí, může se začít.', 'Našla jsem lesklou notu. Kam asi patří?', 'Dnes to na jevišti voní papírem a hudbou.', 'Křídla protřepaná, zobák naladěný. Jde se hrát.'],
  rano: 'Dobré ráno! Struny i klávesy už jsou vzhůru.', vecer: 'Večer se hraje potichu. I tak je to krása.',
  navrat: ['To je shledání! Kapela na další písničku čekala.', 'Papír trochu zaprášil. Hudba ho hned oživí.'],
  lampiony: 'Lampiony svítí jeden vedle druhého. Taková řada se mi líbí!', vseHotovo: 'Všechny lekce jsou hotové. Teď kapela hraje, co si kdo přeje.',
  hraci: 'Kdo dnes hraje?',
  // Rady po klepnutí
  rady: ['Pomalu je rychlejší cesta. Prsty si to lépe zapamatují.', 'Pět minut každý den pomůže víc než hodina jednou za týden.', 'Omyl není ostuda. Jen ukazuje, kde příště zpomalit.', 'Když něco nejde, pomůže hrát jen dva tóny pořád dokola.', 'Ticho mezi tóny je také hudba.', 'Zpívat se smí pořád. I falešně.', 'Ruce se před hraním vyplatí protřepat. Já to dělám s křídly.'],
  radyUke: ['Ukulele prý znamená havajsky skákající blecha. To podle prstů, které skáčou po strunách.', 'Nejhezčí zvuk mají struny tam, kde se krk potkává s tělem nástroje.', 'Nové struny se rozlaďují samy. Za pár dní si zvyknou.', 'Bříška prstů zpočátku trochu bolí. Krátká přestávka pomůže.'],
  radyKytara: ['Kytara má šest strun, o dvě víc než ukulele. Tóny jsou proto hlubší.', 'Konečky prstů si na struny zvyknou za pár týdnů. Kratší hraní častěji pomůže.', 'Kapodastr je svorka na krku. Celá písnička s ním zní výš a hmaty zůstanou stejné.', 'Nejhezčí zvuk má kytara kolem otvoru. Blíž ke kobylce zní ostřeji.'],
  radyKlavir: ['Piano má osmdesát osm kláves. Padesát dva bílých a třicet šest černých.', 'V pianu jsou schovaná kladívka. Klávesa jedním ťukne do strun.', 'S krátkými nehty prsty po klávesách neklapou.', 'Slovo piano znamená italsky potichu. Nástroj ale umí i pořádně zahřmít.'],
  // Kapitoly: kdo čeká a kdo se přidal
  kapitola: {
    u1: 'Na pláži zešedl krab. Chrastí, ale nikdo ho neslyší. Pár brnknutí ho probudí.', u2: 'Na molu sedí racek a hledá ztracené tóny. Schovaly se na strunách.', u3: 'U majáku čeká želva. Nikam nespěchá, a na první akordy je to přesně to pravé tempo.',
    u4: 'Chobotnice má osm chapadel. Nám na akordy stačí tři prsty.', u5: 'Ostrov se houpe a tuleň s ním. Dolů, nahoru a zase dolů.', u6: 'Na pláži hoří oheň. Plameňák by tančil, jen mu chybí hudba.',
    g1: 'Na statku štěká pejsek a nikdo mu nerozumí. Šest strun mu pomůže zpívat.', g2: 'U rybníka čeká kočička. Nohy namočit nechce, ale písničku by si dala.', g3: 'V zasněženém městečku skáče zajíc, aby se zahřál. Dva prsty a první akord ho zahřejí víc.',
    g4: 'Ve vesnici spí muzikanti. Myška už chodí od okna k oknu a budí je.', g5: 'Na hradě bydlí dráček. Místo ohně by raději chrlil tóny.', g6: 'U táboráku sedí vlk. Výt umí, jen mu k tomu chybí kytara.',
    k1: 'Na louce dupe ježek. Klávesy ho naučí dupat do rytmu.', k2: 'V háji stopuje liška pět tónů. Na každý prst vyjde jeden.', k3: 'Medvěd v houbách brumlá hluboko. Přesně tam hraje levá ruka.',
    k4: 'Listí padá po jednom i po třech najednou. Sova v něm slyší akordy.', k5: 'Do hor vedou schody z tónů. Veverka už je nahoře a vyhlíží.', k6: 'V nočním divadle je tma. Jelen čeká, až zazní první tón.',
  },
  prisel: {
    krab: 'Krab je náš! S rumba koulemi bude držet rytmus.', racek: 'Racek si bere flétnu. Teď se bude melodie vznášet.', zelva: 'Želva usedla k bubnu. Pomalu, ale přesně.', chobotnice: 'Chobotnice hraje na marimbu všemi chapadly najednou. To je výkon!',
    tulen: 'Tuleň fouká do tuby. Je slyšet až na pevninu!', plamenak: 'Plameňák objal kontrabas. Jsou skoro stejně vysocí.', jezek: 'Ježek dostal bubínek. Teď už dupe přesně.', liska: 'Liška vytáhla housle. Takový smyčec bych si hned odnesla do hnízda.',
    pes: 'Pejsek vzal do tlapek ukulele. Štěká přesně do rytmu.', kocka: 'Kočička běhá po klávesách. Tentokrát schválně.', zajic: 'Zajíc cinká na triangl. Uši mu při tom drží takt.', mys: 'Myška rozezněla tamburínu. Je menší než její nástroj, ale slyšet ji je pořádně.', drak: 'Dráček zadul do trubky. Žádný kouř, jen čistý tón!', vlk: 'Vlk si půjčil saxofon. Teď vyje tak krásně, že poslouchá i měsíc.',
    medved: 'Medvěd roztáhl harmoniku. Brumlá a hraje zároveň.', sova: 'Sova zkouší klarinet. Húkat uměla vždycky, teď i hraje.', veverka: 'Veverka cinká na zvonkohru. Oříšky nechala doma.', jelen: 'Jelen hraje na harfu. Paroží mu vůbec nepřekáží.',
  },
  zavreno: 'Tahle cesta se otevře, až na předchozí větvi vykvetou všechny listy.', kapitolaHotova: ['Celá kapitola má barvy! Tohle už není šedý papír.', 'Celá krajina svítí. Taktovka ukazuje dál.'],
  hotovo: ['Hotovo. Kousek světa získal barvu.', 'A barvy se vracejí! Od téhle chvíle to tu vypadá veseleji.', 'Zase o kousek barevnější svět.'],
  // Trénink
  trenink: {
    prvni: 'První trénink! Začneme úplně od začátku.', dnes: 'Dnes už se hrálo. Další kolo bude kratší.', vcera: ['Včera se hrálo, prsty si to ještě pamatují.', 'Druhý den za sebou! Stačí krátké rozehřátí.'], dny: 'Pár dní bylo ticho. Nejdřív se rozehřejeme na základech.',
    tyden: 'Víc než týden ticha! Dnes bude základů o něco víc.', dlouho: 'To byla dlouhá pauza. Půjdeme zlehka od základů, všechno se vrátí.', pokracovat: 'Trénink čeká přesně tam, kde skončil.',
    vetev: 'Každá technika má na větvi svůj list. Když se povede třikrát, rozkvete.',
  },
  cast: {
    zaklady: ['Nejdřív rozehřát prsty a uši.', 'Trocha základů, ať se ruce probudí.'], technika: ['Teď pilovat techniku. Pokaždé trochu jinak.', 'Tady se brousí technika. Pomalu a přesně.'], teorie: ['Chvilka pro hlavu. Co všechny ty značky znamenají?', 'Prsty si odpočinou a přemýšlet bude hlava.'],
    lekce: ['A teď něco nového!', 'Tohle tu ještě nebylo.'], slabina: ['Něco minule drhlo. Podíváme se tomu na zoubek.', 'Kousek, který minule zlobil. Dnes to bude lepší.'], pisen: ['A na závěr písnička, za odměnu.', 'Všechno dohromady zní nejlíp v písničce.'], hra: ['A nakonec hra. Tóny si v ní zaskotačí.', 'Teď si tóny hrají na honěnou.'],
  },
  // Minihry: po hře podle počtu hvězd a první návštěva herny
  minihra: [['Napoprvé to bývá divoké. Druhé kolo jde líp.', 'Papír to vydržel. Jde to zkusit znovu.'], ['To mělo spád! Ještě pár přesných tónů a je to celé.', 'Pěkně. Třetí hvězda už se třpytí.'], ['To byla paráda! Zatajila jsem dech.', 'Čistá práce. Těžší úroveň už se nemůže dočkat.']],
  herna: 'Tady se hraje jen tak pro radost. Nástroj je ovladač a tóny jsou tlačítka.',
  list: ['Na větvi povyrostl list!', 'List je o kousek zelenější.'], kvet: ['Rozkvetlo to! Tahle technika už sedí.', 'Další květ. Větev voní až sem.'], jeste: ['Tohle zatím ne. Příště to půjde jinou cestou.', 'Nevadí. List na větvi počká.'],
  vetevHotova: 'Celá větev kvete! Cesta do další kapitoly je volná.', treninkHotov: ['Trénink je hotový. Zítra bude zase jiný.', 'Hotovo pro dnešek! Lampion už svítí.'], odmena: { bonbon: ['Za poctivý trénink patří bonbon!', 'Sladká odměna za pilné prsty.'], pivo: ['Za poctivý trénink patří pivo!', 'Dobrá práce. Na zdraví!'] },
  listZamek: 'Tenhle list ještě spí. Probudí ho nová lekce.',
  // Po hraní, podle počtu hvězd
  hvezdy: [['Některé tóny ulétly. Pochytáme je pomaleji.', 'Skoro! V pomalejším tempu to půjde.'], ['Zahráno až do konce, a to se počítá.', 'Dobrý začátek. Teď to samé, jen o chlup pomaleji.', 'První hvězda je doma.'], ['Pěkné! Melodie drží pohromadě.', 'Dvě hvězdy svítí. Třetí už vykukuje.', 'Hezky to zní. Ještě kousek a bude to celé.'], ['Tři hvězdy! Ty se mi do hnízda ani nevejdou.', 'Každý tón dosedl na své místo.', 'Čisté jako sklo!', 'Přesně takovou kapelu jsem hledala.']],
  tempo: 'Teď stejnou písničku v tempu. Tam čeká třetí hvězda.', odznak: 'Nový odznak! Leskne se víc než lžička.', rekord: 'Nový rekord! To si zapíšu.',
  // Rozbor písničky a procvičení těžkého místa
  usek: ['Tohle místo zkusíme samo. Nejdřív pomalu.', 'Kousek písničky dokola, až ho prsty chytí.'], usekHotov: ['Těžké místo už drží!', 'Vida, a je z toho lehké místo.'],
  rozbor: { spech: 'Prsty trochu předbíhají. Pomůže poslouchat tikání.', zpozdeni: 'Tóny chodí o chvilku později. Pomůže chystat prst už předem.', misto: 'Jedno místo ještě drhne. Vyplatí se zahrát ho samostatně.' },
  rytmus: 'Písnička jde zahrát i v rytmu. Šipka nahoru znamená brnknout zpátky.', napoveda: 'Názvy tónů se schovaly. Prsty už cestu znají.',
  // Během činnosti
  pulka: ['Polovina je za námi.', 'Jde to jako po strunách.', 'Pěkně to souzní.'], klid: ['Nevadí. Pomalu a v klidu.', 'Tóny neutečou. Jde to i pomalu.'],
  neslysim: 'Nástroj není slyšet. Pomůže hrát blíž k mikrofonu.', kdeUke: 'Barevné kolečko na strunách ukazuje, kam položit prst.', kdeKlavir: 'Barevná klávesa ukazuje, který tón je na řadě.', kdeAkord: 'Hmat je nakreslený na kartičce vlevo.',
  // První návštěva obrazovek
  zpevnik: 'Zpěvník je plný písniček. A pod tlačítkem Přidat jde vyrobit vlastní.', kapela: 'Tady hrají všichni, které už jsme našli. Klepnutí hudebníka ztiší.', kapelaNikdo: 'Pódium je zatím prázdné. Prvního hudebníka přivede koncert na konci kapitoly.',
  dilna: 'V dílně je ladička, metronom a akordy. Všechno, co se před hraním hodí.', pokrok: 'Každá minuta hraní je tady vidět. A ty odznaky, ty se lesknou!',
  pridat: 'Stačí nahrávka, video nebo noty. Písničku z nich sepíšu sama.', editor: 'Noty jsou na papíře. Co nesedí, spraví klepnutí na notu a pak na správný tón.',
};
/** Všechny věty bez klíčů, pro namluvení a test. */
export const vsechnyReci = (x = RECI) => typeof x === 'string' ? [x] : Object.values(x).flatMap(vsechnyReci);
