/**
 * Tests for the LoadingSkeleton shared UI component.
 *
 * Why: Loading states should show placeholder content that hints at
 * the layout users will see once data arrives. Different variants
 * match different screen layouts (cards vs list items).
 */
import React from "react";
import { render } from "@testing-library/react-native";

import { LoadingSkeleton } from "../LoadingSkeleton";

describe("LoadingSkeleton", () => {
  it('should render placeholder blocks for "card" variant', () => {
    const { getAllByTestId } = render(
      <LoadingSkeleton variant="card" count={3} />,
    );

    const blocks = getAllByTestId("skeleton-block");
    expect(blocks.length).toBe(3);
  });

  it('should render placeholder blocks for "list-item" variant', () => {
    const { getAllByTestId } = render(
      <LoadingSkeleton variant="list-item" count={5} />,
    );

    const blocks = getAllByTestId("skeleton-block");
    expect(blocks.length).toBe(5);
  });
});
