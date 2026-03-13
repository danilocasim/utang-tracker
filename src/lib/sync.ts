/**
 * Sync module — listens for network reconnection and flushes the offline queue.
 *
 * Why: When the device was offline and comes back online, any pending
 * operations (items/payments queued locally) must be sent to Supabase.
 * This module subscribes to NetInfo and triggers processQueue only on
 * offline→online transitions, not on initial load or when going offline.
 */
import NetInfo from "@react-native-community/netinfo";

import { processQueue } from "./offline-queue";

/** Tracks the previous connection state to detect transitions. */
let wasOffline = false;

/** Holds the unsubscribe function for cleanup. */
let unsubscribe: (() => void) | null = null;

/**
 * Starts listening for network reconnection events.
 *
 * Why: Called once in the app root layout. On each NetInfo state change,
 * checks if we transitioned from offline→online. If so, fires
 * processQueue to flush pending operations. Going offline or staying
 * online does not trigger processing.
 */
export const startSyncListener = (): void => {
  unsubscribe = NetInfo.addEventListener((state) => {
    const isOnline = state.isConnected ?? false;

    if (isOnline && wasOffline) {
      void processQueue();
    }

    wasOffline = !isOnline;
  });
};

/**
 * Stops listening for network events.
 *
 * Why: Called on app unmount or when the user signs out to prevent
 * stale listeners and unnecessary queue processing.
 */
export const stopSyncListener = (): void => {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }

  wasOffline = false;
};
