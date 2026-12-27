#!/usr/bin/env bash
# Běží na emulátoru v GitHub Actions: spuštění aplikace a aktualizace ze staré verze na novou.
set -euo pipefail
B=cz.papirovakapela.app; V=emulator; mkdir -p "$V" web
trap 'adb logcat -d > "$V/logcat.txt" || true; adb exec-out screencap -p > "$V/konec.png" || true' EXIT
snimek() { adb exec-out screencap -p > "$V/$1.png"; }
verze() { adb shell dumpsys package "$B" | grep -m1 -oP 'versionCode=\K[0-9]+'; }
cekej_log() { for _ in $(seq "$2"); do L=$(adb logcat -d -s Aktualizace:I); if [[ "$L" == *"$1"* ]]; then return 0; fi; sleep 2; done; echo "V logu chybí: $1"; adb logcat -d -s Aktualizace:I chromium:I AndroidRuntime:E | tail -40; return 1; }

cp dvojice/nova.apk web/nova.apk
S=$(sha256sum web/nova.apk | cut -d' ' -f1)
echo "{\"kod\":101,\"nazev\":\"1.101\",\"apk\":\"http://10.0.2.2:8000/nova.apk\",\"sha256\":\"$S\",\"novinky\":\"test\"}" > web/verze.json
(cd web && python3 -m http.server 8000 > ../"$V"/server.txt 2>&1) &
SERVER=$!

adb install dvojice/stara.apk
adb shell pm grant "$B" android.permission.RECORD_AUDIO
adb shell appops set "$B" REQUEST_INSTALL_PACKAGES allow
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
adb shell input keyevent KEYCODE_HOME
for i in $(seq 30); do sleep 2; if [ "$(verze)" = 101 ]; then echo "Aktualizováno bez dotazu po $((i * 2)) s"; break; fi; done
test "$(verze)" = 101
adb shell am start -W -n "$B/.MainActivity"; sleep 8; snimek 4-po-aktualizaci

# Postup hráče musí aktualizaci přežít.
PID=$(adb shell pidof "$B" | tr -d '\r')
adb forward tcp:9222 "localabstract:webview_devtools_remote_$PID"
node test/emulator.mjs po
L=$(adb logcat -d -s AndroidRuntime:E); if [[ "$L" == *"$B"* ]]; then echo "Aplikace spadla"; exit 1; fi
kill $SERVER || true
echo "Emulátor v pořádku"
