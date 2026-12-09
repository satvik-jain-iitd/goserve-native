#!/usr/bin/env bash
# Runs inside the emulator step. Installs the built app, sets the screen web's pictures use, opens the app and takes
# pictures. It never fails the job by itself: what went wrong is written into the report, and the report is pushed.
set -uo pipefail
APP="${APP:-customer}"
OUT="$RUNNER_TEMP/shots"
mkdir -p "$OUT"
PKG=$(node -p "require('./apps/$APP/app.json').expo.android.package")
APK=$(ls apps/"$APP"/android/app/build/outputs/apk/release/*.apk 2>/dev/null | head -1)
{
  echo "app: $APP"; echo "package: $PKG"; echo "apk: ${APK:-none}"
  [ -n "${APK:-}" ] && echo "apk bytes: $(stat -c %s "$APK")"
} > "$OUT/device.txt"
if [ -z "${APK:-}" ]; then echo "no apk was built" >> "$OUT/device.txt"; exit 0; fi

adb install -r "$APK" >> "$OUT/device.txt" 2>&1

# Web's pictures are 412 x 915 CSS pixels. 1236 x 2745 at density 480 is the same screen at exactly 3 pixels per dp.
adb shell wm size 1236x2745
adb shell wm density 480
# A status bar that does not change from run to run; 09:00 is the clock web's pictures are taken at.
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0900
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false
adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4

adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >> "$OUT/device.txt" 2>&1
sleep 25
adb exec-out screencap -p > "$OUT/00-launch.png"
{
  echo "--- wm"; adb shell wm size; adb shell wm density
  echo "--- android"; adb shell getprop ro.build.version.release; adb shell getprop ro.build.version.sdk
  echo "--- font scale"; adb shell settings get system font_scale
  echo "--- top activity"; adb shell dumpsys activity activities | grep -m 3 -E "topResumedActivity|ResumedActivity"
  echo "--- picture"; file "$OUT/00-launch.png" 2>/dev/null || true
} >> "$OUT/device.txt" 2>&1

# The flows of this app, when there are any. Each flow names its own pictures; they are saved where Maestro runs.
if command -v maestro >/dev/null 2>&1 && ls .maestro/"$APP"/*.yaml >/dev/null 2>&1; then
  (cd "$OUT" && MAESTRO_CLI_NO_ANALYTICS=1 maestro test "$GITHUB_WORKSPACE/.maestro/$APP") > "$OUT/maestro.log" 2>&1 || echo "MAESTRO FAILED" >> "$OUT/maestro.log"
else
  echo "maestro not installed, or no flows for $APP" > "$OUT/maestro.log"
fi

adb logcat -d -t 600 "*:E" ReactNativeJS:V ReactNative:W AndroidRuntime:E > "$OUT/logcat-tail.txt" 2>&1 || true
exit 0
