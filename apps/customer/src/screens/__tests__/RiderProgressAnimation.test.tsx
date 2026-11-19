import "/Users/satvikjain/Documents/goserve-native/test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { RiderProgressAnimation } from "../RiderProgressAnimation";

test("RiderProgressAnimation: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof RiderProgressAnimation, "function", "RiderProgressAnimation should be a function component");
  const element = React.createElement(RiderProgressAnimation, { progress: 50 });
  assert.ok(element, "RiderProgressAnimation React element created successfully");
});

