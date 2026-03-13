import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

/** Form submission data shape. */
export interface AuthFormData {
  email: string;
  password: string;
  displayName?: string;
}

/** Props for the AuthForm component. */
export interface AuthFormProps {
  mode: "login" | "register";
  onSubmit: (data: AuthFormData) => void;
  error?: string;
  loading?: boolean;
}

/**
 * Shared auth form for login and registration.
 *
 * Why: Both screens share the same email/password fields. Register mode
 * adds a display name field. Validation is inline — submit is disabled
 * until all required fields are valid.
 */
export const AuthForm: React.FC<AuthFormProps> = ({
  mode,
  onSubmit,
  error,
  loading = false,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const isValid =
    email.length > 0 &&
    password.length >= 6 &&
    (mode === "login" || displayName.length > 0);

  const handleSubmit = (): void => {
    if (!isValid) return;

    const data: AuthFormData =
      mode === "register"
        ? { email, password, displayName }
        : { email, password };

    onSubmit(data);
  };

  const buttonLabel = mode === "login" ? "Sign In" : "Create Account";

  return (
    <View style={styles.container}>
      {mode === "register" && (
        <TextInput
          style={styles.input}
          placeholder="Display Name"
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
          autoComplete="name"
        />
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={mode === "register" ? "new-password" : "current-password"}
      />

      {error != null && error.length > 0 && (
        <Text style={styles.error}>{error}</Text>
      )}

      <TouchableOpacity
        style={[styles.button, !isValid && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={!isValid || loading}
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
      >
        <Text style={styles.buttonText}>
          {loading ? "Loading..." : buttonLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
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
  error: {
    color: "#EF4444",
    fontSize: 14,
    textAlign: "center",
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
});
