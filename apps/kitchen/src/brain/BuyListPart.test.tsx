// 10-S18: tomorrow's buy list on the kitchen Today tab (QA's pick, 12 Dec: rows grouped by vendor).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { BuyListChose, VendorPick } from "@goserve/brain";
import { BuyListPart, buyListRows } from "./BuyListPart";
import { KitchenScreen } from "../screens/KitchenScreen";
import type { KitchenGateState } from "../screens/KitchenGate";

const chose: BuyListChose = {
  lines: [
    { item: "toor dal", buyBase: 20000, baseUnit: "g", packs: 2, basis: "plan" },
    { item: "milk", buyBase: 1500, baseUnit: "ml", packs: 3, basis: "history" },
    { item: "eggs", buyBase: 30, baseUnit: "pc", packs: 1, basis: "plan" },
  ],
  needsCount: ["ghee"],
  noBasis: [],
};
const vendors: Record<string, VendorPick> = {
  "toor dal": { vendor: "Vendor B", pricePerBase: 0.12, boughtAt: "2026-12-10T08:00:00Z" },
  milk: { vendor: null, reason: "no recent vendor" },
  ghee: { vendor: "Vendor B", pricePerBase: 0.6, boughtAt: "2026-12-10T08:00:00Z" },
};

test("a line shows the item, the amount and the vendor", () => {
  assert.deepEqual(buyListRows(chose, vendors), [
    { item: "Toor dal", amount: "20 kg", vendor: "Vendor B" },
    { item: "Milk", amount: "1.5 l", vendor: null },
    { item: "Eggs", amount: "30 pc", vendor: null },
    { item: "Ghee", countIt: true, vendor: "Vendor B" },
  ]);
});

test("a count row has no amount; it sits at the end of its vendor's group", () => {
  const out = renderToStaticMarkup(<BuyListPart rows={buyListRows(chose, vendors)} />);
  for (const w of ["Buy from Vendor B", "Toor dal", "20 kg", "Count ghee", "No vendor yet", "Milk", "1.5 l"]) assert.ok(out.includes(`>${w}<`), w);
  const at = (w: string) => out.indexOf(`>${w}<`);
  assert.ok(at("Buy from Vendor B") < at("Toor dal") && at("Toor dal") < at("Count ghee") && at("Count ghee") < at("No vendor yet"));
});

test("no answer draws nothing; an empty list says so", () => {
  assert.equal(buyListRows(null, {}), null);
  assert.equal(renderToStaticMarkup(<BuyListPart rows={null} />), "");
  const empty = renderToStaticMarkup(<BuyListPart rows={buyListRows({ lines: [], needsCount: [], noBasis: [] }, {})} />);
  assert.match(empty, />Tomorrow&#x27;s buy list</);
  assert.match(empty, />Nothing to buy\.</);
});

const gate: KitchenGateState = {
  kitchenId: "k1", name: "Patna Central Kitchen", open: true, opensAt: "00:00", closesAt: "23:59",
  lat: 25.612, lng: 85.1215, email: "chef@goserve.in", flipOpen: async () => {}, retry: () => {}, signOut: () => {},
};
const today = (buyList?: ReturnType<typeof buyListRows>) =>
  renderToStaticMarkup(<KitchenScreen gate={gate} initialOrders={[]} initialTab="kitchen" buyList={buyList} />);

test("Today tab: the buy list sits at the bottom, and nothing else moves; null draws nothing", () => {
  const before = today();
  assert.equal(today(null), before);
  const rows = buyListRows(chose, vendors);
  const part = renderToStaticMarkup(<BuyListPart rows={rows} />);
  const after = today(rows);
  assert.ok(after.indexOf(part) > after.indexOf("Send feedback"), "under Send feedback");
  assert.equal(after.replace(part, ""), before, "every other part is the same");
});
