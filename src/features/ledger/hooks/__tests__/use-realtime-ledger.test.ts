/**
 * Tests for the useRealtimeLedger hook.
 *
 * Why: This hook wraps useLedger and adds Supabase Realtime subscriptions
 * so ledger entries update live when other household members add items
 * or payments. It subscribes to INSERT events on ledger_entries filtered
 * by store_id and unsubscribes on unmount.
 */
import { renderHook, act } from "@testing-library/react-native";

const mockChannel = jest.fn();
const mockOn = jest.fn();
const mockSubscribe = jest.fn();
const mockUnsubscribe = jest.fn();
const mockRemoveChannel = jest.fn();
const mockFrom = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
    channel: (...args: unknown[]) => {
      mockChannel(...args);
      return {
        on: (...onArgs: unknown[]) => {
          mockOn(...onArgs);
          return {
            subscribe: () => {
              mockSubscribe();
              return { unsubscribe: mockUnsubscribe };
            },
          };
        },
      };
    },
    removeChannel: (...args: unknown[]) => mockRemoveChannel(...args),
  },
}));

import { useRealtimeLedger } from "../use-realtime-ledger";

/** Helper to set up the Supabase from() mock chain for useLedger. */
const setupFromMock = (entries: unknown[] = []): void => {
  mockFrom.mockReturnValue({
    select: jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        order: jest.fn().mockResolvedValue({
          data: entries,
          error: null,
        }),
      }),
    }),
  });
};

describe("useRealtimeLedger", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupFromMock();
  });

  it("should subscribe to INSERT events on ledger_entries for the given store", async () => {
    renderHook(() => useRealtimeLedger("store-123"));

    expect(mockChannel).toHaveBeenCalledWith("ledger-store-123");
    expect(mockOn).toHaveBeenCalledWith(
      "postgres_changes",
      expect.objectContaining({
        event: "INSERT",
        schema: "public",
        table: "ledger_entries",
        filter: "store_id=eq.store-123",
      }),
      expect.any(Function),
    );
    expect(mockSubscribe).toHaveBeenCalled();
  });

  it("should call refetch when INSERT event is received", async () => {
    setupFromMock();
    renderHook(() => useRealtimeLedger("store-123"));

    // Grab the callback passed to .on()
    const onCallback = mockOn.mock.calls[0]?.[2] as
      | ((payload: unknown) => void)
      | undefined;
    expect(onCallback).toBeDefined();

    // Reset the mock to track the refetch call
    mockFrom.mockClear();
    setupFromMock([
      {
        id: "e-new",
        type: "item",
        description: "New item",
        amount: 1000,
        created_at: "2026-03-13T15:00:00Z",
        added_by: "user-2",
        profiles: { display_name: "Maria" },
      },
    ]);

    // Simulate the realtime event
    await act(async () => {
      onCallback?.({ eventType: "INSERT", new: { id: "e-new" } });
    });

    // Should have called from() again (refetch)
    expect(mockFrom).toHaveBeenCalledWith("ledger_entries");
  });

  it("should unsubscribe on unmount", () => {
    const { unmount } = renderHook(() => useRealtimeLedger("store-123"));

    unmount();

    expect(mockRemoveChannel).toHaveBeenCalled();
  });

  it("should not subscribe when storeId is null", () => {
    renderHook(() => useRealtimeLedger(null));

    expect(mockChannel).not.toHaveBeenCalled();
    expect(mockSubscribe).not.toHaveBeenCalled();
  });
});
