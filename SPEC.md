# Papírová kapela

## Účel
Aplikace učí hrát na ukulele, na kytaru a na piano formou hry. Je pro děti od 6 let i pro dospělé začátečníky, kteří mají skutečný nástroj. Učí držení nástroje, techniku, rytmus, noty, akordy, sluch a písničky.

Příběh: svět papírového divadla zešedl. Každá dokončená lekce vrátí kousek krajiny do barev a koncert na konci kapitoly přivede do kapely dalšího hudebníka.

## Prostředí
- Android 8.0 a novější, telefon i tablet, jen na šířku. Instaluje se jako APK.
- Tenká obálka v Kotlinu s WebView a hra v čistém JavaScriptu bez sestavovacího kroku. Důvod: jedna podoba na všech displejích, obrázky WebP a Web Audio stačí, hru lze zkoušet v běžném prohlížeči.
- Učení i vlastní písničky fungují bez internetu. Aplikace sama se připojuje jen kvůli nové verzi.

## Data
- Hráči, hvězdy, rekordy a nastavení jsou jen v zařízení (localStorage WebView), Android je zahrnuje do zálohy.
- Zvuk z mikrofonu se při hraní zpracuje v paměti a neukládá se. Nahrávka písničky je dočasný soubor v zařízení a po rozpoznání se smaže. Zvuk nikam neodchází.
- Vlastní písničky jsou jen v zařízení, společné všem hráčům. Přenést je jde souborem `.pisnicka.json`.
- Žádné účty, reklamy ani měření.

## První verze
- Tři světy (ukulele, kytara, piano), v každém 6 kapitol po 7 lekcích, celkem 126 lekcí. Každá kapitola končí koncertem.
- Druhy lekcí: názorné karty, ladění, ozvěna, rytmus, sluch, hledání tónů, čtení not, akordy a jejich výměny, dynamika, prstoklad, vázaná a krátká hra, písničky.
- 40 skladeb: lidové a volné písně a vlastní cvičení, podle nástroje melodie, akordy nebo obě ruce.
- Hra poslouchá skutečný nástroj mikrofonem. Bez mikrofonu se hraje na nástroj na obrazovce.
- Písnička běží pomalu (hra čeká na každý tón, nejvýš 2 hvězdy), v tempu (až 3 hvězdy), nebo jako ukázka. V režimu Hrát spolu zní po odpočtu nahlas ve zvoleném tempu a hráč hraje s ní, bez hvězd (mikrofon by slyšel i hru).
- Po písničce rozbor: pruh taktů ukáže, co drhlo, a hra řekne, zda tóny chodí dřív nebo později než tikání. Těžké místo jde opakovat samostatně, nejdřív pomalu a po čistém zahrání rychleji.
- Doprovod na ukulele a kytaře ve třech rytmech, delší podoba písničky (předehra, dvě sloky, závěr) a nápověda, která s hvězdami ubývá.
- U akordů na ukulele a kytaře hra řekne, která struna mlčí. Tóny a výměny, které opakovaně drhnou, se objeví v tréninku a na obrazovce Pokrok.
- Zpěvník značí, na co už stačí naučené tóny a akordy.
- Režim Dítě (mluvené pokyny, kratší a pomalejší úkoly) a Dospělý (podrobný výklad, noty, lekce uvnitř kapitoly v libovolném pořadí).
- Trénink: denní rutina podle toho, kdy vybraný hráč naposledy hrál. Základy z dřívějších větví, techniky nejnovější větve, teorie, nová lekce a písnička ze známých tónů a akordů. Každá větev (kapitola) má 5 až 6 technik, každá technika 4 až 5 druhů cvičení s obměnou.
- Další kapitola se otevře až po zvládnutí celé větve: všech 7 lekcí a každá technika třikrát v různých cvičeních aspoň na dvě hvězdy.
- Za první celý trénink dne je odměna: dětem bonbon, v dospělém režimu pivo.
- Motivace: hvězdy, rozkvétající větve, odměny za trénink, vybarvování krajiny, 18 hudebníků, lampiony týdne, odznaky, osobní rekordy, minuty hraní.
- Minihry: deset her ovládaných nástrojem (rytmus, hledání tónů, výška, akordy, paměť, plynulost), každá se třemi obtížnostmi. Na mapě dvě v každé kapitole, jedna na konci tréninku a všechny kdykoli z úvodní obrazovky.
- Dílna: ladička ukulele a kytary, metronom, hmaty akordů, volné hraní. Zpěvník, Kapela s možností ztišit hudebníky, Pokrok, Nastavení.
- Víc hráčů na jednom zařízení. Jméno, postavička, režim i nástroj jdou kdykoli změnit, postup zůstane.
- Vlastní písničky: ruční zápis tónů, akordů a slov, návrh not z hrajícího videa nebo zpěvu přes mikrofon, z nahrávky nebo videa v zařízení, import PDF s tištěnými notami, MusicXML, MXL, MIDI, ABC a MuseScore. Ve zpěvníku se hrají jako ostatní.
- Automatické aktualizace z vydání na GitHubu.

