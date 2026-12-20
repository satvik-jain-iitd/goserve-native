import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaffLanding } from "./StaffLanding";
import { NoteBand } from "./NoteBand";

test("StaffLanding: component instantiates cleanly as React component", () => {
  const element = React.createElement(
    StaffLanding,
    {
      kicker: "Kitchen app · tickets in, food out",
      app: "Kitchen",
      right: "Google",
      label: "Kitchen sign in",
    },
    React.createElement("div", null, "Sign in to cook")
  );
  assert.ok(element);
  assert.equal(element.type, StaffLanding);
});

test("StaffLanding: renders kicker, app name, right meta, and children", () => {
  const html = renderToStaticMarkup(
    React.createElement(
      StaffLanding,
      {
        kicker: "Kitchen app · tickets in, food out",
        app: "Kitchen",
        right: "Google",
        label: "Kitchen sign in",
        testID: "test-staff-landing",
      },
      React.createElement("div", null, "Sign in to cook content")
    )
  );

  assert.ok(html.includes("test-staff-landing"), "Must render testID");
  assert.ok(html.includes("Kitchen app · tickets in, food out"), "Must render kicker");
  assert.ok(html.includes("Kitchen"), "Must render app name");
  assert.ok(html.includes("Google"), "Must render right meta");
  assert.ok(html.includes("Sign in to cook content"), "Must render children");
});

test("NoteBand: renders customer note and high-contrast label", () => {
  const html = renderToStaticMarkup(
    React.createElement(NoteBand, {
      text: "Less spicy please, extra napkins",
      testID: "test-note-band",
    })
  );

  assert.ok(html.includes("test-note-band"), "Must render testID");
  assert.ok(html.includes("Customer says"), "Must render Customer says header");
  assert.ok(html.includes("Less spicy please, extra napkins"), "Must render customer text");
});

test("NoteBand: returns null when empty text provided", () => {
  const html = renderToStaticMarkup(
    React.createElement(NoteBand, {
      text: "   ",
    })
  );
  assert.equal(html, "");
});

// Parity pass 1 (docs/parity, states kitchen-not-staff and admin-not-admin at web 62d2cf4, measured as a phone draws it).
test("StaffLanding: the slip head, the title, the words and the foot are web's", () => {
  const { ink } = require("@goserve/design-system");
  const { landingLayout } = require("./InkLanding");
  const { staffLayout, StaffText, StaffFoot } = require("./StaffLanding");
  const l = landingLayout(ink("day")), d = staffLayout(ink("day")), n = staffLayout(ink("night"));
  // measured: the head at y 208.47 (DM Mono 12 / 17.4), the title 12 under it at 237.86, the words at 289.86 (12 + 16 under the title)
  assert.deepEqual([l.headText.fontFamily, l.headText.fontSize, l.headText.lineHeight, l.headText.color, l.head.justifyContent, l.headGap.height], ["DMMono_400Regular", 12, 17.4, "#46524a", "space-between", 12]);
  assert.ok(Math.abs(208.47 + 17.39 + l.headGap.height - 237.86) < 0.01);
  assert.deepEqual([d.text.marginTop, d.text.fontFamily, d.text.fontSize, d.text.lineHeight, d.text.color, n.text.color], [28, "AnekLatin_400Regular", 16, 23.2, "#263528", "#e8ecf5"]);
  assert.deepEqual([d.foot.marginTop, d.foot.gap, d.error.fontSize, d.error.color], ["auto", 12, 14, "#7a3b20"]);
  const h = renderToStaticMarkup(React.createElement(StaffLanding, { kicker: "Kitchen app · tickets in, food out", app: "Kitchen", right: "Signed in", title: "Not kitchen staff yet", error: "Try again." },
    React.createElement(StaffText, null, "This account is not kitchen staff."), React.createElement(StaffFoot, null, React.createElement("i", null, "buttons"))));
  const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
  const order = [at('data-testid="landing-logo"'), at("Kitchen app · tickets in, food out"), at('data-testid="landing-slip-head"'), at(">Signed in<"), at("Not kitchen staff yet"), at("This account is not kitchen staff."), at("buttons"), at("Try again.")];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(!h.includes("githubusercontent"), "the logo is inside the app");
});

// Parity pass 1: the staff sign-in pages (kitchen-signin, rider-signin, admin-signin at web 62d2cf4).
test("StaffWelcome: the kitchen's and rider's sign-in are the customer's welcome with web's line picture", () => {
  const { StaffWelcome, welcomeDisc, InkGoogleButton } = require("./InkWelcome");
  const k = renderToStaticMarkup(React.createElement(StaffWelcome, { app: "kitchen", onSignIn: () => {} }));
  const r = renderToStaticMarkup(React.createElement(StaffWelcome, { app: "rider", onSignIn: () => {} }));
  for (const [h, words] of [[k, ["Kitchen app · tickets in, food out", "Sign in to cook", "Then: new orders ring on this phone.", 'data-testid="kitchen-signin-picture"']], [r, ["Rider app · one delivery at a time", "Sign in to ride", "Then: your next delivery shows here.", 'data-testid="rider-signin-picture"']]] as const) {
    const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
    const order = [at('data-testid="welcome-logo"'), ...words.map(at), at("By continuing you agree to our"), at("Continue with Google")];
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
  }
  // measured: the disc 96 at y 400.83: the room starts at 276.83, its gap 48, then 76 (ui.css 1170); 0 on a page 760 high or less
  assert.deepEqual([welcomeDisc(915), welcomeDisc(740)], [{ marginTop: 76, size: 96, icon: 48 }, { marginTop: 0, size: 96, icon: 48 }]);
  assert.ok(Math.abs(276.83 + 48 + 76 - 400.83) < 0.01);
  const admin = renderToStaticMarkup(React.createElement(InkGoogleButton, { onPress: () => {}, mark: false }));
  assert.ok(admin.includes("Continue with Google") && !admin.includes("<svg"), "the admin's button has no G chip");
});

test("maskEmail: first letter, then the domain; odd input is safe (E4)", async () => {
  const { maskEmail, shownEmail, shownName } = await import("./InkWelcome");
  assert.equal(maskEmail("alex.doe@example.com"), "a•••@example.com");
  assert.equal(maskEmail("a@example.com"), "a•••@example.com");
  assert.equal(maskEmail("no-at-sign"), "n•••");
  assert.equal(maskEmail("@example.com"), "@•••");
  assert.equal(maskEmail(""), "•••");
  assert.equal(maskEmail(null), "•••");
  const before = process.env.EXPO_PUBLIC_E2E_SIGNIN;
  try {
    delete process.env.EXPO_PUBLIC_E2E_SIGNIN;
    assert.equal(shownEmail("alex.doe@example.com"), "alex.doe@example.com");
    assert.equal(shownName("Alex"), "Alex");
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "1";
    assert.equal(shownEmail("alex.doe@example.com"), "a•••@example.com");
    assert.equal(shownEmail(null), null);
    assert.equal(shownName("Alex"), "A•••");
  } finally {
    if (before === undefined) delete process.env.EXPO_PUBLIC_E2E_SIGNIN; else process.env.EXPO_PUBLIC_E2E_SIGNIN = before;
  }
});
