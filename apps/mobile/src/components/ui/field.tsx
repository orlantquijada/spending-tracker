import type { ReactNode } from "react";
import { createContext, use, useId } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { TextProps } from "./text";
import { Text } from "./text";

const FieldContext = createContext<{ label: string; labelID: string } | null>(
  null
);

export function useField() {
  return use(FieldContext);
}

export function Field({
  children,
  label,
  style,
}: {
  children: ReactNode;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const labelID = useId();
  return (
    <FieldContext value={{ label, labelID }}>
      <View style={[styles.field, style]}>
        <Text nativeID={labelID} variant="label">
          {label}
        </Text>
        {children}
      </View>
    </FieldContext>
  );
}

export function FieldDescription(props: TextProps) {
  return <Text tone="muted" variant="small" {...props} />;
}

const styles = StyleSheet.create((theme) => ({
  field: { gap: theme.spacing.small },
}));
