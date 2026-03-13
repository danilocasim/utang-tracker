import { renderHook, act, waitFor } from "@testing-library/react-native";

/**
 * Tests for the useAuth hook.
 *
 * Why: The auth hook is the single source of truth for auth state.
 * Every screen depends on it to know whether the user is signed in,
 * loading, or signed out.
 */

// Mock the supabase client
const mockSignUp = jest.fn();
const mockSignInWithPassword = jest.fn();
const mockSignOut = jest.fn();
const mockGetSession = jest.fn();
const mockOnAuthStateChange = jest.fn();

jest.mock("../../../../lib/supabase", () => ({
  supabase: {
    auth: {
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      signOut: () => mockSignOut(),
      getSession: () => mockGetSession(),
      onAuthStateChange: (callback: unknown) => mockOnAuthStateChange(callback),
    },
  },
}));

// Import after mocks are set up
import { useAuth } from "../use-auth";

describe("useAuth", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
  });

  it("should return status 'loading' initially", () => {
    mockGetSession.mockReturnValue(new Promise(() => {})); // never resolves
    const { result } = renderHook(() => useAuth());
    expect(result.current.status).toBe("loading");
  });

  it("should return status 'signed_out' when no session exists", async () => {
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.status).toBe("signed_out");
    });
  });

  it("should return status 'signed_in' when session exists", async () => {
    const mockSession = { user: { id: "user-1" }, access_token: "token" };
    mockGetSession.mockResolvedValue({
      data: { session: mockSession },
      error: null,
    });
    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.status).toBe("signed_in");
      expect(result.current.session).toBe(mockSession);
    });
  });

  it("should call supabase.auth.signUp with email, password, and metadata", async () => {
    mockSignUp.mockResolvedValue({ data: {}, error: null });
    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.status).toBe("signed_out");
    });

    await act(async () => {
      await result.current.signUp("test@example.com", "password123", "Test User");
    });

    expect(mockSignUp).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password123",
      options: {
        data: { display_name: "Test User" },
      },
    });
  });

  it("should call supabase.auth.signInWithPassword with email and password", async () => {
    mockSignInWithPassword.mockResolvedValue({ data: {}, error: null });
    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.status).toBe("signed_out");
    });

    await act(async () => {
      await result.current.signIn("test@example.com", "password123");
    });

    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password123",
    });
  });

  it("should call supabase.auth.signOut", async () => {
    mockSignOut.mockResolvedValue({ error: null });
    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.status).toBe("signed_out");
    });

    await act(async () => {
      await result.current.signOut();
    });

    expect(mockSignOut).toHaveBeenCalled();
  });

  it("should set error when signIn fails with invalid credentials", async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: {},
      error: { message: "Invalid login credentials" },
    });
    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.status).toBe("signed_out");
    });

    await act(async () => {
      await result.current.signIn("test@example.com", "wrong");
    });

    expect(result.current.error).toBe("Invalid login credentials");
  });
});
