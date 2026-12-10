import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
require.cache[modalPath]!.exports = { __esModule: true, default: ({ children }: { children?: React.ReactNode }) => React.createElement(React.Fragment, null, children) };
const { default: FeedbackSheet, CUSTOMER_TOPICS, TEXT_MAX, CUSTOMER_MAX, feedbackLayout } = require("./FeedbackSheet") as typeof import("./FeedbackSheet");
import { ink } from "@goserve/design-system";

const base = { onClose: () => {}, screen: "Home", order: null, send: async () => {} };

test("FeedbackSheet: renders without crashing, no sent card before a send", () => {
  for (const open of [true, false]) {
    const html = renderToStaticMarkup(React.createElement(FeedbackSheet, { ...base, open }));
    assert.ok(!html.includes("Sent. Thank you."));
  }
});

test("FeedbackSheet: exports text limit and four customer topics", () => {
  assert.strictEqual(TEXT_MAX, 300);
  assert.deepStrictEqual(CUSTOMER_TOPICS, ["Ordering", "Tracking my order", "Paying the rider", "Something else"]);
});

test("FeedbackSheet (story 2004): Help us improve, one box, no topic list, Close then Send", () => {
  const html = renderToStaticMarkup(React.createElement(FeedbackSheet, { ...base, open: true }));
  const at = ["Help us improve", "How can we improve?", ">Close<", ">Send<"].map((w) => html.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepStrictEqual([...at].sort((a, b) => a - b), at);
  for (const gone of ["What were you doing?", "Tracking my order", "What happened?"]) assert.ok(!html.includes(gone), gone);
  assert.strictEqual(CUSTOMER_MAX, 500, "story 2004: up to 500 letters (a static render drops the box's own attributes)");
  assert.strictEqual(renderToStaticMarkup(React.createElement(FeedbackSheet, { ...base, open: false })), "");
});

test("FeedbackSheet: web's numbers for the pair and the thank-you card", () => {
  const s = feedbackLayout(ink("day"));
  assert.deepStrictEqual([s.pair.gap, s.pair.paddingTop], [12, 16]);
  assert.deepStrictEqual([s.card.left, s.card.right, s.card.bottom, s.card.borderLeftWidth, s.card.borderRadius], [20, 20, 84, 4, 6]);
  assert.strictEqual(s.cardTitle.fontSize, 22);
});
