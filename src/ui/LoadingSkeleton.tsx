/**
 * LoadingSkeleton — placeholder blocks while content is loading.
 *
 * Why: Showing skeleton placeholders instead of a spinner gives users
 * a sense of the page layout and feels faster. Two variants: "card"
 * for the Home screen's store cards, and "list-item" for ledger/activity rows.
 */
import React from "react";
import { StyleSheet, View } from "react-native";

/** Props for the LoadingSkeleton component. */
export interface LoadingSkeletonProps {
  variant: "card" | "list-item";
  count: number;
}

/**
 * Renders placeholder skeleton blocks.
 *
 * Why: Simple grey rectangles hint at content shape while avoiding
 * the complexity of animated shimmer (which requires Reanimated setup).
 * Each block has testID="skeleton-block" for testability.
 *
 * @param variant - Shape of each skeleton block.
 * @param count - How many skeleton blocks to render.
 */
export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  variant,
  count,
}) => {
  const blockStyle = variant === "card" ? styles.card : styles.listItem;

  return (
    <View style={styles.container}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          testID="skeleton-block"
          style={[styles.block, blockStyle]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  block: {
    backgroundColor: "#E2E8F0",
    borderRadius: 12,
  },
  card: {
    height: 80,
  },
  listItem: {
    height: 48,
  },
});
