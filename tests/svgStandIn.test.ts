// L-01: the test's stand-in for react-native-svg holds the gradients, the clip and the string parser.
import "../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("each svg name is a function", () => {
  const svg = require("react-native-svg");
  for (const name of ["Svg", "Path", "Circle", "Rect", "G", "Defs", "LinearGradient", "RadialGradient", "Stop", "ClipPath"]) assert.equal(typeof svg[name], "function", name);
  const css = require("react-native-svg/css");
  assert.equal(typeof css.SvgCss, "function");
  assert.equal(typeof css.SvgXml, "function");
});

test("SvgCss keeps the width, the height and the xml", () => {
  const { SvgCss } = require("react-native-svg/css");
  const html = renderToStaticMarkup(React.createElement(SvgCss, { xml: '<svg id="logo"></svg>', width: 40, height: 16 }));
  assert.equal(html, '<div data-svg="1" width="40" height="16"><svg id="logo"></svg></div>');
});
