// P-02: the moving line of a working button (CR-0095; web look.css 24, ui.css 1355 to 1359 at b91fcdf).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { BusyBar, busyBarLayout } from "./BusyBar";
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
