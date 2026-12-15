import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminScreen } from "./AdminScreen";

test("AdminScreen: component instantiates cleanly as React component", () => {
  const element = React.createElement(AdminScreen, {
    testID: "test-admin-screen",
  });
  assert.ok(element);
  assert.equal(element.type, AdminScreen);
});

test("AdminScreen: renders canonical 4 tabs (Orders, City, Numbers, Settings) as web", () => {
  const html = renderToStaticMarkup(
    React.createElement(AdminScreen, {
      testID: "test-admin-screen",
      gate: {
        adminId: "admin-1",
        name: "Satvik Jain",
        email: "satvik@goserve.in",
        signOut: () => {},
      },
    })
  );

  assert.ok(html.includes("test-admin-screen"), "Must render testID");
  assert.ok(html.includes("Orders"), "Must render Orders tab");
  assert.ok(html.includes("City"), "Must render City tab");
  assert.ok(html.includes("Numbers"), "Must render Numbers tab");
  assert.ok(html.includes("Settings"), "Must render Settings tab");
});

test("AdminScreen: settingsInner opens Decisions, Ops, Health and the Payment methods block", async () => {
  const { settingsInner } = await import("./AdminScreen");
  const html = (v: Parameters<typeof settingsInner>[0]) =>
    renderToStaticMarkup(React.createElement(React.Fragment, null, settingsInner(v)));
  assert.ok(html("rules").includes("admin-decisions"));
  assert.ok(html("ops").includes("ops-screen"));
  assert.ok(html("health").includes("health-screen"));
  assert.ok(html("pay").includes("Cash at the door") && !html("pay").includes("Not in the native app yet."));
});

test("admin: web's numbers (states admin-home, admin-numbers, admin-settings, admin-city and the kitchen sheets at 62d2cf4), Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { adminLayout } = require("./adminLayout");
  const { cityLayout } = require("./AdminCity");
  const { menuLayout } = require("./AdminMenu");
  const { locLayout } = require("./KitchenLocation");
  const { dangerLayout } = require("@goserve/ui-components");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), a = adminLayout(t), c = cityLayout(t), m = menuLayout(t), l = locLayout(t), d = dangerLayout(t);
    assert.deepEqual([a.orders.paddingTop, a.orders.gap, a.group.paddingTop, a.h2.fontSize, a.h2.marginBottom, a.h2Count.marginLeft], [16, 16, 16, 12, 8, 8]);
    assert.deepEqual([a.orderRow.paddingVertical, a.orderRow.gap, a.orderRow.minHeight, a.orderItems.fontSize, a.orderItems.lineHeight, a.tagOutline.borderWidth], [16, 16, 64, 17, 20.4, 1]);
    assert.deepEqual([a.stats.columnGap, a.stat.paddingVertical, a.statV.fontSize, a.statV.lineHeight], [24, 12, 28, 30.8]);
    assert.deepEqual([a.row.minHeight, a.rowButton.minHeight, a.rowTall.minHeight, a.rowBold.fontSize, a.rowSub.fontSize], [53, 52, 65, 16, 14]);
    assert.deepEqual([c.padY.paddingVertical, c.trash.width, c.missingMark.width, c.offNotice.borderColor], [12, 40, 16, t.color.mdError]);
    assert.deepEqual([m.line.minHeight, m.line.gap, m.thumb.width, m.price.fontSize, m.go.fontSize, m.switchRow.minHeight, m.deleteRow.marginTop], [60, 10, 40, 13, 22, 49, 8]);
    assert.deepEqual([l.row.minHeight, l.row.paddingVertical, l.row.paddingHorizontal, l.icon.width, l.field.gap, l.fieldForm.gap], [64, 12, 14, 40, 6, 4]);
    assert.deepEqual([d.sheet.paddingTop, d.sheet.paddingHorizontal, d.sheet.borderTopLeftRadius, d.title.lineHeight, d.close.width, d.factKey.width, d.label.marginTop, d.label.marginBottom, d.wordInput.height, d.wordInput.borderRadius, d.acts.paddingTop], [20, 20, 16, 26.4, 44, 88, 16, 6, 48, 8, 16]);
  }
});

test("admin Settings: web's ten rows in web's order, then You, then the native-only Other pages (Ops, Health)", () => {
  const { stage } = require("../../../../tests/stage");
  const { AdminSettings } = require("./AdminSettings");
  const st = stage(React.createElement(AdminSettings, { onOpen: () => {}, me: { first: "Amit", email: null } }));
  assert.deepEqual(st.order(), ["settings-row-pay", "settings-row-offers", "settings-row-fees", "settings-row-rider", "settings-row-login", "settings-row-handover", "settings-row-support", "settings-row-rules", "settings-row-sim", "settings-row-feedback", "settings-signout", "settings-row-ops", "settings-row-health"]);
});

test("W14: settingsInner hands the read seats to Decisions; none given keeps the one Rules row", async () => {
  const { settingsInner } = await import("./AdminScreen");
  const draw = (seats?: { kind: "risk"; label: string; words: string }[]) =>
    renderToStaticMarkup(React.createElement(React.Fragment, null, settingsInner("rules", undefined, { seats })));
  assert.ok(draw([{ kind: "risk", label: "Risk", words: "The rule decides." }]).includes("seat-risk"));
  assert.ok(!draw().includes("seat-rows") && draw().includes("engine-rules"));
});

// W17B follow-up: a live build read the seats of the sample city's "kitchen-1" (readCity() before any load), which the server refuses.
test("seat kitchen: a live build waits for the city from the server; the sample kitchen is never asked for", async () => {
  const { seatKitchenOf } = await import("./AdminScreen");
  const { readCity } = await import("../lib/city");
  const sample = readCity().kitchens;
  assert.equal(sample[0]?.id, "kitchen-1", "the sample city is what readCity gives before a load");
  assert.equal(seatKitchenOf(true, false, sample), undefined, "live, city not loaded yet: no seat read");
  assert.equal(seatKitchenOf(true, true, [{ id: "eb06af37-2083-4baf-b039-98839074ed83" }]), "eb06af37-2083-4baf-b039-98839074ed83");
  assert.equal(seatKitchenOf(false, false, sample), "kitchen-1", "picture builds keep the sample city");
  const src = require("fs").readFileSync(require("path").join(__dirname, "AdminScreen.tsx"), "utf8") as string;
  assert.match(src, /loadCityLive\(\)/, "AdminScreen loads the city itself");
});
