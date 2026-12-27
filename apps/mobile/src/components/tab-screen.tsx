import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { OfflineNotice } from "./offline-notice";

/** A scrolling tab: its title and actions, then its content. */
export function TabScreen({
  actions,
  children,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  /** A `Heading`, or something that has one. */
  title: ReactNode;
}) {
  const { top } = useSafeAreaInsets();
  return (
    // Padded here, so content never scrolls under the clock.
    <View style={[styles.screen, { paddingTop: top }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          {title}
          <View style={styles.actions}>{actions}</View>
        </View>
        <OfflineNotice />
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: { alignItems: "center", flexDirection: "row", gap: 8 },
  content: {
    gap: theme.spacing.medium,
    paddingBottom: theme.spacing.large,
    paddingHorizontal: theme.spacing.medium,
    paddingTop: 8,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
  },
  screen: { backgroundColor: theme.colors.background, flex: 1 },
}));
