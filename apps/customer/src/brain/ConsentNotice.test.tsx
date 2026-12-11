// F6-S14: the customer's notice and the yes or no switches (draft words from packages/brain).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KEEP_LIST_V1, PURPOSES_V1, noticeItems, type PurposeId } from "@goserve/brain";
import { ConsentNotice, turnConsent } from "./ConsentNotice";

const items = noticeItems(KEEP_LIST_V1, "customer").items;
const optional = PURPOSES_V1.list.filter((p) => !p.needed);
const draw = (on: Partial<Record<PurposeId, boolean>>, onDone?: () => void) =>
  renderToStaticMarkup(<ConsentNotice items={items} optional={optional} on={on} onToggle={() => {}} onDone={onDone} />);
// InkSwitch moves its knob 20 to the right when on
const switches = (html: string) => [...html.matchAll(/role="switch"[\s\S]*?translateX\((\d+)px\)/g)].map((m) => m[1] === "20");

test("one row per notice item, its use and how long; no switch for the needed uses P1, P2", () => {
  const html = draw({});
  assert.ok(items.length > 0);
  for (const i of items) {
    assert.ok(html.includes(`>${i.what}<`), i.what);
    assert.ok(html.includes(`>${i.why} · ${i.howLong}<`), i.why);
  }
  for (const p of PURPOSES_V1.list.filter((x) => x.needed)) assert.ok(!html.includes(`aria-label="${p.name}"`), p.id);
});

test("with on { P4: true, P5: false, P6: true } it shows three switches, and P5's is off", () => {
  const html = draw({ P4: true, P5: false, P6: true });
  assert.deepEqual(optional.map((p) => p.id), ["P4", "P5", "P6"]);
  assert.deepEqual(switches(html), [true, false, true]);
});

test("a switch turn calls onToggle once with the new answer", () => {
  const got: [PurposeId, boolean][] = [];
  turnConsent({ P4: true }, "P4", (p, g) => got.push([p, g]));
  assert.deepEqual(got, [["P4", false]]);
  turnConsent({}, "P5", (p, g) => got.push([p, g]));
  assert.deepEqual(got[1], ["P5", true], "taking it back is one tap, the same as giving it");
});

test("Continue shows only at sign-in (onDone given)", () => {
  assert.match(draw({}, () => {}), />Continue</);
  assert.doesNotMatch(draw({}), />Continue</);
});

test("Account: left out, nothing changes; given, the notice sits after the sign-out card, with no Continue", () => {
  const { AccountScreen } = require("../screens/AccountScreen") as typeof import("../screens/AccountScreen");
  const fn = () => {};
  const base = { name: "Asha", phone: "", address: "", photo: null, email: null, onName: fn, onPhone: fn, alerts: "off" as const, onAlerts: fn, live: null, onForget: fn,
    onDeleteAccount: async () => null, onMenu: fn, onAddresses: fn, onOrders: fn, onContinueWithGoogle: fn, onSignOut: fn, onFeedback: fn, onPrivacy: fn, onTerms: fn };
  const before = renderToStaticMarkup(<AccountScreen {...base} />);
  const privacy = { items, optional, on: { P4: true }, onToggle: fn };
  const after = renderToStaticMarkup(<AccountScreen {...base} privacy={privacy} />);
  const part = renderToStaticMarkup(<ConsentNotice {...privacy} />);
  assert.ok(after.includes(part));
  assert.ok(after.indexOf(part) > after.indexOf("Delete my account"));
  assert.equal(after.replace(part, ""), before);
  assert.doesNotMatch(part, />Continue</);
});
