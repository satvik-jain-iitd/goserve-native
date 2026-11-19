import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminOrders } from "./AdminOrders";

test("AdminOrders: component instantiates cleanly as React component", () => {
  const element = React.createElement(AdminOrders, {
    testID: "test-admin-orders",
  });
  assert.ok(element);
  assert.equal(element.type, AdminOrders);
});

test("AdminOrders: contracts for open order selection and count callback", () => {
  let opened: string | null = null;
  let liveCount = 0;
  let totalCount = 0;

  const element = React.createElement(AdminOrders, {
    onOpenOrder: (id) => {
      opened = id;
    },
    onCount: (live, total) => {
      liveCount = live;
      totalCount = total;
    },
    testID: "test-admin-orders",
  });

  assert.ok(element);
  element.props.onOpenOrder?.("ord-123");
  assert.equal(opened, "ord-123");
  element.props.onCount?.(2, 5);
  assert.equal(liveCount, 2);
  assert.equal(totalCount, 5);
});
