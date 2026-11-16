import assert from "node:assert";
import test from "node:test";
import { apiClient } from "./client";
import { realtimeBus } from "./realtimeBus";
import { MOCK_DELIVERY_ADDRESS } from "./mockData";
import { Order, BroadcastOffer } from "@goserve/domain-models";

test("e2e: complete cross-app multi-role journey simulation", async () => {
  let kitchenNotified = false;
  let riderOfferReceived: BroadcastOffer | null = null;
  let customerOrderDelivered = false;

  // 1. Kitchen listens for new orders
  const unsubKitchen = realtimeBus.subscribe<Order>("kitchen:new_order", (order) => {
    kitchenNotified = true;
  });

  // 2. Rider listens for broadcasts
  const unsubRider = realtimeBus.subscribe<BroadcastOffer>("rider:broadcast", (offer) => {
    riderOfferReceived = offer;
  });

  // 3. Customer places order
  const newOrder = await apiClient.createOrder({
    items: [
      {
        id: "item-1",
        menuItemId: "item-1",
        name: "Classic Rajma Chawal Bowl",
        price: 139,
        quantity: 1,
        isVeg: true,
        totalItemPrice: 139,
      },
    ],
    address: MOCK_DELIVERY_ADDRESS,
    paymentMethod: "upi_intent",
  });

  assert.strictEqual(kitchenNotified, true, "Kitchen should receive live new order event");
  assert.strictEqual(newOrder.status, "confirmed");

  // Customer listens for order updates
  const unsubOrder = apiClient.subscribeToOrder(newOrder.id, (order) => {
    if (order.status === "delivered") {
      customerOrderDelivered = true;
    }
  });

  // 4. Kitchen accepts and prepares order
  await apiClient.updateTicketStatus(newOrder.id, "preparing");
  const cookingOrder = await apiClient.getOrderById(newOrder.id);
  assert.strictEqual(cookingOrder?.status, "preparing");

  // 5. Kitchen marks ready for pickup -> triggers rider broadcast
  await apiClient.updateTicketStatus(newOrder.id, "ready_for_pickup");
  assert.ok(riderOfferReceived, "Rider should receive broadcast offer");
  assert.strictEqual((riderOfferReceived as unknown as BroadcastOffer).orderId, newOrder.id);

  // 6. Rider delivers order
  await apiClient.updateTripStatus(newOrder.id, "delivered");
  const deliveredOrder = await apiClient.getOrderById(newOrder.id);
  assert.strictEqual(deliveredOrder?.status, "delivered");
  assert.strictEqual(customerOrderDelivered, true, "Customer should be notified of delivery completion");

  // Clean up
  unsubKitchen();
  unsubRider();
  unsubOrder();
});
