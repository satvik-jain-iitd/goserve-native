// 12-S14: the packed-bag photo on the customer's order (QA's pick, 12 Dec: one photo under the order, the line "Packed"
// and the time it was packed; no photo draws nothing).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PackPhotoCard, packedAt } from "./PackPhotoCard";
import { PlacedScreen } from "../screens/PlacedScreen";

const photo = { path: "o-1/a.jpg", takenAt: "2026-12-11T07:00:00Z", bagCount: 1, url: "https://t/x" };

test("India clock: 07:00 UTC is 12:30 pm; night and morning", () => {
  assert.equal(packedAt("2026-12-11T07:00:00Z"), "12:30 pm");
  assert.equal(packedAt("2026-12-11T18:45:00Z"), "12:15 am");
  assert.equal(packedAt("2026-12-11T03:05:00Z"), "8:35 am");
});

test("one photo shows with its packed time", () => {
  const html = renderToStaticMarkup(<PackPhotoCard photos={[photo]} />);
  assert.match(html, /aria-label="Photo of your packed bag"/);
  assert.match(html, />Packed at 12:30 pm</);
  assert.match(html, /data-testid="pack-photo-big"/);
});

test("the newest photo is the one shown", () => {
  const html = renderToStaticMarkup(<PackPhotoCard photos={[photo, { ...photo, takenAt: "2026-12-11T07:10:00Z", url: "https://t/y" }]} />);
  assert.match(html, />Packed at 12:40 pm</);
  assert.equal((html.match(/Packed at/g) ?? []).length, 1);
});

test("no photo renders nothing: no empty box, no grey line", () => {
  assert.equal(renderToStaticMarkup(<PackPhotoCard photos={[]} />), "");
  assert.equal(renderToStaticMarkup(<PackPhotoCard photos={null} />), "");
});

test("beside a missing_item tag: the small form", () => {
  const html = renderToStaticMarkup(<PackPhotoCard photos={[photo]} showBesideTag />);
  assert.match(html, /data-testid="pack-photo-small"/);
  assert.match(html, />Packed at 12:30 pm</);
});

const order = {
  id: "o-1", displayId: "0f0f", status: "delivered", createdAt: "2026-12-11T06:00:00Z",
  items: [{ id: "i1", menuItemId: "m1", name: "Veg Thali", quantity: 1, price: 120, isVeg: true, totalItemPrice: 120 }],
  pricing: { itemTotal: 120, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 0, grandTotal: 120 },
  paymentMethod: "cod",
} as never;

test("the order page: left out or no photo, nothing changes; a photo sits under the slip, at the end, and nothing else moves", () => {
  const before = renderToStaticMarkup(<PlacedScreen order={order} />);
  assert.equal(renderToStaticMarkup(<PlacedScreen order={order} packPhotos={null} />), before);
  assert.equal(renderToStaticMarkup(<PlacedScreen order={order} packPhotos={[]} />), before);
  const after = renderToStaticMarkup(<PlacedScreen order={order} packPhotos={[photo]} />);
  const card = renderToStaticMarkup(<PackPhotoCard photos={[photo]} />);
  assert.ok(after.includes(card));
  assert.ok(after.indexOf(card) > after.indexOf("placed-slip"));
  assert.equal(after.replace(card, ""), before);
});