## Mimo rozsah
- iPhone, vlastní server, účty, sdílení výsledků.
- Stahování videí nebo zvuku z YouTube a jiných služeb, čtení not z fotografií, rukopisu a tabulatury.
- Připojení nástroje přes MIDI, režim pro leváky.
- Ukulele s jiným laděním než G C E A a kytara s jiným laděním než E A D G H E.

## Hotovo znamená
- [x] Všech 126 lekcí jde dohrát dotykem a skončí hvězdami (`node test/lekce.mjs`).
- [x] Hra pozná melodii, akordy i obě ruce z nahrávky v mikrofonu a v tichu nic nehlásí (`node test/mikrofon.mjs`).
- [x] Ladička rozliší nízko, správně a vysoko, tóny aplikace ladí na 3 centy (`test/mikrofon.mjs`, `test/obsah.test.mjs`).
- [x] Písně sedí do taktů, jdou zahrát na daný nástroj a všechny pokyny jsou namluvené (`test/obsah.test.mjs`).
- [x] Písničku jde zapsat, opravit, otextovat, doplnit akordy, importovat, rozpoznat ze zvuku, zahrát a smazat (`node test/editor.mjs`, `test/navrh.test.mjs`).
- [x] Trénink sestaví plán podle délky pauzy, neopustí nezvládnutou větev, jde přerušit a dohrát a skončí odměnou (`test/trenink.test.mjs`, `node test/trenink.mjs`).
- [x] Každý druh cvičení i každá otázka z teorie jde dohrát (`node test/trenink.mjs cviceni`).
- [x] Průvodkyně straka vítá, radí a komentuje hraní, každá její věta má nahrávku a jde vypnout (`node test/pruvodce.mjs`, `test/obsah.test.mjs`).
- [x] Nahrávání v telefonu pokračuje po přepnutí do jiné aplikace a zvuk videa jde rozpoznat (`test/emulator.sh`).
- [x] Rozbor najde takt, který drhl, úsek projde od pomalého hraní k plnému tempu, start písničky se vejde na malý displej (`test/rozbor.test.mjs`, `node test/usek.mjs`).
- [x] Aplikace na Androidu naběhne, hraje zvuk a slyší mikrofon (`test/emulator.sh`).
- [x] Starší verze se sama aktualizuje na novější a postup hráče zůstane (`test/emulator.sh`).

## Okrajové případy
- Mikrofon odmítnutý nebo chybí: hraje se dotykem, nastavení ukáže důvod.
- Odchod z aplikace: mikrofon i zvuk se zastaví, po návratu se obnoví.
- Znějící struny a dozvuk: nový tón se pozná podle zesílení jeho složek, dvakrát stejný tón potřebuje nový úder.
- Vlastní zvuk aplikace mikrofon nehodnotí. Bez sluchátek hraje při poslechu jen metronom, kapela se přidá se zapnutou volbou Sluchátka.
- Cizí, poškozený nebo příliš velký soubor: hra řekne důvod a nic nezmění. Názvy a slova z cizích souborů se vkládají jako text, nikdy jako HTML.
- Nahrávka bez melodie: hra navrhne jiný úsek. Rozpoznání jde zrušit.
- Aplikace ukončená během nahrávání: hotová nahrávka počká na obrazovce Poslechnout. Tichá aktualizace při nahrávání a výběru souboru počká.
- Výpadek sítě nebo poškozené stažení: aktualizace se zahodí a zkusí později.
- Věta bez nahrávky: přečte ji hlas systému, text je vždy i na obrazovce.

