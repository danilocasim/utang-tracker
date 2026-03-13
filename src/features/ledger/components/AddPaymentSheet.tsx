/**
 * AddPaymentSheet -- modal for recording a payment against store credit.
 *
 * Why: Payments reduce the outstanding utang balance. Uses
 * KeyboardAvoidingView so inputs stay visible above the keyboard.
 * Shows current balance, warns on overpayment.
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

import { formatPeso, parsePesoInput } from "../../../lib/format";

/** Props for the AddPaymentSheet component. */
export interface AddPaymentSheetProps {
  visible: boolean;
  onAdd: (description: string, amountCentavos: number) => Promise<void>;
  onClose: () => void;
  loading?: boolean;
  currentBalance: number;
}

/**
 * Bottom sheet for recording a payment.
 *
 * Why: Users record payments to reduce their utang. Shows the
 * current balance for context, validates amount > 0, and warns
 * (but allows) overpayment so corrections can be made.
 */
export const AddPaymentSheet: React.FC<AddPaymentSheetProps> = ({
  visible,
  onAdd,
  onClose,
  loading = false,
  currentBalance,
}) => {
  const [note, setNote] = useState("");
  const [amountText, setAmountText] = useState("");

  /** Clear fields when the sheet opens. */
  useEffect(() => {
    if (visible) {
      setNote("");
      setAmountText("");
    }
  }, [visible]);

  const amountCentavos = parsePesoInput(amountText);
  const isValid = amountCentavos > 0;
  const isOverpaying = amountCentavos > currentBalance && currentBalance > 0;

  const handleAdd = async (): Promise<void> => {
    if (!isValid || loading) return;

    const description = note.trim().length > 0 ? note.trim() : "Payment";
    await onAdd(description, amountCentavos);

    // Clear fields for next entry -- sheet stays open
    setNote("");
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
                <Feather name="check-circle" size={16} color="#22C55E" />
              </View>
              <Text style={styles.title}>Record Payment</Text>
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

          <View style={styles.balanceInfo}>
            <Text style={styles.balanceLabel}>Current Balance</Text>
            <Text style={styles.balanceValue}>
              {formatPeso(currentBalance)}
            </Text>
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
                autoFocus
                maxLength={9}
              />
            </View>
          </View>

          {isOverpaying ? (
            <View style={styles.warningRow}>
              <Feather name="alert-triangle" size={14} color="#D97706" />
              <Text style={styles.warning}>
                Amount exceeds balance ({formatPeso(currentBalance)})
              </Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Note (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Partial payment"
              placeholderTextColor="#94A3B8"
              value={note}
              onChangeText={setNote}
              autoCapitalize="sentences"
              maxLength={100}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, !isValid && styles.buttonDisabled]}
            onPress={() => void handleAdd()}
            disabled={!isValid || loading}
            accessibilityRole="button"
            accessibilityLabel="Record Payment"
            accessibilityState={{ disabled: !isValid || loading }}
          >
            <Feather name="check" size={18} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {loading ? "Recording..." : "Record Payment"}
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
    backgroundColor: "#F0FDF4",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
  },
  balanceInfo: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  balanceLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#94A3B8",
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  balanceValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#EF4444",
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
  warningRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  warning: {
    color: "#D97706",
    fontSize: 13,
    fontWeight: "600",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#22C55E",
    borderRadius: 10,
    paddingVertical: 14,
    gap: 6,
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: "#86EFAC",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
