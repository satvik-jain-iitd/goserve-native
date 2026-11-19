import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KitchenGate } from "./KitchenGate";

test("KitchenGate: component instantiates cleanly as React component", () => {
  const element = React.createElement(KitchenGate, {
    children: (gate) => React.createElement("div", null, `Kitchen: ${gate.name}`),
  });
  assert.ok(element);
  assert.equal(element.type, KitchenGate);
});

test("KitchenGate: renders authorized gate child with kitchen name and open state", () => {
  const html = renderToStaticMarkup(
    React.createElement(KitchenGate, {
      initialName: "Central Hub #1",
      initialOpen: true,
      testID: "test-kitchen-gate",
      children: (gate) =>
        React.createElement(
          "div",
          null,
          `Open: ${gate.open}, Hub: ${gate.name}, Hours: ${gate.opensAt} - ${gate.closesAt}`
        ),
    })
  );

  assert.ok(html.includes("test-kitchen-gate"), "Must render testID");
  assert.ok(html.includes("Central Hub #1"), "Must render kitchen name");
  assert.ok(html.includes("Open: true"), "Must render open state");
  assert.ok(html.includes("11:00 AM - 11:00 PM"), "Must render operating hours");
});
