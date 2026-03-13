/**
 * Tests for the useLedger hook.
 *
 * Why: This hook fetches all ledger entries for a store and computes
 * the running balance. It's the data source for the store detail screen.
 */
import { renderHook, waitFor } from "@testing-library/react-native";

const mockFrom = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import { useLedger } from "../use-ledger";

describe("useLedger", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return empty entries and zero balance for new store", async () => {
    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
      }),
    });

    const { result } = renderHook(() => useLedger("store-1"));

    await waitFor(() => {
      expect(result.current.entries).toEqual([]);
      expect(result.current.balance).toBe(0);
      expect(result.current.loading).toBe(false);
    });
  });

  it("should return entries ordered by created_at DESC", async () => {
    const entries = [
      {
        id: "e-2",
        type: "item",
        description: "Rice",
        amount: 5000,
        created_at: "2026-03-13T10:00:00Z",
        added_by: "user-1",
        profiles: { display_name: "Juan" },
      },
      {
        id: "e-1",
        type: "item",
        description: "Sardines",
        amount: 2500,
        created_at: "2026-03-12T10:00:00Z",
        added_by: "user-1",
        profiles: { display_name: "Juan" },
      },
    ];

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

    const { result } = renderHook(() => useLedger("store-1"));

    await waitFor(() => {
      expect(result.current.entries).toHaveLength(2);
      expect(result.current.entries[0]?.id).toBe("e-2");
    });
  });

  it("should compute balance as sum(items) - sum(payments)", async () => {
    const entries = [
      {
        id: "e-1",
        type: "item",
        description: "Rice",
        amount: 5000,
        created_at: "2026-03-12T10:00:00Z",
        added_by: "user-1",
        profiles: { display_name: "Juan" },
      },
      {
        id: "e-2",
        type: "item",
        description: "Oil",
        amount: 3000,
        created_at: "2026-03-12T11:00:00Z",
        added_by: "user-1",
        profiles: { display_name: "Juan" },
      },
      {
        id: "e-3",
        type: "payment",
        description: "Partial payment",
        amount: 2000,
        created_at: "2026-03-13T10:00:00Z",
        added_by: "user-1",
        profiles: { display_name: "Juan" },
      },
    ];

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

    const { result } = renderHook(() => useLedger("store-1"));

    await waitFor(() => {
      // items: 5000 + 3000 = 8000, payments: 2000, balance: 6000
      expect(result.current.balance).toBe(6000);
    });
  });

  it("should include added_by display name", async () => {
    const entries = [
      {
        id: "e-1",
        type: "item",
        description: "Rice",
        amount: 5000,
        created_at: "2026-03-12T10:00:00Z",
        added_by: "user-1",
        profiles: { display_name: "Maria" },
      },
    ];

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

    const { result } = renderHook(() => useLedger("store-1"));

    await waitFor(() => {
      expect(result.current.entries[0]?.addedByName).toBe("Maria");
    });
  });

  describe("balance computation edge cases", () => {
    it("should return positive balance when items > payments", async () => {
      const entries = [
        {
          id: "e-1",
          type: "item",
          description: "Rice",
          amount: 5000,
          created_at: "2026-03-12T10:00:00Z",
          added_by: "user-1",
          profiles: { display_name: "Juan" },
        },
        {
          id: "e-2",
          type: "payment",
          description: "Partial",
          amount: 2000,
          created_at: "2026-03-12T11:00:00Z",
          added_by: "user-1",
          profiles: { display_name: "Juan" },
        },
      ];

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

      const { result } = renderHook(() => useLedger("store-1"));

      await waitFor(() => {
        expect(result.current.balance).toBe(3000);
      });
    });

    it("should return zero when items equal payments", async () => {
      const entries = [
        {
          id: "e-1",
          type: "item",
          description: "Rice",
          amount: 5000,
          created_at: "2026-03-12T10:00:00Z",
          added_by: "user-1",
          profiles: { display_name: "Juan" },
        },
        {
          id: "e-2",
          type: "payment",
          description: "Full payment",
          amount: 5000,
          created_at: "2026-03-12T11:00:00Z",
          added_by: "user-1",
          profiles: { display_name: "Juan" },
        },
      ];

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

      const { result } = renderHook(() => useLedger("store-1"));

      await waitFor(() => {
        expect(result.current.balance).toBe(0);
      });
    });

    it("should return negative balance when payments > items (overpayment)", async () => {
      const entries = [
        {
          id: "e-1",
          type: "item",
          description: "Rice",
          amount: 3000,
          created_at: "2026-03-12T10:00:00Z",
          added_by: "user-1",
          profiles: { display_name: "Juan" },
        },
        {
          id: "e-2",
          type: "payment",
          description: "Overpayment",
          amount: 5000,
          created_at: "2026-03-12T11:00:00Z",
          added_by: "user-1",
          profiles: { display_name: "Juan" },
        },
      ];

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

      const { result } = renderHook(() => useLedger("store-1"));

      await waitFor(() => {
        expect(result.current.balance).toBe(-2000);
      });
    });
  });
});
