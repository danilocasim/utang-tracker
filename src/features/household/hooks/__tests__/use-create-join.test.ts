/**
 * Tests for createHousehold and joinHousehold functions.
 *
 * Why: These are the two critical actions in the household flow —
 * creating a new household or joining one with an invite code.
 * They coordinate multiple Supabase inserts.
 */

const mockFrom = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import { createHousehold, joinHousehold } from "../../api/household-api";

describe("createHousehold", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should insert household with generated invite code", async () => {
    const mockInsert = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { id: "hh-1", name: "My Family", invite_code: "ABC123" },
          error: null,
        }),
      }),
    });

    const mockMemberInsert = jest.fn().mockResolvedValue({
      data: {},
      error: null,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === "households") {
        return { insert: mockInsert };
      }
      if (table === "household_members") {
        return { insert: mockMemberInsert };
      }
      return {};
    });

    const result = await createHousehold("My Family", "user-1");

    expect(mockFrom).toHaveBeenCalledWith("households");
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "My Family",
        created_by: "user-1",
        invite_code: expect.stringMatching(/^[A-Z0-9]{6}$/),
      })
    );
    expect(result.data).toBeDefined();
  });

  it("should add creator as admin in household_members", async () => {
    const mockInsert = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { id: "hh-1", name: "My Family", invite_code: "ABC123" },
          error: null,
        }),
      }),
    });

    const mockMemberInsert = jest.fn().mockResolvedValue({
      data: {},
      error: null,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === "households") {
        return { insert: mockInsert };
      }
      if (table === "household_members") {
        return { insert: mockMemberInsert };
      }
      return {};
    });

    await createHousehold("My Family", "user-1");

    expect(mockMemberInsert).toHaveBeenCalledWith({
      household_id: "hh-1",
      profile_id: "user-1",
      role: "admin",
    });
  });

  it("should return the created household", async () => {
    const household = { id: "hh-1", name: "My Family", invite_code: "ABC123" };
    const mockInsert = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: household,
          error: null,
        }),
      }),
    });

    const mockMemberInsert = jest.fn().mockResolvedValue({
      data: {},
      error: null,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === "households") {
        return { insert: mockInsert };
      }
      if (table === "household_members") {
        return { insert: mockMemberInsert };
      }
      return {};
    });

    const result = await createHousehold("My Family", "user-1");
    expect(result.data).toEqual(household);
  });
});

describe("joinHousehold", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should find household by invite code", async () => {
    const mockSelect = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { id: "hh-1", name: "My Family" },
          error: null,
        }),
      }),
    });

    const mockMemberInsert = jest.fn().mockResolvedValue({
      data: {},
      error: null,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === "households") {
        return { select: mockSelect };
      }
      if (table === "household_members") {
        return { insert: mockMemberInsert };
      }
      return {};
    });

    await joinHousehold("ABC123", "user-2");

    expect(mockSelect).toHaveBeenCalledWith("*");
  });

  it("should add user as member role", async () => {
    const mockSelect = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { id: "hh-1", name: "My Family" },
          error: null,
        }),
      }),
    });

    const mockMemberInsert = jest.fn().mockResolvedValue({
      data: {},
      error: null,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === "households") {
        return { select: mockSelect };
      }
      if (table === "household_members") {
        return { insert: mockMemberInsert };
      }
      return {};
    });

    await joinHousehold("ABC123", "user-2");

    expect(mockMemberInsert).toHaveBeenCalledWith({
      household_id: "hh-1",
      profile_id: "user-2",
      role: "member",
    });
  });

  it("should return error when invite code not found", async () => {
    const mockSelect = jest.fn().mockReturnValue({
      eq: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { message: "Not found" },
        }),
      }),
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === "households") {
        return { select: mockSelect };
      }
      return {};
    });

    const result = await joinHousehold("BADCODE", "user-2");
    expect(result.error).toBe("Invalid invite code");
  });
});
