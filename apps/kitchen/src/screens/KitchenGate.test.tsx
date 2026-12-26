import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KitchenGate } from "./KitchenGate";

test("KitchenGate: component instantiates cleanly as React component", () => {
  const element = React.createElement(KitchenGate, {
    children: (gate) => React.createElement("div", null, `Kitchen: ${gate.name}`),
  });
  assert.ok(element);
  assert.equal(element.type, KitchenGate);
});

test("KitchenGate: renders authorized gate child with kitchen name and open state", () => {
  const html = renderToStaticMarkup(
    React.createElement(KitchenGate, {
      initialName: "Central Hub #1",
      initialOpen: true,
      testID: "test-kitchen-gate",
      children: (gate) =>
        React.createElement(
          "div",
          null,
          `Open: ${gate.open}, Hub: ${gate.name}, Hours: ${gate.opensAt} - ${gate.closesAt}`
        ),
    })
  );

  assert.ok(html.includes("test-kitchen-gate"), "Must render testID");
  assert.ok(html.includes("Central Hub #1"), "Must render kitchen name");
  assert.ok(html.includes("Open: true"), "Must render open state");
  assert.ok(html.includes("11:00 AM - 11:00 PM"), "Must render operating hours");
});

const door = (initialStatus: "loading" | "signed_out" | "not_staff" | "staff") =>
  renderToStaticMarkup(React.createElement(KitchenGate, { initialStatus, children: () => React.createElement("div", null, "TICKETS") }));

test("KitchenGate: loading says web's words and shows no tickets", () => {
  const out = door("loading");
  assert.match(out, />Your kitchen</);
  assert.match(out, />Loading…</);
  assert.doesNotMatch(out, /TICKETS|Sign in to cook/);
});

test("KitchenGate: signed out shows web's sign-in title and sub", () => {
  const out = door("signed_out");
  assert.match(out, /Kitchen app · tickets in, food out/);
  assert.match(out, />Sign in to cook</);
  assert.match(out, /Then: new orders ring on this phone\./);
  assert.match(out, /Continue with Google/);
  assert.doesNotMatch(out, /TICKETS|Only verified staff/);
});

test("KitchenGate: not staff shows web's words, Sign out above Check again", () => {
  const out = door("not_staff");
  assert.match(out, />Not kitchen staff yet</);
  assert.match(out, /This account is not kitchen staff\. Ask the admin to add it to your kitchen, then open this page again\./);
  assert.match(out, />Signed in</);
  assert.ok(out.indexOf(">Sign out<") > 0 && out.indexOf(">Sign out<") < out.indexOf(">Check again<"), "the main button is last");
  assert.doesNotMatch(out, /TICKETS|Continue with Google/);
});

test("KitchenGate: staff see the tickets", () => {
  assert.match(door("staff"), /TICKETS/);
});

test("KitchenGate: the test-only email sign-in shows only with EXPO_PUBLIC_E2E_SIGNIN=1 (E2)", () => {
  const door = (initialStatus: "signed_out" | "not_staff") =>
    renderToStaticMarkup(React.createElement(KitchenGate, { initialStatus, children: () => React.createElement("div", null, "IN") }));
  const before = process.env.EXPO_PUBLIC_E2E_SIGNIN;
  try {
    delete process.env.EXPO_PUBLIC_E2E_SIGNIN;
    const off = door("signed_out");
    assert.doesNotMatch(off, /kitchen-e2e-/, "no flag: the Google-only door");
    assert.match(off, /Continue with Google/);
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "0";
    assert.equal(door("signed_out"), off, "any value but 1 is the same Google-only door");
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "1";
    const on = door("signed_out");
    for (const id of ["kitchen-e2e-email", "kitchen-e2e-password", "kitchen-e2e-continue"]) assert.match(on, new RegExp(`data-testid="${id}"`));
    assert.match(on, /Continue with Google/);
    assert.doesNotMatch(door("not_staff"), /kitchen-e2e-/, "the form is on the signed-out door only");
  } finally {
    if (before === undefined) delete process.env.EXPO_PUBLIC_E2E_SIGNIN; else process.env.EXPO_PUBLIC_E2E_SIGNIN = before;
  }
});

// P1-23 (audit N1, last line): the kitchen's phone row follows the sign in. The gate's tests draw still pictures, so effects
// do not run; these guards read the file, like the customer's P1-16 guard.
import { readFileSync } from "node:fs";
import { join } from "node:path";
const gate = readFileSync(join(__dirname, "KitchenGate.tsx"), "utf8");
test("P1-23: a signed-in cook's phone is saved again, with no ask and no wait on the door", () => {
  const staff = gate.slice(gate.indexOf(`if (d.status === "staff")`), gate.indexOf(`else { setRow(null)`));
  assert.match(staff, /void alertsState\(\)\.then\(\(st\) => \(st === "on" \? deviceToken\(\) : null\)\)\.then\(\(t\) => \(t \? livePush\.registerDevice\(t, "kitchen", \(id, key\) => keepPhone\(String\(id\), key\)\) : false\)\)\.catch\(\(\) => \{\}\)/);
  assert.ok(!staff.includes("await"), "the door never waits for the phone row");
  assert.ok(!/askAlerts/.test(gate), "the gate never asks for alerts");
});
test("P1-23: sign out forgets this phone's row before the sign in goes", () => {
  const out = gate.slice(gate.indexOf("const handleSignOut"));
  const f = out.indexOf('await livePush.forgetDevice((await deviceToken("forget"))?.token ?? null, undefined, "kitchen")'), s = out.indexOf("liveStaff.staffSignOut()");
  assert.ok(f > 0 && s > f, `${f} ${s}`);
});

// T4 (section 16): every phone row the kitchen app saves says "kitchen", so the server can ring this app when it is closed.
test("T4: both kitchen saves pass \"kitchen\" (the gate and Turn on alerts); none is left without it", () => {
  const app = readFileSync(join(__dirname, "..", "App.tsx"), "utf8");
  assert.ok(app.includes(`if (d) await livePush.registerDevice(d, "kitchen", (id, key) => keepPhone(String(id), key));`), "Turn on alerts");
  for (const [name, src] of [["KitchenGate.tsx", gate], ["App.tsx", app]] as const) {
    const calls = src.match(/registerDevice\((?:[^()]+|\((?:[^()]+|\([^()]*\))*\))*\)/g) ?? [];
    assert.ok(calls.length > 0 && calls.every((c) => c.endsWith(`, "kitchen", (id, key) => keepPhone(String(id), key))`)), `${name}: ${calls.join(" ")}`);
  }
});
