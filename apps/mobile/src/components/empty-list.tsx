import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Button } from "./ui/button";
import { Text } from "./ui/text";

/** Says what a list is for before it has anything, with a button to start. */
export function EmptyList({
  action,
  children,
  onPress,
}: {
  action: string;
  children: ReactNode;
  onPress: () => void;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.center} tone="muted" variant="small">
        {children}
      </Text>
      <Button onPress={onPress}>{action}</Button>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  center: { textAlign: "center" },
  empty: {
    alignItems: "center",
    gap: theme.spacing.medium,
    paddingVertical: theme.spacing.large,
  },
}));
