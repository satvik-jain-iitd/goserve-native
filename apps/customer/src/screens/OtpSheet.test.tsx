import "../../../../test-setup";
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
require.cache[modalPath]!.exports = { __esModule: true, default: ({ visible, children }: { visible?: boolean; children?: React.ReactNode }) => (visible ? React.createElement(React.Fragment, null, children) : null) };
const { OtpSheet, isMobile, showPhone, mockOtp } = require("./OtpSheet") as typeof import("./OtpSheet");
type Props = React.ComponentProps<typeof OtpSheet>;

const noop = () => {};
const html = (p: Partial<Props> = {}) => renderToStaticMarkup(React.createElement(OtpSheet, { visible: true, onClose: noop, onVerified: noop, ...p }));
const has = (h: string, ...words: string[]) => words.forEach((w) => assert.ok(h.includes(w), `missing: ${w}`));
const hasNot = (h: string, ...words: string[]) => words.forEach((w) => assert.ok(!h.includes(w), `should not show: ${w}`));

test("OtpSheet: closed shows nothing", () => {
  assert.equal(html({ visible: false }), "");
});

test("OtpSheet: number step has web's words, the reason line, and the main button last", () => {
  const h = html();
  has(h, "Your mobile number", "Mobile number", "+91", "Enter your 10 digit number.", "Not now", "Send code");
  hasNot(h, "Send code →", "We will send an SMS", "Where do we reach you?");
  assert.ok(h.indexOf("Not now") < h.indexOf("Send code"), "the main button is last");
});

test("OtpSheet: a good number drops the reason line", () => {
  hasNot(html({ phone: "9811012345" }), "Enter your 10 digit number.");
});

test("OtpSheet: welcome mode has its own title and no way to close", () => {
  const h = html({ welcome: true });
  has(h, "Where do we reach you?", "10 digit number", "Send code");
  hasNot(h, "Not now", "Your mobile number", 'aria-label="Close"');
});

test("OtpSheet: code step has web's words and the resend timer", () => {
  const h = html({ phone: "9811012345", start: { step: "code" } });
  has(h, "Enter the 6 digit code", "Sent to +91 9811012345", "Change number", "Digit 1", "Digit 6", "Enter the 6 digit code.", "Resend code in 30 sec", "Verify");
  hasNot(h, "Verify &amp; Continue", "Quick Test", "Sign in with this number");
  assert.ok(h.indexOf("Resend code in") < h.lastIndexOf("Verify"), "the main button is last");
});

test("OtpSheet: a full code drops the reason line; the timer at zero shows Resend code", () => {
  const h = html({ phone: "9811012345", start: { step: "code", digits: "123456", wait: 0 } });
  hasNot(h, "Enter the 6 digit code.", "Resend code in");
  has(h, "Resend code");
});

test("OtpSheet: a number that is already used offers the returning customer two ways, the main one last", () => {
  const h = html({ phone: "9811012345", start: { step: "code", digits: "123456", error: { ok: false, error: "phone_in_use", message: "This number already has an account." } } });
  has(h, "This number already has an account.", "Sign in with this number", "Use another number");
  assert.ok(h.indexOf("Use another number") < h.indexOf("Sign in with this number"));
});

test("OtpSheet: any other error shows its line only", () => {
  const h = html({ phone: "9811012345", start: { step: "code", error: { ok: false, error: "wrong_code", message: "That code is not right." } } });
  has(h, "That code is not right.", 'role="alert"');
  hasNot(h, "Sign in with this number", "Use another number");
});

test("OtpSheet: too many sends shows the line and hides the number reason", () => {
  const h = html({ start: { error: { ok: false, error: "too_many_sends", message: "Too many codes. Try again in a few minutes." } } });
  has(h, "Too many codes. Try again in a few minutes.");
  hasNot(h, "Enter your 10 digit number.");
});

test("OtpSheet: isMobile and showPhone follow web lib/otp", () => {
  assert.equal(isMobile("9811012345"), true);
  assert.equal(isMobile("5811012345"), false);   // an Indian mobile starts 6 to 9
  assert.equal(isMobile("98110"), false);
  assert.equal(showPhone("9811012345"), "+91 9811012345");
});

test("OtpSheet: the mock passes every send and every code (no SMS in native)", async () => {
  assert.deepEqual(await mockOtp.sendCode("9811012345"), { ok: true });
  assert.deepEqual(await mockOtp.finishSignIn("9811012345", "123456"), { ok: true });
});
