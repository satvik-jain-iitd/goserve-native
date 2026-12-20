// N-38 (web CR-0033b, daf7a671 App.tsx): the kitchens read behind the location step.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { NO_INTERNET, areaErrorWhile, readArea } from "./areaRead";

test("Try again keeps the line while it reads again; a new place starts clean", () => {
  assert.equal(areaErrorWhile(true, NO_INTERNET), NO_INTERNET);
  assert.equal(areaErrorWhile(false, NO_INTERNET), null);
});

test("readArea: an answer clears the line; a failed read says no internet", async () => {
  assert.equal(await readArea(async () => ({ kind: "none" })), null);
  assert.equal(await readArea(async () => { throw new Error("fetch failed"); }), NO_INTERNET);
  assert.equal(NO_INTERNET, "No internet. Check your internet and try again.");
});
