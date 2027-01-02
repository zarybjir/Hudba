# Příkazy
- Hra v prohlížeči: `python3 -m http.server -d app/src/main/assets/web 8000` (mikrofon funguje na localhost)
- Rychlé testy: `node --test test/obsah.test.mjs test/navrh.test.mjs test/trenink.test.mjs test/poslech.test.mjs test/rozbor.test.mjs test/prstoklad.test.mjs test/minihry.test.mjs test/divadlo.test.mjs test/odezva.test.mjs`
- Mikrofon: `node test/mikrofon.mjs` (běží v reálném čase, na vytíženém stroji hlásí falešné omyly)
- Vlastní písničky: `node test/editor.mjs` (snímky do složky v `SNIMKY`)
- Průvodkyně straka: `node test/pruvodce.mjs [šířkaxvýška]`
- Ovládání a displeje: `node test/ovladani.mjs`
- Rozbor, procvičení úseku, volby na startu, zpěvník a Pokrok: `node test/usek.mjs`
- Volné hraní: `node test/volne.mjs [složka pro snímky]`, zvuk z reproduktoru zpátky v mikrofonu: `node test/ozvena.mjs`
- Tlačítko Zpět na každé obrazovce: `node test/zpet.mjs [složka pro snímky]`. Nová obrazovka bez záhlaví dostane `ZPET` z `obrazovky.js`.
- Trénink: `node test/trenink.mjs` (dva tréninky a otevření další větve, asi 2 minuty), `node test/trenink.mjs cviceni u3 k5-rozklady` odehraje všechny druhy cvičení daných větví nebo technik
- Minihry: `node test/minihry.mjs [zajic,vez] [složka pro snímky] [šířkaxvýška]` (robot, všechny asi 4 minuty, `MINE=0.5` hraje schválně špatně), skutečným zvukem `node test/mikrofon.mjs minihra`
- Vystřihovánky (stránky A4, PDF, odemykání): `node test/vystrihovanky.mjs [složka pro snímky]`
- Dotyky během pokynu a ukázky, uspaný zvuk: `node test/dotyk.mjs`
- Lekce dotykem: `node test/lekce.mjs u1 k3-7` (robot klepe na to, co je na místě opravdu nahoře, zakrytý prvek ohlásí; `VELIKOST=640x360` je nejmenší displej, `g2` je kytara, bez parametrů všech 126, asi 8 minut)
- Namluvení nových vět: `python3 tools/namluv.py` (Gemini TTS, bezplatná vrstva má 10 žádostí denně na model; `--plan` vypíše dávky, zbytek je v hlavičce skriptu)
- Grafika (Blender z PyPI: `pip install bpy scipy`, Python 3.13, výstupy mimo repozitář):
  `krajiny.py vse K`, `obrysy.mjs o.json` + `loutky.py o.json L`, `predmety.py V pismo.ttf`, `vyvoz.py K L V`. Obrázky k výkladu: `node zadani.mjs > zadani.json`, `vyklad.py O 0/1` nebo `vyklad.py O drzeni,akordObr:C`, náhled přidá třetí parametr, potom `vyvoz-vyklad.py O` (vše v `tools/grafika/`). Pódium, opona a stupínek: `podium.py P`, archy tlačítek a papírové ikony: `ui.py U`, obojí do aplikace `vyvoz-ui.py U P`. Ikona: `node tools/ikona.mjs`.
- APK, emulátor a vydání běží v GitHub Actions po pushi do `main`.

# Pravidla
- Zadání je v SPEC.md, při změně rozhodnutí ho uprav.
- Texty v aplikaci česky, neutrální tón: bez tykání a vykání, pokyny infinitivem.
- Commit a push jen na pokyn. Push do `main` rovnou vydá verzi všem.
- První řádek zprávy commitu se zobrazí jako popis vydání.
- Nové písně jen volné nebo vlastní, původ patří do pole `puvod`.

