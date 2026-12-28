# Papírová kapela

## Účel
Aplikace učí hrát na ukulele a na klavír formou hry. Je pro děti od 6 let i pro dospělé začátečníky, kteří mají skutečný nástroj. Učí držení nástroje, techniku, rytmus, noty, akordy, sluch a písničky.

Příběh: svět papírového divadla zešedl. Každá dokončená lekce vrátí kousek krajiny do barev a koncert na konci kapitoly přivede do kapely dalšího hudebníka.

## Prostředí
- Android 8.0 a novější, telefon i tablet, jen na šířku. Instaluje se jako APK.
- Tenká obálka v Kotlinu s WebView a hra v čistém JavaScriptu bez sestavovacího kroku. Důvod: jedna podoba na všech displejích, obrázky WebP a Web Audio stačí, hru lze zkoušet v běžném prohlížeči.
- Učení funguje bez internetu. Internet slouží jen ke stažení nové verze.

## Data
- Hráči, hvězdy, rekordy a nastavení jsou jen v zařízení (localStorage WebView), Android je zahrnuje do zálohy.
- Zvuk z mikrofonu se zpracuje v paměti, neukládá se a nikam neodchází.
- Žádné účty, reklamy ani měření.

## První verze
- Dva světy (ukulele, klavír), v každém 6 kapitol po 7 lekcích, celkem 84 lekcí. Každá kapitola končí koncertem.
- Druhy lekcí: názorné karty, ladění, ozvěna, rytmus, sluch, hledání tónů, čtení not, akordy a jejich výměny, dynamika, prstoklad, vázaná a krátká hra, písničky.
- 40 skladeb: lidové a volné písně a vlastní cvičení, podle nástroje melodie, akordy nebo obě ruce.
- Hra poslouchá skutečný nástroj mikrofonem. Bez mikrofonu se hraje na nástroj na obrazovce.
- Písnička běží pomalu (hra čeká na každý tón, nejvýš 2 hvězdy), v tempu (až 3 hvězdy), nebo jako ukázka.
- Režim Dítě (mluvené pokyny, kratší a pomalejší úkoly, postup po kapitolách) a Dospělý (podrobný výklad, noty, volný postup).
- Motivace: hvězdy, vybarvování krajiny, 12 hudebníků, lampiony týdne, odznaky, osobní rekordy, minuty hraní.
- Dílna: ladička ukulele, metronom, hmaty akordů, volné hraní. Zpěvník, Kapela s možností ztišit hudebníky, Pokrok, Nastavení.
- Víc hráčů na jednom zařízení.
- Automatické aktualizace z vydání na GitHubu.

## Mimo rozsah
- iPhone, vlastní server, účty, sdílení výsledků.
- Import vlastních skladeb, připojení přes MIDI, režim pro leváky.
- Ukulele s jiným laděním než G C E A.

## Hotovo znamená
- [x] Všech 84 lekcí jde dohrát dotykem a skončí hvězdami (`node test/lekce.mjs`).
- [x] Hra pozná melodii, akordy i obě ruce z nahrávky v mikrofonu a v tichu nic nehlásí (`node test/mikrofon.mjs`).
- [x] Ladička rozliší nízko, správně a vysoko, tóny aplikace ladí na 3 centy (`test/mikrofon.mjs`, `test/obsah.test.mjs`).
- [x] Písně sedí do taktů, jdou zahrát na daný nástroj a všechny pokyny jsou namluvené (`test/obsah.test.mjs`).
- [x] Aplikace na Androidu naběhne, hraje zvuk a slyší mikrofon (`test/emulator.sh`).
- [x] Starší verze se sama aktualizuje na novější a postup hráče zůstane (`test/emulator.sh`).

## Okrajové případy
- Mikrofon odmítnutý nebo chybí: hraje se dotykem, nastavení ukáže důvod.
- Odchod z aplikace: mikrofon i zvuk se zastaví, po návratu se obnoví.
- Znějící struny a dozvuk: nový tón se pozná podle zesílení jeho složek, dvakrát stejný tón potřebuje nový úder.
- Vlastní zvuk aplikace mikrofon nehodnotí. Bez sluchátek hraje při poslechu jen metronom, kapela se přidá se zapnutou volbou Sluchátka.
- Výpadek sítě nebo poškozené stažení: aktualizace se zahodí a zkusí později.
- Věta bez nahrávky: přečte ji hlas systému, text je vždy i na obrazovce.

## Rozhodnutí
- 27. 12. 2026: Papírové divadlo jako jednotící motiv. Malé dítě vidí smysl postupu bez čtení, dospělý ho nevnímá jako dětinský.
- 27. 12. 2026: Hodnotí se skutečný nástroj přes mikrofon, protože cílem je naučit se hrát, ne mačkat displej.
- 27. 12. 2026: Ukulele má ladění G C E A s vysokým G. Tóny se jmenují česky (H, B), mezinárodní názvy jsou v nastavení.
- 27. 12. 2026: Písně jen volné (lidové, autor zemřel před více než 70 lety) nebo vlastní cvičení. Texty s nejasným původem nahradil vlastní text.
- 27. 12. 2026: Krajiny, loutky, předměty a kresby k výkladu jsou papírové 3D scény vyrenderované v Blenderu (skripty v `tools/grafika`), protože ploché kresby kódem nevypadaly dost dobře. Hlas je Piper „jirka“ (CC0), klavír Salamander Grand Piano (CC BY 3.0).
- 27. 12. 2026: Verzi určuje pořadové číslo sestavení, takže se nemusí zvyšovat ručně. APK je podepsané stejným klíčem jako Poslech.
- 27. 12. 2026: Tichá instalace proběhne až po odchodu z aplikace, aby nepřerušila hraní.
- 2026-12-27: vydané APK se nezmenšuje, aby mělo stejný kód jako verze zkoušená na emulátoru.
- 2026-12-27: tichá instalace se zkouší 4 s po odchodu ze hry. Když ji systém odmítne, zůstane tlačítko ve hře.
- 28. 12. 2026: Obrázky k výkladu jsou skutečné 3D modely (ukulele, klaviatura, ruka s klouby, hráč) s ostrými popisky, protože ploché tvary nenaučily správné držení. Levá ruka je vždy za krkem.

## Později
- Import vlastních skladeb, MIDI, režim pro leváky, ladění s nízkým G.
