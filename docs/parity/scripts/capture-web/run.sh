#!/usr/bin/env bash
# Web truth (tier E2): renders every web state that has a set-up step, at the pinned commit.
#
#   docs/parity/scripts/capture-web/run.sh <clone of the web repo> <commit> [output folder]
#
#   PARITY_THEMES=day,night        (default)
#   PARITY_SIZES=412x915           (default; add 390x844,360x780 when a screen is observed in depth)
#   PARITY_ONLY=welcome,menu       (optional: only these states)
#   PARITY_SCALE=3                 (optional: as a phone draws it: 3 pixels per CSS pixel and true letter widths; files end in @3x)
#   PARITY_PICTURES=0              (optional: anchors only, no pictures)
#   PARITY_RIG=/some/folder        (optional: keep the scratch copy of web between runs; a run then takes about a minute)
#
# The web repo is never changed: the commit is unpacked into a scratch folder with `git archive`,
# and the capture spec is copied into that scratch folder only. Needs Node, npm and network for `npm ci`.
set -euo pipefail
WEB="$1"; COMMIT="$(git -C "$WEB" rev-parse "$2^{commit}")"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${3:-$HERE/../../evidence/web/${COMMIT:0:7}}"
mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"
RIG="${PARITY_RIG:-$(mktemp -d)}"
mkdir -p "$RIG"
if [ ! -d "$RIG/app/node_modules" ]; then
  git -C "$WEB" archive "$COMMIT" | tar -x -C "$RIG"
  (cd "$RIG/app" && npm ci --ignore-scripts --no-audit --no-fund >/dev/null)
fi
cp "$HERE/parity-capture.spec.ts" "$RIG/app/tests/e2e/zz-parity-capture.spec.ts"
cp "$HERE/staffSteps.ts" "$RIG/app/tests/e2e/zz-staffSteps.ts"
cd "$RIG/app"
npx --no-install playwright install chromium >/dev/null 2>&1 || true
# A set-up step that fails at this commit does not stop the run: its state is listed as not captured.
set +e
PARITY_OUT="$OUT/states" npx --no-install playwright test tests/e2e/zz-parity-capture.spec.ts --project=chromium --workers="${PARITY_WORKERS:-2}" --reporter=line,json > "$RIG/run.log" 2>&1
CODE=$?
set -e
grep -E "passed|failed|flaky" "$RIG/run.log" | tail -3 || true
{
  echo "web commit: $COMMIT"
  echo "captured:   $(date -u +%Y-%m-%dT%H:%MZ)"
  echo "themes:     ${PARITY_THEMES:-day,night}   sizes: ${PARITY_SIZES:-412x915}"
  echo "states captured: $(ls "$OUT/states" | wc -l | tr -d ' ')   pictures: $(find "$OUT/states" -name '*.png' | wc -l | tr -d ' ')"
  echo "set-up steps that failed at this commit (not captured):"
  grep -oE "parity [a-z0-9-]+ (day|night) [0-9]+x[0-9]+ ─" "$RIG/run.log" | sed 's/ ─//; s/^/  /' | sort -u || true
  echo "scale:      ${PARITY_SCALE:-1}   pictures written: ${PARITY_PICTURES:-1}   only: ${PARITY_ONLY:-all}"
} > "$OUT/CAPTURED${PARITY_SCALE:+@${PARITY_SCALE}x}.txt"
cat "$OUT/CAPTURED${PARITY_SCALE:+@${PARITY_SCALE}x}.txt"
echo "rig: $RIG (full log: $RIG/run.log)"
exit $CODE
