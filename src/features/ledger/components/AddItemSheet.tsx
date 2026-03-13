/**
 * AddItemSheet -- modal for adding an utang (credit) item to a store.
 *
 * Why: Primary data entry point for recording store credit. Uses
 * KeyboardAvoidingView so inputs stay visible above the keyboard.
 * Fields clear after each add for rapid multi-item entry.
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

import { parsePesoInput } from "../../../lib/format";

/** Props for the AddItemSheet component. */
export interface AddItemSheetProps {
  visible: boolean;
  onAdd: (description: string, amountCentavos: number) => Promise<void>;
  onClose: () => void;
  loading?: boolean;
}

/**
 * Bottom sheet for adding an utang item.
 *
 * Why: Two fields -- description and amount. Disabled until both are
 * valid. After a successful add, fields clear but the sheet stays
 * open for rapid multi-item entry.
 */
export const AddItemSheet: React.FC<AddItemSheetProps> = ({
  visible,
  onAdd,
  onClose,
  loading = false,
}) => {
  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");

  /** Clear fields when the sheet opens. */
  useEffect(() => {
    if (visible) {
      setDescription("");
      setAmountText("");
    }
  }, [visible]);

  const amountCentavos = parsePesoInput(amountText);
  const isValid = description.trim().length > 0 && amountCentavos > 0;

  const handleAdd = async (): Promise<void> => {
    if (!isValid || loading) return;

    await onAdd(description.trim(), amountCentavos);

    // Clear fields for rapid entry -- sheet stays open
    setDescription("");
    setAmountText("");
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
            <View style={styles.headerLeft}>
              <View style={styles.headerIcon}>
                <Feather name="shopping-cart" size={16} color="#EF4444" />
              </View>
              <Text style={styles.title}>Add Utang Item</Text>
            </View>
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
            <Text style={styles.label}>What did you buy?</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 1kg Rice, Sardines"
              placeholderTextColor="#94A3B8"
              value={description}
              onChangeText={setDescription}
              autoCapitalize="sentences"
              autoFocus
              maxLength={100}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Amount</Text>
            <View style={styles.amountRow}>
              <View style={styles.pesoBox}>
                <Text style={styles.pesoSign}>₱</Text>
              </View>
              <TextInput
                style={[styles.input, styles.amountInput]}
                placeholder="0.00"
                placeholderTextColor="#94A3B8"
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="decimal-pad"
                maxLength={9}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, !isValid && styles.buttonDisabled]}
            onPress={() => void handleAdd()}
            disabled={!isValid || loading}
            accessibilityRole="button"
            accessibilityLabel="Add Item"
            accessibilityState={{ disabled: !isValid || loading }}
          >
            <Feather name="plus" size={18} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {loading ? "Adding..." : "Add Item"}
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
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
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
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 0,
  },
  pesoBox: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRightWidth: 0,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pesoSign: {
    fontSize: 16,
    fontWeight: "700",
    color: "#64748B",
  },
  amountInput: {
    flex: 1,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EF4444",
    borderRadius: 10,
    paddingVertical: 14,
    gap: 6,
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: "#FCA5A5",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
