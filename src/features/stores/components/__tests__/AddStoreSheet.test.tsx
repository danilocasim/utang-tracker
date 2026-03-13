/**
 * Tests for the AddStoreSheet component.
 *
 * Why: This is the bottom sheet / modal where users enter a store name
 * and optional notes. It needs to validate input and clear fields after
 * successful submission for rapid entry.
 */
import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";

import { AddStoreSheet } from "../AddStoreSheet";

describe("AddStoreSheet", () => {
  const defaultProps = {
    visible: true,
    onSubmit: jest.fn(),
    onClose: jest.fn(),
    loading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should disable save button when name is empty", () => {
    const { getByLabelText } = render(<AddStoreSheet {...defaultProps} />);

    const saveButton = getByLabelText("Save Store");
    expect(saveButton.props.accessibilityState?.disabled).toBe(true);
  });

  it("should call onSubmit with name and notes when saved", async () => {
    const onSubmit = jest.fn();
    const { getByPlaceholderText, getByLabelText } = render(
      <AddStoreSheet {...defaultProps} onSubmit={onSubmit} />,
    );

    fireEvent.changeText(
      getByPlaceholderText("e.g. Sari-sari ni Aling Nena"),
      "Sari-sari ni Aling Nena",
    );
    fireEvent.changeText(
      getByPlaceholderText("e.g. Near the corner"),
      "Near the corner",
    );

    const saveButton = getByLabelText("Save Store");
    fireEvent.press(saveButton);

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Sari-sari ni Aling Nena",
      notes: "Near the corner",
    });
  });

  it("should clear fields after successful save", async () => {
    const onSubmit = jest.fn();
    const { getByPlaceholderText, getByLabelText, rerender } = render(
      <AddStoreSheet {...defaultProps} onSubmit={onSubmit} />,
    );

    const nameInput = getByPlaceholderText("e.g. Sari-sari ni Aling Nena");
    fireEvent.changeText(nameInput, "Test Store");

    const saveButton = getByLabelText("Save Store");
    fireEvent.press(saveButton);

    // Simulate parent confirming the save succeeded by toggling visible
    rerender(
      <AddStoreSheet {...defaultProps} onSubmit={onSubmit} visible={false} />,
    );
    rerender(
      <AddStoreSheet {...defaultProps} onSubmit={onSubmit} visible={true} />,
    );

    await waitFor(() => {
      const freshInput = getByPlaceholderText("e.g. Sari-sari ni Aling Nena");
      expect(freshInput.props.value).toBe("");
    });
  });
});
