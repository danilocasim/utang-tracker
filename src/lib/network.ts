/**
 * Network status hook — tracks online/offline state.
 *
 * Why: The app needs to know if the device has network connectivity
 * to decide whether to query Supabase directly or use the offline
 * queue. Also drives the "Offline" indicator in the UI.
 */
import { useEffect, useState } from "react";
import NetInfo from "@react-native-community/netinfo";

/** Return type for useNetworkStatus hook. */
export interface NetworkStatus {
  isOnline: boolean;
}

/**
 * Subscribes to network state changes via NetInfo.
 *
 * Why: NetInfo's addEventListener fires immediately with current state
 * and on every change. We track isConnected as a boolean so screens
 * can conditionally render offline indicators and route writes.
 *
 * @returns Object with `isOnline` boolean.
 */
export const useNetworkStatus = (): NetworkStatus => {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected ?? false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return { isOnline };
};
