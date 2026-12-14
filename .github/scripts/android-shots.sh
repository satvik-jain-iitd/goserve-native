#!/usr/bin/env bash
# Runs inside the emulator step. Installs the built app, sets the screen web's pictures use, opens the app and takes
# pictures. What went wrong is written into the report, and the report is pushed. A failed flow fails the step, but only
# at the very end, after the pictures, the scrub and the logcat (R21: run 48577278720 was green with a failed flow).
set -uo pipefail
APP="${APP:-customer}"
OUT="$RUNNER_TEMP/shots"
mkdir -p "$OUT"
touch "$OUT/.script-started"   # the emulator booted: the workflow's second try is only for a boot that never came
PKG=$(node -p "require('./apps/$APP/app.json').expo.android.package")
APK=$(ls apps/"$APP"/android/app/build/outputs/apk/release/*.apk 2>/dev/null | head -1)
{
  echo "app: $APP"; echo "package: $PKG"; echo "apk: ${APK:-none}"
  [ -n "${APK:-}" ] && echo "apk bytes: $(stat -c %s "$APK")"
} > "$OUT/device.txt"
if [ -z "${APK:-}" ]; then echo "no apk was built" >> "$OUT/device.txt"; exit 0; fi

adb install -r "$APK" >> "$OUT/device.txt" 2>&1

# Web's pictures are 412 x 915 CSS pixels. The emulator's screen is 1236 x 2745 pixels (the workflow's -skin); density 480
# makes that the same screen at exactly 3 pixels per dp. If the screen is not that size, the report says so.
adb shell wm density 480
# A status bar that does not change from run to run; 09:00 is the clock web's pictures are taken at.
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0900
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false
adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4

# The emulator's own launcher (Quickstep) is slow just after boot and can show "isn't responding" over the app, which hid
# the screen from the flows on 727054a. Error dialogs are hidden, and the phone is given time to settle first.
adb shell settings put global hide_error_dialogs 1
adb shell settings put global anr_show_background 0
for i in $(seq 1 30); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1" ] && break; sleep 2; done
adb shell input keyevent KEYCODE_HOME
sleep 15

adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >> "$OUT/device.txt" 2>&1
sleep 25
adb exec-out screencap -p > "$OUT/00-launch.png"

# Is the app still there? A crash on the first frame leaves the phone's home screen in the picture, so say it in words.
{
  PID=$(adb shell pidof "$PKG" | tr -d '\r')
  TOP=$(adb shell dumpsys activity activities | grep -m 1 -E "topResumedActivity" | tr -d '\r')
  if [ -n "$PID" ] && echo "$TOP" | grep -q "$PKG"; then echo "app_on_screen: yes"; else echo "app_on_screen: no"; fi
  echo "pid: ${PID:-none}"
  echo "top: $TOP"
  echo "screen: $(adb shell wm size | tr -d '\r' | tr '\n' ' ') $(adb shell wm density | tr -d '\r' | tr '\n' ' ')"
  echo "bars: $(adb shell dumpsys window | grep -m 2 -oE "(statusBars|navigationBars)[^)]*frame=\[[0-9,]+\]\[[0-9,]+\]" | tr -d '\r' | tr '\n' ' ')"
  echo "--- the first crash, if any"
  adb logcat -d -b crash 2>/dev/null | grep -m 1 -A 6 "FATAL EXCEPTION" | cut -c1-600
} > "$OUT/app-state.txt" 2>&1
{
  echo "--- wm"; adb shell wm size; adb shell wm density
  echo "--- android"; adb shell getprop ro.build.version.release; adb shell getprop ro.build.version.sdk
  echo "--- font scale"; adb shell settings get system font_scale
  echo "--- top activity"; adb shell dumpsys activity activities | grep -m 3 -E "topResumedActivity|ResumedActivity"
  echo "--- picture"; file "$OUT/00-launch.png" 2>/dev/null || true
} >> "$OUT/device.txt" 2>&1

# The flows of this app, when there are any. Each flow names its own pictures; they are saved where Maestro runs.
# Live mode runs .maestro/live/<app> (the test server); the test account goes in only when it is set, by name, never printed.
FLOWS=".maestro/$APP"; [ "${MODE:-parity}" = "live" ] && FLOWS=".maestro/live/$APP"
FAILED=0   # flows.txt says passed or failed for push-shots.sh; with no flows there is no file, and run.json says none
ENVS=(); [ -n "${E2E_CUSTOMER_EMAIL:-}" ] && ENVS+=(-e "E2E_CUSTOMER_EMAIL=$E2E_CUSTOMER_EMAIL" -e "E2E_CUSTOMER_PASSWORD=$E2E_CUSTOMER_PASSWORD" -e "E2E_ON=1")
# The rider's, the kitchen's and the admin's live flows sign in their E2E account (E1a, E2, E3), in live mode only.
[ "$APP" = "rider" ] && [ "${MODE:-parity}" = "live" ] && [ -n "${E2E_RIDER_EMAIL:-}" ] && ENVS+=(-e "E2E_RIDER_EMAIL=$E2E_RIDER_EMAIL" -e "E2E_RIDER_PASSWORD=$E2E_RIDER_PASSWORD" -e "E2E_ON=1")
[ "$APP" = "kitchen" ] && [ "${MODE:-parity}" = "live" ] && [ -n "${E2E_KITCHEN_EMAIL:-}" ] && ENVS+=(-e "E2E_KITCHEN_EMAIL=$E2E_KITCHEN_EMAIL" -e "E2E_KITCHEN_PASSWORD=$E2E_KITCHEN_PASSWORD" -e "E2E_ON=1")
# Epic 6 proof: the kitchen flow saves one count only when the run asks for it.
ENVS+=(-e "COUNT_ON=${COUNT_ON:-0}")
[ "$APP" = "admin-ops" ] && [ "${MODE:-parity}" = "live" ] && [ -n "${E2E_ADMIN_EMAIL:-}" ] && ENVS+=(-e "E2E_ADMIN_EMAIL=$E2E_ADMIN_EMAIL" -e "E2E_ADMIN_PASSWORD=$E2E_ADMIN_PASSWORD" -e "E2E_ON=1")
if command -v maestro >/dev/null 2>&1 && ls "$FLOWS"/*.yaml >/dev/null 2>&1; then
  touch "$OUT/.before-maestro"
  echo failed > "$OUT/flows.txt"   # a run cut short is not a pass
  (cd "$OUT" && MAESTRO_CLI_NO_ANALYTICS=1 maestro test "${ENVS[@]}" --test-output-dir "$OUT/maestro" "$GITHUB_WORKSPACE/$FLOWS") > "$OUT/maestro.log" 2>&1 || { echo "MAESTRO FAILED" >> "$OUT/maestro.log"; FAILED=1; }
  # The rider bubble (DEC-29) is drawn over other apps. Android's own switch for it is set here, as a rider sets it in
  # Settings ("display over other apps"), and a second flow photographs it over the home screen.
  if [ "$APP" = "rider" ] && [ "${MODE:-parity}" != "live" ] && [ -d "$GITHUB_WORKSPACE/.maestro/rider-bubble" ]; then
    adb shell appops set "$PKG" SYSTEM_ALERT_WINDOW allow >> "$OUT/device.txt" 2>&1
    (cd "$OUT" && MAESTRO_CLI_NO_ANALYTICS=1 maestro test --test-output-dir "$OUT/maestro-bubble" "$GITHUB_WORKSPACE/.maestro/rider-bubble") >> "$OUT/maestro.log" 2>&1 || { echo "BUBBLE FLOW FAILED" >> "$OUT/maestro.log"; FAILED=1; }
  fi
  # Maestro's own pictures: the first run found none under the folder it ran in, so collect them from where it may put them.
  find "$OUT/maestro" "$OUT/maestro-bubble" "$GITHUB_WORKSPACE/.maestro" "$GITHUB_WORKSPACE" "$HOME/.maestro/tests" -maxdepth 6 -name "*.png" -newer "$OUT/.before-maestro" -not -path "*/node_modules/*" -not -path "*/android/*" 2>/dev/null | sort -u | while read -r f; do
    [ -e "$OUT/$(basename "$f")" ] || cp "$f" "$OUT/$(basename "$f")"
    echo "picture from maestro: $f" >> "$OUT/maestro.log"
  done
  rm -f "$OUT/.before-maestro"
  [ "$FAILED" = 0 ] && echo passed > "$OUT/flows.txt"
  # Maestro's logs keep the text it typed. The test account's email and password never go into the report: every file
  # that holds them has them replaced before the report is pushed (the flows take no picture of those two fields).
  if [ -n "${E2E_CUSTOMER_EMAIL:-}${E2E_RIDER_EMAIL:-}${E2E_KITCHEN_EMAIL:-}${E2E_ADMIN_EMAIL:-}" ]; then
    python3 - "$OUT" <<'PY'
import os, sys
secrets = [v for v in (os.environ.get(n) for n in ("E2E_CUSTOMER_EMAIL", "E2E_CUSTOMER_PASSWORD", "E2E_RIDER_EMAIL", "E2E_RIDER_PASSWORD", "E2E_KITCHEN_EMAIL", "E2E_KITCHEN_PASSWORD", "E2E_ADMIN_EMAIL", "E2E_ADMIN_PASSWORD")) if v]
for root, _, files in os.walk(sys.argv[1]):
    for f in files:
        p = os.path.join(root, f)
        try:
            b = open(p, "rb").read()
        except OSError:
            continue
        n = b
        for v in secrets:
            n = n.replace(v.encode(), b"[test account]")
        if n != b:
            open(p, "wb").write(n)
PY
  fi
else
  echo "maestro not installed, or no flows in $FLOWS" > "$OUT/maestro.log"
fi

adb logcat -d -t 600 "*:E" ReactNativeJS:V ReactNative:W AndroidRuntime:E > "$OUT/logcat-tail.txt" 2>&1 || true
exit "$FAILED"   # .script-started is there, so the workflow does not try the emulator again; its last step fails the job
