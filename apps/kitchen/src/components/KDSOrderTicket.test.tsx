import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KDSOrderTicket } from "./KDSOrderTicket";
import { KDSTicket } from "@goserve/domain-models";

test("KDSOrderTicket: renders order ticket with item lines, station SLA, and status stamp", () => {
  const mockTicket: KDSTicket = {
    orderId: "ord-test-kds-1",
    displayId: "GS-4921",
    receivedAt: new Date().toISOString(),
    targetReadyAt: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
    status: "confirmed",
    items: [
      {
        id: "item-1",
        menuItemId: "item-1",
        name: "Ghar Ki Veg Thali",
        price: 119,
        quantity: 2,
        isVeg: true,
        totalItemPrice: 238,
        isPrepared: false,
        station: "assembly",
      },
    ],
    specialInstructions: "Less oil in dal please",
  };

  const element = React.createElement(KDSOrderTicket, {
    ticket: mockTicket,
    onAdvanceStatus: () => {},
  });

  const html = renderToStaticMarkup(element);

  assert.ok(html.includes("#GS-4921"), "Must render order display ID");
  assert.ok(html.includes("Target 8 mins SLA"), "Must render 8-minute target SLA");
  assert.ok(html.includes("Ghar Ki Veg Thali"), "Must render item name");
  assert.ok(html.includes("× 2"), "Must render item quantity");
  assert.ok(html.includes("Less oil in dal please"), "Must render special instructions note");
});
