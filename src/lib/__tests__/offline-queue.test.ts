/**
 * Tests for the offline queue module.
 *
 * Why: When the user is offline, writes (add item, add payment) are
 * queued in AsyncStorage and replayed when connectivity returns.
 * The queue must persist across app restarts, maintain FIFO order,
 * and handle failures gracefully (keep failed ops for retry).
 */

// In-memory mock for AsyncStorage
const store: Record<string, string> = {};

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) => Promise.resolve(store[key] ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
      return Promise.resolve();
    }),
  },
}));

// Mock supabase for processQueue
const mockInsert = jest.fn();
const mockSelect = jest.fn();
const mockSingle = jest.fn();

jest.mock("../../lib/supabase", () => ({
  supabase: {
    from: () => ({
      insert: (data: unknown) => {
        mockInsert(data);
        return {
          select: () => {
            mockSelect();
            return {
              single: () => mockSingle(),
            };
          },
        };
      },
    }),
  },
}));

import {
  queueOperation,
  processQueue,
  getPendingCount,
} from "../offline-queue";

describe("queueOperation", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
    jest.clearAllMocks();
  });

  it("should persist operation to AsyncStorage", async () => {
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { store_id: "s-1", type: "item", description: "Rice", amount: 5000, added_by: "u-1" },
    });

    const raw = store["offline_queue"];
    expect(raw).toBeDefined();
    const queue = JSON.parse(raw!) as unknown[];
    expect(queue).toHaveLength(1);
  });

  it("should append to existing queue without overwriting", async () => {
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Rice" },
    });
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Sardines" },
    });

    const queue = JSON.parse(store["offline_queue"]!) as unknown[];
    expect(queue).toHaveLength(2);
  });

  it("should assign a unique id to each operation", async () => {
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Rice" },
    });
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Sardines" },
    });

    const queue = JSON.parse(store["offline_queue"]!) as Array<{ id: string }>;
    expect(queue[0]!.id).toBeDefined();
    expect(queue[1]!.id).toBeDefined();
    expect(queue[0]!.id).not.toBe(queue[1]!.id);
  });
});

describe("processQueue", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
    jest.clearAllMocks();
  });

  it("should attempt all pending operations via Supabase", async () => {
    mockSingle.mockResolvedValue({ data: { id: "new-1" }, error: null });

    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Rice", amount: 5000 },
    });
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Sardines", amount: 2000 },
    });

    await processQueue();

    expect(mockInsert).toHaveBeenCalledTimes(2);
  });

  it("should remove successful operations from the queue", async () => {
    mockSingle.mockResolvedValue({ data: { id: "new-1" }, error: null });

    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Rice" },
    });

    await processQueue();

    const count = await getPendingCount();
    expect(count).toBe(0);
  });

  it("should keep failed operations in the queue for retry", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: "Network error" },
    });

    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Rice" },
    });

    await processQueue();

    const count = await getPendingCount();
    expect(count).toBe(1);
  });

  it("should process operations in FIFO order", async () => {
    const insertOrder: string[] = [];
    mockSingle.mockResolvedValue({ data: { id: "new" }, error: null });
    mockInsert.mockImplementation((data: { description: string }) => {
      insertOrder.push(data.description);
      return {
        select: () => ({
          single: () => mockSingle(),
        }),
      };
    });

    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "First" },
    });
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Second" },
    });

    await processQueue();

    expect(insertOrder).toEqual(["First", "Second"]);
  });
});

describe("getPendingCount", () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
  });

  it("should return 0 when queue is empty", async () => {
    const count = await getPendingCount();
    expect(count).toBe(0);
  });

  it("should return count of pending operations", async () => {
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Rice" },
    });
    await queueOperation({
      table: "ledger_entries",
      type: "insert",
      data: { description: "Sardines" },
    });

    const count = await getPendingCount();
    expect(count).toBe(2);
  });
});
