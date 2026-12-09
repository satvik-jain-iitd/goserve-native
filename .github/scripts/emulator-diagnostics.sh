#!/usr/bin/env bash
# Writes what the runner looks like after the emulator step, so that a failure can be read from the report in git.
# It never fails the job.
set -uo pipefail
APP="${APP:-customer}"
OUT="$RUNNER_TEMP/shots"
mkdir -p "$OUT"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
{
  echo "--- disk"; df -h / | tail -1
  echo "--- memory"; free -m | sed -n 2p
  echo "--- kvm"; ls -l /dev/kvm 2>&1; id -nG
  echo "--- apk"; ls -la "apps/$APP/android/app/build/outputs/apk/release/" 2>&1 | tail -3
  echo "--- sdk folders"; ls "$SDK" 2>&1 | tr '\n' ' '; echo
  echo "--- emulator"; "$SDK/emulator/emulator" -version 2>&1 | head -2; "$SDK/emulator/emulator" -accel-check 2>&1 | tail -3
  echo "--- system images"; ls -d "$SDK"/system-images/*/*/* 2>&1 | head -5
  echo "--- avds"; ls "$HOME/.android/avd" 2>&1
  grep -h -E "^(hw\.lcd|disk\.dataPartition|image\.sysdir|hw\.device\.name|abi\.type|hw\.ramSize)" "$HOME"/.android/avd/*.avd/config.ini 2>&1 | head -10
  echo "--- adb"; "$SDK/platform-tools/adb" devices 2>&1 | head -4
  echo "--- maestro"; command -v maestro 2>&1 || echo "not on the path"
} > "$OUT/emulator-diagnostics.txt" 2>&1
exit 0
