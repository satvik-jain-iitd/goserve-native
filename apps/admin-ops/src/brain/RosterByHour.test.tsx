import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { RiderLedgerRow, RosterBasis, RosterRow } from "@goserve/brain";
import { RosterByHour, rosterListRows, type RosterDayView } from "./RosterByHour";

const day = "2026-12-12";
const rosterRow = (h: string, riders: number, basis: RosterBasis = "forecast"): RosterRow => ({
  seen: { now: "2026-12-12T03:00:00Z", slot: `${day}T${h}`, open: basis !== "closed", ordersExpected: basis === "forecast" ? 6 : null, tripMin: 20 },
  decision: { chose: { riders, basis, workMin: 0, perRiderMin: 45 }, ruleVersion: "roster@1" },
});
const ledgerRow = (h: string, onlineMin: number): RiderLedgerRow => ({
  slot: `${day}T${h}`, onlineMin, busyMin: 0, trips: 0, ordersReady: 0, ridersOnline: onlineMin / 60, tripsPerRiderHour: null, idleShare: null, hole: null,
});
const view = (o: Partial<RosterDayView> = {}): RosterDayView => ({
  day, roster: [rosterRow("12", 3), rosterRow("13", 4)],
  ledger: { day, rows: [ledgerRow("12", 180), ledgerRow("13", 150)], sessions: 3, openSessions: 0, skippedTrips: 0 },
  verdicts: { [`${day}T12`]: "right", [`${day}T13`]: "short by 1.5" }, dayNumber: 1.6, notes: [], ...o,
});
const html = (v: RosterDayView | null) => renderToStaticMarkup(<RosterByHour view={v} />);

test("the 13:00 row shows need, online and the verdict", () => {
  assert.deepEqual(rosterListRows(view())[1], { slot: "13:00", need: 4, online: 2.5, words: "short by 1.5" });
  const h = html(view());
  for (const w of ["Riders by hour", "13:00", "Need 4 · online 2.5", "short by 1.5", "12:00", "Need 3 · online 3", "right"]) assert.ok(h.includes(w), w);
  assert.ok(h.indexOf("12:00") < h.indexOf("13:00"), "hours in order");
});

test("no online hours shows the need only", () => {
  const v = view({ ledger: null, verdicts: null, dayNumber: null });
  assert.deepEqual(rosterListRows(v).map((r) => r.online), [null, null]);
  const h = html(v);
  assert.ok(h.includes("Online hours are not kept yet"));
  assert.ok(h.includes("Need 3<") && h.includes("Need 4<"));
  assert.ok(!h.includes("online 0"), "a failed read is never shown as 0");
});

test("an hour with no forecast says so", () => {
  const v = view({ roster: [rosterRow("09", 1, "no forecast")], ledger: null, verdicts: null });
  assert.deepEqual(rosterListRows(v), [{ slot: "09:00", need: 1, online: null, words: "no forecast" }]);
  const h = html(v);
  assert.ok(h.includes("Need 1") && h.includes("no forecast"));
});

test("a closed hour says closed", () => {
  assert.equal(rosterListRows(view({ roster: [rosterRow("15", 0, "closed")], verdicts: null }))[0].words, "closed");
});

test("the top line shows the day's number", () => {
  assert.ok(html(view()).includes("1.6 trips per rider hour"));
  assert.ok(html(view({ dayNumber: null })).includes("Trips per rider hour cannot be counted yet"));
});

test("loading, and a day with no open hour", () => {
  assert.ok(html(null).includes("Loading the roster"));
  assert.ok(!/\d/.test(html(null).replace(/<[^>]*>/g, "")), "no number while loading");
  assert.ok(html(view({ roster: [] })).includes("No kitchen is open this day"));
});
