# Papírová kapela

Hra, která učí hrát na ukulele a na klavír. Pro děti od 6 let i pro dospělé. Android 8.0 a novější.

## Instalace
1. V telefonu otevřít [poslední vydání](https://github.com/zarybjir/Hudba/releases/latest) a stáhnout `papirova-kapela.apk`.
2. Otevřít stažený soubor a povolit instalaci.
3. Při prvním spuštění povolit mikrofon, aby hra slyšela nástroj.

## Aktualizace
Aplikace si novou verzi stáhne sama. Na Androidu 12 a novějším se nainstaluje sama po odchodu z aplikace, na starším se potvrzuje tlačítkem na úvodní obrazovce.

## Vydání nové verze
Stačí push do `main`. GitHub Actions spustí testy, sestaví APK, vyzkouší ho na emulátoru a vydá ho. Podpis potřebuje v nastavení repozitáře (Settings > Secrets and variables > Actions) dvě hodnoty, stejné jako u aplikace Poslech:

- `PMT_KEYSTORE_B64`: klíč release.p12 v base64
- `PMT_KEYSTORE_PASSWORD`: heslo ke klíči

Bez nich vznikne jen ladicí APK a nic se nevydá.

## Soukromí
Zvuk z mikrofonu zůstává v zařízení a neukládá se. Aplikace nemá účty, reklamy ani měření. K internetu se připojuje jen kvůli nové verzi.

## Zdroje a licence
- Vzorky klavíru: [Salamander Grand Piano](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html), Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), zkrácené a převedené do formátu Opus.
- Hlas: [Piper](https://github.com/OHF-Voice/piper1-gpl), český hlas „jirka“, CC0.
- Písma: Bagel Fat One (doplněné háčky a kroužky), Andika, Noto Music, SIL Open Font License 1.1, texty licencí jsou u písem.
- Přepisy lidových písní: sbírky Rusalka a MelodicaTrainer, CC0, doplněné vlastními přepisy volných písní.
- Obrázky jsou 3D scény vyrenderované pro tuto hru v Blenderu, skripty jsou v `tools/grafika`.
- Model ruky: [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles), generic-hand, licence MIT, text je v `tools/grafika/ruce`.
- Ukulele a ostatní nástroje kapely se syntetizují přímo v kódu aplikace.
