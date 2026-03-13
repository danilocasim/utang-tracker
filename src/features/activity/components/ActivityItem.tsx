/**
 * ActivityItem -- a single row in the activity feed.
 *
 * Why: Each activity entry conveys who did what, how much, and at
 * which store. Uses Feather icons (shopping-cart for items,
 * check-circle for payments) instead of colored dots for clarity.
 */
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { formatPeso, formatRelativeDate } from "../../../lib/format";

/** Props for the ActivityItem component. */
export interface ActivityItemProps {
  type: "item" | "payment";
  description: string;
  amount: number;
  addedByName: string;
  storeName: string;
  createdAt: string;
  onPress: () => void;
}

/**
 * Formats an activity message for display.
 *
 * Why: Extracted as a pure function so the message logic is testable
 * without rendering. Items say "X added Y (amount)", payments say
 * "X paid amount".
 */
export const formatActivityMessage = (
  type: "item" | "payment",
  description: string,
  amount: number,
  addedByName: string,
): string => {
  if (type === "payment") {
    return `${addedByName} paid ${formatPeso(amount)}`;
  }
  return `${addedByName} added ${description} (${formatPeso(amount)})`;
};

/**
 * A single activity feed row showing an item or payment event.
 *
 * Why: Tappable so users can navigate to the store detail screen.
 * Shows a type icon, formatted message, store name, and relative timestamp.
 */
export const ActivityItem: React.FC<ActivityItemProps> = ({
  type,
  description,
  amount,
  addedByName,
  storeName,
  createdAt,
  onPress,
}) => {
  const isItem = type === "item";
  const message = formatActivityMessage(type, description, amount, addedByName);

  return (
    <Pressable
      testID="activity-item"
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
    >
      <View
        testID="activity-indicator"
        style={[
          styles.iconCircle,
          { backgroundColor: isItem ? "#FEF2F2" : "#F0FDF4" },
        ]}
      >
        <Feather
          name={isItem ? "shopping-cart" : "check-circle"}
          size={16}
          color={isItem ? "#EF4444" : "#22C55E"}
        />
      </View>
      <View style={styles.content}>
        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
        <View style={styles.metaRow}>
          <Feather name="map-pin" size={11} color="#CBD5E1" />
          <Text style={styles.meta}>
            {storeName}  ·  {formatRelativeDate(createdAt)}
          </Text>
        </View>
      </View>
      <Feather name="chevron-right" size={16} color="#CBD5E1" />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
  },
  rowPressed: {
    backgroundColor: "#F8FAFC",
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  content: {
    flex: 1,
    marginRight: 8,
  },
  message: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 3,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  meta: {
    fontSize: 12,
    color: "#94A3B8",
  },
});
