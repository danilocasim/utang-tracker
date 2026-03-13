/**
 * Tests for the useStores hook.
 *
 * Why: This hook fetches all active (non-archived) stores for the
 * current household with computed balance, item count, and last activity.
 * It's the data source for the Home screen StoreCard list.
 */
import { renderHook, waitFor } from "@testing-library/react-native";

const mockFrom = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import { useStores } from "../use-stores";

/** Helper to build the chained mock for supabase.from("stores").select(...).eq(...).eq(...).order(...) */
function mockSupabaseQuery(data: unknown[] | null, error: { message: string } | null = null): void {
  mockFrom.mockReturnValue({
    select: jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({ data, error }),
        }),
      }),
    }),
  });
}

describe("useStores", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return empty array when no stores exist", async () => {
    mockSupabaseQuery([]);

    const { result } = renderHook(() => useStores("hh-1"));

    await waitFor(() => {
      expect(result.current.stores).toEqual([]);
      expect(result.current.loading).toBe(false);
    });
  });

  it("should not fetch when householdId is null", async () => {
    const { result } = renderHook(() => useStores(null));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.stores).toEqual([]);
    });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("should return stores with computed balance and itemCount", async () => {
    mockSupabaseQuery([
      {
        id: "s-1",
        name: "Sari-sari ni Aling Nena",
        household_id: "hh-1",
        is_archived: false,
        ledger_entries: [
          { type: "item", amount: 5000, created_at: "2026-03-01T10:00:00Z" },
          { type: "item", amount: 3000, created_at: "2026-03-02T10:00:00Z" },
          { type: "payment", amount: 2000, created_at: "2026-03-03T10:00:00Z" },
        ],
      },
      {
        id: "s-2",
        name: "Tindahan ni Mang Jose",
        household_id: "hh-1",
        is_archived: false,
        ledger_entries: [],
      },
    ]);

    const { result } = renderHook(() => useStores("hh-1"));

    await waitFor(() => {
      expect(result.current.stores).toHaveLength(2);
      expect(result.current.loading).toBe(false);
    });

    // Store with entries: balance = 5000 + 3000 - 2000 = 6000 centavos
    const store1 = result.current.stores[0];
    expect(store1?.name).toBe("Sari-sari ni Aling Nena");
    expect(store1?.balance).toBe(6000);
    expect(store1?.itemCount).toBe(2);
    expect(store1?.lastActivity).toBe("2026-03-03T10:00:00Z");

    // Store with no entries: balance = 0, itemCount = 0, lastActivity = null
    const store2 = result.current.stores[1];
    expect(store2?.name).toBe("Tindahan ni Mang Jose");
    expect(store2?.balance).toBe(0);
    expect(store2?.itemCount).toBe(0);
    expect(store2?.lastActivity).toBeNull();
  });

  it("should compute lastActivity as the most recent entry date", async () => {
    mockSupabaseQuery([
      {
        id: "s-1",
        name: "Test Store",
        household_id: "hh-1",
        is_archived: false,
        ledger_entries: [
          { type: "item", amount: 1000, created_at: "2026-01-15T08:00:00Z" },
          { type: "payment", amount: 500, created_at: "2026-03-10T12:00:00Z" },
          { type: "item", amount: 2000, created_at: "2026-02-20T09:00:00Z" },
        ],
      },
    ]);

    const { result } = renderHook(() => useStores("hh-1"));

    await waitFor(() => {
      expect(result.current.stores[0]?.lastActivity).toBe("2026-03-10T12:00:00Z");
    });
  });

  it("should not include archived stores (query filters them)", async () => {
    mockSupabaseQuery([
      {
        id: "s-1",
        name: "Active Store",
        is_archived: false,
        ledger_entries: [],
      },
    ]);

    const { result } = renderHook(() => useStores("hh-1"));

    await waitFor(() => {
      expect(result.current.stores).toHaveLength(1);
    });

    // Verify the query filtered by household_id and is_archived
    const selectFn = mockFrom.mock.results[0]?.value.select;
    expect(selectFn).toHaveBeenCalledWith(
      "*, ledger_entries(type, amount, created_at)"
    );
    const eqFn1 = selectFn.mock.results[0]?.value.eq;
    expect(eqFn1).toHaveBeenCalledWith("household_id", "hh-1");
    const eqFn2 = eqFn1.mock.results[0]?.value.eq;
    expect(eqFn2).toHaveBeenCalledWith("is_archived", false);
  });

  it("should set error when query fails", async () => {
    mockSupabaseQuery(null, { message: "Database error" });

    const { result } = renderHook(() => useStores("hh-1"));

    await waitFor(() => {
      expect(result.current.error).toBe("Database error");
      expect(result.current.loading).toBe(false);
      expect(result.current.stores).toEqual([]);
    });
  });

  it("should refetch stores when refetch is called", async () => {
    mockSupabaseQuery([]);

    const { result } = renderHook(() => useStores("hh-1"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Update mock data for second fetch
    mockSupabaseQuery([
      {
        id: "s-new",
        name: "New Store",
        household_id: "hh-1",
        is_archived: false,
        ledger_entries: [
          { type: "item", amount: 1500, created_at: "2026-03-13T10:00:00Z" },
        ],
      },
    ]);

    result.current.refetch();

    await waitFor(() => {
      expect(result.current.stores).toHaveLength(1);
      expect(result.current.stores[0]?.name).toBe("New Store");
      expect(result.current.stores[0]?.balance).toBe(1500);
    });
  });

  it("should strip ledger_entries from returned store objects", async () => {
    mockSupabaseQuery([
      {
        id: "s-1",
        name: "Test Store",
        household_id: "hh-1",
        is_archived: false,
        ledger_entries: [
          { type: "item", amount: 1000, created_at: "2026-03-01T10:00:00Z" },
        ],
      },
    ]);

    const { result } = renderHook(() => useStores("hh-1"));

    await waitFor(() => {
      expect(result.current.stores).toHaveLength(1);
    });

    // The returned StoreWithSummary should NOT have ledger_entries
    const store = result.current.stores[0] as unknown as Record<string, unknown>;
    expect(store).not.toHaveProperty("ledger_entries");
    expect(store).toHaveProperty("balance");
    expect(store).toHaveProperty("itemCount");
    expect(store).toHaveProperty("lastActivity");
  });
});
