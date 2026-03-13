/**
 * LedgerEntryRow -- displays a single ledger entry (item or payment).
 *
 * Why: Each entry in the store detail screen shows the type via a
 * Feather icon, description, formatted amount, and who added it.
 * Items show a red cart icon, payments show a green check-circle.
 */
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { formatPeso } from "../../../lib/format";

/** Props for the LedgerEntryRow component. */
export interface LedgerEntryRowProps {
  type: "item" | "payment";
  description: string;
  amount: number;
  addedByName: string;
  createdAt: string;
  /** When true, shows a "Pending" badge indicating the entry hasn't synced yet. */
  isPending?: boolean;
}

/**
 * A single row in the ledger list.
 *
 * Why: Icon-based type indicator (shopping-cart for items, check-circle
 * for payments) is more recognizable than a colored dot. Amount is
 * color-coded: red for utang, green for payment.
 */
export const LedgerEntryRow: React.FC<LedgerEntryRowProps> = ({
  type,
  description,
  amount,
  addedByName,
  isPending = false,
}) => {
  const isItem = type === "item";

  return (
    <View style={styles.row}>
      <View
        testID="entry-indicator"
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
        <View style={styles.topRow}>
          <Text style={styles.description} numberOfLines={1}>
            {description}
          </Text>
          <Text
            style={[styles.amount, isItem ? styles.amountItem : styles.amountPayment]}
          >
            {isItem ? "" : "-"}{formatPeso(amount)}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{addedByName}</Text>
          {isPending && (
            <View style={styles.pendingBadge}>
              <Feather name="clock" size={10} color="#D97706" />
              <Text style={styles.pendingText}>Pending</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  description: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
    flex: 1,
    marginRight: 8,
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
  },
  amountItem: {
    color: "#EF4444",
  },
  amountPayment: {
    color: "#22C55E",
  },
  meta: {
    fontSize: 13,
    color: "#94A3B8",
  },
  metaRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
  },
  pendingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 3,
  },
  pendingText: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: "#D97706",
  },
});
