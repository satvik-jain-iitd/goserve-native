import test from "node:test";
import assert from "node:assert/strict";
import { feeProblem, swapPctProblem, amountProblem, supportPhoneProblem, showPhone, readSettings, saveSettings, resetSettings, setPayMethod, settingsLines } from "./settings";

test("settings: web's limits and words", () => {
  assert.equal(feeProblem("0"), null); assert.equal(feeProblem("200"), null);
  assert.equal(feeProblem("201"), "Type 0 to 200 rupees."); assert.equal(feeProblem(""), "Type 0 to 200 rupees."); assert.equal(feeProblem("1.5"), "Type 0 to 200 rupees.");
  assert.equal(swapPctProblem("50"), null); assert.equal(swapPctProblem("51"), "Pick a whole number from 0 to 50.");
  assert.equal(amountProblem("10"), null); assert.equal(amountProblem("9"), "Pick a whole number of rupees from 10 to 500.");
  assert.equal(supportPhoneProblem(""), null, "empty clears it"); assert.equal(supportPhoneProblem("98110 12345"), null);
  assert.equal(supportPhoneProblem("12345"), "Type a 10-digit mobile number.");
  assert.equal(showPhone("9811012345"), "98110 12345");
});

test("settings: a save is stamped; one way to pay always stays on", () => {
  resetSettings();
  const s = saveSettings({ fee: 20 }, "2026-12-01T10:00:00Z");
  assert.equal(s.fee, 20); assert.deepEqual(s.stamps.fee, { by: "you", at: "2026-12-01T10:00:00Z" });
  assert.deepEqual(setPayMethod("cash", false, "t"), { line: "Keep one way to pay on." });
  assert.deepEqual(setPayMethod("upi_door", true, "t"), { methods: ["cash", "upi_door"] });
  assert.deepEqual(setPayMethod("cash", false, "t"), { methods: ["upi_door"] });
  resetSettings();
});

test("settings: the state lines of the Settings list", () => {
  resetSettings();
  assert.deepEqual(settingsLines(readSettings()), {
    pay: "Cash is on", offers: "Early friend offer is off", fees: "Delivery fee Rs\u00a00 · swap discount 10%", rider: "0 past days · incentive off",
    login: "Phone code login is off", handover: "Kitchen off · customer off", support: "Support phone is not set",
  });
  saveSettings({ methods: ["cash", "upi_door"], earlyOn: true, incentiveOn: true, supportPhone: "9811012345" }, "t");
  const l = settingsLines(readSettings());
  assert.equal(l.pay, "Cash and UPI at the door are on"); assert.equal(l.offers, "Early friend offer is on, Rs\u00a0100 off");
  assert.equal(l.rider, "0 past days · incentive Rs\u00a010"); assert.equal(l.support, "Support phone is set");
  resetSettings();
});
