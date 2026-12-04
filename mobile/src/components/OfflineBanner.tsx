import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useOfflineStore } from "@/lib/offline-store";

export function OfflineBanner() {
  const { isOnline, syncing, pendingCount, syncNow } = useOfflineStore();

  if (isOnline && !syncing && pendingCount === 0) {
    return null;
  }

  if (!isOnline) {
    return (
      <View style={[styles.banner, styles.offlineBanner]}>
        <View style={[styles.dot, styles.offlineDot]} />
        <Text style={styles.offlineText}>
          Offline mode • Saving locally
          {pendingCount > 0 ? ` (${pendingCount} waiting to sync)` : ""}
        </Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={syncNow}
      activeOpacity={0.8}
      style={[styles.banner, styles.syncBanner]}
    >
      <View style={[styles.dot, styles.syncDot]} />
      <Text style={styles.syncText}>
        {syncing
          ? `Syncing ${pendingCount} change${pendingCount === 1 ? "" : "s"} to cloud...`
          : `${pendingCount} change${pendingCount === 1 ? "" : "s"} pending • Tap to sync`}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 8,
    gap: 8,
  },
  offlineBanner: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  syncBanner: {
    backgroundColor: "#dbeafe",
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  offlineDot: {
    backgroundColor: "#d97706",
  },
  syncDot: {
    backgroundColor: "#2563eb",
  },
  offlineText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#92400e",
    flex: 1,
  },
  syncText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1e40af",
    flex: 1,
  },
});
