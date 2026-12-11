import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Brief } from "@goserve/brain";
import { BriefPage } from "./BriefPage";
import { adminLayout } from "../screens/adminLayout";

const { ink } = require("@goserve/design-system");

const brief = (o: Partial<Brief> = {}): Brief => ({
  day: "2026-12-10", version: "brief@1", title: "Thu 10 Dec", top: "2 things need you today.",
  parts: [
    { name: "came_in", title: "What came in", lines: [{ text: "41 orders, 3 more than last Thursday.", mark: "ok" }] },
    { name: "missing", title: "What is missing", lines: [{ text: "Diary covers 80% of ended orders.", mark: "bad" }, { text: "One health check is late.", mark: "watch" }] },
    { name: "models", title: "How models did", lines: [] },
  ],
  ...o,
});
const html = (b: Brief | null) => renderToStaticMarkup(<BriefPage brief={b} />);

test("the top line comes first", () => {
  const h = html(brief());
  assert.ok(h.includes("2 things need you today."));
  assert.ok(h.indexOf("2 things need you today.") < h.indexOf("What came in"));
  assert.ok(h.indexOf("What came in") < h.indexOf("What is missing") && h.indexOf("What is missing") < h.indexOf("How models did"));
});

// WCAG relative luminance of a #rrggbb colour.
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (x: string, y: string) => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05); };

test("a bad line carries the picked mark", () => {
  const h = html(brief());
  assert.equal(h.split('data-testid="brief-line-bad"').length - 1, 1, "one bad line, one mark");
  assert.ok(h.includes('data-testid="brief-line-watch"'));
  const rgb = (hex: string) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},`;
  const bad = h.slice(h.indexOf('data-testid="brief-line-bad"'), h.indexOf("Diary covers"));
  assert.ok(bad.includes(`color:${rgb(ink("day").color.mdError)}`), "the bad line is drawn in the error ink");
  for (const mode of ["day", "night"]) {
    const t = ink(mode), a = adminLayout(t);
    assert.ok(contrast(a.alarmFact.color, t.color.mdBackground) >= 4.5, `${mode}: bad text on the page`);
    assert.ok(contrast(a.rowBold.color, t.color.mdBackground) >= 4.5, `${mode}: top line on the page`);
  }
});

test("still reading shows no number", () => {
  const h = html(null);
  assert.ok(h.includes("Reading yesterday..."));
  assert.ok(!/\d/.test(h.replace(/<[^>]*>/g, "")), "no digit in the words");
});

test("the header names the day", () => {
  assert.ok(html(brief()).includes("Thu 10 Dec"));
});

test("an empty part says so, never a blank group", () => {
  assert.ok(html(brief()).includes("Nothing here"));
});
