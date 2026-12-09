import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";

test("glass behind a sheet (DEC-26): iPhone and Android 12+ with a blur root draw it; Android 11 and older keep web's no-glass look", () => {
  const { glassOn, glassRadiusPx } = require("./InkGlass");
  assert.equal(glassOn("ios", "17.0", false), true);
  assert.equal(glassOn("android", 31, true), true, "Android 12 (API 31)");
  assert.equal(glassOn("android", 35, true), true);
  assert.equal(glassOn("android", 30, true), false, "Android 11: the plain half-dim, as web without the blur");
  assert.equal(glassOn("android", 26, true), false);
  assert.equal(glassOn("android", 35, false), false, "no blur root (a test, one part alone): nothing is drawn, nothing breaks");
  assert.equal(glassOn("web", 0, false), true);
  assert.equal(glassRadiusPx(4, 2.625), 10.5, "web's 4 CSS px are 4 dp");
});

test("glass: the web preview draws a 4 px backdrop blur under the 0.5 dim, with no tint", () => {
  const { renderToStaticMarkup } = require("react-dom/server");
  const { InkScrim } = require("./InkGlass");
  const html = renderToStaticMarkup(React.createElement(InkScrim));
  assert.match(html, /backdrop-filter:\s*blur\(4px\)/);
  assert.equal((html.match(/<div/g) ?? []).length, 2, "the glass, then the dim over it");
});
