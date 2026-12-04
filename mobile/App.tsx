import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  OfflineStoreProvider,
  useOfflineStore,
} from "@/lib/offline-store";
import { AuthScreen } from "@/screens/AuthScreen";
import { DashboardScreen } from "@/screens/DashboardScreen";

function RootNavigator() {
  const { user, authLoading } = useOfflineStore();

  if (authLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  return user ? <DashboardScreen /> : <AuthScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <OfflineStoreProvider>
        <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
          <StatusBar style="dark" />
          <RootNavigator />
        </SafeAreaView>
      </OfflineStoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
  },
});
