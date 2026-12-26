import { ActivityIndicator, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { keyTap, longPress } from "@/lib/haptics";
import type { Key } from "@/shared/keypad";
import { KEY_LABELS, KEYS, OPERATORS, pressKey } from "@/shared/keypad";
import { Icon } from "./ui/icon";
import { PressableScale } from "./ui/pressable-scale";
import { Text } from "./ui/text";

const TOP = [...OPERATORS, ...KEYS.slice(0, 4)];
const REST = KEYS.slice(4);

/** Digits and math, with Save under the thumb. Holding Delete clears. */
export function Keypad({
  canSave,
  onChange,
  onSave,
  saving,
  value,
}: {
  canSave: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  saving: boolean;
  value: string;
}) {
  const { theme } = useUnistyles();
  const button = (key: Key, cell: object) => {
    const operator = OPERATORS.some((op) => op === key);
    return (
      <View key={key} style={[styles.cell, cell]}>
        <PressableScale
          accessibilityLabel={KEY_LABELS[key] ?? key}
          accessibilityRole="button"
          onLongPress={
            key === "back"
              ? () => {
                  longPress();
                  onChange("");
                }
              : undefined
          }
          onPress={() => onChange(pressKey(value, key))}
          // Ticks on touch-down, in the same frame as the scale.
          onPressIn={keyTap}
          scale={0.94}
          style={(pressed) => [
            styles.key,
            operator && styles.operator,
            !operator && key !== "back" && styles.digit,
            pressed && styles.pressed,
          ]}
        >
          {key === "back" ? (
            <Icon name="backspace" size={24} />
          ) : (
            // Fixed like the system keypads: scaled digits overflow the key.
            <Text
              allowFontScaling={false}
              style={styles.keyText}
              tone={operator ? "muted" : "default"}
            >
              {key}
            </Text>
          )}
        </PressableScale>
      </View>
    );
  };
  return (
    <View style={styles.keypad}>
      <View style={styles.grid}>
        {TOP.map((key) => button(key, styles.quarter))}
      </View>
      <View style={styles.bottom}>
        <View style={[styles.grid, styles.digits]}>
          {REST.map((key) => button(key, styles.third))}
        </View>
        <View style={[styles.cell, styles.quarter]}>
          <PressableScale
            accessibilityLabel="Save"
            accessibilityRole="button"
            accessibilityState={{ busy: saving, disabled: !canSave }}
            disabled={!canSave || saving}
            onPress={onSave}
            style={[styles.key, styles.save, canSave && styles.ready]}
          >
            {saving ? (
              <ActivityIndicator color={theme.colors.accentForeground} />
            ) : (
              <Text
                style={[styles.saveText, canSave && styles.readyText]}
                tone="muted"
              >
                Save
              </Text>
            )}
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

// Percent widths with a gap overflow the row, so each cell pads its key and
// the keypad pulls its edges back out.
const HALF_GAP = 3;
const styles = StyleSheet.create((theme) => ({
  bottom: { flexDirection: "row" },
  cell: { padding: HALF_GAP },
  digit: { backgroundColor: theme.colors.card },
  digits: { width: "75%" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  key: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: 14,
    height: 56,
    justifyContent: "center",
  },
  keypad: { margin: -HALF_GAP },
  keyText: {
    fontFamily: theme.typography.numericMedium,
    fontSize: 26,
    lineHeight: 34,
  },
  operator: { height: 44 },
  pressed: { backgroundColor: theme.colors.muted },
  quarter: { width: "25%" },
  ready: { backgroundColor: theme.colors.accent },
  readyText: { color: theme.colors.accentForeground },
  save: { backgroundColor: theme.colors.muted, flex: 1, height: "auto" },
  saveText: { fontFamily: theme.typography.semibold },
  third: { width: "33.333%" },
}));
