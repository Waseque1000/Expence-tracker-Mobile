import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useOfflineStore } from "@/lib/offline-store";
import { OfflineBanner } from "@/components/OfflineBanner";
import {
  CATEGORIES,
  PAYMENT_METHODS,
  type Category,
  type Expense,
  type PaymentMethod,
} from "@/types";

const categoryColorMap = Object.fromEntries(
  CATEGORIES.map((c) => [c.label, c.color])
) as Record<Category, string>;

export function DashboardScreen() {
  const {
    user,
    isOnline,
    expenses,
    totalSpent,
    addExpense,
    deleteExpense,
    logout,
  } = useOfflineStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("Food");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [note, setNote] = useState("");

  const handleSave = async () => {
    const parsed = parseFloat(amount);
    if (!title.trim() || Number.isNaN(parsed) || parsed <= 0) {
      Alert.alert("Invalid Expense", "Please enter a title and valid amount.");
      return;
    }

    await addExpense({
      title,
      amount: parsed,
      category,
      paymentMethod,
      note,
    });

    setTitle("");
    setAmount("");
    setNote("");
    setModalOpen(false);
  };

  const confirmDelete = (item: Expense) => {
    Alert.alert("Delete Expense", `Remove "${item.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteExpense(item.id),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            Hi, {user?.displayName || user?.email?.split("@")[0] || "there"}
          </Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isOnline ? "#10b981" : "#f59e0b" },
              ]}
            />
            <Text style={styles.statusText}>
              {isOnline ? "Cloud Sync Active" : "Offline Mode"}
            </Text>
          </View>
        </View>

        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <OfflineBanner />

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Expenses</Text>
        <Text style={styles.summaryAmount}>
          ৳{totalSpent.toLocaleString("en-US", { maximumFractionDigits: 2 })}
        </Text>
        <Text style={styles.summarySub}>
          {expenses.length} transaction{expenses.length === 1 ? "" : "s"} stored
        </Text>
      </View>

      {/* Transactions List */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Recent Expenses</Text>
      </View>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No expenses yet</Text>
            <Text style={styles.emptySub}>
              Tap + Add Expense to log one — works offline too!
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onLongPress={() => confirmDelete(item)}
            activeOpacity={0.85}
            style={styles.expenseRow}
          >
            <View
              style={[
                styles.catDot,
                { backgroundColor: categoryColorMap[item.category] || "#64748b" },
              ]}
            />
            <View style={styles.expenseInfo}>
              <View style={styles.rowTop}>
                <Text style={styles.expenseTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                {item.pendingSync && (
                  <View style={styles.pendingPill}>
                    <Text style={styles.pendingPillText}>Pending sync</Text>
                  </View>
                )}
              </View>
              <Text style={styles.expenseMeta}>
                {item.category} • {item.paymentMethod} • {item.date}
              </Text>
            </View>
            <View style={styles.rightCol}>
              <Text style={styles.expenseAmount}>
                -৳{item.amount.toLocaleString("en-US")}
              </Text>
              <TouchableOpacity onPress={() => confirmDelete(item)}>
                <Text style={styles.deleteLink}>Delete</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />

      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalOpen(true)}
        activeOpacity={0.9}
      >
        <Text style={styles.fabText}>+ Add Expense</Text>
      </TouchableOpacity>

      {/* Add Expense Modal */}
      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Expense</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Text style={styles.closeText}>Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Grocery Shopping"
                placeholderTextColor="#94a3b8"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.fieldLabel}>Amount (৳)</Text>
              <TextInput
                style={styles.input}
                placeholder="0.00"
                placeholderTextColor="#94a3b8"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipGrid}>
                {CATEGORIES.map((c) => {
                  const active = category === c.label;
                  return (
                    <TouchableOpacity
                      key={c.label}
                      onPress={() => setCategory(c.label)}
                      style={[
                        styles.chip,
                        active && {
                          backgroundColor: c.color,
                          borderColor: c.color,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Payment Method</Text>
              <View style={styles.chipGrid}>
                {PAYMENT_METHODS.map((pm) => {
                  const active = paymentMethod === pm;
                  return (
                    <TouchableOpacity
                      key={pm}
                      onPress={() => setPaymentMethod(pm)}
                      style={[styles.chip, active && styles.chipActiveDark]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {pm}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Note (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Optional note..."
                placeholderTextColor="#94a3b8"
                value={note}
                onChangeText={setNote}
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>
                  {isOnline ? "Save & Sync" : "Save Offline"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  greeting: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0f172a",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#e2e8f0",
  },
  logoutText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
  },
  summaryCard: {
    margin: 16,
    padding: 20,
    borderRadius: 20,
    backgroundColor: "#0f172a",
  },
  summaryLabel: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  summaryAmount: {
    fontSize: 32,
    fontWeight: "800",
    color: "#ffffff",
    marginTop: 6,
  },
  summarySub: {
    fontSize: 12,
    color: "#cbd5e1",
    marginTop: 4,
  },
  listHeader: {
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 96,
    gap: 10,
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#334155",
  },
  emptySub: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginTop: 6,
  },
  expenseRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 12,
  },
  catDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  expenseInfo: {
    flex: 1,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  expenseTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
    flexShrink: 1,
  },
  pendingPill: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pendingPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#b45309",
  },
  expenseMeta: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 3,
  },
  rightCol: {
    alignItems: "flex-end",
  },
  expenseAmount: {
    fontSize: 14,
    fontWeight: "800",
    color: "#e11d48",
  },
  deleteLink: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    backgroundColor: "#059669",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 999,
    shadowColor: "#059669",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  fabText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "88%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
  },
  closeText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#0f172a",
    backgroundColor: "#f8fafc",
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
  },
  chipActiveDark: {
    backgroundColor: "#0f172a",
    borderColor: "#0f172a",
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
  },
  chipTextActive: {
    color: "#ffffff",
  },
  saveBtn: {
    marginTop: 20,
    marginBottom: 12,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#059669",
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
});
