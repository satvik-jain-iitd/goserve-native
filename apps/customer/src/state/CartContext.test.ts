// FND-0192: a live order's placed screen read "E2E test, Block A, Connaught Place, Patna" (run 48586736675). The cart
// started with the sample address in live builds too, and its sample city stayed when a real place was chosen.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { MOCK_DELIVERY_ADDRESS } from "@goserve/api-client";
import { startAddress } from "./CartContext";

test("startAddress: a live build starts with no place at all, every word empty, label Other, the no-point 0,0", () => {
  const live = startAddress(true);
  const rec = (a: object) => a as Record<string, unknown>;
  const words = Object.keys(MOCK_DELIVERY_ADDRESS).filter((k) => k !== "label" && typeof rec(MOCK_DELIVERY_ADDRESS)[k] === "string");
  for (const k of words) assert.equal(rec(live)[k], "", k);
  assert.equal(live.label, "Other");
  assert.deepEqual(live.location, { latitude: 0, longitude: 0 });
  assert.ok(!JSON.stringify(live).includes("Patna"), "no sample city");
});

test("startAddress: the sample data keeps the sample address", () => {
  assert.deepEqual(startAddress(false), MOCK_DELIVERY_ADDRESS);
});
