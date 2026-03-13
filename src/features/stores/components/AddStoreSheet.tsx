/**
 * AddStoreSheet -- modal for creating a new store.
 *
 * Why: Users add stores they buy on credit from. Uses KeyboardAvoidingView
 * so the keyboard doesn't block inputs. Clean drag handle and close icon
 * for professional bottom sheet feel.
 */
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";

/** Data shape submitted from AddStoreSheet. */
export interface AddStoreFormData {
  name: string;
  notes: string;
}

/** Props for the AddStoreSheet component. */
export interface AddStoreSheetProps {
  visible: boolean;
  onSubmit: (data: AddStoreFormData) => void;
  onClose: () => void;
  loading?: boolean;
}

/**
 * Bottom sheet for adding a new store.
 *
 * Why: Collects store name + optional notes. KeyboardAvoidingView
 * lifts the sheet above the keyboard so inputs remain visible.
 * Fields clear when the sheet is re-opened.
 */
export const AddStoreSheet: React.FC<AddStoreSheetProps> = ({
  visible,
  onSubmit,
  onClose,
  loading = false,
}) => {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");

  /** Clear fields when the sheet opens/closes. */
  useEffect(() => {
    if (visible) {
      setName("");
      setNotes("");
    }
  }, [visible]);

  const isValid = name.trim().length > 0;

  const handleSave = (): void => {
    if (!isValid) return;
    onSubmit({ name: name.trim(), notes: notes.trim() });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.title}>Add Store</Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Store Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Sari-sari ni Aling Nena"
              placeholderTextColor="#94A3B8"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoFocus
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="e.g. Near the corner"
              placeholderTextColor="#94A3B8"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, !isValid && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={!isValid || loading}
            accessibilityRole="button"
            accessibilityLabel="Save Store"
            accessibilityState={{ disabled: !isValid || loading }}
          >
            <Feather name="plus" size={18} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {loading ? "Saving..." : "Save Store"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E8F0",
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#1E293B",
  },
  notesInput: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 14,
    gap: 6,
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: "#93C5FD",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
