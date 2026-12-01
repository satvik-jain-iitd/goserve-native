import "../../../../test-setup";
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WelcomeScreen } from "./WelcomeScreen";

const html = (p: Partial<React.ComponentProps<typeof WelcomeScreen>> = {}) => renderToStaticMarkup(React.createElement(WelcomeScreen, { onVerified: () => {}, ...p }));

test("WelcomeScreen: the phone code login is off by default, so only Google shows (web googleOnly)", () => {
  const h = html();
  for (const w of ["Sign in to start", "Then: order alerts and your address.", "By continuing you agree to our", "Terms", "Privacy", "Continue with Google", "Hot meals from our kitchen for you in 20 mins"]) assert.ok(h.includes(w), `missing: ${w}`);
  assert.ok(!h.includes("Sign in with mobile number"));
});

test("WelcomeScreen: with the switch on both ways stack, Google (the main one) last", () => {
  const h = html({ otpLoginOn: true });
  assert.ok(h.includes("Sign in with mobile number"));
  assert.ok(h.indexOf("Sign in with mobile number") < h.indexOf("Continue with Google"));
  assert.ok(!h.includes(">Or<"));
});

test("WelcomeScreen: a failed sign-in shows its line", () => {
  const h = html({ error: "No internet. Connect and tap again." });
  assert.ok(h.includes("No internet. Connect and tap again."));
  assert.ok(h.includes('role="alert"'));
});
