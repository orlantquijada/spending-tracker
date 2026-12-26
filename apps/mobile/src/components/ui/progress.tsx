import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

/** A thin bar, filled up to `share`, from 0 to 1. Decorative: the words beside
 * it say the same. */
export function Progress({
  color,
  share,
  thick = false,
}: {
  color: string;
  share: number;
  thick?: boolean;
}) {
  const filled = Math.min(1, Math.max(0, share));
  return (
    <View style={[styles.track, thick && styles.thick]}>
      {filled > 0 ? (
        <View
          style={[
            styles.bar,
            { backgroundColor: color, width: `${filled * 100}%` },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: { borderRadius: 4, height: "100%", minWidth: 4 },
  thick: { flexGrow: 0, height: 8 },
  track: {
    backgroundColor: theme.colors.muted,
    borderRadius: 4,
    flexGrow: 1,
    height: 4,
    overflow: "hidden",
  },
}));
