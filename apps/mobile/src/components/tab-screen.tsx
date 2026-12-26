import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { Heading } from "./ui/text";

/** A scrolling tab: its title and actions, then its content. */
export function TabScreen({
  actions,
  children,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  title: string;
}) {
  const { top } = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: top + 8 }]}
      style={styles.screen}
    >
      <View style={styles.header}>
        <Heading>{title}</Heading>
        <View style={styles.actions}>{actions}</View>
      </View>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: { alignItems: "center", flexDirection: "row", gap: 8 },
  content: {
    gap: theme.spacing.medium,
    paddingBottom: theme.spacing.large,
    paddingHorizontal: theme.spacing.medium,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
  },
  screen: { backgroundColor: theme.colors.background, flex: 1 },
}));
