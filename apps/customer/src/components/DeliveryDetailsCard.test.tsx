import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DeliveryDetailsCard } from "./DeliveryDetailsCard";

test("DeliveryDetailsCard: component instantiates cleanly as React component", () => {
  const element = React.createElement(DeliveryDetailsCard, {
    phone: "9876543210",
    addressText: "Near Metro Pillar 42, Vikas Marg, New Delhi 110092",
    onChangeAddress: () => {},
    note: "",
    onChangeNote: () => {},
  });
  assert.ok(element);
  assert.equal(element.type, DeliveryDetailsCard);
});

test("DeliveryDetailsCard: renders phone, address text, and note placeholder", () => {
  let noteState = "less spicy";
  const html = renderToStaticMarkup(
    React.createElement(DeliveryDetailsCard, {
      phone: "9876543210",
      addressText: "Near Metro Pillar 42, Vikas Marg, New Delhi 110092",
      onChangeAddress: () => {},
      note: noteState,
      onChangeNote: (n) => { noteState = n; },
    })
  );
  assert.ok(html.includes("9876543210"), "Must render rider phone");
  assert.ok(html.includes("The rider calls you on"), "Must render rider phone label");
  assert.ok(html.includes("Near Metro Pillar 42"), "Must render address text");
  assert.ok(html.includes("Deliver to"), "Must render Deliver to label");
  assert.ok(html.includes("10 / 200"), "Must render character count for 10-char note");
});

test("DeliveryDetailsCard: renders distance when farKm is provided", () => {
  const html = renderToStaticMarkup(
    React.createElement(DeliveryDetailsCard, {
      phone: "9876543210",
      addressText: "Connaught Place, New Delhi",
      farKm: 6.2,
      onChangeAddress: () => {},
      note: "",
      onChangeNote: () => {},
    })
  );
  assert.ok(html.includes("6.2 km from your current location"), "Must render farKm distance string");
});
