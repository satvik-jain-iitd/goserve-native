import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { stage } from "../../../../tests/stage";
import { SignInSteps, cleanPhone, isMobile, isEmail, cleanEmail, cleanCode, showPhone, stepsLayout } from "./SignInSteps";

const noop = () => {};
const draw = (p: Partial<React.ComponentProps<typeof SignInSteps>> = {}) => stage(React.createElement(SignInSteps, { way: "mobile", onWays: noop, onVerified: noop, ...p }));

test("SignInSteps: the mobile step (state signin-number): web's words, Send code off until ten digits, Other ways first", () => {
  const s = draw();
  for (const w of ["Where do we reach you?", "Mobile", "10 digit number", "Enter your 10 digit number.", "Other ways to sign in", "Send code"]) assert.ok(s.html.includes(w), w);
  assert.equal(s.off("signin-send"), true);
  const order = s.order();
  assert.ok(order.indexOf("signin-other-ways") < order.indexOf("signin-send"), "the main button is last");
});

test("SignInSteps: the code step (state signin-code): six boxes, Change number, the resend wait, Verify off until six digits", () => {
  const s = draw({ start: { step: "code", phone: "9876543210", wait: 30 } });
  for (const w of ["Enter the 6 digit code", "Sent to +91 9876543210", "Change number", "Resend code in 30 sec", "Verify"]) assert.ok(s.html.includes(w), w);
  for (let i = 1; i <= 6; i++) assert.ok(s.html.includes(`Digit ${i}`));
  assert.equal(s.off("signin-verify"), true);
  assert.equal(draw({ start: { step: "code", phone: "9876543210", digits: "123456" } }).off("signin-verify"), false);
  // the wait over: Resend code is a link
  assert.ok(draw({ start: { step: "code", phone: "9876543210", wait: 0 } }).html.includes("Resend code<"));
});

test("SignInSteps: the email and password steps (states signin-email, signin-password)", () => {
  const e = draw({ way: "email" });
  for (const w of ["What is your email?", "Email", "name@example.com", "Enter your email.", "Continue"]) assert.ok(e.html.includes(w), w);
  const p = draw({ way: "email", start: { step: "password", email: "Asha@Example.com ", has: "new" } });
  for (const w of ["Set a password", "For asha@example.com", "Password", "Show", "Change email", "8 characters or more"]) assert.ok(p.html.includes(w), w);
  assert.equal(p.off("signin-password-continue"), true);
  const old = draw({ way: "email", start: { step: "password", email: "asha@example.com", has: "password" } });
  assert.ok(old.html.includes("Enter your password") && !old.html.includes("8 characters or more"));
});

test("SignInSteps: an error takes the line and keeps its room; Back from the first step goes to the ways", () => {
  const s = draw({ start: { error: { ok: false, error: "too_many_sends", message: "Too many codes. Try again in an hour." }, phone: "9876543210" } });
  assert.ok(s.html.includes("Too many codes. Try again in an hour."));
  assert.equal(s.off("signin-send"), true, "no send while sends are locked");
  let ways = false;
  draw({ onWays: () => { ways = true; } }).press("signin-other-ways");
  assert.ok(ways);
});

test("SignInSteps helpers: web's phone, email and code rules", () => {
  assert.equal(cleanPhone("+91 98765 43210"), "9876543210");
  assert.equal(cleanPhone("09876543210"), "9876543210");
  assert.ok(isMobile("9876543210") && !isMobile("5876543210") && !isMobile("987654321"));
  assert.ok(isEmail("a@b.co") && !isEmail("a@b") && !isEmail("a b@c.de"));
  assert.equal(cleanEmail("  Asha@Example.COM "), "asha@example.com");
  assert.equal(cleanCode("12 34-5678"), "123456");
  assert.equal(showPhone("9876543210"), "+91 9876543210");
});

test("SignInSteps: web's numbers (as a phone draws them), Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = stepsLayout(t);
    assert.deepEqual([s.body.gap, s.field.gap, s.box.height, s.box.borderColor, s.input.fontSize, s.boxOn.borderWidth, s.boxOn.borderColor], [16, 6, 48, t.color.mdOutline, 18, 2, t.color.mdPrimary]);
    assert.deepEqual([s.boxes.gap, s.boxes.marginTop, s.digit.height, s.digit.fontSize, s.codeRow.minHeight, s.sub.marginTop, s.foot.gap, s.line.minHeight], [8, 12, 56, 17, 44, -8, 12, 19.6]);
  }
});

