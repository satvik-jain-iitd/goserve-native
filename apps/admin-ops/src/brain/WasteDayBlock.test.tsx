import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { Text } from "react-native";
import { renderToStaticMarkup } from "react-dom/server";
import type { WasteDay, WasteDayRow } from "@goserve/brain";
import { WasteDayBlock, wasteRowWords } from "./WasteDayBlock";
import { adminLayout } from "../screens/adminLayout";

const { ink } = require("@goserve/design-system");
const a = adminLayout(ink("day"));

const row = (o: Partial<WasteDayRow>): WasteDayRow => ({
  dishId: "d-dal", dishName: "Dal Tadka", carriedIn: 0, cooked: 40, sold: 31, lost: 0, left: 6, went: "thrown", there: 40, countedLeft: 6,
  notExplained: 3, share: 0.15, note: null, check: { state: "ok", words: null },
  money: { leftPaise: 22800, lostPaise: 0, totalPaise: 22800, note: null }, ...o,
});
const rice = row({ dishId: "d-rice", dishName: "Jeera Rice", cooked: 50, sold: 48, left: 2, there: 50, countedLeft: 2, notExplained: 0,
  money: { leftPaise: 4400, lostPaise: 0, totalPaise: 4400, note: null } });
const day = (o: Partial<WasteDay> = {}): WasteDay => ({
  kitchenId: "k1", day: "2026-12-03", ruleVersion: "waste_ledger@1", rows: [row({}), rice], there: 90, countedLeft: 8, share: 0.082,
  goalMet: false, lostPaise: 27200, notCounted: 0, part: false, note: null, ...o,
});
const html = (d: WasteDay | null) => renderToStaticMarkup(<WasteDayBlock day={d} />);

test("the costliest dish is the first row", () => {
  const h = html(day());
  assert.ok(h.indexOf("Dal Tadka") < h.indexOf("Jeera Rice"));
  assert.ok(h.includes("40 cooked · 31 sold · 6 left"));
  assert.ok(h.includes("Rs 228"));
  assert.ok(h.includes("Waste today"));
});

test("a check row says why in full ink", () => {
  const h = html(day({ rows: [row({ check: { state: "check", words: "7 plates not explained" } })] }));
  assert.ok(h.includes(renderToStaticMarkup(<Text style={a.rowLabel}>7 plates not explained</Text>)));
  assert.ok(!h.includes(renderToStaticMarkup(<Text style={a.rowSubMono}>7 plates not explained</Text>)));
});

test("the tile shows the share and the goal", () => {
  const h = html(day());
  assert.ok(h.includes("8.2% left over"));
  assert.ok(h.includes("Goal: under 8%"));
});

test("no cost says so", () => {
  const h = html(day({ rows: [row({ money: { leftPaise: null, lostPaise: null, totalPaise: null, note: "cost not set" } })] }));
  assert.ok(h.includes("Cost not set"));
  assert.ok(!h.includes("Rs 0"));
});

test("no table yet is one line", () => {
  const h = html(null);
  assert.ok(h.includes("No counts yet"));
  assert.ok(!h.includes("left over") && !h.includes("Goal"));
});

test("a day with no count cannot be counted", () => {
  assert.ok(html(day({ rows: [], share: null, goalMet: null, note: "cannot be counted" })).includes("Cannot be counted"));
});

test("row words for carried, lost and not counted plates", () => {
  assert.equal(wasteRowWords(row({ carriedIn: 4, lost: 2 })), "4 carried in · 40 cooked · 31 sold · 2 lost · 6 left");
  assert.equal(wasteRowWords(row({ cooked: null, left: null, sold: 12, note: "not counted" })), "Not counted · 12 sold");
});
