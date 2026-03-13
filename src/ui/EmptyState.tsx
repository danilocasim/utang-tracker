/**
 * EmptyState -- reusable empty state with Feather icon.
 *
 * Why: Multiple screens show a "nothing here yet" message. Using a
 * Feather icon instead of emoji looks professional and scales cleanly
 * across devices. Optional action button for the next-step CTA.
 */
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

/** Props for the EmptyState component. */
export interface EmptyStateProps {
  icon: React.ComponentProps<typeof Feather>["name"];
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Displays an empty state with icon and optional action button.
 *
 * @param icon - Feather icon name (e.g. "shopping-bag", "file-text").
 * @param title - Bold heading text.
 * @param description - Explanatory subtitle.
 * @param actionLabel - Optional button text. Button is hidden when omitted.
 * @param onAction - Callback when the action button is tapped.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <View style={styles.container}>
    <View style={styles.iconCircle}>
      <Feather name={icon} size={32} color="#94A3B8" />
    </View>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.description}>{description}</Text>
    {actionLabel ? (
      <TouchableOpacity
        testID="empty-state-action"
        style={styles.button}
        onPress={onAction}
      >
        <Feather name="plus" size={18} color="#FFFFFF" style={styles.buttonIcon} />
        <Text style={styles.buttonText}>{actionLabel}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 8,
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    backgroundColor: "#2563EB",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  buttonIcon: {
    marginRight: 6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
});
