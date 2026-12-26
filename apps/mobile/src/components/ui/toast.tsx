import { useSyncExternalStore } from "react";
import { View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { error as errorHaptic } from "@/lib/haptics";
import { Icon } from "./icon";
import { Text } from "./text";

const VISIBLE_MS = 6000;

let current: { id: number; title: string } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function show(next: typeof current) {
  clearTimeout(timer);
  current = next;
  for (const listener of listeners) {
    listener();
  }
}

/** Says that something went wrong, over any screen. */
export function toastError(title: string) {
  errorHaptic();
  show({ id: Date.now(), title });
  timer = setTimeout(() => show(null), VISIBLE_MS);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function Toaster() {
  const message = useSyncExternalStore(subscribe, () => current);
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: insets.top + 8 }]}
    >
      {message ? (
        <Animated.View
          accessibilityLiveRegion="polite"
          entering={FadeInUp.duration(200)}
          exiting={FadeOutUp.duration(150)}
          key={message.id}
          onTouchEnd={() => show(null)}
          style={styles.toast}
        >
          <Icon color={theme.colors.destructive} name="error" size={20} />
          <Text style={styles.title} variant="label">
            {message.title}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  overlay: { left: 16, position: "absolute", right: 16, zIndex: 1000 },
  title: { flex: 1 },
  toast: {
    alignItems: "center",
    backgroundColor: theme.colors.popover,
    borderColor: theme.colors.border,
    borderRadius: 14,
    borderWidth: 1,
    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
    flexDirection: "row",
    gap: 12,
    padding: theme.spacing.medium,
  },
}));
