import type { ComponentRef, Ref } from "react";
import { useState } from "react";
import type { TextInputProps } from "react-native";
import { TextInput } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import { useField } from "./field";

export type InputProps = TextInputProps & {
  invalid?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function Input({
  invalid,
  editable = true,
  readOnly,
  style,
  onFocus,
  onBlur,
  ref,
  ...props
}: InputProps) {
  const field = useField();
  const { theme } = useUnistyles();
  const [focused, setFocused] = useState(false);
  const hasError = invalid ?? field?.invalid ?? false;
  // React Native gives an explicitly supplied readOnly precedence over editable.
  const isEditable = readOnly === undefined ? editable : !readOnly;

  return (
    <TextInput
      accessibilityLabel={field?.label}
      accessibilityLabelledBy={field?.labelID}
      nativeID={field?.inputID}
      placeholderTextColor={theme.colors.mutedForeground}
      ref={ref}
      selectionColor={theme.colors.accent}
      underlineColorAndroid="transparent"
      {...props}
      editable={editable}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      readOnly={readOnly}
      style={[
        styles.input,
        focused && styles.focused,
        hasError && styles.invalid,
        !isEditable && styles.disabled,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  disabled: { opacity: 0.5 },
  focused: { borderColor: theme.colors.ring },
  input: {
    // Takes the surface it sits on: page, card or sheet.
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.input,
    borderCurve: "continuous",
    borderRadius: 12,
    borderWidth: 1,
    color: theme.colors.foreground,
    fontFamily: theme.typography.regular,
    // No lineHeight: iOS draws single-line TextInput text off-center with it.
    fontSize: theme.typography.body.fontSize,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  invalid: { borderColor: theme.colors.destructive },
}));
