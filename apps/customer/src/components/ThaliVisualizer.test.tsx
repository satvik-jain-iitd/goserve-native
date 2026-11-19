import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ThaliVisualizer } from "./ThaliVisualizer";

test("ThaliVisualizer: component instantiates cleanly as React component function", () => {
  assert.strictEqual(
    typeof ThaliVisualizer,
    "function",
    "ThaliVisualizer should be a function component"
  );

  const element = React.createElement(ThaliVisualizer, { size: 210 });
  assert.ok(element, "ThaliVisualizer React element created successfully");
  assert.equal(element.type, ThaliVisualizer);
});

test("ThaliVisualizer: renders all 7 canonical food layers and 3-path steam SVG", () => {
  const element = React.createElement(ThaliVisualizer, { size: 210 });
  const html = renderToStaticMarkup(element);

  // Check for the 7 canonical layers
  assert.ok(html.includes('class="p"'), "Must render plate layer");
  assert.ok(html.includes('class="rotis"'), "Must render rotis layer");
  assert.ok(html.includes('class="rice"'), "Must render rice layer");
  assert.ok(html.includes('class="dal"'), "Must render dal layer");
  assert.ok(html.includes('class="paneer"'), "Must render paneer layer");
  assert.ok(html.includes('class="raita"'), "Must render raita layer");
  assert.ok(html.includes('class="salad"'), "Must render salad layer");

  // Check for the 3-path rising steam SVG
  assert.ok(html.includes('class="steam"'), "Must render steam container");
  assert.ok(html.includes('viewBox="0 0 295 348"'), "Must have canonical 295x348 viewBox");
  assert.ok(
    html.includes("M102.4 95.6 C93.4 81.1"),
    "Must contain path 1 for rising steam"
  );
  assert.ok(
    html.includes("M147.6 87.6 C138.6 70.6"),
    "Must contain path 2 for rising steam"
  );
  assert.ok(
    html.includes("M192.7 95.6 C183.7 81.1"),
    "Must contain path 3 for rising steam"
  );
});

test("ThaliVisualizer: custom size, style, and testID props pass through cleanly", () => {
  const customStyle = { marginVertical: 10 };
  const customTestID = "custom-thali-test";

  const element = React.createElement(ThaliVisualizer, {
    size: 250,
    style: customStyle,
    testID: customTestID,
  });

  assert.equal(element.props.size, 250);
  assert.deepEqual(element.props.style, customStyle);
  assert.equal(element.props.testID, customTestID);

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("custom-thali-test"), "testID passes through to rendered output");
});
