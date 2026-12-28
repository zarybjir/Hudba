# Papírová kapela

Hra, která učí hrát na ukulele a na klavír. Pro děti od 6 let i pro dospělé. Android 8.0 a novější.

## Instalace
1. V telefonu otevřít [poslední vydání](https://github.com/zarybjir/Hudba/releases/latest) a stáhnout `papirova-kapela.apk`.
2. Otevřít stažený soubor a povolit instalaci.
3. Při prvním spuštění povolit mikrofon, aby hra slyšela nástroj.

## Trénink
Tlačítko Dnešní trénink sestaví plán podle toho, kdy vybraný hráč naposledy hrál: základy, techniky, teorie, nová lekce a písnička. Další kapitola se otevře, až je zvládnutá celá větev té předchozí. V nastavení to jde vypnout volbou Volný postup. Za celý trénink je jednou denně odměna, pro děti bonbon, v dospělém režimu pivo.

## Vlastní písničky
Ve zpěvníku tlačítko Přidat nabízí čtyři cesty:
- **Naťukat:** zápis tónů na klávesnici nebo hmatníku.
- **Poslechnout:** hra poslouchá mikrofonem hrající video nebo zpěv a navrhne melodii, takty a akordy. Video může hrát i v jiné aplikaci na stejném telefonu.
- **Nahrávka:** totéž ze zvukového souboru nebo videa v zařízení.
- **Noty:** import MusicXML, MXL, MIDI, ABC, MuseScore nebo písničky uložené touto hrou. PDF a fotografie not se nečtou.

Rozpoznání je návrh k opravě. Nejlépe funguje u jasného zpěvu nebo jednoho melodického nástroje.

## Aktualizace
Aplikace si novou verzi stáhne sama. Na Androidu 12 a novějším se nainstaluje sama po odchodu z aplikace, na starším se potvrzuje tlačítkem na úvodní obrazovce.

## Vydání nové verze
Stačí push do `main`. GitHub Actions spustí testy, sestaví APK, vyzkouší ho na emulátoru a vydá ho. Podpis potřebuje v nastavení repozitáře (Settings > Secrets and variables > Actions) dvě hodnoty. Klíč je vlastní, jiný než u aplikace Poslech:

- `PMT_KEYSTORE_B64`: klíč release.p12 v base64
- `PMT_KEYSTORE_PASSWORD`: heslo ke klíči

Bez nich vznikne jen ladicí APK a nic se nevydá.

## Soukromí
Zvuk z mikrofonu zůstává v zařízení. Při hraní se neukládá, nahrávka písničky se po rozpoznání smaže. Vlastní písničky zůstávají v zařízení. Aplikace nemá účty, reklamy ani měření. K internetu se připojuje jen kvůli nové verzi.

## Zdroje a licence
- Vzorky klavíru: [Salamander Grand Piano](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html), Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), zkrácené a převedené do formátu Opus.
- Hlas straky: Gemini TTS, Google, přednastavený hlas služby (nenapodobuje konkrétního člověka). Nahrávky jsou rozstříhané na věty. Aplikace službu za běhu nevolá.
- Písma: Bagel Fat One (doplněné háčky a kroužky), Andika, Noto Music, SIL Open Font License 1.1, texty licencí jsou u písem.
- Přepisy lidových písní: sbírky Rusalka a MelodicaTrainer, CC0, doplněné vlastními přepisy volných písní.
- Obrázky jsou 3D scény vyrenderované pro tuto hru v Blenderu, skripty jsou v `tools/grafika`.
- Model ruky: [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles), generic-hand, licence MIT, text je v `tools/grafika/ruce`.
- Ukulele a ostatní nástroje kapely se syntetizují přímo v kódu aplikace.
