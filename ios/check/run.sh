#!/bin/bash
# Проверка приложения на Mac с Xcode: сборка для устройства и симулятора, скан через настоящий RoomPlan, запуск. Снимки и журнал — в artifacts/.
set -euo pipefail
cd "$(dirname "$0")/../.."
root=$PWD
work=$(mktemp -d)
mkdir -p artifacts
xcodebuild -version
npm run -s ios

echo "== Сборка для iPhone и iPad"
cd ios/Atelier8.swiftpm
xcodebuild -list | tail -5
xcodebuild build -scheme Atelier8 -destination "generic/platform=iOS" -derivedDataPath "$work/device" CODE_SIGNING_ALLOWED=NO -quiet
cd "$root"

echo "== Скан через RoomPlan"
phone=$(xcrun simctl list devices available -j | python3 -c 'import json,sys
found=[d["udid"] for name,l in sorted(json.load(sys.stdin)["devices"].items()) if "iOS" in name for d in l if "iPhone" in d["name"] and "Pro" in d["name"]]
print(found[-1])')
xcrun simctl boot "$phone"
xcrun simctl bootstatus "$phone" -b > /dev/null
node ios/check/scan.mjs make "$work/in.json"
xcrun -sdk iphonesimulator swiftc -target "$(uname -m)-apple-ios17.0-simulator" ios/check/room.swift -o "$work/room"
xcrun simctl spawn "$phone" "$work/room" "$work/in.json" "$work/out.json"
node ios/check/scan.mjs read "$work/out.json"

echo "== Запуск в симуляторе"
# В копию приложения вставляется сценарий; в выпускаемом архиве его нет.
cp -R ios/Atelier8.swiftpm "$work/Probe.swiftpm"
python3 - "$work/Probe.swiftpm/Sources/EditorController.swift" ios/check/probe.js "$work/out.json" <<'P'
import base64, sys
swift, script, scan = sys.argv[1:]
code = "const SCAN = " + open(scan).read() + ";\n" + open(script).read()
data = base64.b64encode(code.encode()).decode()
text = open(swift).read()
mark = "        let configuration = WKWebViewConfiguration()\n"
assert text.count(mark) == 1
text = text.replace(mark, f'''        content.add(self, name: "probe")
        content.addUserScript(WKUserScript(source: String(data: Data(base64Encoded: "{data}")!, encoding: .utf8)!, injectionTime: .atDocumentStart, forMainFrameOnly: true))
{mark}''')
mark = "        guard message.frameInfo.isMainFrame, let body"
assert text.count(mark) == 1
text = text.replace(mark, '        if message.name == "probe" { print("ПРОВЕРКА", message.body); fflush(stdout); return }\n' + mark)
open(swift, "w").write(text)
P
cd "$work/Probe.swiftpm"
xcodebuild build -scheme Atelier8 -destination "id=$phone" -derivedDataPath "$work/simulator" CODE_SIGNING_ALLOWED=NO -quiet
app=$(find "$work/simulator/Build/Products" -maxdepth 2 -name "*.app" | head -1)
ls "$app"
plutil -p "$app/Info.plist"
xcodebuild -showBuildSettings -scheme Atelier8 -destination "id=$phone" 2> /dev/null | grep -E "BUNDLE_IDENTIFIER|INFOPLIST|PRODUCT_NAME" || true
# xcodebuild из командной строки может не вписать идентификатор, который Xcode берёт из Package.swift.
if ! /usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$app/Info.plist" > /dev/null 2>&1; then
  echo "Идентификатор вписан проверкой"
  /usr/libexec/PlistBuddy -c "Add :CFBundleIdentifier string io.github.literarum.atelier8" "$app/Info.plist"
  codesign --force --sign - "$app"
fi
xcrun simctl install "$phone" "$app"
id=$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$app/Info.plist")
echo "Приложение: $id"
log=$root/artifacts/app.log
xcrun simctl launch --console-pty "$phone" "$id" > "$log" 2>&1 &
for i in $(seq 1 60); do
  sleep 5
  if [ $((i % 2)) = 1 ] && [ "$i" -lt 40 ]; then xcrun simctl io "$phone" screenshot "$root/artifacts/app-$(printf %02d "$i").png" > /dev/null 2>&1 || true; fi
  grep -q "ПРОВЕРКА конец" "$log" && break
done
xcrun simctl io "$phone" screenshot "$root/artifacts/app-end.png" > /dev/null 2>&1
grep "ПРОВЕРКА" "$log" || tail -40 "$log"
grep -q "ПРОВЕРКА ответ на запрос скана: на этом устройстве нет лидара" "$log"
grep -q "проект «Скан квартиры» открыт" "$log"
grep -q "ПРОВЕРКА конец" "$log"
! grep -q "ошибка страницы" "$log"
