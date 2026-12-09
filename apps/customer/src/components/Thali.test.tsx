import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { InkMotionProvider } from "@goserve/ui-components";
import { THALI_MAX_HEIGHT, THALI_RATIO, Thali, thaliMotion, track } from "./Thali";

// Web: app/src/ui/Thali.tsx and ui.css 1004 to 1023 at 62d2cf4.
test("thali: web's box, loop and keyframes", () => {
  assert.deepEqual([THALI_RATIO, THALI_MAX_HEIGHT, thaliMotion.loop, thaliMotion.out], [295 / 348, 248, 6000, [0.85, 0.95]]);
  assert.deepEqual(thaliMotion.plate, { from: 0.025, peak: 0.0833, rest: 0.1083, small: 0.55, big: 1.03, turn: -25, origin: "50% 58.3%" });
  assert.deepEqual(Object.entries(thaliMotion.dishes).map(([n, d]) => [n, d.from, d.peak, d.rest, d.origin]), [
    ["rotis", 0.1167, 0.1633, 0.1833, "25.9% 69.1%"], ["rice", 0.1533, 0.2, 0.22, "58.9% 76.6%"], ["dal", 0.19, 0.2367, 0.2567, "34.7% 38.9%"],
    ["paneer", 0.2267, 0.2733, 0.2933, "65.3% 38.9%"], ["raita", 0.2633, 0.31, 0.33, "78.7% 59.4%"], ["salad", 0.3, 0.3467, 0.3667, "47.3% 57.1%"],
  ]);
  assert.deepEqual([thaliMotion.dish, thaliMotion.steam], [{ small: 0.2, big: 1.1 }, { from: 0.3783, rest: 0.495, drop: 12 }]);
});

test("thali: each step between two keyframes is eased as CSS does, and the ranges only go forward", () => {
  const t = track([[0, 0], [0.5, 0], [0.6, 1], [1, 1]]);
  assert.ok(t.inputRange.every((v, i) => i === 0 || v > t.inputRange[i - 1]), "inputs rise");
  assert.equal(t.inputRange.length, t.outputRange.length);
  const at = (x: number) => t.outputRange[t.inputRange.findIndex((v) => Math.abs(v - x) < 1e-9)];
  assert.deepEqual([at(0), at(0.5), at(0.6), at(1)], [0, 0, 1, 1]);
  assert.ok(at(0.55) > 0.75 && at(0.55) < 0.85, `CSS ease is past three quarters at the half of a step: ${at(0.55)}`);   // cubic-bezier(.25,.1,.25,1) at 0.5 is 0.80
});

test("thali: seven pictures and three wisps of steam; standing still it is whole", () => {
  const h = renderToStaticMarkup(React.createElement(InkMotionProvider, { still: true }, React.createElement(Thali, { height: 248 })));
  for (const n of ["p", "rotis", "rice", "dal", "paneer", "raita", "salad", "steam"]) assert.ok(h.includes(`data-testid="thali-${n}"`), n);
  assert.equal((h.match(/<path /g) ?? []).length, 3);
  assert.ok(h.includes("A thali from our kitchen") && h.includes("height:248px") && !h.includes("opacity:0"));
  assert.ok(Math.abs(248 * THALI_RATIO - 210.23) < 0.01);
});

test("thali: the pictures are web's own bytes (app/public/brand/thali at 62d2cf4)", () => {
  const md5 = (f: string) => crypto.createHash("md5").update(fs.readFileSync(path.join(__dirname, "..", "..", "assets", "brand", "thali", f))).digest("hex").slice(0, 10);
  assert.deepEqual(["p", "rotis", "rice", "dal", "paneer", "raita", "salad"].map((n) => md5(`${n}.png`)), ["9848fc7a9e", "76c1f995af", "3db012a743", "23e361f22c", "9d3a01f44b", "a3d7163fc9", "5d88ba12f0"]);
});
