// F4-S21: one row per decision on the admin Decisions screen, saying who decides it at this kitchen.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SeatRow } from "@goserve/brain";
import { SeatRows } from "./SeatRows";
import { seatRowsOf } from "./seatWords";
import { AdminDecisions } from "../screens/AdminDecisions";

const row = (kind: string, mode: string): SeatRow => ({
  key: `seat:${kind}:k1`, version: 2, created_at: "2026-12-12T04:30:00Z",
  value: { kind, kitchenId: "k1", mode, adviser: "fake-nearest", dailyCap: 500, by: "admin-1", at: "2026-12-12T10:00:00+05:30" },
});
const rows = seatRowsOf([row("rider_choice", "shadow"), row("ready_time", "decide")], "k1");

test("no rows keeps today's Rules row", () => {
  assert.equal(renderToStaticMarkup(<SeatRows rows={null} />), "");
  const html = renderToStaticMarkup(<AdminDecisions seats={null} />);
  assert.ok(html.includes("engine-rules"));
  assert.equal(html, renderToStaticMarkup(<AdminDecisions />));
});

test("a shadow row shows its words", () => {
  const html = renderToStaticMarkup(<SeatRows rows={rows} />);
  assert.match(html, /data-testid="seat-rider_choice"[\s\S]*?>Rider choice<[\s\S]*?>The rule decides\. A model watches\.</);
});

test("a decide row shows its words", () => {
  const html = renderToStaticMarkup(<SeatRows rows={rows} />);
  assert.match(html, /data-testid="seat-ready_time"[\s\S]*?>Ready time<[\s\S]*?>A model decides\. The rule is the backup\.</);
});

test("nine rows, one per kind; a kind with no seat: the rule decides", () => {
  const html = renderToStaticMarkup(<SeatRows rows={rows} />);
  assert.equal((html.match(/data-testid="seat-(?!rows")[a-z_]+"/g) ?? []).length, 9);
  assert.match(html, /data-testid="seat-risk"[\s\S]*?>Risk<[\s\S]*?>The rule decides\.</);
  assert.match(html, />Who decides at this kitchen</);
});

test("the Decisions screen: the rows sit under the Rules row, and nothing else moves", () => {
  const before = renderToStaticMarkup(<AdminDecisions />);
  const after = renderToStaticMarkup(<AdminDecisions seats={rows} />);
  const part = renderToStaticMarkup(<SeatRows rows={rows} />);
  assert.ok(after.includes(part), "the rows are drawn whole");
  assert.ok(after.indexOf(part) > after.indexOf("engine-rules"), "under the Rules row");
  assert.equal(after.replace(part, ""), before, "every other part is the same");
});
