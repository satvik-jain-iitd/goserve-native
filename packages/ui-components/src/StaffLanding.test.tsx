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
