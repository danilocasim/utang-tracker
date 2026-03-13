import { renderHook, waitFor } from "@testing-library/react-native";

/**
 * Tests for the useMembers hook.
 *
 * Why: The members screen needs to display all household members with
 * their profile info and roles. This hook fetches that data by joining
 * household_members with profiles.
 */

const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    from: (table: string) => {
      mockFrom(table);
      return {
        select: (...args: unknown[]) => {
          mockSelect(...args);
          return {
            eq: (...eqArgs: unknown[]) => mockEq(...eqArgs),
          };
        },
      };
    },
  },
}));

import { useMembers } from "../use-members";

const MOCK_MEMBERS = [
  {
    id: "hm-1",
    household_id: "hh-1",
    profile_id: "user-1",
    role: "admin" as const,
    joined_at: "2026-01-01T00:00:00Z",
    profiles: {
      id: "user-1",
      display_name: "Mama",
      avatar_emoji: "👩",
      phone: null,
      created_at: "2026-01-01T00:00:00Z",
    },
  },
  {
    id: "hm-2",
    household_id: "hh-1",
    profile_id: "user-2",
    role: "member" as const,
    joined_at: "2026-01-02T00:00:00Z",
    profiles: {
      id: "user-2",
      display_name: "Papa",
      avatar_emoji: "👨",
      phone: null,
      created_at: "2026-01-02T00:00:00Z",
    },
  },
];

describe("useMembers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEq.mockResolvedValue({ data: MOCK_MEMBERS, error: null });
  });

  it("should return all members of the current household", async () => {
    const { result } = renderHook(() => useMembers("hh-1"));

    await waitFor(() => {
      expect(result.current.members).toHaveLength(2);
    });

    expect(mockFrom).toHaveBeenCalledWith("household_members");
    expect(mockEq).toHaveBeenCalledWith("household_id", "hh-1");
  });

  it("should include display_name, avatar_emoji, and role for each member", async () => {
    const { result } = renderHook(() => useMembers("hh-1"));

    await waitFor(() => {
      expect(result.current.members).toHaveLength(2);
    });

    const first = result.current.members[0];
    expect(first).toEqual(
      expect.objectContaining({
        role: "admin",
        profiles: expect.objectContaining({
          display_name: "Mama",
          avatar_emoji: "👩",
        }),
      })
    );
  });

  it("should return empty array when household has no members", async () => {
    mockEq.mockResolvedValue({ data: [], error: null });

    const { result } = renderHook(() => useMembers("hh-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.members).toEqual([]);
  });
});
