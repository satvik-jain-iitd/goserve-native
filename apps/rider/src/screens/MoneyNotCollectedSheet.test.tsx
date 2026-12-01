import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
const RN = require("react-native");

// Modal is a portal and renders nothing in SSR; show its children inline for the test.
(RN as any).Modal = ({ children }: any) => React.createElement(React.Fragment, null, children);
const MoneyNotCollectedSheet = require("./MoneyNotCollectedSheet").default;

const base = { short: "#B3", amount: "Rs 320", onSubmit: () => {}, onClose: () => {} };

test("MoneyNotCollectedSheet: renders title, order, reasons and buttons", () => {
  const html = renderToStaticMarkup(React.createElement(MoneyNotCollectedSheet, base));
  assert.ok(html.includes("Money not collected"));
  assert.ok(html.includes("#B3") && html.includes("Rs 320"));
  for (const r of ["Says it is already paid", "Will pay later", "Did not have the money", "Other"]) assert.ok(html.includes(r));
  assert.ok(html.includes("Not collected") && html.includes("Go back"));
});

test("MoneyNotCollectedSheet: shows error line", () => {
  const html = renderToStaticMarkup(React.createElement(MoneyNotCollectedSheet, { ...base, error: "Could not save. Try again." }));
  assert.ok(html.includes("Could not save. Try again."));
});

test("MoneyNotCollectedSheet: submit button disabled before a reason is picked", () => {
  const html = renderToStaticMarkup(React.createElement(MoneyNotCollectedSheet, base));
  assert.ok(/disabled|aria-disabled="true"/.test(html));
});
