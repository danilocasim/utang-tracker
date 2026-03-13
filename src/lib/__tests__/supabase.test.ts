/**
 * Tests for the Supabase client module.
 *
 * Why: Ensures the app exports a properly configured Supabase client
 * that other features can import and use for auth, data, and realtime.
 */

// Mock environment variables before importing the module
jest.mock("expo-constants", () => ({
  expoConfig: {
    extra: {
      supabaseUrl: "https://test-project.supabase.co",
      supabaseAnonKey: "test-anon-key-1234567890",
    },
  },
}));

// Mock AsyncStorage for session persistence
jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe("supabase client", () => {
  it("should export a supabase client instance", () => {
    const { supabase } = require("../supabase");
    expect(supabase).toBeDefined();
  });

  it("should have auth methods", () => {
    const { supabase } = require("../supabase");
    expect(supabase.auth).toBeDefined();
    expect(typeof supabase.auth.signUp).toBe("function");
    expect(typeof supabase.auth.signInWithPassword).toBe("function");
    expect(typeof supabase.auth.signOut).toBe("function");
  });

  it("should have database query methods", () => {
    const { supabase } = require("../supabase");
    expect(typeof supabase.from).toBe("function");
  });
});
