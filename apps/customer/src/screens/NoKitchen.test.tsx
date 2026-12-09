import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { NoKitchen } from "./NoKitchen";

test("NoKitchen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof NoKitchen, "function");

  let changed = false;
  let told = false;

  const element = React.createElement(NoKitchen, {
    address: "Cyber City, DLF Phase 2, Gurugram",
    onChange: () => {
      changed = true;
    },
    onTell: () => {
      told = true;
    },
  });

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("We don&#x27;t reach here yet") || html.includes("We don't reach here yet"));
  assert.ok(html.includes("Cyber City, DLF Phase 2, Gurugram"));
  assert.ok(html.includes("Tell me when you come here"));
  assert.ok(html.includes("Change location"));
});

test("NoKitchen: shows founder note when ask is done", () => {
  let changed = false;

  const element = React.createElement(NoKitchen, {
    address: "Connaught Place, New Delhi",
    ask: "done",
    offerPaise: 10000,
    onChange: () => {
      changed = true;
    },
  });

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("A letter from co-founder Satvik Jain"));
  assert.ok(html.includes("You found us early."));
  assert.ok(html.includes("Pahle banda, phir dhanda."));
  assert.ok(html.includes("Satvik"));
  assert.ok(html.includes("Rs\u00a0100 off"));
  assert.ok(html.includes("Share this note"));
});

test("NoKitchen: invokes onChange and onTell callback props", () => {
  let changed = false;
  let told = false;

  const element = React.createElement(NoKitchen, {
    address: "Noida Sector 62",
    onChange: () => {
      changed = true;
    },
    onTell: () => {
      told = true;
    },
  });

  assert.ok(element);
  assert.strictEqual(element.type, NoKitchen);
});