// Web 6b068867 (CR-0011): while the code is sent, Send code keeps its words and fill with the busy bar; the field and Other ways rest.
test("SignInSteps: sending the code: Send code keeps its words, the bar, Sending code; field and Other ways rest", () => {
  const s = draw({ start: { phone: "9876543210", busy: "send" } });
  assert.ok(!s.html.includes("Sending…"));
  assert.ok(s.html.includes(">Send code<") && s.html.includes('aria-label="Sending code"') && s.html.includes('data-testid="busy-bar"'));
  assert.equal((s.html.match(/opacity:0\.5/g) ?? []).length, 2, "the field and Other ways at 50%");
  assert.ok(s.html.includes("r-pointerEvents-"));
  assert.ok(!draw({ start: { phone: "9876543210" } }).html.includes("opacity:0.5"));
});

// Web f02209a8 (CR-0014): the sixth digit, typed, pasted or from the SMS, checks the code at once.
test("SignInSteps typeCode: the sixth digit checks the code; fewer do not; a paste fills on; a cleared box does not", () => {
  const { typeCode } = require("./SignInSteps");
  const e = Array(6).fill("");
  assert.deepEqual(typeCode(e, 0, "4"), { next: ["4", "", "", "", "", ""], check: false, focus: 1 });
  assert.deepEqual(typeCode(["1", "2", "3", "4", "5", ""], 5, "6"), { next: ["1", "2", "3", "4", "5", "6"], check: true, focus: null }, "typed");
  assert.deepEqual(typeCode(e, 0, "123456"), { next: ["1", "2", "3", "4", "5", "6"], check: true, focus: null }, "pasted or SMS");
  assert.deepEqual(typeCode(e, 2, "9876"), { next: ["", "", "9", "8", "7", "6"], check: false, focus: null }, "fills on, but box 1 and 2 are empty");
  assert.deepEqual(typeCode(["1", "2", "3", "4", "5", "6"], 3, ""), { next: ["1", "2", "3", "", "5", "6"], check: false, focus: null }, "a cleared box checks nothing");
});

// Web f02209a8 (CR-0016): while the code is checked, Verify keeps its word with the bar; the boxes and the row rest. Resend is not a check.
test("SignInSteps: checking the code: Verify keeps its word, the bar, Checking code; boxes and row rest; Resend: Verify off, no bar", () => {
  const s = draw({ start: { step: "code", phone: "9876543210", digits: "123456", wait: 0, busy: "verify" } });
  assert.ok(!s.html.includes("Checking…"));
  assert.ok(s.html.includes(">Verify<") && s.html.includes('aria-label="Checking code"') && s.html.includes('data-testid="busy-bar"'));
  assert.equal((s.html.match(/opacity:0\.5/g) ?? []).length, 2, "the boxes and the row at 50%");
  const r = draw({ start: { step: "code", phone: "9876543210", digits: "123456", wait: 0, busy: "send" } });
  assert.equal(r.off("signin-verify"), true);
  assert.ok(!r.html.includes('data-testid="busy-bar"') && !r.html.includes("Checking code"));
});

// Web f02209a8 (CR-0015) and 8028c403 (CR-0021): Change number, Resend code, Show and Change email: 48 dp touch areas, look kept.
test("SignInSteps: Change number, Resend code, Show and Change email reach 48 dp tall and wide", () => {
  const { ink } = require("@goserve/design-system");
  const l = stepsLayout(ink("day"));
  const tall = (id: string, s: any, base: number) => { const h = s.props(id).hitSlop ?? {}; return base + (h.top ?? 0) + (h.bottom ?? 0); };
  const code = draw({ start: { step: "code", phone: "9876543210", wait: 0 } });
  const pw = draw({ way: "email", start: { step: "password", email: "a@b.co", has: "password" } });
  assert.ok(tall("signin-change-number", code, l.link.minHeight) >= 48);
  assert.ok(tall("signin-resend", code, l.link.minHeight) >= 48);
  assert.ok(tall("signin-change-email", pw, l.link.minHeight) >= 48);
  assert.ok(tall("signin-show", pw, l.box.height - 2) >= 48, "Show fills the box inside its 1 dp line");
  assert.equal(l.link.minHeight, 44, "the row keeps its height");
});

