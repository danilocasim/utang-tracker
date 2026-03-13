/**
 * Tests for the ActivityItem component.
 *
 * Why: Each activity feed entry displays a human-readable message
 * describing what happened (who added/paid, what, how much, at which
 * store), a relative timestamp, and is tappable to navigate to the store.
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";

import { ActivityItem } from "../ActivityItem";

describe("ActivityItem", () => {
  it('should format item as "Mama added Rice (₱55.00) at Aling Nena\'s"', () => {
    const { getByText } = render(
      <ActivityItem
        type="item"
        description="Rice"
        amount={5500}
        addedByName="Mama"
        storeName="Aling Nena's"
        createdAt="2026-03-13T10:00:00Z"
        onPress={jest.fn()}
      />,
    );

    expect(getByText(/Mama/)).toBeTruthy();
    expect(getByText(/added/)).toBeTruthy();
    expect(getByText(/Rice/)).toBeTruthy();
    expect(getByText(/₱55\.00/)).toBeTruthy();
    expect(getByText(/Aling Nena's/)).toBeTruthy();
  });

  it('should format payment as "Papa paid ₱100.00 at Aling Nena\'s"', () => {
    const { getByText } = render(
      <ActivityItem
        type="payment"
        description="Payment"
        amount={10000}
        addedByName="Papa"
        storeName="Aling Nena's"
        createdAt="2026-03-13T10:00:00Z"
        onPress={jest.fn()}
      />,
    );

    expect(getByText(/Papa/)).toBeTruthy();
    expect(getByText(/paid/)).toBeTruthy();
    expect(getByText(/₱100\.00/)).toBeTruthy();
    expect(getByText(/Aling Nena's/)).toBeTruthy();
  });

  it("should show relative time", () => {
    const now = new Date().toISOString();

    const { getByText } = render(
      <ActivityItem
        type="item"
        description="Rice"
        amount={5000}
        addedByName="Mama"
        storeName="Aling Nena's"
        createdAt={now}
        onPress={jest.fn()}
      />,
    );

    // Today's date should show "Today"
    expect(getByText(/Today/)).toBeTruthy();
  });

  it("should call onPress when tapped", () => {
    const onPress = jest.fn();

    const { getByTestId } = render(
      <ActivityItem
        type="item"
        description="Rice"
        amount={5000}
        addedByName="Mama"
        storeName="Aling Nena's"
        createdAt="2026-03-13T10:00:00Z"
        onPress={onPress}
      />,
    );

    fireEvent.press(getByTestId("activity-item"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
