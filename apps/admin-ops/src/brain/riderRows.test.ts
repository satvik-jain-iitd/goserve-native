import { test } from "node:test";
import assert from "node:assert/strict";
import { riderRows } from "./riderRows";
import type { RiderNumbers } from "@goserve/brain";

const n = (o: Partial<RiderNumbers> = {}): RiderNumbers => ({
  choices: 40, noRider: 6, oneFree: 22, realChoice: 12, agreed: 9, differed: 3, pickLostMin: 6.5, secondLostMin: 1.5,
  medianShelfWaitS: 300, verdict: "Too few real choices to judge: 12 of 200.", ...o,
});

test("four rows from the numbers", () => {
  assert.deepEqual(riderRows(n()), [
    { label: "Rider choices today", value: "40", testID: "metric-rider-choices" },
    { label: "No rider was free", value: "6", testID: "metric-rider-none" },
    { label: "A real choice", value: "12 of 40", testID: "metric-rider-real" },
    { label: "Second answer agreed", value: "9 of 12", testID: "metric-rider-agreed" },
  ]);
});

test("null gives []", () => {
  assert.deepEqual(riderRows(null), []);
});

test("0 real choices", () => {
  const rows = riderRows(n({ realChoice: 0, agreed: 0, differed: 0 }));
  assert.equal(rows[3].value, "No real choice yet.");
  assert.equal(rows[2].value, "0 of 40");
});
