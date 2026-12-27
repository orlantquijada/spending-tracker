import type { TextProps as NativeTextProps } from "react-native";
import { Text as NativeText } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export interface TextProps extends NativeTextProps {
  /** Number font with even-width digits, so amounts line up. */
  numeric?: boolean;
  tone?: "accent" | "default" | "destructive" | "hero" | "muted";
  variant?:
    | "body"
    | "title"
    | "heading"
    | "dialogTitle"
    | "small"
    | "caption"
    | "label";
}

export function Text({
  variant = "body",
  tone = "default",
  numeric = false,
  style,
  ...props
}: TextProps) {
  return (
    <NativeText
      {...props}
      style={[
        styles.base,
        styles[variant],
        numeric && styles.numeric,
        numeric && variant === "title" && styles.big,
        styles[tone],
        style,
      ]}
    />
  );
}

export function Heading({
  variant = "heading",
  ...props
}: TextProps & { variant?: "title" | "heading" | "dialogTitle" }) {
  return <Text {...props} accessibilityRole="header" variant={variant} />;
}

const styles = StyleSheet.create((theme) => ({
  accent: { color: theme.colors.accent },
  base: { fontFamily: theme.typography.regular },
  big: { fontFamily: theme.typography.numericSemibold },
  body: theme.typography.body,
  caption: theme.typography.caption,
  default: { color: theme.colors.foreground },
  destructive: { color: theme.colors.destructive },
  dialogTitle: {
    ...theme.typography.dialogTitle,
    fontFamily: theme.typography.semibold,
  },
  heading: {
    ...theme.typography.heading,
    fontFamily: theme.typography.semibold,
  },
  hero: { color: theme.colors.heroForeground },
  label: { ...theme.typography.label, fontFamily: theme.typography.medium },
  muted: { color: theme.colors.mutedForeground },
  numeric: {
    fontFamily: theme.typography.numericMedium,
    fontVariant: ["tabular-nums"],
  },
  small: theme.typography.small,
  title: { ...theme.typography.title, fontFamily: theme.typography.semibold },
}));
