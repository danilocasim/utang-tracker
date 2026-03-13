import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";

/**
 * Tests for the SettingsScreen component.
 *
 * Why: Settings is the central hub for profile editing, household info,
 * and sign out. We verify it displays the right data and triggers
 * sign out correctly.
 */

const mockSignOut = jest.fn();

// Mock useAuth — provides signOut
jest.mock("../../hooks/use-auth", () => ({
  useAuth: () => ({
    session: { user: { id: "user-1" } },
    status: "signed_in" as const,
    error: null,
    signIn: jest.fn(),
    signUp: jest.fn(),
    signOut: mockSignOut,
  }),
}));

// Mock useProfile — provides profile data
const mockProfile = {
  id: "user-1",
  display_name: "Mama",
  avatar_emoji: "👩",
  phone: null,
  created_at: "2026-01-01T00:00:00Z",
};

jest.mock("../../hooks/use-profile", () => ({
  useProfile: () => ({
    profile: mockProfile,
    isLoading: false,
    error: null,
    updateProfile: jest.fn(),
  }),
}));

// Mock useHouseholdContext — provides household data
jest.mock("../../../household/context/household-context", () => ({
  useHouseholdContext: () => ({
    household: {
      id: "hh-1",
      name: "Casim Family",
      invite_code: "ABC123",
      created_by: "user-1",
      created_at: "2026-01-01T00:00:00Z",
    },
    loading: false,
    refetch: jest.fn(),
  }),
}));

// Mock expo-router
jest.mock("expo-router", () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
  }),
}));

import SettingsScreen from "../../../../../app/(app)/(tabs)/settings";

describe("Settings screen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should display profile name and initials avatar", () => {
    render(<SettingsScreen />);

    expect(screen.getByText("Mama")).toBeTruthy();
    expect(screen.getByText("M")).toBeTruthy();
  });

  it("should display household name and invite code", () => {
    render(<SettingsScreen />);

    expect(screen.getByText("Casim Family")).toBeTruthy();
    expect(screen.getByText("ABC123")).toBeTruthy();
  });

  it("should call signOut when sign out button pressed", () => {
    render(<SettingsScreen />);

    const signOutButton = screen.getByRole("button", { name: /sign out/i });
    fireEvent.press(signOutButton);

    expect(mockSignOut).toHaveBeenCalled();
  });
});
