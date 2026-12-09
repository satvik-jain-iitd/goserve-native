import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { stage } from "../../../../tests/stage";
import WhereToDeliver from "./WhereToDeliver";

const noop = () => {};
const draw = (p: Partial<React.ComponentProps<typeof WhereToDeliver>> = {}) => stage(React.createElement(WhereToDeliver, { served: true, onOther: noop, onCurrent: noop, ...p }));

test("WhereToDeliver: shows title and both buttons", () => {
  const { html } = draw();
  assert.ok(html.includes("Where should we deliver?"));
  assert.ok(html.includes("Use another address"));
  assert.ok(html.includes("Use current location"));
  assert.ok(!html.includes("We do not deliver here yet"));
});

test("WhereToDeliver: not served shows message", () => {
  assert.ok(draw({ served: false }).html.includes("We do not deliver here yet"));
});

test("WhereToDeliver: wires props, the outline first and the filled last, off when not served, must be answered", () => {
  let other = false;
  const s = draw({ served: false, onOther: () => { other = true; } });
  s.press("where-other");
  assert.ok(other);
  assert.equal(s.off("where-current"), true);
  assert.deepEqual(s.order().filter((id) => id !== "where-to-deliver"), ["where-other", "where-current"]);
  // no tap outside closes it: the back is off
  assert.equal(s.modal().visible, true);
});
