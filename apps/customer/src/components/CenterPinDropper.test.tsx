import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { CenterPinDropper } from "./CenterPinDropper";

test("CenterPinDropper: renders stationary center pin dropper with SVG viewBox matching origin/main", () => {
  const html = renderToStaticMarkup(<CenterPinDropper />);
  assert.ok(html.includes('viewBox="177 354 60 80"'), "Must contain canonical viewBox");
  assert.ok(html.includes('data-testid="center-pin-dropper"'), "Must render testID");
  assert.ok(html.includes("M207 360"), "Must render canonical pin path coordinates");
  assert.ok(html.includes('opacity="0.3"'), "Stationary shadow opacity must be 0.3");
});

test("CenterPinDropper: renders when isDragging is true with lift motion state", () => {
  const html = renderToStaticMarkup(<CenterPinDropper isDragging={true} />);
  assert.ok(html.includes('viewBox="177 354 60 80"'), "Must contain canonical viewBox");
  assert.ok(html.includes('opacity="0.15"'), "Shadow opacity should lower to 0.15 while dragging");
});

test("CenterPinDropper: applies custom testID and style prop", () => {
  const html = renderToStaticMarkup(
    <CenterPinDropper testID="custom-pin" style={{ zIndex: 999 }} />
  );
  assert.ok(html.includes('data-testid="custom-pin"'), "Must render custom testID");
});
