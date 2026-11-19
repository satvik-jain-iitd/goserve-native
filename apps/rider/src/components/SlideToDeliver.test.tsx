import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SlideToDeliver } from "./SlideToDeliver";

test("SlideToDeliver: component instantiates cleanly as React component", () => {
  assert.strictEqual(
    typeof SlideToDeliver,
    "function",
    "SlideToDeliver should be a functional component"
  );

  let confirmed = false;
  const element = React.createElement(SlideToDeliver, {
    onConfirm: () => {
      confirmed = true;
    },
    label: "CONFIRM DELIVERY",
  });

  assert.ok(element, "SlideToDeliver element created");
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("CONFIRM DELIVERY"), "Must render slider label");
  assert.ok(html.includes("<svg"), "Must render branded GoIcon SVG icon inside thumb");
});
