#!/usr/bin/env bash
# Běží na emulátoru v GitHub Actions: spuštění aplikace a aktualizace ze staré verze na novou.
set -euo pipefail
B=cz.papirovakapela.app; V=emulator; mkdir -p "$V" web
SERVER=
trap 'K=$?; [ "$K" = 0 ] || pad; [ -z "$SERVER" ] || kill "$SERVER" || true; adb logcat -d > "$V/logcat.txt" || true; adb exec-out screencap -p > "$V/konec.png" || true' EXIT
snimek() { adb exec-out screencap -p > "$V/$1.png"; }
verze() { adb shell dumpsys package "$B" | grep -m1 -oP 'versionCode=\K[0-9]+'; }
zaznam() {
  echo "--- aplikace"; adb logcat -d -v time -s Aktualizace:V AndroidRuntime:E PackageInstallerSession:V | tail -30 | cut -c1-240 || true
  echo "--- události"; adb logcat -d -v time -b events | grep "$B" | grep -v "content_query" | tail -40 | cut -c1-240 || true
  echo "--- stav"; adb shell date "+%T"; adb shell dumpsys activity activities | grep -E "ResumedActivity|mCurrentFocus|state=|nowVisible" | head -14 || true
  snimek neaktualizovano
}
# Při selhání řekne, zda aplikace spadla, nebo ji ukončil systém. Obsahuje i pády vykreslovacího procesu WebView.
pad() {
  echo "--- selhalo na řádku ${BASH_LINENO[0]:-?}, proces: $(adb shell pidof "$B" | tr -d '\r')"
  echo "--- konec procesu"; adb logcat -d -v time -b events | grep -E "am_(kill|proc_died|crash|anr|proc_start|low_memory)" | grep -E "papirovakapela|webview|low_memory" | tail -30 | cut -c1-240 || true
  echo "--- pády"; adb logcat -d -v time -b crash | tail -40 | cut -c1-240 || true
  echo "--- systém"; adb logcat -d -v time | grep -iE "papirovakapela|chromium|lowmemorykiller|WebViewLoader" | tail -50 | cut -c1-240 || true
}
# Restart služeb Google ukončí i aplikaci, protože její proces (WebView) závisí na jejich poskytovateli písem. Není to pád: hráč ji jen znovu otevře.
# Platí jen pro tento důvod a nejvýš dvakrát. Pád, zamrznutí i jiné ukončení test dál shodí.
ZVEDNUTO=0
zvedni() {
  [ -z "$(adb shell pidof "$B" | tr -d '\r')" ] || return 0
  local L R
  L=$(adb logcat -d -b events)
  R=$(grep -E "am_(kill|crash|anr)" <<< "$L" | grep -F ",$B," | tail -1) || return 0
  [[ "$R" == *am_kill*"in dying proc com.google.android.gms"* ]] || return 0
  [ "$ZVEDNUTO" -lt 2 ] || { echo "Služby Google ukončily aplikaci potřetí"; return 0; }
  ZVEDNUTO=$((ZVEDNUTO + 1))
  echo "Restart služeb Google ukončil aplikaci, otevírá se znovu ($ZVEDNUTO)"
  grep -E "am_(kill|proc_died|crash)" <<< "$L" | grep -F "com.google.android.gms" | tail -5 | cut -c1-240 || true
  adb logcat -b events -c
  adb shell am start -W -n "$B/.MainActivity" > /dev/null; sleep 8
}
# Odchod z aplikace a čekání, až se sama nahradí novou verzí.
sama() {
  for pokus in 1 2; do
    adb shell input keyevent KEYCODE_HOME
    for i in $(seq 30); do
      sleep 2
      if [ "$(verze)" = 101 ]; then echo "Aktualizováno bez dotazu po $((i * 2)) s, odchod $pokus"; return 0; fi
      # Systém smí aplikaci v pozadí ukončit dřív, než instalace začne. Postarat se má další odchod.
      if [ "$pokus" = 1 ] && [ "$i" -gt 5 ] && [ -z "$(adb shell pidof "$B" | tr -d '\r')" ] && ! grep -q "předána" <<< "$(adb logcat -d -s Aktualizace:I)"; then
        L=$(adb logcat -d -b events); grep "am_kill.*$B" <<< "$L" | tail -1 || true
        echo "Systém aplikaci ukončil před instalací, zkouší se další odchod"
        adb logcat -c; adb shell am start -W -n "$B/.MainActivity" > /dev/null; cekej_log "pripravena 1.101" 40; continue 2
      fi
    done
    break
  done
  echo "Aplikace se do minuty neaktualizovala"; zaznam; return 1
}
cekej_log() { for _ in $(seq "$2"); do L=$(adb logcat -d -s Aktualizace:I); if [[ "$L" == *"$1"* ]]; then return 0; fi; zvedni; sleep 2; done; echo "V logu chybí: $1"; adb logcat -d -s Aktualizace:I chromium:I AndroidRuntime:E | tail -40; return 1; }

