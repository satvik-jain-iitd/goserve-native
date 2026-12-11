// 12-S13: the photo step part in the pickup sheet (QA's pick, 12 Dec: Skip left, Take photo right; off draws nothing).
import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { stage } from "../../../../tests/stage";
import type { PackHandoverChose } from "@goserve/brain";
import { PackPhotoStep } from "./PackPhotoStep";
import { PickupCodeSheet } from "../screens/PickupCodeSheet";

const ask: PackHandoverChose = { mode: "ask", answer: "ask_with_skip", showStep: true, skipped: false };
const calls: string[] = [];
const base = { chose: ask, preview: null, bagCount: 1, onTake: () => calls.push("take"), onSkip: () => calls.push("skip"), onBags: (n: number) => calls.push(`bags ${n}`) };
const st = (p: Partial<React.ComponentProps<typeof PackPhotoStep>>) => stage(<PackPhotoStep {...base} {...p} />);

test("ask shows Take photo and Skip: Skip on the left, Take photo on the right", () => {
  const s = st({});
  assert.match(s.html, />Take photo</);
  assert.match(s.html, />Skip</);
  assert.deepEqual(s.order().filter((id) => id.startsWith("pack-")), ["pack-skip", "pack-take"]);
  s.press("pack-skip"); s.press("pack-take");
  assert.deepEqual(calls.splice(0), ["skip", "take"]);
});

test("a taken photo shows its preview and bag count", () => {
  let src: unknown = null;
  const RN = require("react-native-web"); const Real = RN.Image;
  RN.Image = (p: { source: unknown }) => { src = p.source; return null; };
  try { st({ preview: "file:///x.jpg", bagCount: 2 }); } finally { RN.Image = Real; }
  assert.deepEqual(src, { uri: "file:///x.jpg" }, "the image is the preview");
  const out = st({ preview: "file:///x.jpg", bagCount: 2 }).html;
  assert.match(out, /aria-label="Photo of the closed bag"/);
  assert.match(out, />2 bags</);
  assert.doesNotMatch(out, />Skip</);
  assert.match(st({ preview: "file:///x.jpg", bagCount: 1 }).html, />1 bag</);
});

test("must with no photo shows the full-ink line, and no Skip", () => {
  const out = st({ chose: { ...ask, mode: "must", answer: "need_photo" } }).html;
  assert.match(out, /role="alert"[^>]*>Take a photo of the closed bag first\.</);
  assert.match(out, />Take photo</);
  assert.doesNotMatch(out, />Skip</);
});

test("off renders nothing", () => {
  assert.equal(st({ chose: { mode: "off", answer: "go", showStep: false, skipped: false } }).html, "");
});

test("the pickup sheet: the step sits under the code; left out, the sheet is as before", () => {
  const sheet = { ticket: "2 × Veg Thali", short: "GS-R1", kind: "idle" as const, onFull: () => {}, onClose: () => {} };
  const before = stage(<PickupCodeSheet {...sheet} />).html;
  const after = stage(<PickupCodeSheet {...sheet} photo={base} />).html;
  const part = stage(<PackPhotoStep {...base} />).html;
  assert.ok(after.indexOf(part) > after.indexOf("Rider&#x27;s code"));
  assert.equal(after.replace(part, ""), before);
});
