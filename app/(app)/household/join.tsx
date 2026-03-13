import React, { useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { useAuth } from "../../../src/features/auth/hooks/use-auth";
import { joinHousehold } from "../../../src/features/household/api/household-api";
import { useHouseholdContext } from "../../../src/features/household/context/household-context";

/**
 * Join household screen — for users joining with an invite code.
 *
 * Why: A family member can join an existing household by entering
 * the 6-character invite code shared by the admin. The code is
 * auto-uppercased and validated to be exactly 6 alphanumeric chars.
 */
export default function JoinHouseholdScreen(): React.JSX.Element {
  const router = useRouter();
  const { session } = useAuth();
  const { refetch } = useHouseholdContext();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const normalizedCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const isValid = normalizedCode.length === 6;

  const handleCodeChange = (text: string): void => {
    /** Limit to 6 characters after normalization. */
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
    setCode(cleaned.slice(0, 6));
  };

  const handleJoin = async (): Promise<void> => {
    if (!isValid || !session?.user.id) return;

    setLoading(true);
    const { error } = await joinHousehold(normalizedCode, session.user.id);
    setLoading(false);

    if (error) {
      Alert.alert("Error", error);
      return;
    }

    await refetch();
    router.replace("/(app)/(tabs)");
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Feather name="link" size={32} color="#2563EB" />
        </View>
        <Text style={styles.title}>Join Household</Text>
        <Text style={styles.subtitle}>
          Enter the 6-character invite code shared by your family
        </Text>
      </View>

      <View style={styles.form}>
        <TextInput
          style={styles.codeInput}
          placeholder="ABC123"
          value={code}
          onChangeText={handleCodeChange}
          autoCapitalize="characters"
          maxLength={6}
          autoFocus
          textAlign="center"
        />

        <TouchableOpacity
          style={[styles.button, !isValid && styles.buttonDisabled]}
          onPress={handleJoin}
          disabled={!isValid || loading}
          accessibilityRole="button"
          accessibilityLabel="Join Household"
        >
          <Text style={styles.buttonText}>
            {loading ? "Joining..." : "Join Household"}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.linkButton}
        onPress={() => router.push("/(app)/household/create")}
        accessibilityRole="button"
        accessibilityLabel="Create New Household"
      >
        <Text style={styles.linkText}>
          No invite code? Create a new household
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    paddingVertical: 40,
  },
  header: {
    alignItems: "center",
    paddingHorizontal: 32,
    marginBottom: 40,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 24,
  },
  form: {
    paddingHorizontal: 24,
    gap: 16,
  },
  codeInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 18,
    fontSize: 28,
    fontWeight: "700",
    color: "#1E293B",
    letterSpacing: 8,
  },
  button: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: "#93C5FD",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  linkButton: {
    alignItems: "center",
    marginTop: 24,
    paddingVertical: 12,
  },
  linkText: {
    color: "#2563EB",
    fontSize: 16,
    fontWeight: "600",
  },
});
