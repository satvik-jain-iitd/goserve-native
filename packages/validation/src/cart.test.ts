import assert from "node:assert";
import test from "node:test";
import { calculateCartPricing, validateCart } from "./cart";
import { OrderItem } from "@goserve/domain-models";

test("cart: pricing breakdown under free delivery threshold", () => {
  const items: OrderItem[] = [
    {
      id: "1",
      menuItemId: "item-1",
      name: "Classic Rajma Chawal Bowl",
      price: 139,
      quantity: 1,
      isVeg: true,
      totalItemPrice: 139,
    },
  ];

  const pricing = calculateCartPricing(items);
  assert.strictEqual(pricing.itemTotal, 139);
  assert.strictEqual(pricing.deliveryFee, 19); // Under Rs 199 threshold
  assert.strictEqual(pricing.packagingFee, 15);
  assert.strictEqual(pricing.platformFee, 5);
  assert.strictEqual(pricing.gstAmount, 6.95);
  assert.strictEqual(pricing.grandTotal, 185); // 139 + 19 + 15 + 5 + 6.95 = 184.95 -> 185
});

test("cart: pricing breakdown above Rs 199 gets FREE delivery", () => {
  const items: OrderItem[] = [
    {
      id: "1",
      menuItemId: "item-2",
      name: "Special Shahi Paneer Thali",
      price: 219,
      quantity: 1,
      isVeg: true,
      totalItemPrice: 219,
    },
  ];

  const pricing = calculateCartPricing(items);
  assert.strictEqual(pricing.itemTotal, 219);
  assert.strictEqual(pricing.deliveryFee, 0); // Free delivery above Rs 199
});

test("cart: coupon WELCOME50 deducts Rs 50 on eligible order", () => {
  const items: OrderItem[] = [
    {
      id: "1",
      menuItemId: "item-2",
      name: "Special Shahi Paneer Thali",
      price: 219,
      quantity: 1,
      isVeg: true,
      totalItemPrice: 219,
    },
  ];

  const pricing = calculateCartPricing(items, 0, "WELCOME50");
  assert.strictEqual(pricing.discountAmount, 50);
  assert.strictEqual(pricing.appliedCoupon, "WELCOME50");
});

test("calculateCartPricing: an empty cart owes nothing", () => {
  assert.equal(calculateCartPricing([]).grandTotal, 0);
});
