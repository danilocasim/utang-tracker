import React from "react";
import { render, screen } from "@testing-library/react-native";

/**
 * Tests for the MemberList component.
 *
 * Why: MemberList renders the list of household members with name,
 * avatar, and role badge. It also highlights the current user.
 */

import { MemberList } from "../MemberList";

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

describe("MemberList", () => {
  it("should display member name and role badge", () => {
    render(<MemberList members={MOCK_MEMBERS} currentUserId="user-1" />);

    expect(screen.getByText("Mama")).toBeTruthy();
    expect(screen.getByText("Papa")).toBeTruthy();
    expect(screen.getByText("Admin")).toBeTruthy();
    expect(screen.getByText("Member")).toBeTruthy();
  });

  it("should show 'Admin' badge for admin members", () => {
    render(<MemberList members={MOCK_MEMBERS} currentUserId="user-1" />);

    // Admin badge should exist for Mama
    const adminBadges = screen.getAllByText("Admin");
    expect(adminBadges).toHaveLength(1);
  });

  it("should highlight the current user", () => {
    render(<MemberList members={MOCK_MEMBERS} currentUserId="user-1" />);

    // The current user row should show "(You)" indicator
    expect(screen.getByText("(You)")).toBeTruthy();
  });
});
