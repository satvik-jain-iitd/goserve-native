#!/bin/sh
# Render one rule picture: ./render.sh M001  (src/M001.html -> img/M001.png, 900x420)
set -e
cd "$(dirname "$0")"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=2 --window-size=900,${2:-420} --screenshot="img/$1.png" "file://$PWD/src/$1.html" >/dev/null 2>&1
echo "img/$1.png"
