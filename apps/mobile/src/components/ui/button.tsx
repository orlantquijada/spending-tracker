import {
  FilledTonalButton,
  Host,
  Button as NativeButton,
  Text as NativeText,
} from "@expo/ui/jetpack-compose";
import {
  alpha,
  defaultMinSize,
  fillMaxWidth,
  semantics,
} from "@expo/ui/jetpack-compose/modifiers";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useUnistyles } from "react-native-unistyles";

/** Android's own Material button, in the app's colors. */
export function Button({
  children,
  disabled = false,
  fullWidth = false,
  ink,
  label,
  loading = false,
  onPress,
  size = "default",
  variant = "default",
}: {
  children: string;
  disabled?: boolean;
  fullWidth?: boolean;
  /** The text color of the card it's on, for a `soft` button. */
  ink?: string;
  /** Read aloud instead of the text, when that isn't enough. */
  label?: string;
  loading?: boolean;
  onPress: () => void;
  size?: "default" | "lg";
  variant?: "default" | "destructive" | "secondary" | "soft";
}) {
  const { theme } = useUnistyles();
  const { colors } = theme;
  // Not Android's outlined button: its edge takes a color from the wallpaper.
  const Component =
    variant === "secondary" || variant === "soft"
      ? FilledTonalButton
      : NativeButton;
  const softInk = ink ?? colors.foreground;
  const [background, foreground] = {
    default: [colors.accent, colors.accentForeground],
    destructive: [colors.destructive, colors.destructiveForeground],
    secondary: [colors.secondary, colors.secondaryForeground],
    // 12% of the text color, so it suits any card or sheet.
    soft: [`${softInk}1f`, softInk],
  }[variant];
  const off = disabled && !loading;
  const content = off ? colors.mutedForeground : foreground;
  const paddingX = size === "lg" ? 24 : 16;
  return (
    <View style={fullWidth ? styles.fullWidth : styles.fit}>
      <Host
        matchContents={fullWidth ? { vertical: true } : true}
        style={fullWidth ? styles.hostWidth : undefined}
      >
        <Component
          colors={{
            containerColor: background,
            contentColor: foreground,
            disabledContainerColor: off ? colors.muted : background,
            disabledContentColor: content,
          }}
          contentPadding={{
            bottom: 4,
            end: paddingX,
            start: paddingX,
            top: 4,
          }}
          enabled={!(disabled || loading)}
          modifiers={[
            ...(fullWidth ? [fillMaxWidth()] : []),
            defaultMinSize({
              minHeight: size === "lg" ? 48 : 40,
              minWidth: 48,
            }),
            semantics({
              contentDescription: `${label ?? children}${loading ? ", Loading" : ""}`,
            }),
          ]}
          onClick={onPress}
        >
          <NativeText
            color={content}
            modifiers={[alpha(loading ? 0 : 1)]}
            style={{ ...theme.typography.small, fontWeight: "500" }}
          >
            {children}
          </NativeText>
        </Component>
      </Host>
      {loading ? (
        <ActivityIndicator
          accessible={false}
          color={foreground}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fit: { alignItems: "flex-start" },
  fullWidth: { alignSelf: "stretch" },
  hostWidth: { width: "100%" },
});
