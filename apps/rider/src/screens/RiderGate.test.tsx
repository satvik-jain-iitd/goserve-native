import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RiderGate, RiderGateProps, flipDuty, DUTY_ERROR, LOAD_ERROR } from "./RiderGate";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const door = (p: Partial<RiderGateProps> = {}) =>
  renderToStaticMarkup(React.createElement(RiderGate, { ...p, children: (gate) => React.createElement("div", null, `JOBS online:${gate.online} ${gate.name} ${gate.phone}`) }));

test("RiderGate: a rider sees the jobs, with name, phone and duty", () => {
  const out = door({ initialName: "Raju Kumar", initialOnline: true, testID: "test-rider-gate" });
  assert.match(out, /test-rider-gate/);
  assert.match(out, /JOBS online:true Raju Kumar \+91 98110 99887/);
  assert.doesNotMatch(out, /Location band hai|Sign in to ride/);
});

test("RiderGate: loading shows web's header and no jobs", () => {
  const out = door({ initialStatus: "loading" });
  assert.match(out, />Deliveries</);
  assert.match(out, /aria-label="Loading"/);
  assert.doesNotMatch(out, /JOBS|Sign in to ride/);
});

test("RiderGate: signed out shows web's sign-in title and sub", () => {
  const out = door({ initialStatus: "signed_out" });
  assert.match(out, /Rider app · one delivery at a time/);
  assert.match(out, />Sign in to ride</);
  assert.match(out, />Then: your next delivery shows here\.</);
  assert.match(out, /Continue with Google/);
  assert.doesNotMatch(out, /JOBS/);
});

test("RiderGate: the test-only email sign-in shows only with EXPO_PUBLIC_E2E_SIGNIN=1 (E1a)", () => {
  const before = process.env.EXPO_PUBLIC_E2E_SIGNIN;
  try {
    delete process.env.EXPO_PUBLIC_E2E_SIGNIN;
    const off = door({ initialStatus: "signed_out" });
    assert.doesNotMatch(off, /rider-e2e-/, "no flag: the Google-only door");
    assert.match(off, /Continue with Google/);
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "0";
    assert.equal(door({ initialStatus: "signed_out" }), off, "any value but 1 is the same Google-only door");
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "1";
    const on = door({ initialStatus: "signed_out" });
    for (const id of ["rider-e2e-email", "rider-e2e-password", "rider-e2e-continue"]) assert.match(on, new RegExp(`data-testid="${id}"`));
    assert.match(on, /Continue with Google/);
    assert.doesNotMatch(door({ initialStatus: "not_rider" }), /rider-e2e-/, "the form is on the signed-out door only");
  } finally {
    if (before === undefined) delete process.env.EXPO_PUBLIC_E2E_SIGNIN; else process.env.EXPO_PUBLIC_E2E_SIGNIN = before;
  }
});

test("RiderGate: not a rider shows web's words, Sign out above Check again", () => {
  const out = door({ initialStatus: "not_rider" });
  assert.match(out, />Not a rider yet</);
  assert.match(out, /This Google account is not on the rider list\. Ask the admin to add it, then open this page again\./);
  assert.match(out, />Signed in</);
  assert.ok(out.indexOf(">Sign out<") > 0 && out.indexOf(">Sign out<") < out.indexOf(">Check again<"), "the main button is last");
  assert.doesNotMatch(out, /JOBS|Continue with Google/);
});

test("RiderGate: a load error shows on the door", () => {
  assert.ok(door({ initialStatus: "signed_out", initialError: LOAD_ERROR }).includes(LOAD_ERROR));
  assert.ok(door({ initialStatus: "not_rider", initialError: LOAD_ERROR }).includes(LOAD_ERROR));
});

test("RiderGate: the location-off line shows only while online", () => {
  const line = /Location band hai\. Phone ki settings me is app ko location allow karein, tabhi customer ko aap dikhenge\./;
  assert.match(door({ noLocation: true, initialOnline: true }), line);
  assert.doesNotMatch(door({ noLocation: true, initialOnline: false }), line);
  assert.match(door({ noLocation: true, initialOnline: false }), /JOBS online:false/);
});

test("RiderGate: the duty flips only after the call succeeds", async () => {
  const calls: boolean[] = [];
  assert.deepEqual(await flipDuty(false, async (next) => { calls.push(next); }), { online: true, error: null });
  assert.deepEqual(await flipDuty(true, async (next) => { calls.push(next); }), { online: false, error: null });
  assert.deepEqual(calls, [true, false]);
  assert.deepEqual(await flipDuty(false, async () => { throw new Error("net"); }), { online: false, error: DUTY_ERROR });
  assert.equal(DUTY_ERROR, "Could not change your status. Try again.");
});

// R4 (group R): the phone's row goes before the sign out (as KitchenGate's P1-23), while the sign in is still there, so a
// signed-out phone stops ringing for trips. A sample build forgets nothing.
test("R4: sign out forgets this phone's row first, then signs out; a sample build forgets nothing", () => {
  const src = readFileSync(join(__dirname, "RiderGate.tsx"), "utf8");
  const body = src.slice(src.indexOf("const signOut = "), src.indexOf("const [busy, setBusy]"));
  const sample = body.indexOf('if (!live) { setStatus("signed_out"); return; }');
  const forget = body.indexOf('await livePush.forgetDevice((await deviceToken("forget"))?.token ?? null, undefined, "rider");');
  const out = body.indexOf("liveStaff.staffSignOut()");
  assert.ok(sample > 0 && forget > sample && out > forget, `${sample} ${forget} ${out}`);
});
