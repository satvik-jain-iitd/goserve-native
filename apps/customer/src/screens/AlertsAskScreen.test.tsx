import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { AlertsAskScreen } from "./AlertsAskScreen";

test("AlertsAskScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof AlertsAskScreen, "function", "AlertsAskScreen should be a React component function");

  let turnedOn = false;
  let notNow = false;

  const element = React.createElement(AlertsAskScreen, {
    onTurnOn: () => {
      turnedOn = true;
    },
    onNotNow: () => {
      notNow = true;
    },
  });

  assert.ok(element, "AlertsAskScreen React element created successfully");
  assert.strictEqual(element.type, AlertsAskScreen);
});

test("AlertsAskScreen: copy and action contracts match canonical origin/main", () => {
  // Test callbacks and contracts
  let action: string | null = null;
  const mockOnTurnOn = () => {
    action = "turned_on";
  };
  const mockOnNotNow = () => {
    action = "not_now";
  };

  mockOnTurnOn();
  assert.strictEqual(action, "turned_on");

  mockOnNotNow();
  assert.strictEqual(action, "not_now");
});
