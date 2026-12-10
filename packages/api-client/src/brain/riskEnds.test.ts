// A6-S17: read how checked orders ended, for the shadow risk score. Only id, status and the two reason columns.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readRiskEnds } from "./riskEnds";
import { fakeDb } from "./testFake";

const ROWS = [
  { id: "o1", status: "cancelled", cancel_reason: "refused_at_door", money_due_reason: null, address: "secret" },
  { id: "o2", status: "delivered", cancel_reason: null, money_due_reason: null },
  { id: "o3", status: "delivered", cancel_reason: null, money_due_reason: "did_not_have_money" },
];

test("two ends", async () => {
  const db = fakeDb({ orders: { data: ROWS } });
  assert.deepEqual(await readRiskEnds(["o1", "o2"], db.client), {
    o1: { status: "cancelled", stopCode: "refused_at_door", moneyDueReason: null },
    o2: { status: "delivered", stopCode: null, moneyDueReason: null },
  });
  assert.deepEqual(db.asked, ["orders", "select id,status,cancel_reason,money_due_reason", "id in o1,o2"]);
});

test("a failed read", async () => {
  assert.equal(await readRiskEnds(["o1"], fakeDb({ orders: { error: { message: "x" } } }).client), null);
  assert.equal(await readRiskEnds(["o1"], fakeDb({ orders: { throws: true } }).client), null);
});

test("data and an error at once is no answer", async () => {
  const q = { select: () => q, in: () => q, then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: [ROWS[1]], error: { message: "x" } }).then(ok) };
  assert.equal(await readRiskEnds(["o2"], { from: () => q } as never), null);
});

test("narrow select", async () => {
  const db = fakeDb({ orders: { data: ROWS } });
  await readRiskEnds(["o1"], db.client);
  assert.equal(db.asked[1], "select id,status,cancel_reason,money_due_reason");
});

test("no ids", async () => {
  const db = fakeDb({ orders: { data: ROWS } });
  assert.deepEqual(await readRiskEnds([], db.client), {});
  assert.deepEqual(db.asked, []);
});
