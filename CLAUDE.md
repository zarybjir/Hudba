# Příkazy
- Hra v prohlížeči: `python3 -m http.server -d app/src/main/assets/web 8000` (mikrofon funguje na localhost)
- Rychlé testy: `node --test test/obsah.test.mjs`
- Mikrofon: `node test/mikrofon.mjs`
- Ovládání a displeje: `node test/ovladani.mjs`
- Lekce dotykem: `node test/lekce.mjs u1 k3-7` (bez parametrů všech 84, asi 5 minut)
- Namluvení nových vět: `python3 tools/namluv.py cesta/jirka.onnx`
- Grafika (Blender z PyPI: `pip install bpy`, Python 3.13, výstupy mimo repozitář):
  `krajiny.py vse K`, `obrysy.mjs o.json` + `loutky.py o.json L`, `predmety.py V pismo.ttf`, `obrysy-kresby.mjs k.json` + `kresby.py k.json O`, nakonec `vyvoz.py K L V O` (vše v `tools/grafika/`). Ikona: `node tools/ikona.mjs`.
- APK, emulátor a vydání běží v GitHub Actions po pushi do `main`.

# Pravidla
- Zadání je v SPEC.md, při změně rozhodnutí ho uprav.
- Texty v aplikaci česky, neutrální tón: bez tykání a vykání, pokyny infinitivem.
- Commit a push jen na pokyn. Push do `main` rovnou vydá verzi všem.
- První řádek zprávy commitu se zobrazí jako popis vydání.
- Nové písně jen volné nebo vlastní, původ patří do pole `puvod`.

# Na co pozor
- Po změně textu karty nebo pokynu se musí znovu namluvit, jinak selže test. Soubor hlasu se jmenuje podle otisku textu (`hlas.js: otisk`).
- V datech jsou názvy tónů mezinárodní (B, Bb), na obrazovce české (H, B). Převod dělá jen `nauka.js: nazev`.
- Dotykový nástroj i mikrofon vysílají stejné události (`ton`, `uder`, `akord`), liší se polem `zdroj`.
- Tvary v `js/kresby.js` jsou předloha pro Blender. V aplikaci je z nich vidět obrázek z `grafika/kresby` a jen popisky zůstávají živé, takže po změně tvaru se kresba musí znovu vyrenderovat.
- Každý zvuk aplikace musí posunout `zvuk.hrajeDo`, jinak ho mikrofon vyhodnotí jako hru.
- Písmo `bagel-cz.woff2` má háčky doplněné skriptem `tools/pismo.py`, originál je nemá.
- Klíč ani heslo nepatří do repozitáře. Při ztrátě klíče už telefony novou verzi nepřijmou.
