import { test } from "node:test";
import assert from "node:assert/strict";
import { KEEP_LIST_V1, keepRuleOf } from "./keepList";
import { keepListProblems } from "./keepRule";
import { purposeOf } from "./purposes";

test("rider_pings keeps 30 days and is today's rule", () => {
  const r = keepRuleOf(KEEP_LIST_V1, "rider_pings");
  assert.equal(r?.id, "K03");
  assert.equal(r?.keepDays, 30);
  assert.equal(r?.status, "today");
});

test("otp_codes keeps 1 day", () => {
  const r = keepRuleOf(KEEP_LIST_V1, "otp_codes");
  assert.equal(r?.keepDays, 1);
  assert.equal(r?.status, "today");
});

test("a column finds its table's rule", () => {
  const r = keepRuleOf(KEEP_LIST_V1, "orders.customer_phone");
  assert.equal(r?.id, "K01");
  assert.equal(r?.onAccountDelete, "delete");
  assert.equal(r?.status, "today");
  assert.equal(keepRuleOf(KEEP_LIST_V1, "orders.total_paise"), null);
  assert.equal(keepRuleOf(KEEP_LIST_V1, "nope"), null);
  assert.equal(keepRuleOf(KEEP_LIST_V1, "auth.users")?.id, "K18");
  assert.equal(keepRuleOf(KEEP_LIST_V1, "riders.phone")?.id, "K17");
});

test("the list is clean", () => {
  assert.deepEqual(keepListProblems(KEEP_LIST_V1), []);
  for (const r of KEEP_LIST_V1.rules) assert.notEqual(purposeOf(r.purpose), null, r.id);
  assert.equal(KEEP_LIST_V1.version, "keep_list@1.0.0");
  assert.ok(Object.isFrozen(KEEP_LIST_V1) && Object.isFrozen(KEEP_LIST_V1.rules));
});

test("nothing is checked yet", () => {
  for (const r of KEEP_LIST_V1.rules) assert.equal(r.lawyer, "open", r.id);
});
