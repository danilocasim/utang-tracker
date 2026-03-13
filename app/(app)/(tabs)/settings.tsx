import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { useAuth } from "../../../src/features/auth/hooks/use-auth";
import { useProfile } from "../../../src/features/auth/hooks/use-profile";
import { useHouseholdContext } from "../../../src/features/household/context/household-context";

/**
 * Settings screen — profile info, household details, and sign out.
 *
 * Why: Users need a central place to see their profile (name, avatar),
 * view household info (name, invite code), manage members, and sign out.
 */
export default function SettingsScreen(): React.JSX.Element {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile();
  const { household, loading: householdLoading } = useHouseholdContext();

  const handleSignOut = async (): Promise<void> => {
    await signOut();
  };

  const handleViewMembers = (): void => {
    router.push("/household/members");
  };

  if (profileLoading || householdLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile</Text>
        <View style={styles.card}>
          <View style={styles.profileRow}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarInitials}>
                {(profile?.display_name ?? "U").charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {profile?.display_name ?? "Unknown"}
              </Text>
              <Text style={styles.profileSubtext}>
                {session?.user?.email ?? ""}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Household Section */}
      {household ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Household</Text>
          <View style={styles.card}>
            <Text style={styles.householdName}>{household.name}</Text>
            <View style={styles.inviteRow}>
              <Text style={styles.inviteLabel}>Invite Code</Text>
              <Text style={styles.inviteCode}>{household.invite_code}</Text>
            </View>
            <Pressable
              style={styles.membersButton}
              onPress={handleViewMembers}
              accessibilityRole="button"
              accessibilityLabel="View Members"
            >
              <Feather name="users" size={18} color="#2563EB" />
              <Text style={styles.membersButtonText}>View Members</Text>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Sign Out */}
      <View style={styles.section}>
        <Pressable
          style={styles.signOutButton}
          onPress={handleSignOut}
          accessibilityRole="button"
          accessibilityLabel="Sign Out"
        >
          <Feather name="log-out" size={18} color="#EF4444" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingText: {
    textAlign: "center",
    marginTop: 40,
    fontSize: 16,
    color: "#64748B",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
  },
  profileSubtext: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 2,
  },
  householdName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 12,
  },
  inviteRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  inviteLabel: {
    fontSize: 14,
    color: "#64748B",
  },
  inviteCode: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2563EB",
    letterSpacing: 1,
  },
  membersButton: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 12,
    alignItems: "center",
    gap: 8,
  },
  membersButtonText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#2563EB",
  },
  signOutButton: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  signOutText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#EF4444",
  },
});
