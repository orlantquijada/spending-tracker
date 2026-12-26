import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { selection } from "@/lib/haptics";
import { Text } from "./text";

/** Picks one of a few options that are all in view. */
export function Segmented<Value extends string>({
  onChange,
  options,
  value,
}: {
  onChange: (value: Value) => void;
  options: { label: string; value: Value }[];
  value: Value;
}) {
  return (
    <View accessibilityRole="radiogroup" style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            key={option.value}
            onPress={() => {
              selection();
              onChange(option.value);
            }}
            style={[styles.option, selected && styles.selected]}
          >
            <Text tone={selected ? "default" : "muted"} variant="label">
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  option: {
    alignItems: "center",
    borderRadius: 24,
    flex: 1,
    justifyContent: "center",
    minHeight: 42,
  },
  selected: {
    backgroundColor: theme.colors.card,
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.12)",
  },
  track: {
    backgroundColor: theme.colors.muted,
    borderRadius: 24,
    flexDirection: "row",
    padding: 3,
  },
}));
