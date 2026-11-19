import React from "react";
import { render } from "@testing-library/react-native";
import { CancelSheet } from "../CancelSheet";

describe("CancelSheet", () => {
  it("renders correctly", () => {
    const { getByText } = render(<CancelSheet />);
    expect(getByText("Cancel Order")).toBeTruthy();
  });
});
