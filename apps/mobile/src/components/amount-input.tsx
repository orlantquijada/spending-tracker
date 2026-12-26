import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { InputProps } from "./ui/input";
import { Input } from "./ui/input";
import { Text } from "./ui/text";

/** A plain amount field, for forms. Entry uses the keypad instead. */
export function AmountInput(props: InputProps) {
  return (
    <View>
      <Input
        inputMode="decimal"
        placeholder="0"
        {...props}
        style={styles.input}
      />
      <View pointerEvents="none" style={styles.peso}>
        <Text accessible={false} tone="muted">
          ₱
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { paddingLeft: 30 },
  peso: {
    bottom: 0,
    justifyContent: "center",
    left: 13,
    position: "absolute",
    top: 0,
  },
});
