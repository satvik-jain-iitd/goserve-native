import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import OfflineEmpty from "./OfflineEmpty";

test("OfflineEmpty: shows the no-connection message", () => {
  const html = renderToStaticMarkup(React.createElement(OfflineEmpty, { onRetry: () => {} }));
  assert.ok(html.includes("Could not connect to the internet."));
  assert.ok(html.includes("Check your network, then try again."));
  assert.ok(html.includes("Try again"));
});

test("OfflineEmpty: Try again button calls onRetry", () => {
  let n = 0;
  const onRetry = () => { n++; };
  const tree = (OfflineEmpty as any)({ onRetry });
  const find = (el: any): any => {
    if (!el || typeof el !== "object") return null;
    if (el.props?.accessibilityRole === "button") return el;
    const kids = React.Children.toArray(el.props?.children);
    for (const k of kids) { const f = find(k); if (f) return f; }
    return null;
  };
  const btn = find(tree);
  assert.ok(btn);
  btn.props.onPress();
  assert.strictEqual(n, 1);
});
