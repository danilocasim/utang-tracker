/**
 * Tests for the AddItemSheet component.
 *
 * Why: The "Add Utang" bottom sheet is the primary data entry point
 * for recording store credit. It must validate inputs, provide good
 * UX (disabled state, loading spinner, rapid entry by clearing fields
 * but keeping the sheet open).
 */
import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";

import { AddItemSheet } from "../AddItemSheet";

describe("AddItemSheet", () => {
  const defaultProps = {
    visible: true,
    onAdd: jest.fn().mockResolvedValue(undefined),
    onClose: jest.fn(),
    loading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should disable "Add Item" button when description is empty', () => {
    const { getByRole } = render(<AddItemSheet {...defaultProps} />);

    const addButton = getByRole("button", { name: "Add Item" });
    expect(addButton.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it('should disable "Add Item" button when amount is 0', () => {
    const { getByRole, getByPlaceholderText } = render(
      <AddItemSheet {...defaultProps} />,
    );

    fireEvent.changeText(getByPlaceholderText("e.g. 1kg Rice, Sardines"), "Rice");
    // Amount is left at default (empty / 0)

    const addButton = getByRole("button", { name: "Add Item" });
    expect(addButton.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it("should enable button when both fields are valid", () => {
    const { getByRole, getByPlaceholderText } = render(
      <AddItemSheet {...defaultProps} />,
    );

    fireEvent.changeText(getByPlaceholderText("e.g. 1kg Rice, Sardines"), "Rice");
    fireEvent.changeText(getByPlaceholderText("0.00"), "55.50");

    const addButton = getByRole("button", { name: "Add Item" });
    expect(addButton.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );
  });

  it("should call onAdd with description and amount in centavos", async () => {
    const onAdd = jest.fn().mockResolvedValue(undefined);
    const { getByRole, getByPlaceholderText } = render(
      <AddItemSheet {...defaultProps} onAdd={onAdd} />,
    );

    fireEvent.changeText(getByPlaceholderText("e.g. 1kg Rice, Sardines"), "Rice");
    fireEvent.changeText(getByPlaceholderText("0.00"), "55.50");
    fireEvent.press(getByRole("button", { name: "Add Item" }));

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith("Rice", 5550);
    });
  });

  it("should clear fields after successful add (rapid entry)", async () => {
    const onAdd = jest.fn().mockResolvedValue(undefined);
    const { getByRole, getByPlaceholderText } = render(
      <AddItemSheet {...defaultProps} onAdd={onAdd} />,
    );

    fireEvent.changeText(getByPlaceholderText("e.g. 1kg Rice, Sardines"), "Rice");
    fireEvent.changeText(getByPlaceholderText("0.00"), "55.50");
    fireEvent.press(getByRole("button", { name: "Add Item" }));

    await waitFor(() => {
      expect(getByPlaceholderText("e.g. 1kg Rice, Sardines").props.value).toBe("");
    });
  });

  it("should keep sheet open after adding", async () => {
    const onAdd = jest.fn().mockResolvedValue(undefined);
    const onClose = jest.fn();
    const { getByRole, getByPlaceholderText } = render(
      <AddItemSheet {...defaultProps} onAdd={onAdd} onClose={onClose} />,
    );

    fireEvent.changeText(getByPlaceholderText("e.g. 1kg Rice, Sardines"), "Rice");
    fireEvent.changeText(getByPlaceholderText("0.00"), "55.50");
    fireEvent.press(getByRole("button", { name: "Add Item" }));

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalled();
    });

    expect(onClose).not.toHaveBeenCalled();
  });

  it("should show spinner while submitting", () => {
    const { getByText } = render(
      <AddItemSheet {...defaultProps} loading={true} />,
    );

    expect(getByText("Adding...")).toBeTruthy();
  });
});
