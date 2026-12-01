import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
require.cache[modalPath]!.exports = { __esModule: true, default: ({ children }: { children?: React.ReactNode }) => React.createElement(React.Fragment, null, children) };
const { CancelSheet } = require("./CancelSheet") as typeof import("./CancelSheet");

const base = { lines: [{ name: "Thali", qty: 2 }, { name: "Roti", qty: 1 }], kitchenName: "GoServe Central Patna", paidOnline: false, onKeep: () => {}, onYes: () => {} };
const html = (p = {}) => renderToStaticMarkup(React.createElement(CancelSheet, { ...base, visible: true, ...p }));

test("CancelSheet: hidden until visible", () => {
  assert.equal(renderToStaticMarkup(React.createElement(CancelSheet, base)), "");
});

test("CancelSheet: says the web words, cash at the door", () => {
  const out = html();
  for (const w of ["Cancel this order?", "The kitchen has not started cooking. You can still cancel.", "Stops", "2 × Thali and 1 × Roti from GoServe Central Patna. No rider comes.", "You pay", "Nothing. You pay at the door, so nothing is charged now.", "After", "To eat, you place a new order. The time starts again."]) assert.ok(out.includes(w), w);
});

test("CancelSheet: paid online says when the money comes back", () => {
  assert.ok(html({ paidOnline: true }).includes("If you paid online, it comes back in 5 to 7 days."));
});

test("CancelSheet: no reason picker and no refund promise; red answer first, safe answer last", () => {
  const out = html();
  for (const gone of ["SELECT A REASON", "refund", "Refund", "Other reason"]) assert.ok(!out.includes(gone), gone);
  assert.ok(out.indexOf("Yes, cancel") < out.lastIndexOf("Keep order"));
});
