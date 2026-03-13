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
 * Login screen — email/password sign in.
 *
 * Why: Returning users sign in here. Uses the shared AuthForm component
 * and useAuth hook for minimal duplication.
 */
export default function LoginScreen(): React.JSX.Element {
  const router = useRouter();
  const { signIn, error } = useAuth();

  const handleSubmit = async (data: {
    email: string;
    password: string;
  }): Promise<void> => {
    await signIn(data.email, data.password);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.header}>
        <Feather name="log-in" size={28} color="#2563EB" style={styles.headerIcon} />
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to your account</Text>
      </View>

      <AuthForm mode="login" onSubmit={handleSubmit} error={error ?? undefined} />

      <TouchableOpacity
        style={styles.link}
        onPress={() => router.replace("/(auth)/register")}
      >
        <Text style={styles.linkText}>
          Don't have an account? <Text style={styles.linkBold}>Sign up</Text>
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
