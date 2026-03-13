/**
 * Tests for the EmptyState shared UI component.
 *
 * Why: Empty states appear on multiple screens (Home, Store detail,
 * Activity) and should be consistent. Some include an action button
 * (e.g. "Add a store") while others are informational only.
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";

import { EmptyState } from "../EmptyState";

describe("EmptyState", () => {
  it("should display title and description", () => {
    const { getByText } = render(
      <EmptyState
        icon="shopping-bag"
        title="No stores yet"
        description="Add a store to start tracking"
      />,
    );

    expect(getByText("No stores yet")).toBeTruthy();
    expect(getByText("Add a store to start tracking")).toBeTruthy();
  });

  it("should render action button when actionLabel provided", () => {
    const { getByText } = render(
      <EmptyState
        icon="shopping-bag"
        title="No stores yet"
        description="Add a store to start tracking"
        actionLabel="Add Store"
        onAction={jest.fn()}
      />,
    );

    expect(getByText("Add Store")).toBeTruthy();
  });

  it("should call onAction when button tapped", () => {
    const onAction = jest.fn();

    const { getByText } = render(
      <EmptyState
        icon="shopping-bag"
        title="No stores yet"
        description="Add a store to start tracking"
        actionLabel="Add Store"
        onAction={onAction}
      />,
    );

    fireEvent.press(getByText("Add Store"));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("should not render button when actionLabel omitted", () => {
    const { queryByTestId } = render(
      <EmptyState
        icon="clipboard"
        title="No activity yet"
        description="Activity will appear here"
      />,
    );

    expect(queryByTestId("empty-state-action")).toBeNull();
  });
});
