// 12-S22: the words of the photo share. Counts only; no answer is never shown as 0.
import { test } from "node:test";
import assert from "node:assert/strict";
import { packShareWords } from "./packShareWords";

test("the share in one line", () => {
  assert.equal(packShareWords({ handed: 10, withPhoto: 7, skipped: 3, none: 0, share: 0.7 }), "7 of 10 handed-over orders had a fresh photo. 3 skipped.");
});

test("no skip, no skip words", () => {
  assert.equal(packShareWords({ handed: 7, withPhoto: 7, skipped: 0, none: 0, share: 1 }), "7 of 7 handed-over orders had a fresh photo.");
});

test("no handover", () => {
  assert.equal(packShareWords({ handed: 0, withPhoto: 0, skipped: 0, none: 0, share: null }), "No order was handed over.");
});

test("no answer is never 0", () => {
  assert.equal(packShareWords(null), "Not recorded yet");
});
