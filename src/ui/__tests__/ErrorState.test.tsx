/**
 * Tests for the ErrorState shared UI component.
 *
 * Why: When data fetching fails, users need to see a clear error
 * message and a retry button. This component is reused across
 * multiple screens to provide consistent error UX.
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";

import { ErrorState } from "../ErrorState";

describe("ErrorState", () => {
  it("should display error message", () => {
    const { getByText } = render(
      <ErrorState
        message="Failed to load stores"
        onRetry={jest.fn()}
      />,
    );

    expect(getByText("Failed to load stores")).toBeTruthy();
  });

  it('should call onRetry when "Try Again" tapped', () => {
    const onRetry = jest.fn();

    const { getByText } = render(
      <ErrorState
        message="Network error"
        onRetry={onRetry}
      />,
    );

    fireEvent.press(getByText("Try Again"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
