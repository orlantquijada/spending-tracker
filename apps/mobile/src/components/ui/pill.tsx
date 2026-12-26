import { StyleSheet } from "react-native-unistyles";
import type { PressableScaleProps } from "./pressable-scale";
import { PressableScale } from "./pressable-scale";
import { Text } from "./text";

/** A rounded chip, for filters and quick choices. */
export function Pill({
  children,
  selected = false,
  variant = "outline",
  ...props
}: Omit<PressableScaleProps, "scale" | "style"> & {
  /** A string is the label. Anything else lays out in a row. */
  selected?: boolean;
  variant?: "outline" | "secondary";
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      hitSlop={6}
      {...props}
      style={[styles.pill, styles[variant], selected && styles.selected]}
    >
      {typeof children === "string" ? (
        <Text
          numberOfLines={1}
          style={selected && styles.textSelected}
          variant="label"
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create((theme) => ({
  outline: { borderColor: theme.colors.input, borderWidth: 1 },
  pill: {
    alignItems: "center",
    borderRadius: 20,
    flexDirection: "row",
    flexShrink: 1,
    gap: 6,
    justifyContent: "center",
    maxWidth: "100%",
    minHeight: 40,
    paddingHorizontal: 14,
  },
  secondary: { backgroundColor: theme.colors.secondary },
  selected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  textSelected: { color: theme.colors.primaryForeground },
}));
