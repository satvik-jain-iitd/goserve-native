#!/usr/bin/env bash
# Pushes the pictures and a report to the branch parity/android-shots, also when a step before it failed, so that the
# reason can be read from git. Folder <app>/latest is replaced on every run; runs/ keeps one small report per run.
set -uo pipefail
APP="${APP:-customer}"
OUT="$RUNNER_TEMP/shots"
mkdir -p "$OUT"
[ -f "$RUNNER_TEMP/gradle.log" ] && tail -n 200 "$RUNNER_TEMP/gradle.log" > "$OUT/gradle-tail.txt"
PICTURES=$(find "$OUT" -name "*.png" | wc -l)
cat > "$OUT/run.json" <<JSON
{
  "commit": "$GITHUB_SHA",
  "branch": "$GITHUB_REF_NAME",
  "app": "$APP",
  "run": "$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID",
  "job": "${JOB_STATUS:-}",
  "unit_tests": "${UNIT_OUTCOME:-}",
  "prebuild": "${PREBUILD_OUTCOME:-}",
  "build": "${BUILD_OUTCOME:-}",
  "emulator": "${EMULATOR_OUTCOME:-}",
  "flows": "$(cat "$OUT/flows.txt" 2>/dev/null || echo none)",
  "pictures": $PICTURES,
  "app_on_screen": "$(grep -m1 '^app_on_screen:' "$OUT/app-state.txt" 2>/dev/null | cut -d' ' -f2)",
  "screen": "$(grep -m1 '^screen:' "$OUT/app-state.txt" 2>/dev/null | cut -d' ' -f2- | tr -d '"')",
  "finished_utc": "$(date -u +%FT%TZ)"
}
JSON
REMOTE="https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
WORK="$RUNNER_TEMP/results"
rm -rf "$WORK"
if ! git clone --quiet --depth 1 --branch parity/android-shots "$REMOTE" "$WORK" 2>/dev/null; then
  mkdir -p "$WORK" && cd "$WORK" && git init -q && git checkout -q --orphan parity/android-shots && git remote add origin "$REMOTE"
  printf '# Android pictures of the parity rig\n\nWritten by the workflow "Android shots". Do not edit by hand.\n' > README.md
fi
cd "$WORK"
DIR="latest"; [ "${MODE:-parity}" = "live" ] && DIR="live-latest"   # live pictures never replace the parity ones
rm -rf "$APP/$DIR" && mkdir -p "$APP/$DIR" runs
cp -r "$OUT"/. "$APP/$DIR"/
cp "$OUT/run.json" "runs/$(date -u +%Y%m%dT%H%M%SZ)-${GITHUB_SHA:0:7}-$APP.json"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -A
git commit -q -m "shots: $APP${MODE:+ ($MODE)} at ${GITHUB_SHA:0:7} (${JOB_STATUS:-unknown})"
git push -q origin HEAD:parity/android-shots
