import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import {
  PILL_MAX, bubbleAsked, bubbleState, bubbleSwitch, clip, makeBubbleFeed, markBubbleAsked, saveBubbleSwitch,
  type BubbleFacts, type BubbleJob, type BubbleState,
} from "./bubble";
import { bubbleAllowed, openBubbleSetting, setDutyBubble, watchBubble } from "@goserve/native-rider-location";

const job = (o: Partial<BubbleJob> = {}): BubbleJob => ({
  id: "o-1", no: "GS-104", status: "ready", customer: "Riya Sharma", address: "B-12, Boring Road, near the park", phone: "9876543210",
  items: "2 × Butter Chicken", money: "Rs 640", paidOnline: false, step: 1, awayText: null, ...o,
});
const facts = (o: Partial<BubbleFacts> = {}): BubbleFacts => ({
  online: true, locOff: false, fresh: false, count: 0, kitchenName: "Thali Ghar CP", kitchenPhone: "9000000009", job: null,
  packets: null, pickupCode: null, night: false, ...o,
});

test("offline: no bubble at all", () => {
  assert.equal(bubbleState(facts({ online: false, job: job() })), null);
});

test("location off wins over the job, and warns", () => {
  const s = bubbleState(facts({ locOff: true, job: job() }))!;
  assert.equal(s.step, "location");
  assert.equal(s.pill, "Location is off");
  assert.equal(s.warn, true);
  assert.equal(s.card, null);
});

test("online with no job: the waiting dot, no pill, no card", () => {
  const s = bubbleState(facts())!;
  assert.deepEqual([s.step, s.pill, s.card, s.count], ["waiting", null, null, 0]);
});

test("a job that came while GoServe was away: new, with the kitchen and the count", () => {
  const s = bubbleState(facts({ job: job(), fresh: true, count: 2 }))!;
  assert.equal(s.step, "new");
  assert.equal(s.pill, "Pick up at Thali Ghar CP");
  assert.equal(s.count, 2);
  assert.equal(s.orderId, "o-1");
  assert.equal(s.card?.kicker, "PICK UP");
  assert.equal(s.card?.no, "No. GS-104");
  assert.deepEqual(s.card?.lines, ["2 × Butter Chicken"]);
  assert.equal(s.card?.moneyLabel, "To collect at door");
  assert.deepEqual([s.card?.callLabel, s.card?.call], ["Call kitchen", "9000000009"]);
});

test("a seen job at the kitchen: pick up with the number, no count", () => {
  const s = bubbleState(facts({ job: job(), count: 3 }))!;
  assert.deepEqual([s.step, s.pill, s.count], ["pickup", "Pick up · No. GS-104", 0]);
});

test("no kitchen phone: no call button on the card", () => {
  const s = bubbleState(facts({ job: job(), kitchenPhone: null }))!;
  assert.deepEqual([s.card?.callLabel, s.card?.call], [null, null]);
});

test("the pick-up code: the code on the card, the words of the screen", () => {
  const s = bubbleState(facts({ job: job(), pickupCode: "4821" }))!;
  assert.equal(s.step, "code");
  assert.equal(s.pill, "Code 4821 for the kitchen");
  assert.equal(s.card?.code, "4821");
  assert.deepEqual(s.card?.lines, ["The order goes On the way by itself."]);
});

test("a trip of many packets: the count of packets and every number", () => {
  const s = bubbleState(facts({ job: job(), packets: { n: 3, nos: ["GS-104", "GS-105", "GS-106"], money: "Rs 1,520" } }))!;
  assert.equal(s.step, "packets");
  assert.equal(s.pill, "Pick up 3 packets");
  assert.deepEqual(s.card?.lines, ["This trip · 3 packets", "No. GS-104, No. GS-105, No. GS-106"]);
  assert.deepEqual([s.card?.moneyLabel, s.card?.money], ["To collect, 3 doors", "Rs 1,520"]);
});

test("on the way, far: the first name and the distance (DEC-30)", () => {
  const s = bubbleState(facts({ job: job({ status: "out_for_delivery", awayText: "1.2 km" }) }))!;
  assert.equal(s.step, "far");
  assert.equal(s.pill, "Riya · 1.2 km");
  assert.equal(s.card?.title, "Riya Sharma");
  assert.deepEqual(s.card?.lines, ["B-12, Boring Road, near the park", "1.2 km to the door"]);
  assert.deepEqual([s.card?.callLabel, s.card?.call], ["Call Riya", "9876543210"]);
});

test("on the way with no place from the phone: the name alone", () => {
  const s = bubbleState(facts({ job: job({ status: "out_for_delivery" }) }))!;
  assert.equal(s.pill, "Riya");
});

test("near: the Arriving step, said in GoServe", () => {
  const s = bubbleState(facts({ job: job({ status: "out_for_delivery", step: 2 }) }))!;
  assert.equal(s.step, "near");
  assert.equal(s.pill, "Tell Riya you are arriving");
  assert.equal(s.card?.lines.at(-1), "Arriving is in GoServe");
});

