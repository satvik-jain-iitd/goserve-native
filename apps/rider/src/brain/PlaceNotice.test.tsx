// F6-S15: the rider sees the place notice once, before first going online (draft words from packages/brain).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
const realModal = require.cache[modalPath]!.exports;
const inPlace = { __esModule: true, default: ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : React.createElement(React.Fragment, null, children)) };
require.cache[modalPath]!.exports = inPlace;
import { KEEP_LIST_V1, noticeItems } from "@goserve/brain";
const { PlaceNotice, askPlaceFirst, placeNoticeOf, RIDER_NOTICE } = require("./PlaceNotice") as typeof import("./PlaceNotice");
const { RiderScreen } = require("../screens/RiderScreen") as typeof import("../screens/RiderScreen");

const items = noticeItems(KEEP_LIST_V1, "rider").items;
const draw = (extra: Partial<React.ComponentProps<typeof PlaceNotice>> = {}) =>
  renderToStaticMarkup(<PlaceNotice items={items} onYes={() => {}} onLater={() => {}} {...extra} />);

test("shows the P3 item with 10 seconds and 30 days", () => {
  const html = draw();
  const p3 = items.find((i) => i.purpose === "P3")!;
  assert.ok(p3, "the rider notice has the P3 item");
  assert.ok(html.includes(`>${p3.what}<`));
  assert.match(html, /every 10 seconds/);
  assert.match(html, /30 days/);
  assert.match(html, /Before you go online/);
});

test("the pair: Not now on the left, Go online last on the right", () => {
  const html = draw();
  assert.ok(html.indexOf(">Not now<") >= 0 && html.indexOf(">Not now<") < html.indexOf(">Go online<"));
});

test("closed, it draws nothing", () => {
  assert.equal(draw({ visible: false }), "");
});

test("the Go online path: asks first only when a notice is passed and not seen yet", () => {
  assert.equal(askPlaceFirst(undefined), false, "no notice passed: the live app is unchanged");
  assert.equal(askPlaceFirst({ items, seen: true, onYes: () => {} }), false, "seen: no notice");
  assert.equal(askPlaceFirst({ items, seen: false, onYes: () => {} }), true);
});

test("W12: the gate is given only in a live build with the consent lines read", () => {
  const yes = { userId: "r1", role: "rider" as const, purpose: "P3" as const, noticeVersion: RIDER_NOTICE.version, given: true, at: "2026-12-12T00:00:00Z" };
  assert.equal(placeNoticeOf(false, [], "r1", () => {}), undefined, "not live: no gate, Go online as before");
  assert.equal(placeNoticeOf(true, null, "r1", () => {}), undefined, "a failed read: no gate");
  assert.equal(placeNoticeOf(true, [], "r1", () => {})?.seen, false, "no yes yet: asks first");
  assert.equal(placeNoticeOf(true, [yes], "r1", () => {})?.seen, true, "a yes to this notice: no ask");
  assert.equal(placeNoticeOf(true, [yes], "r2", () => {})?.seen, false, "another rider's yes does not count");
  assert.deepEqual(placeNoticeOf(true, [], "r1", () => {})?.items, items);
});

test("the rider screen: the notice prop alone changes nothing until Go online is tapped", () => {
  const gate = { riderId: "r1", name: "Raju", phone: "", online: false, flipOnline: async () => {}, signOut: () => {} };
  const before = renderToStaticMarkup(<RiderScreen gate={gate} initialOrders={[]} />);
  assert.equal(renderToStaticMarkup(<RiderScreen gate={gate} initialOrders={[]} placeNotice={{ items, seen: false, onYes: () => {} }} />), before);
  require.cache[modalPath]!.exports = realModal;
});
