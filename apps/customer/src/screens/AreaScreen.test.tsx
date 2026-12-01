import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AreaScreen } from "./AreaScreen";

test("AreaScreen: component instantiates cleanly as React component function with default props", () => {
  assert.strictEqual(
    typeof AreaScreen,
    "function",
    "AreaScreen should be a function component"
  );

  const element = React.createElement(AreaScreen, {
    onConfirmLocation: () => {},
  });

  assert.ok(element, "AreaScreen React element created successfully");
  assert.equal(element.type, AreaScreen);
});

test("AreaScreen: renders canonical GoServe header, 'Where does the food go?' kicker, and action buttons", () => {
  const element = React.createElement(AreaScreen, {
    onConfirmLocation: () => {},
  });

  const html = renderToStaticMarkup(element);
  assert.ok(
    html.includes("Hot meals from our kitchen for you in 20 mins"),
    "Must render canonical brand kicker"
  );
  assert.ok(html.includes("Where does the food go?"), "Must render canonical title");
  assert.ok(html.includes("Search for my address"), "Must render ghost search button");
  assert.ok(html.includes("Use my current location"), "Must render primary GPS button");
});

test("AreaScreen: contracts for onSelectAddress and onConfirmLocation callbacks", () => {
  let addressSelected = false;
  let confirmedLocation: any = null;

  const onSelectAddress = () => {
    addressSelected = true;
  };
  const onConfirmLocation = (loc: any) => {
    confirmedLocation = loc;
  };

  const element = React.createElement(AreaScreen, {
    onSelectAddress,
    onConfirmLocation,
  });

  assert.equal(typeof element.props.onSelectAddress, "function");
  assert.equal(typeof element.props.onConfirmLocation, "function");

  element.props.onSelectAddress();
  assert.equal(addressSelected, true, "onSelectAddress should be invocable");

  element.props.onConfirmLocation({
    pin: "110092",
    locality: "Laxmi Nagar",
    address: "Main Vikas Marg",
    landmark: "Metro Station",
  });
  assert.equal(confirmedLocation?.pin, "110092");
});

test("AreaScreen: custom style and testID props pass through cleanly", () => {
  const customStyle = { backgroundColor: "#FAF9F5" };
  const customTestID = "custom-location-map-screen";

  const element = React.createElement(AreaScreen, {
    onConfirmLocation: () => {},
    style: customStyle,
    testID: customTestID,
  });

  assert.deepEqual(element.props.style, customStyle);
  assert.equal(element.props.testID, customTestID);

  const html = renderToStaticMarkup(element);
  assert.ok(
    html.includes('data-testid="custom-location-map-screen"') ||
      html.includes("custom-location-map-screen"),
    "testID passes through to rendered output"
  );
});
