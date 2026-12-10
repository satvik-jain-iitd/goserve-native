import { test } from "node:test";
import assert from "node:assert/strict";
import { menuCommentClean, menuCommentRead, type MenuCommentSeen } from "./menuComment";
import { MENU_PARAMS } from "./menu.params";

const P = { ...MENU_PARAMS, version: "menu_check@0" };
const DAL = { id: "d-dal", name: "Dal Tadka" }, RICE = { id: "d-rice", name: "Jeera Rice" };
const seen = (o: Partial<MenuCommentSeen> = {}): MenuCommentSeen => ({ now: "2026-12-11T07:30:00.000Z", orderId: "o1", comment: "", dishes: [DAL, RICE], ...o });

test("a dish word and a cold word name the dish and the tag", () => {
  assert.deepEqual(menuCommentRead(seen({ comment: "dal bahut thanda tha" }), P).chose, { dishId: "d-dal", tag: "cold" });
});

test("a dish not on the order is null, and salty is taste (tags-v1 has no too_salty)", () => {
  assert.deepEqual(menuCommentRead(seen({ comment: "roti was too salty" }), P).chose, { dishId: null, tag: "taste" });
});

test("no problem is none", () => {
  assert.deepEqual(menuCommentRead(seen({ comment: "all good, thanks" }), P).chose, { dishId: null, tag: "none" });
});

test("digits never pass: the answer holds no digit and the cleaned text has none", () => {
  const chose = menuCommentRead(seen({ comment: "call 9876543210 dal cold" }), P).chose;
  assert.doesNotMatch(JSON.stringify(chose), /[0-9]/);
  assert.equal(menuCommentClean("call 9876543210"), "call ");
});

test("a comment that names two dishes equally gives a null dish, never a guess", () => {
  const got = menuCommentRead(seen({ comment: "paneer and dal both cold", dishes: [{ id: "d-paneer", name: "Paneer Roll" }, DAL] }), P).chose;
  assert.equal(got.dishId, null);
});

test("the answer names its rule", () => {
  assert.equal(menuCommentRead(seen({ comment: "dal cold" }), P).ruleVersion, "menu_check@0");
});
