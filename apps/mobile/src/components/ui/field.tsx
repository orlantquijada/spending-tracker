import { createContext, use, useId } from "react";
import type { ViewProps } from "react-native";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { TextProps } from "./text";
import { Text } from "./text";

const FieldContext = createContext<{
  inputID: string;
  labelID: string;
  label: string;
  invalid: boolean;
} | null>(null);

export function useField() {
  return use(FieldContext);
}

export type FieldProps = ViewProps & {
  label: string;
  inputID?: string;
  invalid?: boolean;
};

export function Field({
  label,
  inputID,
  invalid = false,
  style,
  children,
  ...props
}: FieldProps) {
  const id = useId();
  const resolvedID = inputID ?? `field-${id}`;

  return (
    <FieldContext
      value={{
        inputID: resolvedID,
        invalid,
        label,
        labelID: `${resolvedID}-label`,
      }}
    >
      <View {...props} style={[styles.field, style]}>
        {children}
      </View>
    </FieldContext>
  );
}

export function FieldLabel({ children, ...props }: TextProps) {
  const field = useField();
  return (
    <Text nativeID={field?.labelID} variant="label" {...props}>
      {children ?? field?.label}
    </Text>
  );
}

export function FieldDescription(props: TextProps) {
  return <Text tone="muted" variant="small" {...props} />;
}

export function FieldError(props: TextProps) {
  return (
    <Text
      accessibilityLiveRegion="polite"
      tone="destructive"
      variant="small"
      {...props}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  field: { gap: theme.spacing.small },
}));
