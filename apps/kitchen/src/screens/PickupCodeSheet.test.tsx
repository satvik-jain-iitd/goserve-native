import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { stage } from "../../../../tests/stage";
import { PickupCodeSheet, LINES, codeWords, pickupLayout } from "./PickupCodeSheet";

const base = { ticket: "2 × Ghar Ki Veg Thali", short: "GS-R1", onFull: () => {}, onClose: () => {} };
const html = (props: Partial<React.ComponentProps<typeof PickupCodeSheet>>) =>
  stage(React.createElement(PickupCodeSheet, { ...base, kind: "idle", ...props })).html;

test("PickupCodeSheet: idle shows web's title, Close link and lead (6 digits now; 4 for an older order), and no error", () => {
  const out = html({});
  assert.match(out, />Rider&#x27;s code</);
  assert.match(out, />Close</);
  assert.match(out, /Ask the rider for the 6 digit code\. Order GS-R1 · 2 × Ghar Ki Veg Thali/);
  assert.doesNotMatch(out, /role="alert"/);
  assert.match(html({ codeLength: 4 }), /Ask the rider for the 4 digit code\./);
  assert.equal(codeWords(6), "6 digit code");
});

test("PickupCodeSheet: web's numbers (state kitchen-enter-code at 62d2cf4), Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { codeBoxLayout, sheetLayout } = require("@goserve/ui-components");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), b = codeBoxLayout(t), p = pickupLayout(t), sh = sheetLayout(t);
    assert.deepEqual([b.row.gap, b.row.justifyContent, b.box.maxWidth, b.box.height, b.box.borderWidth, b.box.borderRadius, b.box.borderColor, b.box.backgroundColor], [8, "center", 56, 56, 1, 6, t.color.mdOutlineVariant, t.color.mdSurface]);
    assert.deepEqual([b.boxOn.borderWidth, b.boxOn.borderColor, b.boxBad.borderColor], [2, t.color.mdPrimary, t.color.mdError], "rule 15: the box being typed has a 2 px brand line");
    assert.deepEqual([p.line.minHeight, p.line.fontSize, p.line.color, p.tick.width, p.tick.backgroundColor, p.doneRow.gap], [39.2, 14, t.color.mdError, 44, t.color.mdPrimary, 12]);
    assert.deepEqual([sh.head.marginBottom + sh.sheet.gap, sh.close.minWidth, sh.close.minHeight, sh.closeText.textDecorationLine, sh.lead.fontSize], [16, 44, 44, "underline", 15]);
  }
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
