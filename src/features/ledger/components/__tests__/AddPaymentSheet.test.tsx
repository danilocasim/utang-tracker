/**
 * Tests for the AddPaymentSheet component.
 *
 * Why: Recording payments is how households reduce their utang balance.
 * The sheet validates the amount, shows a warning when overpaying, and
 * uses "Payment" as the default description when no note is provided.
 */
import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";

import { AddPaymentSheet } from "../AddPaymentSheet";

describe("AddPaymentSheet", () => {
  const defaultProps = {
    visible: true,
    onAdd: jest.fn().mockResolvedValue(undefined),
    onClose: jest.fn(),
    loading: false,
    currentBalance: 10000, // ₱100.00
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should disable button when amount is 0", () => {
    const { getByRole } = render(<AddPaymentSheet {...defaultProps} />);

    const addButton = getByRole("button", { name: "Record Payment" });
    expect(addButton.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it('should call onAdd with type "payment" and amount in centavos', async () => {
    const onAdd = jest.fn().mockResolvedValue(undefined);
    const { getByRole, getByPlaceholderText } = render(
      <AddPaymentSheet {...defaultProps} onAdd={onAdd} />,
    );

    fireEvent.changeText(getByPlaceholderText("0.00"), "50.00");
    fireEvent.press(getByRole("button", { name: "Record Payment" }));

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith("Payment", 5000);
    });
  });

  it("should show warning when amount exceeds current balance", () => {
    const { getByPlaceholderText, getByText } = render(
      <AddPaymentSheet {...defaultProps} currentBalance={5000} />,
    );

    fireEvent.changeText(getByPlaceholderText("0.00"), "100.00");

    expect(getByText(/exceeds.*balance/i)).toBeTruthy();
  });

  it("should not show warning when amount is less than balance", () => {
    const { getByPlaceholderText, queryByText } = render(
      <AddPaymentSheet {...defaultProps} currentBalance={10000} />,
    );

    fireEvent.changeText(getByPlaceholderText("0.00"), "50.00");

    expect(queryByText(/exceeds.*balance/i)).toBeNull();
  });

  it('should use "Payment" as default description when note is empty', async () => {
    const onAdd = jest.fn().mockResolvedValue(undefined);
    const { getByRole, getByPlaceholderText } = render(
      <AddPaymentSheet {...defaultProps} onAdd={onAdd} />,
    );

    fireEvent.changeText(getByPlaceholderText("0.00"), "50.00");
    fireEvent.press(getByRole("button", { name: "Record Payment" }));

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith("Payment", 5000);
    });
  });

  it("should use custom note as description when provided", async () => {
    const onAdd = jest.fn().mockResolvedValue(undefined);
    const { getByRole, getByPlaceholderText } = render(
      <AddPaymentSheet {...defaultProps} onAdd={onAdd} />,
    );

    fireEvent.changeText(
      getByPlaceholderText("e.g. Partial payment"),
      "Partial payment for rice",
    );
    fireEvent.changeText(getByPlaceholderText("0.00"), "50.00");
    fireEvent.press(getByRole("button", { name: "Record Payment" }));

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith("Partial payment for rice", 5000);
    });
  });
});
