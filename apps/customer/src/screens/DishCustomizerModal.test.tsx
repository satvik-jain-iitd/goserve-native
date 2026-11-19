import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { DishCustomizerModal } from "./DishCustomizerModal";
import { MenuItem } from "@goserve/domain-models";

const MOCK_CUSTOMIZABLE_ITEM: MenuItem = {
  id: "test-dish",
  name: "Special Shahi Paneer Thali",
  hindiName: "शाही पनीर थाली",
  category: "Daily Thalis",
  price: 219,
  description: "Cottage cheese in rich gravy with accompaniments.",
  portionDetails: "Complete Meal · 650g",
  isVeg: true,
  imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80",
  rating: 4.9,
  ratingCount: 620,
  stockStatus: "in_stock",
  prepTimeMinutes: 7,
  isCustomizable: true,
  customizerGroups: [
    {
      id: "cg-bread",
      title: "Bread Choice",
      type: "single",
      required: true,
      options: [
        { id: "br-ghee", name: "3 Tawa Ghee Rotis", priceDelta: 0 },
        { id: "br-paratha", name: "2 Laccha Parathas", priceDelta: 30 },
      ],
    },
    {
      id: "cg-addons",
      title: "Accompaniments",
      type: "multiple",
      options: [
        { id: "ad-raita", name: "Boondi Raita (100ml)", priceDelta: 25 },
      ],
    },
  ],
};

test("DishCustomizerModal: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof DishCustomizerModal, "function");

  let closed = false;
  let added = false;

  const element = React.createElement(DishCustomizerModal, {
    item: MOCK_CUSTOMIZABLE_ITEM,
    visible: true,
    onClose: () => {
      closed = true;
    },
    onAddToCart: () => {
      added = true;
    },
  });

  assert.ok(element);
  assert.strictEqual(element.type, DishCustomizerModal);
  assert.strictEqual(element.props.item.name, "Special Shahi Paneer Thali");
  assert.strictEqual(element.props.visible, true);
  assert.strictEqual(element.props.item.customizerGroups?.length, 2);
  assert.strictEqual(element.props.item.customizerGroups?.[0].title, "Bread Choice");
});

test("DishCustomizerModal: returns null when item is null", () => {
  const element = React.createElement(DishCustomizerModal, {
    item: null,
    visible: false,
    onClose: () => {},
    onAddToCart: () => {},
  });

  const html = renderToStaticMarkup(element);
  assert.strictEqual(html, "");
});