test("at the door: the money to collect, or paid online", () => {
  const cash = bubbleState(facts({ job: job({ status: "out_for_delivery", step: 3 }) }))!;
  assert.deepEqual([cash.step, cash.pill, cash.card?.call], ["door", "At the door · collect Rs 640", null]);
  const paid = bubbleState(facts({ job: job({ status: "out_for_delivery", step: 3, paidOnline: true }) }))!;
  assert.equal(paid.pill, "At the door · paid online");
  assert.equal(paid.card?.moneyLabel, "Paid online");
});

test("no name: the customer", () => {
  const s = bubbleState(facts({ job: job({ status: "out_for_delivery", customer: null }) }))!;
  assert.equal(s.pill, "the customer");
});

test("the pill is one line: never more than 28 characters", () => {
  assert.equal(clip("short"), "short");
  const long = clip("Pick up at The Very Long Kitchen Name of Connaught Place");
  assert.equal(long.length <= PILL_MAX, true);
  assert.equal(long.endsWith("…"), true);
  const s = bubbleState(facts({ kitchenName: "The Very Long Kitchen Name of Connaught Place", job: job(), fresh: true, count: 1 }))!;
  assert.equal(s.pill!.length <= PILL_MAX, true);
});

test("Night goes with the state", () => {
  assert.equal(bubbleState(facts({ night: true }))!.night, true);
});

test("the feed: one state per change, none for a repeat", () => {
  const sent: Array<BubbleState | null> = [];
  const feed = makeBubbleFeed((s) => sent.push(s));
  feed.set({ online: true });
  feed.set({ online: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0]?.step, "waiting");
  feed.set({ job: job(), fresh: true, count: 1 });
  assert.equal(sent.at(-1)?.step, "new");
  feed.set({ fresh: false, count: 0 });
  assert.equal(sent.at(-1)?.step, "pickup");
  feed.set({ online: false });
  assert.equal(sent.at(-1), null);
  assert.equal(sent.length, 4);
});

test("the rider's switch turns the whole bubble off and back on", () => {
  const sent: Array<BubbleState | null> = [];
  const feed = makeBubbleFeed((s) => sent.push(s));
  feed.set({ online: true });
  feed.switchOn(false);
  assert.equal(sent.at(-1), null);
  feed.set({ job: job() });
  assert.equal(sent.at(-1), null);
  feed.switchOn(true);
  assert.equal(sent.at(-1)?.step, "pickup");
});

test("saved choices: on by default, off once turned off, the ask once", () => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  assert.equal(bubbleSwitch(store), true);
  saveBubbleSwitch(store, false);
  assert.equal(bubbleSwitch(store), false);
  saveBubbleSwitch(store, true);
  assert.equal(bubbleSwitch(store), true);
  assert.equal(bubbleAsked(store), false);
  markBubbleAsked(store);
  assert.equal(bubbleAsked(store), true);
  const broken = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
  assert.equal(bubbleSwitch(broken), true);    // a store that fails: the bubble stays on
  assert.equal(bubbleAsked(broken), true);     // and the ask is not shown again and again
});

test("the module: the state goes to the phone; no phone, no bubble and no error", () => {
  const got: unknown[] = [];
  const n = { setBubble: (s: unknown) => void got.push(s), bubbleAllowed: () => "no", openBubbleSetting: () => void got.push("setting"), addListener: () => ({ remove() {} }) } as never;
  setDutyBubble({ step: "waiting", pill: null, warn: false, count: 0, card: null, orderId: null, night: false }, n);
  assert.equal((got[0] as { step: string }).step, "waiting");
  assert.equal(bubbleAllowed(n), "no");
  openBubbleSetting(n);
  assert.equal(got.at(-1), "setting");
  assert.equal(bubbleAllowed(null), "never");
  assert.doesNotThrow(() => setDutyBubble(null, null));
  assert.equal(bubbleAllowed({ bubbleAllowed: () => "maybe" } as never), "never");
  assert.equal(typeof watchBubble({}, null), "function");
});

test("the module: Open GoServe and the cross reach the app", () => {
  const subs: Record<string, (e: Record<string, unknown>) => void> = {};
  const n = { addListener: (name: string, cb: (e: Record<string, unknown>) => void) => { subs[name] = cb; return { remove() { delete subs[name]; } }; } } as never;
  const heard: Array<string | null> = [];
  const stop = watchBubble({ open: (id) => heard.push(id), hidden: () => heard.push("hidden") }, n);
  subs.onBubbleOpen({ orderId: "o-1" });
  subs.onBubbleOpen({});
  subs.onBubbleHidden({});
  assert.deepEqual(heard, ["o-1", null, "hidden"]);
  stop();
  assert.deepEqual(Object.keys(subs), []);
});
