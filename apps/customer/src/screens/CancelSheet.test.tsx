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

test("CancelSheet: hidden until visible", () => {
  assert.equal(renderToStaticMarkup(React.createElement(CancelSheet, {})), "");
});

test("CancelSheet: visible shows the title and every reason", () => {
  const html = renderToStaticMarkup(React.createElement(CancelSheet, { visible: true, onClose: () => {}, onConfirmCancel: () => {} }));
  assert.ok(html.includes("Cancel Order"));
  for (const reason of ["Placed order by mistake", "Need to modify delivery address", "ETA is longer than expected", "Other reason"]) assert.ok(html.includes(reason), reason);
});
