// P-02: the moving line of a working button (CR-0095; web look.css 24, ui.css 1355 to 1359 at b91fcdf).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { Animated, Easing } from "react-native";
import { BusyBar, busyBarLayout, runBusy } from "./BusyBar";
import { busyFill } from "./InkLanding";
import { InkMotionProvider } from "./InkMotion";

test("4 tall, yellow, on the foot from the left, Day and Night, with no round end", () => {
  for (const theme of ["day", "night"] as const) {
    assert.deepEqual(busyBarLayout(ink(theme)), { position: "absolute", left: 0, right: 0, bottom: 0, height: 4, backgroundColor: "#ffde59" });
  }
});

test("motion off: the first draw stands at 90 %; motion on: it starts at nothing and fills to 90 % in 3 s", () => {
  const still = renderToStaticMarkup(<InkMotionProvider still><BusyBar /></InkMotionProvider>);
  assert.ok(still.includes("scaleX(0.9)"), still);
  const moving = renderToStaticMarkup(<BusyBar />);
  assert.ok(moving.includes("scaleX(0)"), moving);
  assert.deepEqual(busyFill(false), { from: 0, to: 0.9, duration: 3000 });
  assert.deepEqual(busyFill(true), { from: 0.9, to: 0.9, duration: 0 });
});

test("it takes no touch, has no role and is hidden from the screen reader", () => {
  const html = renderToStaticMarkup(<BusyBar />);
  assert.ok(html.includes('aria-hidden="true"'));
  assert.ok(!html.includes("role="));
  assert.ok(/pointer-events:\s*none|r-pointerEvents/.test(html), html);
});

test("one run: calm stands at 90 % with no motion; else web's 3 s and curve", () => {
  const real = Animated.timing;
  const calls: { toValue: unknown; duration?: number; easing?: (x: number) => number }[] = [];
  (Animated as { timing: unknown }).timing = (_: unknown, config: (typeof calls)[number]) => { calls.push(config); return { start: () => {} }; };
  try {
    const fill = new Animated.Value(0);
    const read = () => (fill as unknown as { __getValue: () => number }).__getValue();
    runBusy(fill, true);
    assert.deepEqual([read(), calls.length], [0.9, 0]);
    runBusy(fill, false);
    assert.deepEqual([read(), calls.length, calls[0].toValue, calls[0].duration], [0, 1, 0.9, 3000]);
    for (const x of [0.2, 0.5, 0.8]) assert.equal(calls[0].easing!(x), Easing.bezier(0.1, 0.7, 0.3, 1)(x));
  } finally { (Animated as { timing: unknown }).timing = real; }
});

test("drawn: it grows from the left, with no round end", () => {
  const html = renderToStaticMarkup(<BusyBar />);
  assert.ok(html.includes("transform-origin:left") && !html.includes("radius"), html);
});

