import { renderHook, waitFor } from "@testing-library/react-native";

/**
 * Tests for the useHousehold hook.
 *
 * Why: This hook fetches the current user's household. Every screen
 * in the app group needs to know which household the user belongs to.
 */

const mockFrom = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import { useHousehold } from "../use-household";

describe("useHousehold", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return null when user has no household", async () => {
    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: null,
            error: { code: "PGRST116", message: "Not found" },
          }),
        }),
      }),
    });

    const { result } = renderHook(() => useHousehold("user-1"));

    await waitFor(() => {
      expect(result.current.household).toBeNull();
      expect(result.current.loading).toBe(false);
    });
  });

  it("should return the household when user is a member", async () => {
    const mockHousehold = {
      household_id: "hh-1",
      households: { id: "hh-1", name: "Test Family", invite_code: "ABC123" },
    };

    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: mockHousehold,
            error: null,
          }),
        }),
      }),
    });

    const { result } = renderHook(() => useHousehold("user-1"));

    await waitFor(() => {
      expect(result.current.household).toEqual(mockHousehold.households);
      expect(result.current.loading).toBe(false);
    });
  });
});
