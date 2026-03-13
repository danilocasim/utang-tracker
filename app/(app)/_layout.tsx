import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Slot, useRouter, useSegments } from "expo-router";

import { useAuth } from "../../src/features/auth/hooks/use-auth";
import { useHousehold } from "../../src/features/household/hooks/use-household";
import { HouseholdProvider } from "../../src/features/household/context/household-context";
import { startSyncListener, stopSyncListener } from "../../src/lib/sync";

/**
 * Authenticated app group layout.
 *
 * Why: Wraps all authenticated routes. Checks household membership
 * and redirects to household setup if the user hasn't joined one yet.
 * Gates rendering behind `isReady` to prevent briefly showing the
 * wrong screen before the redirect fires.
 */
export default function AppLayout(): React.JSX.Element {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const { household, loading, refetch } = useHousehold(userId);
  const segments = useSegments();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  /** Start offline→online sync listener when the app group mounts. */
  useEffect(() => {
    startSyncListener();
    return () => stopSyncListener();
  }, []);

  useEffect(() => {
    if (loading) return;

    const segmentArray = segments as string[];
    const inHouseholdSetup =
      segmentArray.length >= 2 &&
      segmentArray[1] === "household";

    if (!household && !inHouseholdSetup) {
      router.replace("/(app)/household/create");
    }

    if (!isReady) {
      setIsReady(true);
    }
  }, [household, loading, segments, router, isReady]);

  if (loading || !isReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <HouseholdProvider value={{ household, loading, refetch }}>
      <Slot />
    </HouseholdProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
});
