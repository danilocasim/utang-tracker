/**
 * Tests for the sync module.
 *
 * Why: When the device reconnects to the network, pending offline
 * operations must be flushed to Supabase automatically. The sync
 * module subscribes to NetInfo and calls processQueue on reconnect
 * events. It should NOT attempt to process when going offline.
 */

// Track the NetInfo event listener so we can simulate network changes
let netInfoListener: ((state: { isConnected: boolean }) => void) | null = null;

jest.mock("@react-native-community/netinfo", () => ({
  addEventListener: (callback: (state: { isConnected: boolean }) => void) => {
    netInfoListener = callback;
    return () => {
      netInfoListener = null;
    };
  },
}));

const mockProcessQueue = jest.fn().mockResolvedValue(undefined);

jest.mock("../offline-queue", () => ({
  processQueue: (...args: unknown[]) => mockProcessQueue(...args),
}));

import { startSyncListener, stopSyncListener } from "../sync";

describe("sync", () => {
  beforeEach(() => {
    netInfoListener = null;
    mockProcessQueue.mockClear();
  });

  afterEach(() => {
    stopSyncListener();
  });

  it("should call processQueue when device reconnects", () => {
    startSyncListener();

    // Simulate going offline first
    netInfoListener?.({ isConnected: false });

    // Simulate coming back online
    netInfoListener?.({ isConnected: true });

    expect(mockProcessQueue).toHaveBeenCalledTimes(1);
  });

  it("should not call processQueue when going offline", () => {
    startSyncListener();

    // Simulate going offline
    netInfoListener?.({ isConnected: false });

    expect(mockProcessQueue).not.toHaveBeenCalled();
  });
});
