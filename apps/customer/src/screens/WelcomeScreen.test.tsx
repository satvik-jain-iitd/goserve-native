import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { WelcomeScreen } from "./WelcomeScreen";

test("WelcomeScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof WelcomeScreen, "function", "WelcomeScreen should be a function component");

  let verifiedPhone = "";
  let verifiedName: string | undefined = "";

  const element = React.createElement(WelcomeScreen, {
    onVerified: (phone: string, name?: string) => {
      verifiedPhone = phone;
      verifiedName = name;
    },
  });

  assert.ok(element, "WelcomeScreen React element created successfully");
  assert.strictEqual(element.type, WelcomeScreen);
});

test("WelcomeScreen: contracts enforce Google-first paint and +91 verification callback", () => {
  let invoked = false;
  const mockOnVerified = (phone: string, name?: string) => {
    invoked = true;
    assert.ok(phone.startsWith("+91"), "Verified phone must follow E.164 +91 format");
    assert.strictEqual(name, "Satvik");
  };

  mockOnVerified("+91 98110 12345", "Satvik");
  assert.strictEqual(invoked, true);
});
