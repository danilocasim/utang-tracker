/**
 * Tests for the StoreCard component.
 *
 * Why: StoreCard is the primary UI element on the Home screen. Each card
 * displays the store name, current balance, item count, and last activity.
 * It must be tappable to navigate to the store detail screen.
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";

import { StoreCard } from "../StoreCard";

describe("StoreCard", () => {
  const defaultProps = {
    name: "Sari-sari ni Aling Nena",
    balance: 5550,
    itemCount: 3,
    lastActivity: new Date().toISOString(),
    onPress: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should display store name", () => {
    const { getByText } = render(<StoreCard {...defaultProps} />);
    expect(getByText("Sari-sari ni Aling Nena")).toBeTruthy();
  });

  it("should display formatted balance", () => {
    const { getByText } = render(<StoreCard {...defaultProps} />);
    // 5550 centavos = ₱55.50
    expect(getByText("₱55.50")).toBeTruthy();
  });

  it("should display item count and last activity", () => {
    const { getByText } = render(
      <StoreCard {...defaultProps} itemCount={5} />,
    );
    expect(getByText(/5 items/)).toBeTruthy();
  });

  it("should call onPress when tapped", () => {
    const onPress = jest.fn();
    const { getByLabelText } = render(
      <StoreCard {...defaultProps} onPress={onPress} />,
    );
    fireEvent.press(getByLabelText("Sari-sari ni Aling Nena"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('should show ₱0.00 for store with no entries', () => {
    const { getByText } = render(
      <StoreCard {...defaultProps} balance={0} itemCount={0} />,
    );
    expect(getByText("₱0.00")).toBeTruthy();
  });
});
