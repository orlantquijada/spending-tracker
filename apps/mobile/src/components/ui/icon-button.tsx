import { ActivityIndicator } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import type { AndroidSymbol } from "./icon";
import { Icon } from "./icon";
import { PressableScale } from "./pressable-scale";

/** A round button with an icon and a 48 dp touch target. */
export function IconButton({
  disabled = false,
  icon,
  label,
  loading = false,
  onPress,
}: {
  disabled?: boolean;
  icon: AndroidSymbol;
  /** Read aloud: the button has no visible text. */
  label: string;
  loading?: boolean;
  onPress: () => void;
}) {
  const { theme } = useUnistyles();
  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled }}
      disabled={disabled || loading}
      onPress={onPress}
      style={(pressed) => [
        styles.button,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.foreground} />
      ) : (
        <Icon name={icon} />
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create((theme) => ({
  button: {
    alignItems: "center",
    borderRadius: 24,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  disabled: { opacity: 0.4 },
  pressed: { backgroundColor: theme.colors.muted },
}));
