import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { PickupCodeSheet, LINES } from "./PickupCodeSheet";

const base = { ticket: "2 × Ghar Ki Veg Thali", short: "GS-R1", onFull: () => {}, onClose: () => {} };
const html = (props: Partial<React.ComponentProps<typeof PickupCodeSheet>>) =>
  renderToStaticMarkup(React.createElement(PickupCodeSheet, { ...base, kind: "idle", ...props }));

test("PickupCodeSheet: idle shows web's title and lead, and no error", () => {
  const out = html({});
  assert.match(out, />Rider&#x27;s code</);
  assert.match(out, /Ask the rider for the 4 digit code\. Order GS-R1 · 2 × Ghar Ki Veg Thali/);
  assert.doesNotMatch(out, /role="alert"/);
});

test("PickupCodeSheet: each wrong answer shows web's line as an alert", () => {
  assert.equal(LINES.wrong, "That code does not match this order. Ask the rider to read it again.");
  assert.equal(LINES.locked, "Too many wrong codes. This code is locked. Ask your admin to hand this order over.");
  assert.equal(LINES.net, "We could not check the code. Check your internet and type it again.");
  assert.equal(LINES.off, "The hand-over code is switched off now. The rider can tap Picked up, as before.");
  assert.match(html({ kind: "wrong", line: LINES.wrong }), /role="alert"[^>]*>That code does not match this order/);
});

test("PickupCodeSheet: a locked code cannot be typed", () => {
  assert.match(html({ kind: "locked", line: LINES.locked }), /<input[^>]*(readonly|disabled)/i);
  assert.doesNotMatch(html({}), /<input[^>]*(readonly|disabled)/i);
});

test("PickupCodeSheet: done shows web's handed-over words and no boxes", () => {
  const out = html({ kind: "done" });
  assert.match(out, />Handed over</);
  assert.match(out, />Given to the rider</);
  assert.match(out, /Order GS-R1 is on the way\./);
  assert.doesNotMatch(out, /<input/);
});
