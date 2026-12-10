import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as api from "../index";

const src = join(__dirname, "..");

test("the brain folder is on the api-client list (F1-S23)", () => {
  assert.equal(typeof api.liveBrain, "object");
  assert.equal(readFileSync(join(src, "index.ts"), "utf8").split('export * as liveBrain from "./brain";').length - 1, 1);
  assert.equal(JSON.parse(readFileSync(join(src, "..", "package.json"), "utf8")).dependencies["@goserve/brain"], "*");
});
