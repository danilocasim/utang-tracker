/**
 * ErrorState -- reusable error display with Feather icon and retry button.
 *
 * Why: Network failures and server errors need a clear, professional
 * error message and a retry button. Feather alert-circle icon replaces
 * the emoji for a polished look.
 */
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

/** Props for the ErrorState component. */
export interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

/**
 * Displays an error message with icon and "Try Again" button.
 *
 * @param message - Human-readable error description.
 * @param onRetry - Callback when user taps "Try Again".
 */
export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => (
  <View style={styles.container}>
    <View style={styles.iconCircle}>
      <Feather name="alert-circle" size={28} color="#EF4444" />
    </View>
    <Text style={styles.title}>Something went wrong</Text>
    <Text style={styles.message}>{message}</Text>
    <TouchableOpacity style={styles.button} onPress={onRetry}>
      <Feather name="refresh-cw" size={16} color="#FFFFFF" style={styles.buttonIcon} />
      <Text style={styles.buttonText}>Try Again</Text>
    </TouchableOpacity>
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
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 6,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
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