## Rozhodnutí
- 2. 1. 2027: Hra neslibuje pokračování, které nepřijde. Po lekci s méně než třemi hvězdami nabídne Znovu.
- 2. 1. 2027: Kalibrace na konkrétní nástroj není. Zapamatovala by si hlasitost, místnost a vzdálenost telefonu a po jejich změně by škodila. Řeč se pozná podle klouzavé výšky.
- 2. 1. 2027: Rytmus začíná jednou prázdnou dobou na přípravu, samostatné odpočítávací kolo není.
- 2. 1. 2027: Nástroj se v textech jmenuje piano, ne klavír. V kódu zůstává `klavir`.
- 31. 12. 2026: Pódium, opona i ovládání jsou vrstvené vystřihované archy s bílým střihem, papírovou krajkou a ikonami z papíru. Řasená látka a skutečné dřevo k vystřihovánkám neseděly.
- 31. 12. 2026: Zpěvník hraje v běžném tempu písničky, volba tempa se pamatuje. Lekce zůstávají pomalejší. Lidové písně nemají předepsané tempo, hodnoty vycházejí z obvyklého zpěvu a počtu slabik za sekundu.
- 31. 12. 2026: Nová vlastní písnička se do zpěvníku přidává potvrzením, ve kterém se nastaví název a tempo. Tempo se bere z not nebo nahrávky, jinak se odhadne podle délek tónů. Nepotvrzená zůstane jako rozepsaná.
- 31. 12. 2026: Vystřihovánky zvířátek se odemykají s hudebníky kapely, straka a vlastní postavička jsou hned. Stránka je A4 v barvě nebo k vybarvení, díly spojují papírové nýtky, PDF vzniká přímo v zařízení. Aplikace ho jen uloží, tiskne se jinde.
- 30. 12. 2026: Úvodní obrazovka, mapa a zpěvník se vrátily k plastickému papíru. Zůstalo hledání, obtížnost a oblíbené ve zpěvníku, potlesk a zvýraznění nástroje, pro který platí dnešní trénink. Nástroje na lístcích, publikum a vlaječky jsou nově vykreslené jako papír.
- 30. 12. 2026: Odezva při hraní má čtyři volby místo jedenácti. Rada, který tón se hledá, a dirigující straka platí vždy.
- 30. 12. 2026: Minihry na mapě jsou navíc a kapitolu neblokují, aby nikomu nezmizel dosavadní postup. V tréninku je hra poslední a jde přeskočit.
- 30. 12. 2026: Minihra vždy dojde do konce, chyba jen něco shodí nebo zdrží. Výjimkou jsou Noční hlídka a Dračí hrad, kde pět chyb hru ukončí dřív.
- 30. 12. 2026: Když hra slyší přes mikrofon a hráč nemá sluchátka, hudba na pozadí mlčí, protože by ji mikrofon považoval za hru.
- 30. 12. 2026: Snadná úroveň používá na ukulele a kytaře prázdné struny, dokud hráč nezná tóny na pražcích.
- 29. 12. 2026: Pedál u piana se nepředpokládá. Lekce a otázky o něm se ukážou až po zapnutí v nastavení hráče.
- 29. 12. 2026: Procvičovaný úsek má aspoň 8 dob, 6 tónů a 3 různé tóny (2 akordy). Opakuje se nejvýš šestkrát, tlačítko Dost ho ukončí hned.
- 29. 12. 2026: Prsty na piano jsou zapnuté, dokud je hráč nevypne, volba se pamatuje. Čísla dopočítá výpočet pro všechny písničky včetně vlastních. Ukulele prst levé ruky ukazuje na hmatníku vždy.
- 29. 12. 2026: Zpět při hraní vrací do nabídky písničky, teprve z ní do zpěvníku nebo na mapu.
- 29. 12. 2026: Kytara je třetí samostatný nástroj se šesti kapitolami. Melodie začínají na prázdných strunách v první poloze, první akordy jsou E moll a A moll, protože stačí dva a tři prsty bez barré. F je až v šesté kapitole ve zkrácené podobě na čtyřech strunách.
- 29. 12. 2026: Doprovod na kytaru se sám přeloží do tóniny s nejsnazšími hmaty. Noty jsou psané o oktávu výš, než kytara zní, jak je u kytary zvykem.
- 29. 12. 2026: Dráček, pejsek a kočička přešli z postaviček hráče do kapely ke kytarovým kapitolám, přibyli zajíc, myška a vlk. Kapela má 18 hudebníků, každý patří k jedné kapitole a všichni jdou zvolit i jako postavička hráče.
- 29. 12. 2026: Hluboké struny kytary mají v malém mikrofonu slabý základní tón. Poslech je proto pozná i podle vyšších složek a pracuje s delším úsekem zvuku.
- 27. 12. 2026: Papírové divadlo jako jednotící motiv. Malé dítě vidí smysl postupu bez čtení, dospělý ho nevnímá jako dětinský.
- 27. 12. 2026: Hodnotí se skutečný nástroj přes mikrofon, protože cílem je naučit se hrát, ne mačkat displej.
- 27. 12. 2026: Ukulele má ladění G C E A s vysokým G. Tóny se jmenují česky (H, B), mezinárodní názvy jsou v nastavení.
- 27. 12. 2026: Písně jen volné (lidové, autor zemřel před více než 70 lety) nebo vlastní cvičení. Texty s nejasným původem nahradil vlastní text.
- 27. 12. 2026: Krajiny, loutky, předměty a kresby k výkladu jsou papírové 3D scény vyrenderované v Blenderu (skripty v `tools/grafika`), protože ploché kresby kódem nevypadaly dost dobře. Hlas byl Piper „jirka“ (CC0), nahradila ho straka (viz níže), klavír Salamander Grand Piano (CC BY 3.0).
- 27. 12. 2026: Verzi určuje pořadové číslo sestavení, takže se nemusí zvyšovat ručně.
- 28. 12. 2026: APK má vlastní podpisový klíč, jiný než Poslech. Po prvním vydání se už nesmí změnit.
- 27. 12. 2026: Tichá instalace proběhne až po odchodu z aplikace, aby nepřerušila hraní.
- 2026-12-27: vydané APK se nezmenšuje, aby mělo stejný kód jako verze zkoušená na emulátoru.
- 2026-12-27: tichá instalace se zkouší 4 s po odchodu ze hry. Když ji systém odmítne, zůstane tlačítko ve hře.
- 28. 12. 2026: Obrázky k výkladu jsou skutečné 3D modely (ukulele, klaviatura, ruka s klouby, hráč) s ostrými popisky, protože ploché tvary nenaučily správné držení. Levá ruka je vždy za krkem.

