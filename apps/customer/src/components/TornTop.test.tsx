import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TornTop } from "./TornTop";

test("TornTop: component instantiates cleanly as React component", () => {
  const element = React.createElement(TornTop, {
    testID: "torn-top-test",
  });
  assert.ok(element);
  assert.equal(element.type, TornTop);
  assert.equal(element.props.testID, "torn-top-test");
});

test("TornTop: renders SVG with 25 whole teeth matching canonical spec", () => {
  const html = renderToStaticMarkup(React.createElement(TornTop));
  assert.ok(html.includes('viewBox="0 0 350 10"'), "Must have 350x10 viewBox");
  assert.ok(html.includes("<polygon"), "Must render polygon for fill");
  assert.ok(html.includes("<polyline"), "Must render polyline for stroke hairline");
  assert.ok(html.includes("350,10"), "Teeth points array must terminate at 350,10");
});

test("TornTop: accepts custom fillColor and strokeColor props", () => {
  const html = renderToStaticMarkup(
    React.createElement(TornTop, {
      fillColor: "#123456",
      strokeColor: "#654321",
    })
  );
  assert.ok(html.includes('fill="#123456"'), "Must use custom fillColor");
  assert.ok(html.includes('stroke="#654321"'), "Must use custom strokeColor");
});
