// W1-16, CR-0052 (web customer-to-the-bill.md): which ways to sign in show, and whether "Other ways to sign in" does.
// The order is web's (lib/otpGate.ts waysShown, b91fcdf): email, mobile, Google.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { signInWays } from "./loginWays";

test("defaults: mobile on, email off, Google off", () => {
  assert.deepEqual(signInWays(), { listed: ["mobile"], otherWays: false });
  assert.deepEqual(signInWays({ email: true }).listed, ["email", "mobile"], "a switch not given keeps its default");
});

test("only the ways that are on show", () => {
  assert.deepEqual(signInWays({ mobile: true, google: true }).listed, ["mobile", "google"], "Google switched on comes back");
  assert.deepEqual(signInWays({ email: true, mobile: true, google: true }).listed, ["email", "mobile", "google"]);
  assert.deepEqual(signInWays({ email: true, mobile: false }).listed, ["email"]);
});

test("none ready: Google shows, so no one is locked out", () => {
  assert.deepEqual(signInWays({ email: false, mobile: false, google: false }), { listed: ["google"], otherWays: false });
});

test("one way on: no Other ways to sign in; two or more: it shows", () => {
  for (const only of ["email", "mobile", "google"] as const) {
    assert.equal(signInWays({ email: false, mobile: false, google: false, [only]: true }).otherWays, false, only);
  }
  assert.equal(signInWays({ email: true, mobile: true }).otherWays, true);
  assert.equal(signInWays({ mobile: true, google: true }).otherWays, true);
});
