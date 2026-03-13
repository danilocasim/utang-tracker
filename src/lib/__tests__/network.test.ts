/**
 * Tests for the useNetworkStatus hook.
 *
 * Why: The app needs to know if the device is online or offline so it
 * can show an indicator and route writes to the offline queue.
 */
import { renderHook, act } from "@testing-library/react-native";

// Track the event listener so we can simulate network changes
let netInfoListener: ((state: { isConnected: boolean }) => void) | null = null;

jest.mock("@react-native-community/netinfo", () => ({
  addEventListener: (callback: (state: { isConnected: boolean }) => void) => {
    netInfoListener = callback;
    // Simulate initial state: online
    callback({ isConnected: true });
    return () => {
      netInfoListener = null;
    };
  },
  fetch: jest.fn().mockResolvedValue({ isConnected: true }),
}));

import { useNetworkStatus } from "../network";

describe("useNetworkStatus", () => {
  beforeEach(() => {
    netInfoListener = null;
  });

  it("should return isOnline true when network is available", () => {
    const { result } = renderHook(() => useNetworkStatus());
    expect(result.current.isOnline).toBe(true);
  });

  it("should return isOnline false when network is unavailable", () => {
    const { result } = renderHook(() => useNetworkStatus());

    act(() => {
      netInfoListener?.({ isConnected: false });
    });

    expect(result.current.isOnline).toBe(false);
  });

  it("should update when network status changes", () => {
    const { result } = renderHook(() => useNetworkStatus());

    // Start online
    expect(result.current.isOnline).toBe(true);

    // Go offline
    act(() => {
      netInfoListener?.({ isConnected: false });
    });
    expect(result.current.isOnline).toBe(false);

    // Come back online
    act(() => {
      netInfoListener?.({ isConnected: true });
    });
    expect(result.current.isOnline).toBe(true);
  });
});
