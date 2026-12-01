import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminScreen } from "./AdminScreen";

test("AdminScreen: component instantiates cleanly as React component", () => {
  const element = React.createElement(AdminScreen, {
    testID: "test-admin-screen",
  });
  assert.ok(element);
  assert.equal(element.type, AdminScreen);
});

test("AdminScreen: renders canonical 4 tabs (Orders, City, Numbers, Settings) as web", () => {
  const html = renderToStaticMarkup(
    React.createElement(AdminScreen, {
      testID: "test-admin-screen",
      gate: {
        adminId: "admin-1",
        name: "Satvik Jain",
        email: "satvik@goserve.in",
        signOut: () => {},
      },
    })
  );

  assert.ok(html.includes("test-admin-screen"), "Must render testID");
  assert.ok(html.includes("Orders"), "Must render Orders tab");
  assert.ok(html.includes("City"), "Must render City tab");
  assert.ok(html.includes("Numbers"), "Must render Numbers tab");
  assert.ok(html.includes("Settings"), "Must render Settings tab");
});

test("AdminScreen: settingsInner opens Decisions, Ops, Health and the Payment methods block", async () => {
  const { settingsInner } = await import("./AdminScreen");
  const html = (v: Parameters<typeof settingsInner>[0]) =>
    renderToStaticMarkup(React.createElement(React.Fragment, null, settingsInner(v)));
  assert.ok(html("rules").includes("admin-decisions"));
  assert.ok(html("ops").includes("ops-screen"));
  assert.ok(html("health").includes("health-screen"));
  assert.ok(html("pay").includes("Cash at the door") && !html("pay").includes("Not in the native app yet."));
});
