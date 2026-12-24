// S05-02: the sample alert card at rest (drawings v3-007-d and mm-007f-n, web .ui-ask-alert at b91fcdf).
import "../../../../test-setup";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { AlertSampleDrop, alertSampleLayout } from "./AlertSampleDrop";

const markup = () => renderToStaticMarkup(React.createElement(AlertSampleDrop));

test("the card says the drawing's two lines, and nothing of the old card", () => {
  const html = markup();
  const first = html.indexOf("Your rider is at your door.");
  const second = html.indexOf("GoServe · now");
  assert.ok(first >= 0 && second > first, "both lines, in this order");
  assert.ok(!html.includes("GOSERVE"));
  assert.ok(!/thali/i.test(html));
});

test("the card is not a control", () => {
  assert.ok(!/<button|role="button"/.test(markup()));
});

test("Day: the drawing's numbers", () => {
  const l = alertSampleLayout(ink("day"));
  assert.deepEqual(l.card, {
    position: "absolute", left: 14, right: 14, top: 14, height: 72, paddingHorizontal: 14,
    flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 10, backgroundColor: "#ffffff",
    boxShadow: [{ offsetX: 0, offsetY: 6, blurRadius: 18, spreadDistance: 0, color: "rgba(0, 0, 0, 0.32)" }],
  });
  assert.deepEqual(l.tile, { width: 44, height: 44, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: "#45654e" });
  assert.deepEqual(l.bell, { size: 24, color: "#ffffff" });
  for (const [line, family, size, height, color] of [
    [l.line1, "AnekLatin_600SemiBold", 17, 22, "#263528"],
    [l.line2, "AnekLatin_400Regular", 13, 16, "#5b6b60"],
  ] as const) {
    assert.deepEqual(line, { fontFamily: family, fontSize: size, lineHeight: height, includeFontPadding: false, color });
  }
});

test("Night: navy card with a thin edge, yellow tile, dark bell, light words", () => {
  const l = alertSampleLayout(ink("night"));
  assert.equal(l.card.backgroundColor, "#1c2740");
  assert.equal(l.card.borderWidth, 1);
  assert.equal(l.card.borderColor, "#3a4766");
  assert.equal(l.tile.backgroundColor, "#ffde59");
  assert.equal(l.bell.color, "#263528");
  assert.equal(l.line1.color, "#e8ecf5");
  assert.equal(l.line2.color, "#aeb8d0");
});

test("the source types no weight, uses no elevation and asks no platform", () => {
  const src = readFileSync(join(__dirname, "AlertSampleDrop.tsx"), "utf8");
  for (const word of ["fontWeight", "elevation", "Platform", "Palette"]) assert.ok(!src.includes(word), word);
  assert.ok(src.includes('importantForAccessibility="no-hide-descendants"'), "hidden from the screen reader");
});
