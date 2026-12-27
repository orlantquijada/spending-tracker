import { useWindowDimensions, View } from "react-native";
import Animated, {
  LayoutAnimationConfig,
  LinearTransition,
  withSpring,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { SNAPPY } from "@/lib/motion";
import { formatPeso } from "@/shared/format";
import { formatTyped, hasMath, typedGlyphs } from "@/shared/keypad";
import { Text } from "./ui/text";

// Digits spring in from below. Deleted ones drop back down, except the first,
// which leaves upward as the next one replaces it.
const OFFSET = 40;

function slide(fromY: number, toY: number, fromOpacity: number) {
  "worklet";
  return {
    animations: {
      opacity: withSpring(1 - fromOpacity, SNAPPY),
      transform: [{ translateY: withSpring(toY, SNAPPY) }],
    },
    initialValues: { opacity: fromOpacity, transform: [{ translateY: fromY }] },
  };
}
const rollIn = () => {
  "worklet";
  return slide(OFFSET, 0, 0);
};
const rollOut = () => {
  "worklet";
  return slide(0, OFFSET, 1);
};
const firstOut = () => {
  "worklet";
  return slide(0, -OFFSET, 1);
};
const makeRoom = LinearTransition.springify()
  .stiffness(SNAPPY.stiffness)
  .damping(SNAPPY.damping)
  .mass(SNAPPY.mass);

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
      <View
        accessibilityLabel={`Amount: ${text}`}
        accessible
        style={styles.row}
      >
        {/* A saved amount is already there when its screen opens. */}
        <LayoutAnimationConfig skipEntering>
          {typedGlyphs(value).map(({ char, first, key, operator }) => (
            <Animated.View
              entering={rollIn}
              exiting={first ? firstOut : rollOut}
              key={key}
              layout={makeRoom}
              style={operator && { marginHorizontal: fontSize / 4 }}
            >
              {/* Already sized to fit; a larger system font would overflow. */}
              <Text
                allowFontScaling={false}
                style={[
                  styles.typed,
                  { fontSize, lineHeight: Math.ceil(fontSize * 1.25) },
                ]}
                tone={value === "" ? "muted" : "default"}
              >
                {char}
              </Text>
            </Animated.View>
          ))}
        </LayoutAnimationConfig>
      </View>
      <Text
        allowFontScaling={false}
        numeric
        style={styles.result}
        tone="muted"
        typed
      >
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
  // Full width, so digits move against the screen and not a resizing row.
  row: { alignSelf: "stretch", flexDirection: "row", justifyContent: "center" },
  typed: {
    fontFamily: theme.typography.numericSemibold,
    fontVariant: ["tabular-nums"],
  },
}));
