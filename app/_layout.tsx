import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Slot, useRouter, useSegments } from "expo-router";
import { useAuth } from "../src/features/auth/hooks/use-auth";

/**
 * Root layout — handles auth-based routing via side-effect navigation.
 *
 * Why: We always render `<Slot />` and use `router.replace` inside
 * `useEffect` to redirect based on auth state. We gate the initial
 * render behind `isReady` to avoid briefly showing the wrong route
 * group before the redirect fires.
 */
export default function RootLayout(): React.JSX.Element {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (status === "loading") return;

    const inAuthGroup = segments[0] === "(auth)";

    if (status === "signed_out" && !inAuthGroup) {
      router.replace("/(auth)/welcome");
    } else if (status === "signed_in" && inAuthGroup) {
      router.replace("/(app)/(tabs)");
    }

    /** Mark ready after first navigation decision so we can show content. */
    if (!isReady) {
      setIsReady(true);
    }
  }, [status, segments, router, isReady]);

  if (status === "loading" || !isReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return <Slot />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
});
