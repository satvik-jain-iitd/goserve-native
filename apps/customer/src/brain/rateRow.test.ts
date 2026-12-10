// A5-S26: the tap saver of one star row, as on web. The last tap wins; a failed save puts the saved stars back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rateHead, rateRowSaver, type RateRowState } from "./rateRow";

const settle = () => new Promise((r) => setImmediate(r));
const rig = (answer: (score: number) => Promise<boolean>, saved0: number | null = 3) => {
  const sent: number[] = [], states: RateRowState[] = [];
  const row = rateRowSaver("food", saved0, (_f, s) => { sent.push(s); return answer(s); }, (s) => states.push(s));
  return { row, sent, states, last: () => states[states.length - 1] };
};

test("a good save", async () => {
  const r = rig(async () => true);
  r.row.tap(4);
  await settle();
  assert.deepEqual(r.sent, [4]);
  assert.deepEqual(r.last(), { shown: 4, saved: 4, busy: false, failed: false });
});

test("a failed save puts the stars back", async () => {
  const no = rig(async () => false);
  no.row.tap(2);
  await settle();
  assert.deepEqual(no.last(), { shown: 3, saved: 3, busy: false, failed: true });
  const rejects = rig(async () => { throw new Error("offline"); });
  rejects.row.tap(2);
  await settle();
  assert.deepEqual(rejects.last(), { shown: 3, saved: 3, busy: false, failed: true });
});

test("the last tap wins", async () => {
  const held: ((ok: boolean) => void)[] = [];
  const r = rig(() => new Promise<boolean>((res) => held.push(res)));
  r.row.tap(2);
  r.row.tap(4);
  r.row.tap(5);
  assert.deepEqual(r.last(), { shown: 5, saved: 3, busy: true, failed: false });
  held[0](true);
  await settle();
  held[1](true);
  await settle();
  assert.deepEqual(r.sent, [2, 5]);
  assert.deepEqual(r.last(), { shown: 5, saved: 5, busy: false, failed: false });
});

test("the same score is not sent", async () => {
  const r = rig(async () => true);
  r.row.tap(3);
  await settle();
  assert.deepEqual(r.sent, []);
  assert.deepEqual(r.last(), { shown: 3, saved: 3, busy: false, failed: false });
});

test("the head word", () => {
  const ok: RateRowState = { shown: 4, saved: 4, busy: false, failed: false };
  assert.equal(rateHead([{ ...ok, failed: true }, ok], false), "Not saved");
  assert.equal(rateHead([ok], false), "Saved");
  assert.equal(rateHead([{ ...ok, busy: true }], false), "");
  assert.equal(rateHead([undefined, { ...ok, saved: null }], true), "Not loaded");
  assert.equal(rateHead([], true), "Not loaded");
  assert.equal(rateHead([], false), "");
});
