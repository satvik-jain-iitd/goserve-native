import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { setDutyBubble, type BubbleState, type DutyNative } from "./index";

/** The first null or undefined in a value, at any depth, as its path; null when there is none. */
const nullAt = (v: unknown, at = "state"): string | null => {
  if (v === null || v === undefined) return at;
  if (typeof v !== "object") return null;
  for (const [k, x] of Object.entries(v)) { const p = nullAt(x, `${at}.${k}`); if (p) return p; }
  return null;
};
const phone = (sent: unknown[], setBubble?: (s: unknown) => void) => ({ setBubble: setBubble ?? ((s: unknown) => { sent.push(s); }) }) as unknown as DutyNative;

const pickup: BubbleState = {
  step: "pickup", pill: null, warn: false, count: 1, orderId: "o1", night: false,
  card: { kicker: "Pick up", no: null, title: "Thali Ghar CP", lines: ["2 items"], moneyLabel: null, money: null, code: null, callLabel: "Call the kitchen", call: "9876543210" },
};

test("rider bubble: no null goes to the phone at any depth (Expo's bridge throws on one inside the card, FND-0167)", () => {
  const sent: unknown[] = [];
  setDutyBubble(pickup, phone(sent));
  assert.equal(sent.length, 1);
  assert.equal(nullAt(sent[0]), null);
  // every other value goes as it is: a false and a 0 are not left out
  assert.deepEqual(sent[0], { step: "pickup", warn: false, count: 1, orderId: "o1", night: false,
    card: { kicker: "Pick up", title: "Thali Ghar CP", lines: ["2 items"], callLabel: "Call the kitchen", call: "9876543210" } });
  setDutyBubble({ step: "waiting", pill: "Waiting", warn: false, count: 0, card: null, orderId: null, night: true }, phone(sent));
  assert.deepEqual(sent[1], { step: "waiting", pill: "Waiting", warn: false, count: 0, night: true });
});

test("rider bubble: a null state still goes as null (it takes the bubble away)", () => {
  const sent: unknown[] = [];
  setDutyBubble(null, phone(sent));
  assert.deepEqual(sent, [null]);
});

test("rider bubble: a refusal from the phone is told in the log by its message only, and never thrown", () => {
  const warned: unknown[][] = [];
  const real = console.warn;
  console.warn = (...a: unknown[]) => { warned.push(a); };
  try {
    setDutyBubble(pickup, phone([], () => { throw new Error("Value is null, expected an Object"); }));
  } finally { console.warn = real; }
  assert.equal(warned.length, 1);
  assert.ok(warned[0].join(" ").includes("Value is null, expected an Object"));
  assert.ok(!warned[0].some((x) => typeof x === "object"), "the message only: no error object, no state (it holds a phone number)");
});
