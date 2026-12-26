import type { PropsWithChildren } from "react";
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

/** Stands in for a screen until docs/PLAN.md gets to it. */
export function PlaceholderScreen({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    alignItems: "center",
    backgroundColor: theme.colors.background,
    flex: 1,
    gap: theme.spacing.large,
    justifyContent: "center",
    padding: theme.spacing.large,
  },
  title: {
    ...theme.typography.title,
    color: theme.colors.foreground,
    fontFamily: theme.typography.semibold,
  },
}));
