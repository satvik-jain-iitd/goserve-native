import { test } from "node:test";
import assert from "node:assert/strict";
import { LATER_SLOT_LINE, laterSlotFields, laterSlotLine } from "./laterSlot";

test("a slot adds deliver_from", () => {
  assert.deepEqual(laterSlotFields("2026-12-11T14:00:00+05:30"), { deliver_from: "2026-12-11T14:00:00+05:30" });
});

test("no slot adds nothing", () => {
  const f = laterSlotFields(null);
  assert.deepEqual(f, {});
  assert.equal("deliver_from" in f, false);
});

test("the refusal line", () => {
  assert.equal(laterSlotLine("slot_not_open"), LATER_SLOT_LINE);
  assert.equal(LATER_SLOT_LINE, "That time is no longer open. Please pick another.");
  assert.equal(laterSlotLine("zone_closed"), null);
});
