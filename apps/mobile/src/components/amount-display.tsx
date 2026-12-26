import { useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { formatPeso } from "@/shared/format";
import { formatTyped, hasMath } from "@/shared/keypad";
import { Text } from "./ui/text";

/** The typed math, large, over what it adds up to. */
export function AmountDisplay({
  amount,
  value,
}: {
  amount: number | undefined;
  value: string;
}) {
  const { width } = useWindowDimensions();
  const text = formatTyped(value);
  // ponytail: rough fit by character count; measure if fonts change.
  const fontSize = Math.min(56, Math.floor((width * 1.5) / text.length));
  return (
    <View style={styles.box}>
      {/* Already sized to fit the width; a larger system font would overflow. */}
      <Text
        accessibilityLabel={`Amount: ${text}`}
        allowFontScaling={false}
        numberOfLines={1}
        style={[
          styles.typed,
          { fontSize, lineHeight: Math.ceil(fontSize * 1.25) },
        ]}
        tone={value === "" ? "muted" : "default"}
      >
        {text}
      </Text>
      <Text allowFontScaling={false} numeric style={styles.result} tone="muted">
        {hasMath(value) && amount !== undefined
          ? `= ${formatPeso(amount)}`
          : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  box: {
    alignItems: "center",
    flexGrow: 1,
    justifyContent: "center",
    minHeight: 104,
  },
  // Keeps its line when empty, so the amount doesn't jump.
  result: { fontSize: 20, height: 28, lineHeight: 28 },
  typed: {
    fontFamily: theme.typography.numericSemibold,
    fontVariant: ["tabular-nums"],
  },
}));
