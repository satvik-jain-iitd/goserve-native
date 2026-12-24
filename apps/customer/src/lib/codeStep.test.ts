// The code step's rules (CR-0066, CR-0149). Words as drawn: refs mm-004w, mm-004x, mm-003e, v3-004 (web b91fcdf).
import "../../../../test-setup";
import { test } from "node:test";
import assert from "node:assert/strict";
import { RESEND_S, afterRefusal, boxesWrong, codeWords, isWrong, keepCodeStep, loadCodeStep, sentStep, underBoxes, waitLeft, waysOff } from "./codeStep";

const T = 1_000_000, PHONE = "9876543210";
const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

test("the wait: 30 s from the send, by the clock, never under 0", () => {
  const s = sentStep(PHONE, false, T);
  assert.equal(RESEND_S, 30);
  assert.deepEqual(s, { phone: PHONE, noSms: false, at: T, until: T + 30_000 });
  assert.deepEqual([0, 1, 1000, 29_500, 30_000, 300_000].map((ms) => waitLeft(s.until, T + ms)), [30, 30, 29, 1, 0, 0]);
});

test("under the boxes one thing: the wait, then Resend code and Get a call; test phase: nothing", () => {
  assert.equal(underBoxes(30), "wait");
  assert.equal(underBoxes(1), "wait");
  assert.equal(underBoxes(0), "ways");
  assert.equal(underBoxes(30, true), "none");
  assert.equal(underBoxes(0, true), "none");
});

test("the restart: Resend code or Get a call starts the 30 s again", () => {
  const first = sentStep(PHONE, false, T), again = sentStep(PHONE, false, T + 45_000);
  assert.equal(waitLeft(first.until, T + 45_000), 0);
  assert.equal(waitLeft(again.until, T + 45_000), 30);
  assert.equal(underBoxes(waitLeft(again.until, T + 45_000)), "wait");
});

test("Resend code and Get a call sleep while a code is checked and after too many sends", () => {
  assert.equal(waysOff(false), false);
  assert.equal(waysOff(false, "wrong_code"), false);
  assert.equal(waysOff(true), true);
  assert.equal(waysOff(false, "too_many_sends"), true);
});

test("wrong code: its words, walnut, walnut boxes, the boxes empty, the wait goes on", () => {
  assert.equal(codeWords({ error: "wrong_code", message: "That code is not right." }), "That code is not right. Type it again.");
  assert.equal(isWrong("wrong_code"), true);
  assert.equal(boxesWrong("wrong_code"), true);
  assert.deepEqual(afterRefusal("wrong_code", T + 9000), { clearBoxes: true, until: T + 9000 });
});

test("old code: its words, and Resend code is awake at once", () => {
  assert.equal(codeWords({ error: "code_expired", message: "That code has expired." }), "This code is too old. Get a new one.");
  assert.equal(boxesWrong("code_expired"), true);
  const a = afterRefusal("code_expired", T + 9000);
  assert.deepEqual(a, { clearBoxes: false, until: 0 });
  assert.equal(underBoxes(waitLeft(a.until, T)), "ways");
});

test("no answer: its words in plain ink, the typed code and the wait stay", () => {
  assert.equal(codeWords({ error: "network", message: "" }), "Could not reach GoServe. Try again.");
  assert.equal(isWrong("network"), false);
  assert.equal(isWrong("otp_unavailable"), false);
  assert.equal(boxesWrong("network"), false);
  assert.equal(boxesWrong(undefined), false);
  assert.deepEqual(afterRefusal("network", T + 9000), { clearBoxes: false, until: T + 9000 });
});

test("any other refusal keeps the server's own words", () => {
  for (const [error, message] of [["too_many_sends", "Too many codes. Try again in a few minutes."], ["no_code", "Ask for a new code."], ["too_many_attempts", "Too many wrong tries. Ask for a new code."]]) assert.equal(codeWords({ error, message }), message);
  assert.equal(boxesWrong("no_code"), true);
  assert.equal(boxesWrong("too_many_attempts"), true);
  assert.equal(boxesWrong("too_many_sends"), false);
});

test("the app restarts: the step comes back for ten minutes, with its number and its clock", () => {
  const store = memory(), s = sentStep(PHONE, true, T);
  keepCodeStep(s, store);
  assert.deepEqual(loadCodeStep(T + 60_000, store), s);
  assert.deepEqual(loadCodeStep(T + 599_999, store), s);
  assert.equal(loadCodeStep(T + 600_000, store), null);
  assert.equal(loadCodeStep(T - 1, store), null, "a clock set back");
  keepCodeStep(null, store);
  assert.equal(loadCodeStep(T, store), null);
});

test("a damaged or blocked store gives the welcome, never a crash", () => {
  const store = memory();
  for (const bad of ["{", "null", '{"phone":"12","at":1000000}', `{"phone":"${PHONE}"}`]) {
    store.setItem("gs-code-step", bad);
    assert.equal(loadCodeStep(T, store), null, bad);
  }
  const no = () => { throw new Error("blocked"); };
  const blocked = { getItem: no, setItem: no, removeItem: no };
  assert.equal(loadCodeStep(T, blocked), null);
  assert.doesNotThrow(() => { keepCodeStep(sentStep(PHONE), blocked); keepCodeStep(null, blocked); });
});

// W1-08b (review finding 3): two rules that a broken function would have passed.
test("every refusal but the network and a service that is down is walnut", () => {
  assert.equal(isWrong("too_many_sends"), true);
  assert.equal(isWrong("no_code"), true);
});

test("a kept step with no wait and no noSms loads with until 0 and noSms false", () => {
  const store = memory();
  store.setItem("gs-code-step", `{"phone":"${PHONE}","at":${T}}`);
  assert.deepEqual(loadCodeStep(T, store), { phone: PHONE, until: 0, at: T, noSms: false });
  store.setItem("gs-code-step", `{"phone":"${PHONE}","at":${T},"noSms":"yes"}`);
  assert.equal(loadCodeStep(T, store)?.noSms, false);
});
