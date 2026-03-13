import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { useAuth } from "../../../src/features/auth/hooks/use-auth";
import { useHouseholdContext } from "../../../src/features/household/context/household-context";
import { useMembers } from "../../../src/features/household/hooks/use-members";
import { MemberList } from "../../../src/features/household/components/MemberList";
import { EmptyState } from "../../../src/ui/EmptyState";
import { LoadingSkeleton } from "../../../src/ui/LoadingSkeleton";

/**
 * Household members screen — shows all members with roles.
 *
 * Why: Users need to see who is in their household and share the
 * invite code so others can join. Includes a share button that
 * opens the native share sheet.
 */
export default function MembersScreen(): React.JSX.Element {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id ?? null;
  const { household, loading: householdLoading } = useHouseholdContext();
  const { members, isLoading: membersLoading } = useMembers(
    household?.id ?? null
  );

  const handleShareInvite = async (): Promise<void> => {
    if (!household) return;

    await Share.share({
      message: `Join our family on Utang Tracker! Use code: ${household.invite_code}`,
    });
  };

  if (householdLoading || membersLoading) {
    return (
      <View style={styles.container}>
        <LoadingSkeleton variant="list-item" count={3} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={20} color="#2563EB" />
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Members</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Invite Code Banner */}
      {household ? (
        <View style={styles.inviteBanner}>
          <Text style={styles.inviteLabel}>Invite Code</Text>
          <Text style={styles.inviteCode}>{household.invite_code}</Text>
          <Pressable
            style={styles.shareButton}
            onPress={handleShareInvite}
            accessibilityRole="button"
            accessibilityLabel="Share Invite Code"
          >
            <Text style={styles.shareButtonText}>Share</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Member List */}
      {members.length > 0 ? (
        <MemberList members={members} currentUserId={userId ?? ""} />
      ) : (
        <EmptyState
          icon="users"
          title="No Members"
          description="Share the invite code to add family members"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    gap: 4,
  },
  backText: {
    fontSize: 16,
    color: "#2563EB",
    fontWeight: "500",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
  },
  headerSpacer: {
    width: 60,
  },
  inviteBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inviteLabel: {
    fontSize: 13,
    color: "#64748B",
    marginRight: 8,
  },
  inviteCode: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2563EB",
    letterSpacing: 1,
    flex: 1,
  },
  shareButton: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  shareButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