- 28. 12. 2026: Písničky chráněné autorským právem do repozitáře nepatří. Místo nich má hra editor, ve kterém si uživatel písničku přidá sám ve svém zařízení.
- 28. 12. 2026: Zvuk videa hra jen poslouchá mikrofonem, z YouTube nic nestahuje, protože to jeho podmínky zakazují. Nahrávání je služba v popředí, aby video mohlo hrát na stejném telefonu.
- 28. 12. 2026: Rozpoznání melodie je vlastní výpočet v `prepis.js`. Zkoušený model Basic Pitch nebyl na zpěvu lepší. Výsledek je vždy návrh k opravě.
- 28. 12. 2026: Rozpoznané a importované písničky se samy posunou do polohy, kde má hra hmaty na oba nástroje.
- 28. 12. 2026: Zvládnutá větev je podmínkou i pro dospělé, protože o to uživatel požádal. Vypnout to jde volbou Volný postup. Kapitoly, které měl hráč otevřené před zavedením tréninku, zůstaly otevřené.
- 28. 12. 2026: Technika je zvládnutá po třech různých cvičeních aspoň na dvě hvězdy, aby nestačilo opakovat jedno. Opakování zvládnutého cvičení se nepočítá.
- 28. 12. 2026: Další cvičení v tréninku se po třech sekundách spustí samo, aby ruce zůstaly na nástroji. Tlačítko Počkat to zastaví.
- 28. 12. 2026: Odměna je nejvýš jedna denně a jen za plán dohraný až do konce. Druh určuje režim hráče.
- 28. 12. 2026: Ladička má vlastní citlivý poslech v pásmu strun a rozhoduje podle pravidelnosti kmitů, ne podle hlasitosti. Při hraní se práh přizpůsobí tichému mikrofonu po prvním jistém tónu. Ladička vždy ukazuje, zda poslouchá, a mikrofon jde zapnout přímo z ní.
- 28. 12. 2026: Struny se kreslí tak, jak je vidí hráč při držení: nahoře G, dole A (dřív jako v tištěné tabulatuře, A nahoře). Každé cvičení i písnička má v záhlaví štítek, zda se hraje jedna struna, nebo všechny, a u jednoho tónu se rozsvítí celá struna s popisem.
- 28. 12. 2026: Noty z PDF čte hra sama přímo v zařízení. Stránku vykreslí pdf.js, noty se rozpoznají z obrazu, název, akordy a slova se berou z textu souboru. Když jsou noty v PDF jen jako obrázek (sken, noty vložené do Wordu), přečte písmo Tesseract s češtinou, také přímo v zařízení. Aplikace je kvůli tomu asi o 4 MB větší. Takty s nesprávným počtem dob hra ohlásí.
- 29. 12. 2026: Rada, která struna mlčí, se dává jen tehdy, když ostatní tři struny zní zřetelně. Na nahrávkách skutečných strun pak vždy ukázala správnou strunu a u čistého akordu nic netvrdila. Nahlas zazní až napodruhé.
- 29. 12. 2026: Straka na výsledku sedí uvnitř karty a na ostatních obrazovkách v pásu pod obsahem, protože dřív zakrývala texty a tlačítka.
- 29. 12. 2026: Zpoždění mikrofonu se rychle měří jen při prvních písničkách, potom se mění pomalu. Jinak by zakrylo, že hráč spěchá.
- 29. 12. 2026: Druhé sloky jsou lidové nebo vlastní. Začátečník hraje jednu sloku, celá písnička je volba.

