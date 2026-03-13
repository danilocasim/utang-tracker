/**
 * Tests for the LedgerEntry component.
 *
 * Why: Each entry in the store detail screen shows the item/payment
 * with appropriate color coding (red for items, green for payments),
 * the description, formatted amount, and who added it.
 */
import React from "react";
import { render } from "@testing-library/react-native";

import { LedgerEntryRow } from "../LedgerEntryRow";

describe("LedgerEntryRow", () => {
  it("should show red indicator for item entries", () => {
    const { getByTestId } = render(
      <LedgerEntryRow
        type="item"
        description="Rice 5kg"
        amount={5000}
        addedByName="Juan"
        createdAt="2026-03-13T10:00:00Z"
      />,
    );
    const indicator = getByTestId("entry-indicator");
    const flatStyle = Object.assign(
      {},
      ...(Array.isArray(indicator.props.style)
        ? indicator.props.style
        : [indicator.props.style]),
    ) as Record<string, unknown>;
    expect(flatStyle).toEqual(
      expect.objectContaining({ backgroundColor: "#FEF2F2" }),
    );
  });

  it("should show green indicator for payment entries", () => {
    const { getByTestId } = render(
      <LedgerEntryRow
        type="payment"
        description="Payment"
        amount={2000}
        addedByName="Maria"
        createdAt="2026-03-13T10:00:00Z"
      />,
    );
    const indicator = getByTestId("entry-indicator");
    const flatStyle = Object.assign(
      {},
      ...(Array.isArray(indicator.props.style)
        ? indicator.props.style
        : [indicator.props.style]),
    ) as Record<string, unknown>;
    expect(flatStyle).toEqual(
      expect.objectContaining({ backgroundColor: "#F0FDF4" }),
    );
  });

  it("should display description and formatted amount", () => {
    const { getByText } = render(
      <LedgerEntryRow
        type="item"
        description="Sardines"
        amount={2500}
        addedByName="Juan"
        createdAt="2026-03-13T10:00:00Z"
      />,
    );
    expect(getByText("Sardines")).toBeTruthy();
    expect(getByText("₱25.00")).toBeTruthy();
  });

  it("should display who added and when", () => {
    const { getByText } = render(
      <LedgerEntryRow
        type="item"
        description="Rice"
        amount={5000}
        addedByName="Maria"
        createdAt={new Date().toISOString()}
      />,
    );
    expect(getByText(/Maria/)).toBeTruthy();
  });

  it("should show 'Pending' badge when isPending is true", () => {
    const { getByText } = render(
      <LedgerEntryRow
        type="item"
        description="Rice"
        amount={5000}
        addedByName="Juan"
        createdAt={new Date().toISOString()}
        isPending
      />,
    );
    expect(getByText("Pending")).toBeTruthy();
  });

  it("should not show 'Pending' badge when isPending is false or omitted", () => {
    const { queryByText } = render(
      <LedgerEntryRow
        type="item"
        description="Rice"
        amount={5000}
        addedByName="Juan"
        createdAt={new Date().toISOString()}
      />,
    );
    expect(queryByText("Pending")).toBeNull();
  });
});
