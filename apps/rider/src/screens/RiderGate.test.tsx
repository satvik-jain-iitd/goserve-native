import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RiderGate } from "./RiderGate";

test("RiderGate: component instantiates cleanly as React component", () => {
  const element = React.createElement(RiderGate, {
    children: (gate) => React.createElement("div", null, `Rider: ${gate.name}`),
  });
  assert.ok(element);
  assert.equal(element.type, RiderGate);
});

test("RiderGate: renders authorized gate child with rider name and duty online state", () => {
  const html = renderToStaticMarkup(
    React.createElement(RiderGate, {
      initialName: "Raju Kumar",
      initialOnline: true,
      testID: "test-rider-gate",
      children: (gate) =>
        React.createElement(
          "div",
          null,
          `Online: ${gate.online}, Rider: ${gate.name}, Phone: ${gate.phone}`
        ),
    })
  );

  assert.ok(html.includes("test-rider-gate"), "Must render testID");
  assert.ok(html.includes("Raju Kumar"), "Must render rider name");
  assert.ok(html.includes("Online: true"), "Must render online status");
  assert.ok(html.includes("+91 98110 99887"), "Must render rider phone");
});
