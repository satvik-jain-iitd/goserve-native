import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RiderScreen } from "./RiderScreen";

test("RiderScreen: component instantiates cleanly as React component", () => {
  const element = React.createElement(RiderScreen, {
    testID: "test-rider-screen",
  });
  assert.ok(element);
  assert.equal(element.type, RiderScreen);
});

test("RiderScreen: contracts for 3 tabs (Delivery, Today, Me) matching origin/main", () => {
  const html = renderToStaticMarkup(
    React.createElement(RiderScreen, {
      testID: "test-rider-screen",
      gate: {
        riderId: "rider-1",
        name: "Raju Kumar",
        phone: "+91 98110 99887",
        online: true,
        flipOnline: async () => {},
        signOut: () => {},
      },
    })
  );

  assert.ok(html.includes("test-rider-screen"), "Must render testID");
  assert.ok(html.includes("Delivery"), "Must render Delivery tab");
  assert.ok(html.includes("Today"), "Must render Today tab");
  assert.ok(html.includes("Me"), "Must render Me tab");
  assert.ok(html.includes("Raju Kumar"), "Must render rider name");
});