# Na co pozor
- Průvodkyně straka: věty v `js/reci.js` (první osoba, k hráči neutrálně), chování v `js/pruvodce.js`. Všechny věty musí namluvit stejný model, jiný model má při stejném jménu jiný hlas.
- Trénink: co se trénuje určuje `js/trenink.js` (bez obrazovky, jde zkoušet v Node), otázky jsou v `js/teorie.js`, obrazovky v `js/rutina.js`. Místa listů na větvi (`MISTA`) vypisuje `predmety.py`. Nový druh cvičení musí projít testem pro všechny úrovně.
- Minihry: pravidla a místo v plánu (`PLAN`) drží `js/minihry.js` bez obrazovky, jeviště, poslech a karty `js/arena.js`, samotných deset her `js/hry.js`, výběr `js/herna.js`. Výška jeviště je vždy 100, `Vec` má ve `m` výšku celé předlohy (240 dílků). Čas je `A.t`, kdy tón opravdu zazněl vrací `A.kdy(e)`. Reakce v `hry.css` hýbou jen vnitřkem věci, polohu drží skript.
- Vzhled: všechno na scéně je vystřižený papír z Blenderu (`loutky-zdroj.js`, `pasy.py`, `predmety.py`). Ploché kresby v SVG, vzory z CSS přechodů a znaky písma (♥, ✿, emoji) do scén nepatří, vedle papíru vypadají cize. Výprava úvodní obrazovky a pódia je v `js/divadlo.js` a `divadlo.css`, volby odezvy při hraní v `js/odezva.js` (nejvýš čtyři).
- Ovládání je taky vystřižený papír: `vystrihane.css` (načítá se poslední) dává tlačítkům a kartám archy jako `border-image`, nadpisu stuhu a kulatým tlačítkům rozetu. Velká tlačítka mají papírové ikony `pik()`, drobné značky čárové `ikona()`. Pódium má vypadat vystřihovaně: žádné řasené látky ani skutečné dřevo.
- Vystřihovánky: `js/vystrihovanky.js` skládá stránku a PDF, díly jsou v `js/vystrihovanky-data.js` z `node tools/grafika/vystrihovanky.mjs`. Po změně předlohy loutky je potřeba ho spustit znovu. Uložení jde v Androidu přes `Android.pdf`, tisk aplikace nemá.
- Tempo: `bpm` v `pisne.js` je běžné tempo ve čtvrťových dobách, i u 6/8. Zpěvník hraje na 100 % (`naplno`), lekce na 70 a 80 %. Vlastní písnička má do potvrzení `koncept: true` a do `PISNE` nepatří.
- Herci a rekvizity jsou `HRY` v `tools/grafika/loutky-zdroj.js` (stejný postup jako loutky, ve výběru hráče se nenabízejí), běžící popředí kreslí `pasy.py`.
- Jen jedna loutka přerenderovaná: `loutky.py o.json L straka`, potom `vyvoz.py --loutky L`.
- Po změně textu karty, pokynu nebo věty straky se musí znovu namluvit, jinak selže test. Soubor hlasu se jmenuje podle otisku textu (`hlas.js: otisk`).
- V datech jsou názvy tónů mezinárodní (B, Bb), na obrazovce české (H, B). Převod dělá jen `nauka.js: nazev`.
- Mikrofon posílá `ton` a `akord` jen pro nově zahraný zvuk (`posud` v `mikrofon.js`, `novyTon` v `dsp.js`). Na `currentTime` se tam nedá spolehnout, posun mezi snímky se hledá shodou vzorků. `snimek` po záseku dožene zmeškaný zvuk po krátkých krocích, bez toho hra na pomalém telefonu přeslechne až polovinu tónů.
- Řeč od nástroje odliší stálá výška (`nastroj` v `mikrofon.js`, `drziVysku` a `ustalenost` v `dsp.js`), držený tón to, že po cizím úderu nezesílí (`rust`). Neověřený tón počká v `odlozene`. Stáří úderu se počítá ze vzorků (`stari`), ne z hodin. Prohlížeč v testech běží na 44,1 kHz, občasnou ztrátu tónu odhalí až desítky opakování `test/mikrofon.mjs`. Událost `uder` řeč neodliší, `brnk` ano, ale přijde o 165 ms později.
- Věta, na kterou cvičení čeká, jde přes `r.uvod`, dotyk ji ukončí. Žádné cvičení nesmí čekat jen na konec zvuku.
- Dotykový nástroj i mikrofon vysílají stejné události (`ton`, `uder`, `akord`), liší se polem `zdroj`.
- Obrázky k výkladu jsou 3D scény ve `vyklad.py`. Prsty na struny a klávesy umisťuje výpočet v `ruka.py`. Popisky kreslí `js/kresby.js` na místa z `js/kresby-data.js`, která vypočítala scéna, proto se obrázek a data exportují vždy společně.
- Levá ruka drží ukulele zezadu: dlaň a předloktí za krkem, palec vzadu, zepředu jen konce prstů. Předloktí musí navazovat na dlaň: `vyklad.py` vypisuje `OHYB zápěstí`, nad 50° už vypadá zlomeně.
- Ukulele a kytara sdílejí kód. Vše, čím se liší (struny, jména, hmaty, prsty, rozsah poslechu), je v `nauka.js: STRUNNE`, podmínka je `jeStrunny(n)`, ne `n === 'uke'`. V hmatu kytary znamená -1 strunu, která se nehraje. Vzorek brnkání u kytary má 0 = basová struna akordu, 1 až 3 = G, H, e (`strunyVzoru`).
- V `modely.py` drží míry nástroje `NAS`, kytarové scény ve `vyklad.py` obaluje `ky(...)`. Struna 0 je vždy ta nejblíž k očím.
- Založení i úprava hráče je jeden formulář (`formularHrace` v `obrazovky.js`).
- Prsty na piano počítá `js/prstoklad.js` (bez obrazovky) pro celou písničku, `n.prst` v datech má přednost. V `Hrani` jsou ve skupině pole `prsty` a `ruce`, volba hráče je `vyber.prsty`.
- Zpět při hraní vede o krok (`Hrani.krokZpet`): hraní, výsledek i úsek do nabídky, z nabídky pryč. Nové okno ve `Hrani` musí nastavit `this.nabidka = false`.
- Rozbor, úseky a rytmy počítá `js/rozbor.js` (bez obrazovky). Při procvičování jsou v `Hrani` `p` a `g` jen výřez, celou písničku vrátí `priprav()`. Druhá sloka je pole `sloka2` v `pisne.js`, slabik musí být stejně jako tónů.
- Slabá místa (`p.slabiny`) zapisuje `zapisSlabiny`, čte je `trenink.js`. Rada k hmatu je událost `hmat` z mikrofonu.
- Po dotyku se volá `poDotyku()`, doznívající vlastní tóny jsou v `zvuk.vlastni`.
- Každý zvuk aplikace musí posunout `zvuk.hrajeDo`, jinak ho mikrofon vyhodnotí jako hru.
- Vlastní písničky: `navrh.js` drží návrh v dobách `{m, t, d, s}`, `naPisen` z něj dělá stejný tvar jako `pisne.js`. Texty z cizích souborů ošetřuje právě `naPisen`, jinde ve hře se vkládají rovnou do HTML.
- Noty z PDF: `pdf.js` vykreslí stránku a vytáhne písmena, `notac.js` čte noty z obrazu (bez DOM, jde pustit v Node), `pismo-prace.js` čte písmo z obrázků (Tesseract, jen když u not není text), `zNotace` v `import.js` skládá takty, slova a akordy. Předlohy značek `notac-predlohy.js` vyrábí `tools/notace/predlohy.py`. Vlastní vzorky jsou v `test/vzorky` (`.ly` je zdroj pro LilyPond). Knihovna v `js/cizi` má příponu `.js`, protože `.mjs` most v Kotlinu nezná.
- Nahrávka a vybraný soubor jdou z Kotlinu do hry přes adresy `/most/nahravka` a `/most/soubor`.
- Písmo `bagel-cz.woff2` má háčky doplněné skriptem `tools/pismo.py`, originál je nemá.
- Klíč ani heslo nepatří do repozitáře. Při ztrátě klíče už telefony novou verzi nepřijmou.