## Později
- Připojení přes MIDI, režim pro leváky, ladění s nízkým G.
- 28. 12. 2026: Hrou provází straka, protože malé dítě nečte. Mluví v první osobě, k hráči neutrálně. Mluví jen ve chvílích, kdy se nehraje, aby nerušila mikrofon; při hraní poradí jen po delším tichu a každou radu jednou. Dospělému nekomentuje průběh cvičení.
- 28. 12. 2026: Hlas straky je z Gemini TTS jako v pohádce Ztracené barvy (přání uživatele). Podmínky Gemini API zakazují použití v aplikacích pro děti do 18 let a neříkají, zda to platí i pro předem namluvené soubory. Hra službu za běhu nevolá. Hra je proto k soukromé instalaci, ne do obchodu. Náhradní cesta je Piper „jirka“ (commit 103eb87).
- 28. 12. 2026: Tón z mikrofonu platí, jen když po úderu opravdu nově zazněl. Zvuk před úderem a po něm se porovná včetně fáze, takže doznívající struna ani zavadění o jinou strunu se nepočítá. Mnohem slabší tón než obvykle se poprvé přejde, podruhé platí. Laděno na nahrávkách skutečného ukulele, v repozitáři je test se syntetickými strunami.
- 28. 12. 2026: Každá obrazovka i okno kromě úvodní má viditelné tlačítko Zpět. Hvězdy získané před odchodem se započítají.
- 28. 12. 2026: Volné hraní pozná i několik strun nebo kláves najednou. Tón, který po dotyku zahrál telefon, mikrofon podruhé nezapočítá. Motýl vylétá z klávesy nebo políčka, které zaznělo.
