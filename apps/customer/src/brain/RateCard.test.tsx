// A5-S15: "How was it?" stars on a delivered order, web's frames fbv1 1 and 2 (origin/main d7bd1305 app/src/screens/RateCard.tsx).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RateCard } from "./RateCard";

const noTap = () => {};
const draw = (p: Partial<Parameters<typeof RateCard>[0]>) =>
  renderToStaticMarkup(<RateCard hasRider rows={{}} loadFailed={false} onTap={noTap} {...p} />);
const pressed = (html: string) => (html.match(/aria-selected="true"/g) ?? []).length;

test("two rows with a rider: How was it?, Food, Rider and 10 stars labelled 1 of 5 to 5 of 5", () => {
  const html = draw({});
  const at = ["How was it?", ">Food<", ">Rider<"].map((w) => html.indexOf(w));
  assert.ok(at.every((n) => n >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at, "web's order: head, Food, Rider");
  for (let n = 1; n <= 5; n++) assert.equal(html.split(`aria-label="${n} of 5"`).length - 1, 2, `${n} of 5`);
  assert.equal(pressed(html), 0);
  assert.doesNotMatch(html, /Saved|Not saved|Not loaded|Could not save/);
});

test("food only with no rider", () => {
  const html = draw({ hasRider: false });
  assert.match(html, />Food</);
  assert.doesNotMatch(html, />Rider</);
  assert.equal(html.split('aria-label="1 of 5"').length - 1, 1);
});

test("saved stars show: 4 pressed and the head says Saved", () => {
  const html = draw({ hasRider: false, rows: { food: { shown: 4, saved: 4, busy: false, failed: false } } });
  assert.equal(pressed(html), 4);
  assert.match(html, />Saved ✓</);
});

test("a failed save says so: the last saved stars and the line", () => {
  const html = draw({ rows: { food: { shown: 3, saved: 3, busy: false, failed: true } } });
  assert.equal(pressed(html), 3);
  assert.match(html, />Not saved</);
  assert.match(html, />Could not save\. Tap a star again\.</);
});

test("a failed read says Not loaded; the tag row comes in as children, under the stars", () => {
  const html = draw({ loadFailed: true, children: <i>tags here</i> });
  assert.match(html, />Not loaded</);
  assert.ok(html.indexOf("tags here") > html.lastIndexOf("5 of 5"));
});

test("A5-S27: a failed tag save says Not saved, with no star line", () => {
  const html = draw({ tagFailed: true });
  assert.match(html, />Not saved</);
  assert.doesNotMatch(html, /Could not save/);
});
