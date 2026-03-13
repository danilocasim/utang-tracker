import { renderHook, act, waitFor } from "@testing-library/react-native";

/**
 * Tests for the useProfile hook.
 *
 * Why: The profile hook manages fetching and updating the current user's
 * profile (display_name, avatar_emoji). Settings screen depends on it
 * for profile display and editing.
 */

// Mock Supabase client
const mockGetUser = jest.fn();
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockSingle = jest.fn();
const mockUpdate = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    auth: {
      getUser: () => mockGetUser(),
    },
    from: (table: string) => {
      mockFrom(table);
      return {
        select: (...args: unknown[]) => {
          mockSelect(...args);
          return {
            eq: (...eqArgs: unknown[]) => {
              mockEq(...eqArgs);
              return {
                single: () => mockSingle(),
              };
            },
          };
        },
        update: (data: unknown) => {
          mockUpdate(data);
          return {
            eq: (...eqArgs: unknown[]) => {
              mockEq(...eqArgs);
              return { error: null };
            },
          };
        },
      };
    },
  },
}));

// Import after mocks
import { useProfile } from "../use-profile";

const MOCK_PROFILE = {
  id: "user-1",
  display_name: "Mama",
  avatar_emoji: "👩",
  phone: null,
  created_at: "2026-01-01T00:00:00Z",
};

describe("useProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mockSingle.mockResolvedValue({
      data: MOCK_PROFILE,
      error: null,
    });
  });

  it("should return current user profile", async () => {
    const { result } = renderHook(() => useProfile());

    await waitFor(() => {
      expect(result.current.profile).toEqual(MOCK_PROFILE);
    });

    expect(mockFrom).toHaveBeenCalledWith("profiles");
    expect(mockEq).toHaveBeenCalledWith("id", "user-1");
  });

  it("should return isLoading true while fetching", () => {
    mockGetUser.mockReturnValue(new Promise(() => {})); // never resolves
    const { result } = renderHook(() => useProfile());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.profile).toBeNull();
  });
});

describe("updateProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mockSingle.mockResolvedValue({
      data: MOCK_PROFILE,
      error: null,
    });
  });

  it("should update display_name in profiles table", async () => {
    // Make update's eq return a resolved promise
    mockUpdate.mockImplementation(() => ({
      eq: (...eqArgs: unknown[]) => {
        mockEq(...eqArgs);
        return Promise.resolve({ error: null });
      },
    }));

    const { result } = renderHook(() => useProfile());

    await waitFor(() => {
      expect(result.current.profile).not.toBeNull();
    });

    await act(async () => {
      await result.current.updateProfile({ display_name: "Papa" });
    });

    expect(mockFrom).toHaveBeenCalledWith("profiles");
    expect(mockUpdate).toHaveBeenCalledWith({ display_name: "Papa" });
    expect(mockEq).toHaveBeenCalledWith("id", "user-1");
  });

  it("should update avatar_emoji in profiles table", async () => {
    mockUpdate.mockImplementation(() => ({
      eq: (...eqArgs: unknown[]) => {
        mockEq(...eqArgs);
        return Promise.resolve({ error: null });
      },
    }));

    const { result } = renderHook(() => useProfile());

    await waitFor(() => {
      expect(result.current.profile).not.toBeNull();
    });

    await act(async () => {
      await result.current.updateProfile({ avatar_emoji: "👴" });
    });

    expect(mockUpdate).toHaveBeenCalledWith({ avatar_emoji: "👴" });
  });

  it("should reject empty display_name", async () => {
    const { result } = renderHook(() => useProfile());

    await waitFor(() => {
      expect(result.current.profile).not.toBeNull();
    });

    await act(async () => {
      await result.current.updateProfile({ display_name: "" });
    });

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(result.current.error).toBe("Display name cannot be empty");
  });
});