cp dvojice/nova.apk web/nova.apk
S=$(sha256sum web/nova.apk | cut -d' ' -f1)
echo "{\"kod\":101,\"nazev\":\"1.101\",\"apk\":\"http://10.0.2.2:8000/nova.apk\",\"sha256\":\"$S\",\"novinky\":\"test\"}" > web/verze.json
(cd web && python3 -m http.server 8000 > ../"$V"/server.txt 2>&1) &
SERVER=$!
for _ in $(seq 20); do if curl -fs -o /dev/null http://localhost:8000/verze.json; then break; fi; sleep 1; done
# Síť emulátoru naběhne až chvíli po startu systému.
for _ in $(seq 30); do if adb shell 'toybox nc -w 2 10.0.2.2 8000 < /dev/null && echo spojeno' | grep -q spojeno; then echo "Server je z emulátoru dostupný"; break; fi; sleep 2; done

adb install dvojice/stara.apk
adb shell pm grant "$B" android.permission.RECORD_AUDIO
adb shell pm grant "$B" android.permission.POST_NOTIFICATIONS
adb shell appops set "$B" REQUEST_INSTALL_PACKAGES allow
# Jednorázová nápověda Androidu k celé obrazovce by překryla obrazovku tisku a pohltila tlačítko Zpět.
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n "$B/.MainActivity"
test "$(verze)" = 100
sleep 8; snimek 1-uvod

# Hra běží uvnitř WebView: ovládá se přes jeho ladicí rozhraní.
PID=$(adb shell pidof "$B" | tr -d '\r')
adb forward tcp:9222 "localabstract:webview_devtools_remote_$PID"
node test/emulator.mjs
snimek 2-hra

cekej_log "pripravena 1.101" 40
snimek 3-nova-verze
sama
adb shell am start -W -n "$B/.MainActivity"; sleep 8; zvedni; snimek 4-po-aktualizaci

# Postup hráče musí aktualizaci přežít.
PID=$(adb shell pidof "$B" | tr -d '\r')
adb forward tcp:9222 "localabstract:webview_devtools_remote_$PID"
node test/emulator.mjs po
L=$(adb logcat -d -s AndroidRuntime:E); if [[ "$L" == *"$B"* ]]; then echo "Aplikace spadla"; exit 1; fi

# Tichá aktualizace závisí na načasování systému, proto se zkouší vícekrát.
# Android tiché aktualizace téže aplikace dovolí nejdřív po 30 s, proto pauza mezi koly.
for k in 1 2 3; do
  sleep 35
  adb uninstall "$B" > /dev/null; adb install dvojice/stara.apk > /dev/null
  adb shell appops set "$B" REQUEST_INSTALL_PACKAGES allow; adb logcat -c
  adb shell am start -W -n "$B/.MainActivity" > /dev/null
  cekej_log "pripravena 1.101" 40; sama
done
echo "Emulátor v pořádku"
