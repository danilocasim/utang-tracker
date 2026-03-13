/**
 * Tests for the createStore API function.
 *
 * Why: Store creation is how households start tracking utang.
 * The function must correctly insert into the stores table with
 * the right household_id and created_by values.
 */

const mockFrom = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import { createStore } from "../../api/store-api";

describe("createStore", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should insert store with household_id and created_by", async () => {
    const mockInsert = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: {
            id: "s-1",
            name: "Sari-sari ni Aling Nena",
            household_id: "hh-1",
            created_by: "user-1",
          },
          error: null,
        }),
      }),
    });

    mockFrom.mockReturnValue({ insert: mockInsert });

    await createStore({
      name: "Sari-sari ni Aling Nena",
      householdId: "hh-1",
      userId: "user-1",
    });

    expect(mockFrom).toHaveBeenCalledWith("stores");
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Sari-sari ni Aling Nena",
        household_id: "hh-1",
        created_by: "user-1",
      }),
    );
  });

  it("should return the created store", async () => {
    const store = {
      id: "s-1",
      name: "Tindahan ni Mang Jose",
      household_id: "hh-1",
      created_by: "user-1",
    };

    const mockInsert = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({ data: store, error: null }),
      }),
    });

    mockFrom.mockReturnValue({ insert: mockInsert });

    const result = await createStore({
      name: "Tindahan ni Mang Jose",
      householdId: "hh-1",
      userId: "user-1",
    });

    expect(result.data).toEqual(store);
    expect(result.error).toBeNull();
  });

  it("should require a non-empty name", async () => {
    const result = await createStore({
      name: "",
      householdId: "hh-1",
      userId: "user-1",
    });

    expect(result.error).toBe("Store name is required");
    expect(result.data).toBeNull();
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
