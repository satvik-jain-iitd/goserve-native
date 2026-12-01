import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";

// Static render: test-setup Modal renders nothing, so show its children.
require("react-native").Modal = ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children);

const { default: DoorCodeSheet, SWITCHED_ON } = require("./DoorCodeSheet");
const base = { orderId: "o1", short: "#A12", verify: async () => ({ kind: "ok" as const }), onDelivered: () => {}, onClose: () => {} };
const render = (p: object = {}) => renderToStaticMarkup(React.createElement(DoorCodeSheet, { ...base, ...p }));

test("DoorCodeSheet: renders title, lead and order short id", () => {
  const html = render();
  assert.ok(html.includes("Customer"));
  assert.ok(html.includes("4 digit code"));
  assert.ok(html.includes("#A12"));
  assert.ok(html.includes(">Close<") && !html.includes("✕"), "web's sheet head says Close");
  assert.ok(html.includes("Ask the customer for the 4 digit code on their order screen. Order "));
});

test("DoorCodeSheet: shows switched-on notice only when notice is set", () => {
  assert.ok(render({ notice: true }).includes("switched on now"));
  assert.ok(!render().includes("switched on now"));
  assert.ok(SWITCHED_ON.includes("switched on"));
});

test("DoorCodeSheet: Call GoServe button only with support phone", () => {
  assert.ok(render({ supportPhone: "+911234567890" }).includes("Call GoServe"));
  assert.ok(!render().includes("Call GoServe"));
});
