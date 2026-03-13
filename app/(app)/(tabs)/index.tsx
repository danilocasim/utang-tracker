import React, { useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { useAuth } from "../../../src/features/auth/hooks/use-auth";
import { useHouseholdContext } from "../../../src/features/household/context/household-context";
import { useStores, type StoreWithSummary } from "../../../src/features/stores/hooks/use-stores";
import { createStore } from "../../../src/features/stores/api/store-api";
import {
  AddStoreSheet,
  type AddStoreFormData,
} from "../../../src/features/stores/components/AddStoreSheet";
import { StoreCard } from "../../../src/features/stores/components/StoreCard";
import { EmptyState } from "../../../src/ui/EmptyState";
import { LoadingSkeleton } from "../../../src/ui/LoadingSkeleton";

/**
 * Home screen — displays the list of stores with balances.
 *
 * Why: This is the main screen users see after login. Shows all stores
 * the household tracks credit with. Includes a FAB to add new stores
 * and an empty state when no stores exist yet.
 */
export default function HomeScreen(): React.JSX.Element {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const { household } = useHouseholdContext();
  const { stores, loading, refetch } = useStores(household?.id ?? null);
  const router = useRouter();

  const [sheetVisible, setSheetVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAddStore = async (data: AddStoreFormData): Promise<void> => {
    if (!household || !userId) return;

    setSaving(true);
    const { error } = await createStore({
      name: data.name,
      householdId: household.id,
      userId,
      notes: data.notes || undefined,
    });
    setSaving(false);

    if (error) {
      Alert.alert("Error", error);
      return;
    }

    setSheetVisible(false);
    refetch();
  };

  const renderStoreItem = ({ item }: { item: StoreWithSummary }): React.JSX.Element => (
    <StoreCard
      name={item.name}
      balance={item.balance}
      itemCount={item.itemCount}
      lastActivity={item.lastActivity}
      onPress={() => router.push(`/store/${item.id}`)}
    />
  );

  const renderEmptyState = (): React.JSX.Element => (
    <EmptyState
      icon="shopping-bag"
      title="No stores yet"
      description="Add a store you buy on credit from to start tracking utang"
      actionLabel="Add Store"
      onAction={() => setSheetVisible(true)}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {household?.name ?? "Utang Tracker"}
        </Text>
      </View>

      <FlatList
        data={stores}
        keyExtractor={(item) => item.id}
        renderItem={renderStoreItem}
        ListEmptyComponent={loading ? <LoadingSkeleton variant="card" count={3} /> : renderEmptyState}
        contentContainerStyle={stores.length === 0 ? styles.listEmpty : styles.list}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setSheetVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Add Store"
      >
        <Feather name="plus" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      <AddStoreSheet
        visible={sheetVisible}
        onSubmit={handleAddStore}
        onClose={() => setSheetVisible(false)}
        loading={saving}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 24,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1E293B",
  },
  list: {
    padding: 16,
    gap: 12,
  },
  listEmpty: {
    flex: 1,
  },
  fab: {
    position: "absolute",
    right: 24,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  fabText: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "600",
    lineHeight: 34,
  },
});
