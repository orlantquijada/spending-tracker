import { Stack } from "expo-router";
import type { ReactNode } from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";

/** A scrolling screen under a native header. */
export function Screen({
  actions,
  children,
  title,
}: {
  /** What the header ends with. */
  actions?: ReactNode;
  children: ReactNode;
  /** Replaces the one in _layout. */
  title?: string;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView
      bottomOffset={24}
      contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      <Stack.Screen
        options={{
          ...(actions === undefined ? {} : { headerRight: () => actions }),
          ...(title ? { title } : {}),
        }}
      />
      {children}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: { gap: theme.spacing.large, padding: theme.spacing.medium },
  screen: { backgroundColor: theme.colors.background, flex: 1 },
}));
