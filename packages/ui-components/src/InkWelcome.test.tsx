import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { stage } from "../../../tests/stage";
import { InkWelcome, WEB_PAGES, termsHit, welcomeLayout } from "./InkWelcome";
import { ink } from "@goserve/design-system";

const RN = require("react-native-web");
const draw = (p: Partial<React.ComponentProps<typeof InkWelcome>> = {}) => stage(React.createElement(InkWelcome, { title: "Sign in to start", children: null, ...p }));

// Web 4cc3a72b (CR-0006) and owner D7 (20 Dec): Terms and Privacy open web's pages; each has a 48 x 48 touch area.
test("InkWelcome: Terms and Privacy open web's pages", () => {
  assert.deepEqual(WEB_PAGES, { terms: "https://goserve-app.pages.dev/terms/", privacy: "https://goserve-app.pages.dev/privacy/" });
  const opened: string[] = [];
  const real = RN.Linking.openURL;
  RN.Linking.openURL = async (u: string) => { opened.push(u); };
  try {
    const s = draw();
    assert.ok(s.html.includes("By continuing you agree to our") && s.html.includes(">Terms<") && s.html.includes(">Privacy<"));
    s.press("welcome-terms"); s.press("welcome-privacy");
  } finally { RN.Linking.openURL = real; }
  assert.deepEqual(opened, [WEB_PAGES.terms, WEB_PAGES.privacy]);
});

test("InkWelcome: each link's touch area is 48 high, ends above the first button, and keeps the link's look", () => {
  const s = welcomeLayout(ink("day"));
  assert.equal(s.terms.lineHeight + termsHit.top + termsHit.bottom >= 48, true);
  assert.ok(termsHit.bottom < s.terms.marginBottom, "a tap on the button's top edge still presses the button");
  assert.ok(s.link.textDecorationLine === "underline" && s.link.color === ink("day").color.mdOnSurface);
});

// Web 4cc3a72b (CR-0007): from the Google tap until its sheet comes: the bar on the button, the Terms line rests.
test("InkWelcome and StaffWelcome: busy rests the Terms line; the staff Google button shows the bar and says Opening Google", () => {
  const { StaffWelcome } = require("./InkWelcome");
  const calm = draw();
  assert.ok(!calm.html.includes("r-pointerEvents-") && !calm.html.includes("opacity:0.5"));
  for (const app of ["kitchen", "rider"]) {
    const s = stage(React.createElement(StaffWelcome, { app, onSignIn: () => {}, busy: true }));
    assert.ok(s.html.includes("opacity:0.5") && s.html.includes("r-pointerEvents-"), `${app}: the Terms line rests`);
    assert.ok(s.html.includes('data-testid="busy-bar"') && s.html.includes('aria-label="Opening Google"'), app);
  }
});

// Web 4cc3a72b (CR-0008): the Google line above Terms is in the error style: 14 / 600.
test("InkWelcome: the error line is 600, 14, centred, in the error colour", () => {
  const t = ink("day"), s = welcomeLayout(t);
  assert.deepEqual([s.error.fontFamily, s.error.fontSize, s.error.textAlign, s.error.color], ["AnekLatin_600SemiBold", 14, "center", t.color.error]);
});
