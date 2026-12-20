import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { StartScreen, startLayout } from "./StartScreen";

const html = (p: Partial<React.ComponentProps<typeof StartScreen>> = {}) => renderToStaticMarkup(React.createElement(StartScreen, { ...p }));

// Web 4142eb3b (CR-0005): every open shows the GoServe name on the page colour, never the pin and ring.
test("StartScreen: the GoServe name, a Loading status, and no pin or ring", () => {
  const h = html();
  assert.ok(h.includes('data-testid="start-screen"'));
  assert.ok(h.includes('aria-label="GoServe"'), "the name");
  assert.ok(h.includes('aria-label="Loading"'), "a screen reader hears Loading");
  assert.ok(!h.includes("ActivityIndicator") && !h.includes('role="progressbar"'), "no ring");
});

test("StartScreen: the name is 62% of the width, 300 at most (web ui.css .ui-start > .ui-lockup)", () => {
  assert.equal(Math.round(startLayout(412).name.width * 100) / 100, 255.44);
  assert.equal(startLayout(600).name.width, 300);
  assert.equal(startLayout(600).name.height, 300 / 7);
});
