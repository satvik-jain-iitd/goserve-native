import React from "react";
import { render } from "@testing-library/react-native";
import { OrderAgain } from "../OrderAgain";

describe("OrderAgain", () => {
  it("renders correctly", () => {
    const { getByText } = render(<OrderAgain />);
    expect(getByText("Order Again")).toBeTruthy();
  });
});
