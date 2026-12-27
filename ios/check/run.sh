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

echo "== Файлы AR"
# Файлы собирает соседнее задание GitHub; без него их делает этот же Mac.
mkdir "$work/ar"
if [ -d artifacts/models ]; then cp artifacts/models/* "$work/ar"; else node ios/check/usdz.mjs "$work/ar"; fi
swiftc ios/check/model.swift -o "$work/model"
"$work/model" "$work/ar"
checker=$(xcrun -f usdchecker 2> /dev/null || command -v usdchecker || true)
echo "Проверка Apple: ${checker:-программы usdchecker нет}"
if [ -n "$checker" ]; then for name in sofa flat; do "$checker" --arkit "$work/ar/$name.usdz"; done; fi
for name in sofa flat; do
  qlmanage -t -s 700 -o "$work/ar" "$work/ar/$name.usdz" > /dev/null 2>&1 || true
  [ -f "$work/ar/$name.usdz.png" ] || { echo "Quick Look не дал снимок: $name"; continue; }
  cp "$work/ar/$name.usdz.png" "artifacts/ar-$name.png"
  sips -s format jpeg -s formatOptions 70 "$work/ar/$name.usdz.png" --out "$work/ar/$name.jpg" > /dev/null
  echo "СНИМОК ar-$name"
  base64 -i "$work/ar/$name.jpg" | fold -w 4000 | sed 's/^/JPG:/'
done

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
/usr/libexec/PlistBuddy -c "Print :CFBundleIcons" "$app/Info.plist"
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
# Уменьшенные снимки попадают и в журнал: его можно прочитать там, где хранилище файлов недоступно.
for name in app-01 app-03 app-05 app-end; do
  [ -f "$root/artifacts/$name.png" ] || continue
  sips -s format jpeg -s formatOptions 60 -Z 1100 "$root/artifacts/$name.png" --out "$work/$name.jpg" > /dev/null
  echo "СНИМОК $name"
  base64 -i "$work/$name.jpg" | fold -w 4000 | sed 's/^/JPG:/'
done
grep -q "ПРОВЕРКА ответ на запрос скана: на этом устройстве нет лидара" "$log"
grep -q "проект «Скан квартиры» открыт" "$log"
grep -q "ПРОВЕРКА конец" "$log"
# Домашний экран со значком приложения.
xcrun simctl terminate "$phone" "$id"
sleep 3
xcrun simctl io "$phone" screenshot "$root/artifacts/app-home.png" > /dev/null 2>&1
echo "СНИМОК app-home"
sips -s format jpeg -s formatOptions 60 -Z 1100 "$root/artifacts/app-home.png" --out "$work/home.jpg" > /dev/null
base64 -i "$work/home.jpg" | fold -w 4000 | sed 's/^/JPG:/'
! grep -q "ошибка страницы" "$log"
