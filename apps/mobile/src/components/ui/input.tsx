import { useState } from "react";
import type { TextInputProps } from "react-native";
import { TextInput } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import { useField } from "./field";

export type InputProps = Omit<TextInputProps, "onBlur" | "onFocus">;

export function Input({ style, ...props }: InputProps) {
  const field = useField();
  const { theme } = useUnistyles();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      accessibilityLabel={field?.label}
      accessibilityLabelledBy={field?.labelID}
      placeholderTextColor={theme.colors.mutedForeground}
      selectionColor={theme.colors.accent}
      {...props}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      style={[styles.input, focused && styles.focused, style]}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  focused: { borderColor: theme.colors.ring },
  input: {
    // Takes the surface it sits on: page, card or sheet.
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.input,
    borderRadius: 12,
    borderWidth: 1,
    color: theme.colors.foreground,
    fontFamily: theme.typography.regular,
    fontSize: theme.typography.body.fontSize,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
}));
