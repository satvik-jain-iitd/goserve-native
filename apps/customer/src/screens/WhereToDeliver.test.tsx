import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert";
import WhereToDeliver from "./WhereToDeliver";

const noop = () => {};
// Modal renders nothing in the node test env, so read text from the element tree.
const text = (n: any): string =>
  n == null || typeof n === "boolean" ? "" : typeof n === "string" || typeof n === "number" ? String(n)
  : Array.isArray(n) ? n.map(text).join(" ") : text(n.props?.children);

test("WhereToDeliver: shows title and both buttons", () => {
  const html = text(WhereToDeliver({ served: true, onOther: noop, onCurrent: noop }));
  assert.ok(html.includes("Where should we deliver?"));
  assert.ok(html.includes("Use another address"));
  assert.ok(html.includes("Use current location"));
  assert.ok(!html.includes("We do not deliver here yet"));
});

test("WhereToDeliver: not served shows message", () => {
  const html = text(WhereToDeliver({ served: false, onOther: noop, onCurrent: noop }));
  assert.ok(html.includes("We do not deliver here yet"));
});

test("WhereToDeliver: wires props and disables current button when not served", () => {
  let other = false;
  let current = false;
  const tree: any = WhereToDeliver({ served: false, onOther: () => { other = true; }, onCurrent: () => { current = true; } });
  const sheet = tree.props.children.props.children;
  const [, ghost, filled] = sheet.props.children;
  ghost.props.onPress();
  assert.ok(other);
  assert.strictEqual(filled.props.disabled, true);
  filled.props.onPress();
  assert.ok(current);
});
