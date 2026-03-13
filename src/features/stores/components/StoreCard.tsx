/**
 * StoreCard -- displays a store with balance on the Home screen.
 *
 * Why: Each store card shows the store name, current balance in pesos,
 * item count, and last activity. Tappable to navigate to store detail.
 * Uses Feather icons for the chevron indicator and subtle visual cues.
 */
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { formatPeso, formatRelativeDate } from "../../../lib/format";

/** Props for the StoreCard component. */
export interface StoreCardProps {
  name: string;
  balance: number;
  itemCount: number;
  lastActivity: string | null;
  onPress: () => void;
}

/**
 * A tappable card displaying store info and balance.
 *
 * Why: The Home screen is a list of these cards. Balance is shown
 * prominently so users immediately see how much they owe. A chevron
 * hints at tappability. Zero balance uses a muted color.
 */
export const StoreCard: React.FC<StoreCardProps> = ({
  name,
  balance,
  itemCount,
  lastActivity,
  onPress,
}) => (
  <TouchableOpacity
    style={styles.card}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={name}
  >
    <View style={styles.left}>
      <View style={styles.iconBox}>
        <Feather name="shopping-bag" size={18} color="#2563EB" />
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.meta}>
          {itemCount} {itemCount === 1 ? "item" : "items"}
          {lastActivity ? `  ·  ${formatRelativeDate(lastActivity)}` : ""}
        </Text>
      </View>
    </View>
    <View style={styles.right}>
      <Text style={[styles.balance, balance === 0 && styles.balanceZero]}>
        {formatPeso(balance)}
      </Text>
      <Feather name="chevron-right" size={18} color="#CBD5E1" />
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 2,
  },
  meta: {
    fontSize: 13,
    color: "#94A3B8",
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  balance: {
    fontSize: 17,
    fontWeight: "700",
    color: "#EF4444",
  },
  balanceZero: {
    color: "#94A3B8",
  },
});
