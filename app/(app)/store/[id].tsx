/**
 * Store detail screen — shows the ledger (items + payments) for a store.
 *
 * Why: Users tap a store from the Home screen to see everything they've
 * bought on credit (utang) and all payments made. The running balance is
 * computed from the full entry list. SectionList groups entries by date
 * for easy scanning.
 */
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { useAuth } from "../../../src/features/auth/hooks/use-auth";
import { useRealtimeLedger } from "../../../src/features/ledger/hooks/use-realtime-ledger";
import { LedgerEntryRow } from "../../../src/features/ledger/components/LedgerEntryRow";
import { AddItemSheet } from "../../../src/features/ledger/components/AddItemSheet";
import { AddPaymentSheet } from "../../../src/features/ledger/components/AddPaymentSheet";
import { addEntry } from "../../../src/features/ledger/api/ledger-api";
import { archiveStore } from "../../../src/features/stores/hooks/use-archive-store";
import { formatPeso, groupByDate } from "../../../src/lib/format";
import type { DateSection } from "../../../src/lib/format";
import type { LedgerEntryWithProfile } from "../../../src/features/ledger/hooks/use-ledger";
import { EmptyState } from "../../../src/ui/EmptyState";
import { ErrorState } from "../../../src/ui/ErrorState";
import { LoadingSkeleton } from "../../../src/ui/LoadingSkeleton";

export default function StoreDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const { entries, balance, loading, error, refetch } = useRealtimeLedger(id ?? null);

  const [itemSheetVisible, setItemSheetVisible] = useState(false);
  const [addingItem, setAddingItem] = useState(false);
  const [paymentSheetVisible, setPaymentSheetVisible] = useState(false);
  const [addingPayment, setAddingPayment] = useState(false);

  const handleArchive = (): void => {
    Alert.alert(
      "Archive Store",
      "Archive this store? This hides the store and its entries from your home screen.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          style: "destructive",
          onPress: async () => {
            if (!id) return;
            const { error: archiveError } = await archiveStore(id);
            if (archiveError) {
              Alert.alert("Error", archiveError);
              return;
            }
            router.back();
          },
        },
      ]
    );
  };

  const handleAddItem = async (
    description: string,
    amountCentavos: number,
  ): Promise<void> => {
    if (!id || !userId) return;

    setAddingItem(true);
    const { error: addError } = await addEntry({
      storeId: id,
      type: "item",
      description,
      amount: amountCentavos,
      userId,
    });
    setAddingItem(false);

    if (addError) {
      Alert.alert("Error", addError);
      return;
    }

    refetch();
  };

  const handleAddPayment = async (
    description: string,
    amountCentavos: number,
  ): Promise<void> => {
    if (!id || !userId) return;

    setAddingPayment(true);
    const { error: addError } = await addEntry({
      storeId: id,
      type: "payment",
      description,
      amount: amountCentavos,
      userId,
    });
    setAddingPayment(false);

    if (addError) {
      Alert.alert("Error", addError);
      return;
    }

    refetch();
  };

  const sections = groupByDate(entries);

  const renderSectionHeader = ({
    section,
  }: {
    section: { title: string };
  }): React.JSX.Element => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
    </View>
  );

  const renderItem = ({
    item,
  }: {
    item: LedgerEntryWithProfile;
  }): React.JSX.Element => (
    <LedgerEntryRow
      type={item.type}
      description={item.description}
      amount={item.amount}
      addedByName={item.addedByName}
      createdAt={item.createdAt}
    />
  );

  const renderEmpty = (): React.JSX.Element | null => {
    if (loading) return <LoadingSkeleton variant="list-item" count={5} />;

    return (
      <EmptyState
        icon="file-text"
        title="No entries yet"
        description="Add an utang item or payment to get started"
      />
    );
  };

  const renderSeparator = (): React.JSX.Element => (
    <View style={styles.separator} />
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={24} color="#2563EB" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Store
        </Text>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={handleArchive}
          accessibilityRole="button"
          accessibilityLabel="Archive Store"
        >
          <Feather name="more-vertical" size={22} color="#64748B" />
        </TouchableOpacity>
      </View>

      {/* Balance Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Outstanding Balance</Text>
        {loading ? (
          <ActivityIndicator size="small" color="#2563EB" />
        ) : (
          <Text
            style={[
              styles.balanceAmount,
              balance === 0 && styles.balanceZero,
            ]}
          >
            {formatPeso(balance)}
          </Text>
        )}
      </View>

      {error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : null}

      {/* Ledger List */}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        ItemSeparatorComponent={renderSeparator}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={
          sections.length === 0 ? styles.listEmpty : styles.list
        }
        stickySectionHeadersEnabled={false}
      />

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.actionButton, styles.utangButton]}
          onPress={() => setItemSheetVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Add Utang"
        >
          <Feather name="shopping-cart" size={16} color="#FFFFFF" />
          <Text style={styles.utangButtonText}>Add Utang</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.paymentButton]}
          onPress={() => setPaymentSheetVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Add Payment"
        >
          <Feather name="check-circle" size={16} color="#FFFFFF" />
          <Text style={styles.paymentButtonText}>Add Payment</Text>
        </TouchableOpacity>
      </View>

      <AddItemSheet
        visible={itemSheetVisible}
        onAdd={handleAddItem}
        onClose={() => setItemSheetVisible(false)}
        loading={addingItem}
      />

      <AddPaymentSheet
        visible={paymentSheetVisible}
        onAdd={handleAddPayment}
        onClose={() => setPaymentSheetVisible(false)}
        loading={addingPayment}
        currentBalance={balance}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontSize: 24,
    color: "#2563EB",
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
    textAlign: "center",
  },
  headerSpacer: {
    width: 40,
  },
  menuButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: {
    fontSize: 24,
    color: "#64748B",
    fontWeight: "700",
  },

  /* Balance Card */
  balanceCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  balanceLabel: {
    fontSize: 14,
    color: "#64748B",
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: "800",
    color: "#EF4444",
  },
  balanceZero: {
    color: "#64748B",
  },

  /* Section headers */
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F8FAFC",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  /* List */
  list: {
    paddingTop: 8,
    paddingBottom: 100,
  },
  listEmpty: {
    flex: 1,
  },
  separator: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginLeft: 36,
  },

  /* Bottom action bar */
  bottomBar: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 32,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  utangButton: {
    backgroundColor: "#EF4444",
    flexDirection: "row",
    gap: 6,
  },
  utangButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  paymentButton: {
    backgroundColor: "#22C55E",
    flexDirection: "row",
    gap: 6,
  },
  paymentButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
