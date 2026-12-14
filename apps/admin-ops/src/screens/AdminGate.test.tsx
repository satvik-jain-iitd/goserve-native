import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminGate } from "./AdminGate";

test("AdminGate: component instantiates cleanly as React component", () => {
  const element = React.createElement(AdminGate, {
    children: (gate) => React.createElement("div", null, `Admin: ${gate.name}`),
  });
  assert.ok(element);
  assert.equal(element.type, AdminGate);
});

test("AdminGate: renders authorized gate child with admin name and email", () => {
  const html = renderToStaticMarkup(
    React.createElement(AdminGate, {
      initialName: "Satvik Jain",
      initialEmail: "satvik@goserve.in",
      testID: "test-admin-gate",
      children: (gate) =>
        React.createElement(
          "div",
          null,
          `Admin: ${gate.name}, Email: ${gate.email}`
        ),
    })
  );

  assert.ok(html.includes("test-admin-gate"), "Must render testID");
  assert.ok(html.includes("Satvik Jain"), "Must render admin name");
  assert.ok(html.includes("satvik@goserve.in"), "Must render admin email");
});

test("AdminGate: web's Loading and Not an admin account doors", () => {
  const draw = (initialStatus: "loading" | "not_admin") =>
    renderToStaticMarkup(React.createElement(AdminGate, { initialStatus, children: () => React.createElement("p", null, "inside") }));
  const loading = draw("loading");
  assert.ok(loading.includes("Loading…") && !loading.includes("inside"));
  const no = draw("not_admin");
  for (const w of ["Not an admin account", "This Google account is not on the admin list. Sign in with the admin account, or ask an admin to add this one.", "Sign out", "Signed in"]) assert.ok(no.includes(w), w);
  assert.ok(!no.includes("inside") && !no.includes("Continue with Google"));
});

test("AdminGate: the test-only email sign-in shows only with EXPO_PUBLIC_E2E_SIGNIN=1 (E3)", () => {
  const door = (initialStatus: "signed_out" | "not_admin") =>
    renderToStaticMarkup(React.createElement(AdminGate, { initialStatus, children: () => React.createElement("div", null, "IN") }));
  const before = process.env.EXPO_PUBLIC_E2E_SIGNIN;
  try {
    delete process.env.EXPO_PUBLIC_E2E_SIGNIN;
    const off = door("signed_out");
    assert.doesNotMatch(off, /admin-e2e-/, "no flag: the Google-only door");
    assert.match(off, /admin-signin-button/);
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "0";
    assert.equal(door("signed_out"), off, "any value but 1 is the same Google-only door");
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "1";
    const on = door("signed_out");
    for (const id of ["admin-e2e-email", "admin-e2e-password", "admin-e2e-continue"]) assert.match(on, new RegExp(`data-testid="${id}"`));
    assert.match(on, /admin-signin-button/);
    assert.doesNotMatch(door("not_admin"), /admin-e2e-/, "the form is on the signed-out door only");
  } finally {
    if (before === undefined) delete process.env.EXPO_PUBLIC_E2E_SIGNIN; else process.env.EXPO_PUBLIC_E2E_SIGNIN = before;
  }
});
