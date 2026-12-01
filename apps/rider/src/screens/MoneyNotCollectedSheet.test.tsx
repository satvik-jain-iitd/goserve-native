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
  assert.ok(html.includes(">Close<"), "web's sheet head says Close");
  assert.ok(html.includes(". Why? Pick one."));
  assert.ok(html.indexOf(">Not collected<") > 0 && html.indexOf(">Not collected<") < html.indexOf(">Go back<"), "red on the left, Go back on the right");
});

test("sheets: no hard-coded colours and no `as any` on tokens", () => {
  const fs = require("node:fs"), path = require("node:path");
  for (const f of ["MoneyNotCollectedSheet.tsx", "DoorCodeSheet.tsx"]) {
    const src = fs.readFileSync(path.join(__dirname, f), "utf8");
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|: any\b|as any\b/.test(src), f);
  }
});

test("MoneyNotCollectedSheet: shows error line", () => {
  const html = renderToStaticMarkup(React.createElement(MoneyNotCollectedSheet, { ...base, error: "Could not save. Try again." }));
  assert.ok(html.includes("Could not save. Try again."));
});

test("MoneyNotCollectedSheet: submit button disabled before a reason is picked", () => {
  const html = renderToStaticMarkup(React.createElement(MoneyNotCollectedSheet, base));
  assert.ok(/disabled|aria-disabled="true"/.test(html));
});
