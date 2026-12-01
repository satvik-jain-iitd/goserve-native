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
