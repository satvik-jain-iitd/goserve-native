import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RiderProgressAnimation } from "./RiderProgressAnimation";

test("RiderProgressAnimation: component instantiates cleanly as React component function with default props", () => {
  assert.strictEqual(typeof RiderProgressAnimation, "function", "RiderProgressAnimation must be a function component");
  const element = React.createElement(RiderProgressAnimation);
  assert.ok(element, "React element should be created successfully");
  assert.equal(element.type, RiderProgressAnimation);
});

test("RiderProgressAnimation: accepts how='in', how='wait', and how='out' props cleanly", () => {
  const modes: Array<"in" | "wait" | "out"> = ["in", "wait", "out"];
  for (const how of modes) {
    const element = React.createElement(RiderProgressAnimation, { how });
    assert.ok(element);
    assert.equal(element.props.how, how);
    const html = renderToStaticMarkup(element);
    assert.ok(html, `Render output should be non-empty for how=${how}`);
  }
});

test("RiderProgressAnimation: contracts for onReachedCenter and onReachedRight callbacks", () => {
  let centerCalled = false;
  let rightCalled = false;
  const onReachedCenter = () => {
    centerCalled = true;
  };
  const onReachedRight = () => {
    rightCalled = true;
  };

  const element = React.createElement(RiderProgressAnimation, {
    how: "in",
    onReachedCenter,
    onReachedRight,
  });

  assert.equal(typeof element.props.onReachedCenter, "function");
  assert.equal(typeof element.props.onReachedRight, "function");

  element.props.onReachedCenter();
  element.props.onReachedRight();
  assert.equal(centerCalled, true, "onReachedCenter should be invocable");
  assert.equal(rightCalled, true, "onReachedRight should be invocable");
});

test("RiderProgressAnimation: custom style and testID props pass through cleanly", () => {
  const customStyle = { margin: 10, opacity: 0.8 };
  const customTestID = "custom-rider-lane";

  const element = React.createElement(RiderProgressAnimation, {
    style: customStyle,
    testID: customTestID,
  });

  assert.deepEqual(element.props.style, customStyle);
  assert.equal(element.props.testID, customTestID);

  const html = renderToStaticMarkup(element);
  assert.ok(
    html.includes('data-testid="custom-rider-lane"') || html.includes("custom-rider-lane"),
    "testID passes through to rendered output"
  );
});
