import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import SignIn from "./SignIn";

const noop = () => {};

test("SignIn: shows Continue with Google when signed out", () => {
  const html = renderToStaticMarkup(React.createElement(SignIn, { onContinueWithGoogle: noop, onSignOut: noop }));
  assert.ok(html.includes("Continue with Google"));
  assert.ok(!html.includes("Signed in as"));
});

test("SignIn: shows signed-in banner with name and Sign out", () => {
  const html = renderToStaticMarkup(React.createElement(SignIn, { name: "Asha", onContinueWithGoogle: noop, onSignOut: noop }));
  assert.ok(html.includes("Signed in as"));
  assert.ok(html.includes("Asha"));
  assert.ok(html.includes("Sign out"));
  assert.ok(!html.includes("Continue with Google"));
});

test("SignIn: shows error and help text", () => {
  const html = renderToStaticMarkup(React.createElement(SignIn, { error: "Sign-in failed", help: "We only use your name", onContinueWithGoogle: noop, onSignOut: noop }));
  assert.ok(html.includes("Sign-in failed"));
  assert.ok(html.includes("We only use your name"));
});

test("SignIn: main button is wired to onContinueWithGoogle; Sign out to onSignOut", () => {
  const { stage } = require("../../../../tests/stage");
  let called = "";
  stage(React.createElement(SignIn, { onContinueWithGoogle: () => { called = "google"; }, onSignOut: noop })).press("google-signin");
  assert.strictEqual(called, "google");
  stage(React.createElement(SignIn, { name: "Asha", onContinueWithGoogle: noop, onSignOut: () => { called = "out"; } })).press("google-signout");
  assert.strictEqual(called, "out");
});