// Web 8028c403 (CR-0017, CR-0020): the number, email and password steps open with the cursor in their field.
test("SignInSteps: the number, email and password fields take the cursor when their step opens", () => {
  assert.equal(draw().input("signin-phone").autoFocus, true);
  assert.equal(draw({ way: "email" }).input("signin-email").autoFocus, true);
  assert.equal(draw({ way: "email", start: { step: "password", email: "a@b.co" } }).input("signin-password-input").autoFocus, true);
});

// Web 8028c403 (CR-0018): a part email, on leave or the keypad's Next, says what is missing; grey, in the same line.
test("SignInSteps: a part email: Enter your full email, like name@example.com.", () => {
  const { emailLine } = require("./SignInSteps");
  assert.equal(emailLine("", false), "Enter your email.");
  assert.equal(emailLine("asha@", false), "Enter your email.", "still typing: the field was not left");
  assert.equal(emailLine("asha@", true), "Enter your full email, like name@example.com.");
  assert.equal(emailLine("", true), "Enter your email.");
  assert.equal(emailLine("asha@example.com", true), "");
  assert.ok(draw({ way: "email", start: { email: "asha@" } }).html.includes("Enter your email."), "on open the field was not left yet");
});

// Web 8028c403 (CR-0019, CR-0022): while the email or password is checked, Continue keeps its word with the bar; the field is read-only; the links rest.
test("SignInSteps: checking the email or the password: Continue keeps its word, the bar, read-only field, links rest", () => {
  const e = draw({ way: "email", start: { email: "asha@example.com", busy: "email" } });
  assert.ok(!e.html.includes("Checking…") && e.html.includes(">Continue<") && e.html.includes('aria-label="Checking email"') && e.html.includes('data-testid="busy-bar"'));
  assert.equal(e.input("signin-email").editable, false);
  assert.equal(e.off("signin-other-ways"), true, "Other ways rests");
  const p = draw({ way: "email", start: { step: "password", email: "asha@example.com", has: "password", busy: "password" } });
  assert.ok(!p.html.includes("Checking…") && p.html.includes(">Continue<") && p.html.includes('aria-label="Signing in"') && p.html.includes('data-testid="busy-bar"'));
  assert.equal(p.input("signin-password-input").editable, false);
  assert.ok(p.off("signin-show") && p.off("signin-change-email"), "Show and Change email do not react");
  assert.ok((p.html.match(/opacity:0\.5/g) ?? []).length >= 2, "Show and Change email at 50%");
  const calm = draw({ way: "email", start: { step: "password", email: "asha@example.com", has: "password" } });
  assert.ok(!calm.off("signin-show") && calm.input("signin-password-input").editable !== false);
});

// CR-0019: the phone's Back on any sign-in step goes back one step (the answer it waits for is dropped).
test("SignInSteps backStep: Back goes back one step", () => {
  const { backStep } = require("./SignInSteps");
  assert.deepEqual(["mobile", "email", "code", "password"].map(backStep), ["ways", "ways", "mobile", "email"]);
});

// Web 8028c403 (CR-0023): the password step has "Other ways to sign in" above Continue; it goes to the welcome and keeps the email.
test("SignInSteps: the password step's Other ways, above Continue, goes to the ways with the email kept", () => {
  let kept: string | undefined;
  const p = draw({ way: "email", onWays: (e?: string) => { kept = e; }, start: { step: "password", email: "Asha@Example.com", has: "password" } });
  const order = p.order();
  assert.ok(order.includes("signin-other-ways") && order.indexOf("signin-other-ways") < order.indexOf("signin-password-continue"));
  p.press("signin-other-ways");
  assert.equal(kept, "Asha@Example.com");
  assert.ok(draw({ way: "email", keptEmail: "asha@example.com" }).html.includes('value="asha@example.com"'), "Continue with email opens with it");
});
