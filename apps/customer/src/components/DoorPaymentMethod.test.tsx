import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DoorPaymentMethod, DoorPaymentType } from "./DoorPaymentMethod";

test("DoorPaymentMethod: component instantiates cleanly as React component", () => {
  const element = React.createElement(DoorPaymentMethod, {
    selectedMethod: "upi_door",
    onSelectMethod: () => {},
  });
  assert.ok(element);
  assert.equal(element.type, DoorPaymentMethod);
});

test("DoorPaymentMethod: renders legend and payment options", () => {
  let selected: DoorPaymentType = "upi_door";
  const html = renderToStaticMarkup(
    React.createElement(DoorPaymentMethod, {
      selectedMethod: selected,
      onSelectMethod: (m) => { selected = m; },
    })
  );
  assert.ok(html.includes("How you pay · nothing is charged now"), "Must render canonical legend");
  assert.ok(html.includes("UPI at the door"), "Must render UPI option");
  assert.ok(html.includes("Scan the rider"), "Must render UPI subtext");
  assert.ok(html.includes("Cash at the door"), "Must render Cash option");
});
