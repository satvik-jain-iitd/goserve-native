import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { DoorRow } from "@goserve/brain";
import { WrongPins, wrongPinsView } from "./WrongPins";

const dd = (day: number) => String(day).padStart(2, "0");
/** pin (25.617, 85.117); 3 fixes at (stopLat, 85.117) in the last 20 seconds; Arriving doorMin minutes before Delivered. */
const row = (orderId: string, customerKey: string, day: number, stopLat: number, doorMin?: number): DoorRow => {
  const deliveredAt = `2026-12-${dd(day)}T13:05:00+05:30`;
  return {
    orderId, customerKey, pin: { lat: 25.617, lng: 85.117 }, deliveredAt,
    fixes: ["13:04:40", "13:04:50", "13:05:00"].map((hms) => ({ at: `2026-12-${dd(day)}T${hms}+05:30`, lat: stopLat, lng: 85.117 })),
    arrivingAt: doorMin === undefined ? null : new Date(new Date(deliveredAt).getTime() - doorMin * 60000).toISOString(),
  };
};
const many = (n: number, customerKey: string, stopLat: number, doorMin?: number) =>
  Array.from({ length: n }, (_, i) => row(`${customerKey}-o${i + 1}`, customerKey, 1 + (i % 28), stopLat, doorMin));

test("each wrong pin reads gap, orders and door minutes", () => {
  const v = wrongPinsView([...many(6, "c1", 25.61772, 4), ...many(3, "c2", 25.61772)]);
  assert.equal(v.items.length, 2);
  assert.equal(v.items[0].second, "80 m from the pin · 6 orders · 4 min at the door");
  assert.equal(v.items[1].second, "80 m from the pin · 3 orders");
});

test("the count line", () => {
  assert.equal(wrongPinsView([...many(37, "good", 25.617), ...many(3, "c1", 25.61772)]).line, "3 of 40 orders ended more than 50 m from the pin");
});

test("no wrong pin", () => {
  const html = renderToStaticMarkup(<WrongPins rows={many(3, "good", 25.617)} />);
  assert.ok(html.includes("No pin looks wrong"));
  assert.ok(html.includes("Pins that look wrong"));
});

test("no answer renders nothing", () => {
  assert.equal(renderToStaticMarkup(<WrongPins rows={null} />), "");
});

test("the first line is the short order number and nothing personal", () => {
  const rows = [...many(2, "c1", 25.61772), row("3f9a1c2e-77aa-4c1b-9d00-1234567890ab", "c1", 9, 25.61772)];
  assert.equal(wrongPinsView(rows).items[0].first, "No. 3f9a1c2e");
  const html = renderToStaticMarkup(<WrongPins rows={rows} />);
  assert.ok(html.includes("No. 3f9a1c2e"));
  assert.equal(html.includes("c1"), false);
});
