/**
 * Tests for the addEntry ledger API function.
 *
 * Why: This function is the single entry point for creating both
 * utang items and payments in the ledger. It validates input at the
 * boundary before inserting into Supabase.
 */

// In-memory mock for AsyncStorage (needed by offline queue)
const asyncStore: Record<string, string> = {};

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) => Promise.resolve(asyncStore[key] ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      asyncStore[key] = value;
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      delete asyncStore[key];
      return Promise.resolve();
    }),
  },
}));

const mockInsert = jest.fn();
const mockSelect = jest.fn();
const mockSingle = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: () => ({
      insert: (...args: unknown[]) => {
        mockInsert(...args);
        return {
          select: (...sArgs: unknown[]) => {
            mockSelect(...sArgs);
            return { single: () => mockSingle() };
          },
        };
      },
    }),
  },
}));

import { addEntry } from "../../api/ledger-api";

describe("addEntry", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should insert entry with type "item"', async () => {
    mockSingle.mockResolvedValue({ data: { id: "e-1" }, error: null });

    await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice 5kg",
      amount: 5000,
      userId: "user-1",
    });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ type: "item" }),
    );
  });

  it("should save the amount in centavos as provided", async () => {
    mockSingle.mockResolvedValue({ data: { id: "e-1" }, error: null });

    await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice 5kg",
      amount: 5550,
      userId: "user-1",
    });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 5550 }),
    );
  });

  it("should set added_by to current user", async () => {
    mockSingle.mockResolvedValue({ data: { id: "e-1" }, error: null });

    await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice 5kg",
      amount: 5000,
      userId: "user-1",
    });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ added_by: "user-1" }),
    );
  });

  it("should reject empty description", async () => {
    const result = await addEntry({
      storeId: "store-1",
      type: "item",
      description: "   ",
      amount: 5000,
      userId: "user-1",
    });

    expect(result.error).toBe("Description is required");
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("should reject amount <= 0", async () => {
    const result = await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice",
      amount: 0,
      userId: "user-1",
    });

    expect(result.error).toBe("Amount must be greater than zero");
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("should reject amount > 9999999 centavos", async () => {
    const result = await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice",
      amount: 10_000_000,
      userId: "user-1",
    });

    expect(result.error).toBe("Amount exceeds maximum (₱99,999.99)");
    expect(mockInsert).not.toHaveBeenCalled();
  });
});

describe("addEntry offline routing", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.keys(asyncStore).forEach((k) => delete asyncStore[k]);
  });

  it("should queue operation when offline instead of calling Supabase", async () => {
    const result = await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice 5kg",
      amount: 5000,
      userId: "user-1",
      isOffline: true,
    });

    // Should not call Supabase insert
    expect(mockInsert).not.toHaveBeenCalled();
    // Should return a pending entry
    expect(result.data).not.toBeNull();
    expect(result.error).toBeNull();
  });

  it("should persist to offline queue with correct table and data", async () => {
    await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice 5kg",
      amount: 5000,
      userId: "user-1",
      isOffline: true,
    });

    const raw = asyncStore["offline_queue"];
    expect(raw).toBeDefined();
    const queue = JSON.parse(raw!) as Array<{ table: string; data: Record<string, unknown> }>;
    expect(queue).toHaveLength(1);
    expect(queue[0]!.table).toBe("ledger_entries");
    expect(queue[0]!.data).toEqual(
      expect.objectContaining({
        store_id: "store-1",
        type: "item",
        description: "Rice 5kg",
        amount: 5000,
        added_by: "user-1",
      }),
    );
  });

  it("should call Supabase directly when online", async () => {
    mockSingle.mockResolvedValue({ data: { id: "e-1" }, error: null });

    await addEntry({
      storeId: "store-1",
      type: "item",
      description: "Rice 5kg",
      amount: 5000,
      userId: "user-1",
      isOffline: false,
    });

    expect(mockInsert).toHaveBeenCalled();
  });
});
