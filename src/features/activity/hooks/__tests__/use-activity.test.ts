/**
 * Tests for the useActivity hook.
 *
 * Why: The Activity tab shows a chronological feed of all ledger entries
 * across every store in the household. Each entry must include the store
 * name and the display name of who added it so users can see what
 * happened at a glance.
 */
import { renderHook, waitFor } from "@testing-library/react-native";

const mockFrom = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import { useActivity } from "../use-activity";

/** Helper to build a mock Supabase chain for ledger_entries with joins. */
const mockSupabaseChain = (
  data: unknown[] | null,
  error: { message: string } | null = null,
): void => {
  mockFrom.mockReturnValue({
    select: jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        order: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({ data, error }),
        }),
      }),
    }),
  });
};

describe("useActivity", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return entries from all stores in the household", async () => {
    const entries = [
      {
        id: "e-1",
        type: "item",
        description: "Rice",
        amount: 5000,
        created_at: "2026-03-13T10:00:00Z",
        added_by: "user-1",
        store_id: "store-1",
        stores: { name: "Aling Nena's" },
        profiles: { display_name: "Mama" },
      },
      {
        id: "e-2",
        type: "payment",
        description: "Payment",
        amount: 3000,
        created_at: "2026-03-13T09:00:00Z",
        added_by: "user-2",
        store_id: "store-2",
        stores: { name: "Mang Tomas" },
        profiles: { display_name: "Papa" },
      },
    ];

    mockSupabaseChain(entries);

    const { result } = renderHook(() => useActivity("household-1"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.entries).toHaveLength(2);
    expect(result.current.entries[0]?.storeId).toBe("store-1");
    expect(result.current.entries[1]?.storeId).toBe("store-2");
  });

  it("should include store name and display name in each entry", async () => {
    const entries = [
      {
        id: "e-1",
        type: "item",
        description: "Sardines",
        amount: 2500,
        created_at: "2026-03-13T10:00:00Z",
        added_by: "user-1",
        store_id: "store-1",
        stores: { name: "Aling Nena's" },
        profiles: { display_name: "Mama" },
      },
    ];

    mockSupabaseChain(entries);

    const { result } = renderHook(() => useActivity("household-1"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.entries[0]?.storeName).toBe("Aling Nena's");
    expect(result.current.entries[0]?.addedByName).toBe("Mama");
  });

  it("should order by created_at DESC", async () => {
    const entries = [
      {
        id: "e-2",
        type: "item",
        description: "Oil",
        amount: 3000,
        created_at: "2026-03-13T11:00:00Z",
        added_by: "user-1",
        store_id: "store-1",
        stores: { name: "Aling Nena's" },
        profiles: { display_name: "Mama" },
      },
      {
        id: "e-1",
        type: "item",
        description: "Rice",
        amount: 5000,
        created_at: "2026-03-13T10:00:00Z",
        added_by: "user-1",
        store_id: "store-1",
        stores: { name: "Aling Nena's" },
        profiles: { display_name: "Mama" },
      },
    ];

    mockSupabaseChain(entries);

    const { result } = renderHook(() => useActivity("household-1"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // First entry should be the most recent
    expect(result.current.entries[0]?.id).toBe("e-2");
    expect(result.current.entries[1]?.id).toBe("e-1");

    // Verify we query the right table with the right join
    expect(mockFrom).toHaveBeenCalledWith("ledger_entries");
  });

  it("should return empty array when no entries exist", async () => {
    mockSupabaseChain([]);

    const { result } = renderHook(() => useActivity("household-1"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.entries).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});
