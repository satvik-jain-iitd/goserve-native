import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SLARadarCard } from "./SLARadarCard";
import { SLABreachAlert } from "@goserve/domain-models";

test("SLARadarCard: renders order display ID, stage indicator, and expedite action", () => {
  const mockAlert: SLABreachAlert = {
    orderId: "ord-sla-1",
    displayId: "GS-8841",
    elapsedMinutes: 12,
    targetMinutes: 15,
    stage: "rider_transit",
    assignedRider: "Vikas Patel",
    severity: "warning",
    flaggedAt: new Date().toISOString(),
  };

  const element = React.createElement(SLARadarCard, { alert: mockAlert });
  const html = renderToStaticMarkup(element);

  assert.ok(html.includes("#GS-8841"), "Must render alert display ID");
  assert.ok(html.includes("Rider Transit"), "Must render stage title");
  assert.ok(html.includes("12m / 15m"), "Must render elapsed vs target SLA minutes");
  assert.ok(html.includes("Vikas Patel"), "Must render assigned rider");
  assert.ok(html.includes("Expedite"), "Must render expedite action button");
  assert.ok(html.includes("<svg"), "Must render branded SVG icon");
});
