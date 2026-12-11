// A5-S27: the live card reads first, then draws; each star tap and tag tap saves (web RateCard.tsx:11-35, origin/main d7bd1305).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { liveBrain } from "@goserve/api-client";
type MyRatingTags = liveBrain.MyRatingTags;
import { RateCardFrom, RateCardLive, loadRate, saveTagPick } from "./RateCardLive";
import { PlacedScreen } from "../screens/PlacedScreen";

const pressed = (html: string) => (html.match(/aria-selected="true"/g) ?? []).length;
const answer: MyRatingTags = { food: 2, rider: null, hasRider: true, foodTags: ["cold"], riderTags: [] };

test("nothing before the read: the first draw is empty", () => {
  const never = () => new Promise<MyRatingTags | null>(() => {});
  assert.equal(renderToStaticMarkup(<RateCardLive orderId="o-1" hadRider read={never} />), "");
});

test("the loaded card: 2 food stars and Food was cold picked; the head stays empty as on web", async () => {
  const start = await loadRate("o-1", true, async () => answer);
  assert.deepEqual(start, { food: 2, rider: null, hasRider: true, foodTags: ["cold"], riderTags: [], loadFailed: false });
  const html = renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} />);
  assert.equal(pressed(html), 3, "2 stars and 1 tag");
  assert.match(html, /aria-selected="true"[^>]*>(?:(?!<\/button>).)*Food was cold/s);
  assert.match(html, />Rider</);
  assert.doesNotMatch(html, /Saved|Not loaded/);
});

test("a failed read: empty stars, the rows of hadRider, Not loaded", async () => {
  for (const read of [async () => null, async () => { throw new Error("down"); }]) {
    const start = await loadRate("o-1", false, read);
    assert.deepEqual(start, { food: null, rider: null, hasRider: false, foodTags: [], riderTags: [], loadFailed: true });
    const html = renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} />);
    assert.equal(pressed(html), 0);
    assert.match(html, />Not loaded</);
    assert.doesNotMatch(html, />Rider</);
  }
});

test("a tag tap: true keeps the new list; null or a refusal brings the old list back", async () => {
  const calls: unknown[][] = [];
  const ok = async (...a: unknown[]) => { calls.push(a); return true as const; };
  assert.deepEqual(await saveTagPick("o-1", "food", ["cold"], ["cold", "taste"], ok), { tags: ["cold", "taste"], failed: false });
  assert.deepEqual(calls, [["o-1", "food", ["cold", "taste"]]]);
  for (const bad of [async () => null, async () => ({ refused: "no" }), async () => { throw new Error("x"); }]) {
    assert.deepEqual(await saveTagPick("o-1", "food", ["cold"], ["cold", "taste"], bad as never), { tags: ["cold"], failed: true });
  }
});

const order = (status: "delivered" | "preparing") => ({
  id: "o-1", displayId: "0f0f", status, createdAt: "2026-12-11T06:00:00Z", riderName: "Ravi",
  items: [{ id: "i1", menuItemId: "m1", name: "Veg Thali", quantity: 1, price: 120, isVeg: true, totalItemPrice: 120 }],
  pricing: { itemTotal: 120, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 0, grandTotal: 120 },
  paymentMethod: "cod",
}) as never;

test("the order page: left out, nothing changes; given, a delivered order draws the card under the slip", async () => {
  const start = await loadRate("o-1", true, async () => answer);
  for (const st of ["delivered", "preparing"] as const) {
    const before = renderToStaticMarkup(<PlacedScreen order={order(st)} />);
    const after = renderToStaticMarkup(<PlacedScreen order={order(st)} rate={{ start }} />);
    if (st === "preparing") { assert.equal(after, before, "only a delivered order is rated"); continue; }
    const card = renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} />);
    assert.ok(after.includes(card), "the card is drawn whole");
    assert.ok(after.indexOf(card) > after.indexOf("placed-slip"), "under the slip");
    assert.equal(after.replace(card, ""), before, "every other part is the same");
  }
  assert.equal(renderToStaticMarkup(<RateCardLive orderId="o-1" hadRider start={start} />), renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} />));
});
