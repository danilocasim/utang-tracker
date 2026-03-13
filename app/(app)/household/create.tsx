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
import { createHousehold } from "../../../src/features/household/api/household-api";
import { useHouseholdContext } from "../../../src/features/household/context/household-context";

/**
 * Create household screen — for users who don't have a household yet.
 *
 * Why: After registration, a user needs to either create a new household
 * or join an existing one. This screen handles creation: the user enters
 * a household name, and we create it + add them as admin.
 */
export default function CreateHouseholdScreen(): React.JSX.Element {
  const router = useRouter();
  const { session } = useAuth();
  const { refetch } = useHouseholdContext();

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const isValid = name.trim().length > 0;

  const handleCreate = async (): Promise<void> => {
    if (!isValid || !session?.user.id) return;

    setLoading(true);
    const { data, error } = await createHousehold(name.trim(), session.user.id);
    setLoading(false);

    if (error) {
      Alert.alert("Error", error);
      return;
    }

    if (data) {
      await refetch();
      router.replace("/(app)/(tabs)");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Feather name="home" size={32} color="#2563EB" />
        </View>
        <Text style={styles.title}>Create Household</Text>
        <Text style={styles.subtitle}>
          Start tracking utang with your family
        </Text>
      </View>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Household Name (e.g. Dela Cruz Family)"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          autoFocus
        />

        <TouchableOpacity
          style={[styles.button, !isValid && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={!isValid || loading}
          accessibilityRole="button"
          accessibilityLabel="Create Household"
        >
          <Text style={styles.buttonText}>
            {loading ? "Creating..." : "Create Household"}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.linkButton}
        onPress={() => router.push("/(app)/household/join")}
        accessibilityRole="button"
        accessibilityLabel="Join Existing Household"
      >
        <Text style={styles.linkText}>
          Have an invite code? Join existing household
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
  },
  form: {
    paddingHorizontal: 24,
    gap: 16,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#1E293B",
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
