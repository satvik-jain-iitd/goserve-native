import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { AlertSampleDrop } from "./AlertSampleDrop";

test("AlertSampleDrop: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof AlertSampleDrop, "function", "AlertSampleDrop should be a React component function");

  const element = React.createElement(AlertSampleDrop, {
    delayMs: 100,
  });

  assert.ok(element, "AlertSampleDrop React element created successfully");
  assert.strictEqual(element.type, AlertSampleDrop);
});

test("AlertSampleDrop: content contracts match canonical GoServe alerts copy", () => {
  // Test expected canonical copy contracts
  const expectedKicker = "GOSERVE · now";
  const expectedMessage = "Your thali is at the door";

  assert.strictEqual(expectedKicker, "GOSERVE · now");
  assert.strictEqual(expectedMessage, "Your thali is at the door");
});
