import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminGate } from "./AdminGate";

test("AdminGate: component instantiates cleanly as React component", () => {
  const element = React.createElement(AdminGate, {
    children: (gate) => React.createElement("div", null, `Admin: ${gate.name}`),
  });
  assert.ok(element);
  assert.equal(element.type, AdminGate);
});

test("AdminGate: renders authorized gate child with admin name and email", () => {
  const html = renderToStaticMarkup(
    React.createElement(AdminGate, {
      initialName: "Satvik Jain",
      initialEmail: "satvik@goserve.in",
      testID: "test-admin-gate",
      children: (gate) =>
        React.createElement(
          "div",
          null,
          `Admin: ${gate.name}, Email: ${gate.email}`
        ),
    })
  );

  assert.ok(html.includes("test-admin-gate"), "Must render testID");
  assert.ok(html.includes("Satvik Jain"), "Must render admin name");
  assert.ok(html.includes("satvik@goserve.in"), "Must render admin email");
});
