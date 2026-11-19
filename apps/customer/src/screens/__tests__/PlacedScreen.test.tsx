import React from "react";
import { render } from "@testing-library/react-native";
import { PlacedScreen } from "../PlacedScreen";

describe("PlacedScreen", () => {
  it("renders correctly", () => {
    const { getByText } = render(<PlacedScreen />);
    expect(getByText("ORDER PLACED")).toBeTruthy();
    expect(getByText("Estimated Arrival")).toBeTruthy();
    expect(getByText("15:00")).toBeTruthy();
    // Verify widget elements
    expect(getByText("Ramesh Singh")).toBeTruthy();
    // Verify timeline
    expect(getByText("Order Confirmed")).toBeTruthy();
    expect(getByText("Rider Assigned")).toBeTruthy();
    // Verify action button
    expect(getByText("Call Rider")).toBeTruthy();
    // Verify footer components
    expect(getByText("Cancel Order")).toBeTruthy();
    expect(getByText("Order Again")).toBeTruthy();
  });
});
