import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import PickupCodeSheet, { LINES } from "./PickupCodeSheet";

const base = { ticket: "T-12", short: "#A7", onFull: () => {}, onClose: () => {} };

test("PickupCodeSheet: idle shows title, order and ticket", () => {
  const html = renderToStaticMarkup(React.createElement(PickupCodeSheet, { ...base, kind: "idle" }));
  assert.ok(html.includes("code"));
  assert.ok(html.includes("4 digit code"));
  assert.ok(html.includes("#A7") && html.includes("T-12"));
});

test("PickupCodeSheet: wrong code shows its error line", () => {
  const html = renderToStaticMarkup(React.createElement(PickupCodeSheet, { ...base, kind: "wrong", line: LINES.wrong }));
  assert.ok(html.includes("That code does not match this order"));
});

test("PickupCodeSheet: done shows handed over state", () => {
  const html = renderToStaticMarkup(React.createElement(PickupCodeSheet, { ...base, kind: "done" }));
  assert.ok(html.includes("Handed over"));
  assert.ok(html.includes("Order #A7 is on the way."));
});
