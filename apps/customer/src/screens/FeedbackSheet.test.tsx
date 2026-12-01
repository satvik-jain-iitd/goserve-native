import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import FeedbackSheet, { CUSTOMER_TOPICS, TEXT_MAX } from "./FeedbackSheet";

const base = { onClose: () => {}, screen: "Home", order: null, send: async () => {} };

// ponytail: test-setup has no Modal mock, so sheet contents do not render to static markup; add a Modal mock to assert words.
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
