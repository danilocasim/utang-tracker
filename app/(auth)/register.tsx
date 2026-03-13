import React from "react";
import {
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { AuthForm } from "../../src/features/auth/components/AuthForm";
import { useAuth } from "../../src/features/auth/hooks/use-auth";

/**
 * Register screen — create a new account.
 *
 * Why: New users create an account with display name, email, and password.
 * The display name is stored in user metadata and used to create
 * the profile row via the database trigger.
 */
export default function RegisterScreen(): React.JSX.Element {
  const router = useRouter();
  const { signUp, error } = useAuth();

  const handleSubmit = async (data: {
    email: string;
    password: string;
    displayName?: string;
  }): Promise<void> => {
    await signUp(data.email, data.password, data.displayName ?? "User");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.header}>
        <Feather name="user-plus" size={28} color="#2563EB" style={styles.headerIcon} />
        <Text style={styles.title}>Create account</Text>
        <Text style={styles.subtitle}>
          Join your family to track utang together
        </Text>
      </View>

      <AuthForm mode="register" onSubmit={handleSubmit} error={error ?? undefined} />

      <TouchableOpacity
        style={styles.link}
        onPress={() => router.replace("/(auth)/login")}
      >
        <Text style={styles.linkText}>
          Already have an account? <Text style={styles.linkBold}>Sign in</Text>
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
  },
  header: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  headerIcon: {
    marginBottom: 12,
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
  },
  link: {
    alignItems: "center",
    marginTop: 24,
    padding: 16,
  },
  linkText: {
    fontSize: 16,
    color: "#64748B",
  },
  linkBold: {
    color: "#2563EB",
    fontWeight: "700",
  },
});
