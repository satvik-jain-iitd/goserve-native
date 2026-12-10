import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { RING_EVERY_MS, startRing, type RingNative } from "./index";

test("kitchen ring: web's 4 s, started on the phone and stopped by the returned stop", () => {
  const calls: string[] = [];
  const n: RingNative = { start: (ms) => { calls.push(`start:${ms}`); return true; }, stop: () => calls.push("stop"), once: () => true };
  assert.equal(RING_EVERY_MS, 4000);
  const stop = startRing(undefined, n);
  assert.ok(stop);
  stop!();
  assert.deepEqual(calls, ["start:4000", "stop"]);
});

test("kitchen ring: nothing to ring with (a browser, a test, an iPhone for now) answers null and never throws", () => {
  assert.equal(startRing(4000, null), null);
  assert.equal(startRing(4000, { start: () => false, stop() {}, once: () => false }), null);
  assert.equal(startRing(4000, { start: () => { throw new Error("gone"); }, stop() {}, once: () => false }), null);
});
