/**
 * Activity screen — chronological feed of all ledger entries.
 *
 * Why: Users need to see recent activity across all stores at a glance
 * so they know who added what and when. Tapping an entry navigates to
 * that store's detail screen. Pull-to-refresh allows manual updates,
 * and a Supabase Realtime subscription keeps the feed live.
 * Entries are grouped by date ("Today", "Yesterday", etc.) via SectionList.
 */
import React, { useEffect, useMemo, useRef } from "react";
import {
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import type { RealtimeChannel } from "@supabase/supabase-js";

import { supabase } from "../../../src/lib/supabase";
import { groupByDate, type DateSection } from "../../../src/lib/format";
import { useHouseholdContext } from "../../../src/features/household/context/household-context";
import {
  useActivity,
  type ActivityEntry,
} from "../../../src/features/activity/hooks/use-activity";
import { ActivityItem } from "../../../src/features/activity/components/ActivityItem";
import { EmptyState } from "../../../src/ui/EmptyState";
import { LoadingSkeleton } from "../../../src/ui/LoadingSkeleton";

export default function ActivityScreen(): React.JSX.Element {
  const { household } = useHouseholdContext();
  const householdId = household?.id ?? null;
  const { entries, loading, refetch } = useActivity(householdId);
  const router = useRouter();
  const channelRef = useRef<RealtimeChannel | null>(null);

  /** Group entries by date for SectionList rendering. */
  const sections: DateSection<ActivityEntry>[] = useMemo(
    () => groupByDate(entries),
    [entries],
  );

  /** Subscribe to realtime INSERT events on ledger_entries. */
  useEffect(() => {
    if (!householdId) return;

    const channel = supabase
      .channel(`activity-${householdId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ledger_entries",
        },
        () => {
          refetch();
        },
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [householdId]);

  const handlePress = (storeId: string): void => {
    router.push(`/store/${storeId}`);
  };

  const renderItem = ({
    item,
  }: {
    item: ActivityEntry;
  }): React.JSX.Element => (
    <ActivityItem
      type={item.type}
      description={item.description}
      amount={item.amount}
      addedByName={item.addedByName}
      storeName={item.storeName}
      createdAt={item.createdAt}
      onPress={() => handlePress(item.storeId)}
    />
  );

  const renderSectionHeader = ({
    section,
  }: {
    section: DateSection<ActivityEntry>;
  }): React.JSX.Element => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{section.title}</Text>
    </View>
  );

  const renderEmptyState = (): React.JSX.Element => (
    <EmptyState
      icon="activity"
      title="No activity yet"
      description="When household members add items or payments, they will appear here"
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Activity</Text>
      </View>

      {loading && entries.length === 0 ? (
        <LoadingSkeleton variant="list-item" count={5} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={
            sections.length === 0 ? styles.listEmpty : styles.list
          }
          onRefresh={refetch}
          refreshing={loading}
          stickySectionHeadersEnabled={false}
        />
      )}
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
    paddingTop: 8,
  },
  listEmpty: {
    flex: 1,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: "#F8FAFC",
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
