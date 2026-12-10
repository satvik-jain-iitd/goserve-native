import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";

// Static render: test-setup Modal renders nothing, so show its children.
require("react-native").Modal = ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children);

const { default: DoorCodeSheet, switchedOn, doorLayout } = require("./DoorCodeSheet");
const { ink } = require("@goserve/design-system");
const base = { orderId: "o1", short: "#A12", verify: async () => ({ kind: "ok" as const }), onDelivered: () => {}, onClose: () => {} };
const render = (p: object = {}) => renderToStaticMarkup(React.createElement(DoorCodeSheet, { ...base, ...p }));

test("DoorCodeSheet: renders title, lead and order short id", () => {
  const html = render();
  assert.ok(html.includes("Customer"));
  assert.ok(html.includes("#A12"));
  assert.ok(html.includes(">Close<") && !html.includes("✕"), "web's sheet head says Close");
  assert.ok(html.includes("Ask the customer for the 6 digit code on their order screen. Order "), "web at 62d2cf4: 6 digits (story 1942)");
  assert.ok(render({ codeLength: 4 }).includes("Ask the customer for the 4 digit code"), "an order made before story 1942 keeps 4");
  assert.ok(html.includes("Customer&#x27;s code"), "the head");
});

test("DoorCodeSheet: shows switched-on notice only when notice is set", () => {
  assert.ok(render({ notice: true }).includes("switched on now"));
  assert.ok(!render().includes("switched on now"));
  assert.equal(switchedOn(6), "The customer's code is switched on now. Ask the customer for the 6 digit code on their order screen.");
});

test("DoorCodeSheet: Call GoServe button only with support phone", () => {
  assert.ok(render({ supportPhone: "+911234567890" }).includes("Call GoServe"));
  assert.ok(!render().includes("Call GoServe"));
});

test("DoorCodeSheet: web's numbers: the code line keeps two lines free; the call link is 44 high, 14, muted, underlined", () => {
  const s = doorLayout(ink("day"));
  assert.equal(s.line.minHeight, 39.2);
  assert.equal(s.line.color, ink("day").color.mdError);
  assert.equal(s.notice.color, ink("day").color.textMuted);
  assert.deepEqual([s.call.minHeight, s.callText.fontSize, s.callText.textDecorationLine], [44, 14, "underline"]);
});
