import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { selection } from "@/lib/haptics";
import { EASE_IN_OUT, useMove } from "@/lib/motion";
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
  const move = useMove(200, EASE_IN_OUT);
  const picked = options.findIndex((option) => option.value === value);
  return (
    <View accessibilityRole="radiogroup" style={styles.track}>
      <View pointerEvents="none" style={styles.under}>
        <Animated.View
          style={[
            move,
            {
              transform: [{ translateX: `${picked * 100}%` }],
              width: `${100 / options.length}%`,
            },
          ]}
        >
          {/* Not on the moving view, which keeps the old color if the theme
              changes as it starts to move. */}
          <View style={styles.thumb} />
        </Animated.View>
      </View>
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
            style={styles.option}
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
  /** Slides under the picked option. */
  thumb: {
    backgroundColor: theme.colors.segment,
    borderRadius: 24,
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.12)",
    flex: 1,
  },
  track: {
    backgroundColor: theme.colors.muted,
    borderRadius: 24,
    flexDirection: "row",
    padding: 3,
  },
  // Padded like the track, so the thumb's width is a share of the same space.
  under: {
    bottom: 0,
    flexDirection: "row",
    left: 0,
    padding: 3,
    position: "absolute",
    right: 0,
    top: 0,
  },
}));
