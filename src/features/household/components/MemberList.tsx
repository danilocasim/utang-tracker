/**
 * MemberList -- renders household members with initials avatar and role.
 *
 * Why: The members screen shows who belongs to the household. Each row
 * displays an initials-based avatar, display name, role badge
 * (Admin/Member), and "(You)" indicator for the current user.
 */
import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import type { MemberWithProfile } from "../hooks/use-members";

/** Props for MemberList component. */
interface MemberListProps {
  members: MemberWithProfile[];
  currentUserId: string;
}

/**
 * Extracts initials from a display name (up to 2 characters).
 *
 * Why: Initials-based avatars look more professional than emoji
 * and work for any name without needing custom avatar uploads.
 */
const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

/**
 * Renders a single member row.
 *
 * Why: Each row needs initials avatar, name, role badge, and "(You)"
 * for the current user. Separated for readability.
 */
const MemberRow = ({
  member,
  isCurrentUser,
}: {
  member: MemberWithProfile;
  isCurrentUser: boolean;
}): React.JSX.Element => {
  const isAdmin = member.role === "admin";

  return (
    <View style={[styles.row, isCurrentUser && styles.currentUserRow]}>
      <View style={[styles.avatarContainer, isAdmin && styles.avatarAdmin]}>
        <Text style={styles.avatarInitials}>
          {getInitials(member.profiles.display_name)}
        </Text>
      </View>
      <View style={styles.nameContainer}>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{member.profiles.display_name}</Text>
          {isCurrentUser ? (
            <Text style={styles.youLabel}>(You)</Text>
          ) : null}
        </View>
      </View>
      <View style={[styles.badge, isAdmin ? styles.adminBadge : styles.memberBadge]}>
        <Feather
          name={isAdmin ? "shield" : "user"}
          size={11}
          color={isAdmin ? "#2563EB" : "#64748B"}
        />
        <Text style={[styles.badgeText, isAdmin ? styles.adminBadgeText : styles.memberBadgeText]}>
          {isAdmin ? "Admin" : "Member"}
        </Text>
      </View>
    </View>
  );
};

/**
 * List of household members with role badges.
 *
 * @param members - Array of members with joined profile data.
 * @param currentUserId - The current user's profile ID, to show "(You)".
 */
export const MemberList = ({
  members,
  currentUserId,
}: MemberListProps): React.JSX.Element => (
  <FlatList
    data={members}
    keyExtractor={(item) => item.id}
    renderItem={({ item }) => (
      <MemberRow
        member={item}
        isCurrentUser={item.profile_id === currentUserId}
      />
    )}
    contentContainerStyle={styles.list}
  />
);

const styles = StyleSheet.create({
  list: {
    padding: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  currentUserRow: {
    borderColor: "#BFDBFE",
    backgroundColor: "#FAFBFF",
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarAdmin: {
    backgroundColor: "#EFF6FF",
  },
  avatarInitials: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
  },
  nameContainer: {
    flex: 1,
    marginLeft: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
  },
  youLabel: {
    fontSize: 12,
    color: "#2563EB",
    fontWeight: "500",
    marginLeft: 6,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  adminBadge: {
    backgroundColor: "#EFF6FF",
  },
  adminBadgeText: {
    color: "#2563EB",
  },
  memberBadge: {
    backgroundColor: "#F8FAFC",
  },
  memberBadgeText: {
    color: "#64748B",
  },
});
