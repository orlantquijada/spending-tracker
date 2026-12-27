import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useShadeOf } from "@/lib/category-color";
import { COLOR_COUNT } from "@/shared/categories";
import { CategoryIcon } from "./category-icon";

/** Every color to choose from. The number is what gets saved. */
export function ColorPicker({
  onChange,
  value,
}: {
  onChange: (color: number) => void;
  value: number | undefined;
}) {
  const shadeOf = useShadeOf();
  return (
    <View style={optionGrid.grid}>
      {Array.from({ length: COLOR_COUNT }, (_, i) => (
        <Option
          color={shadeOf("bar", i)}
          // biome-ignore lint/suspicious/noArrayIndexKey: the index is the saved color.
          key={i}
          label={`Color ${i + 1}`}
          onPress={() => onChange(i)}
          selected={i === value}
        />
      ))}
    </View>
  );
}

/** One choice, for a color or an icon. */
export function Option({
  color,
  icon,
  iconColor,
  label,
  onPress,
  selected,
}: {
  color: string;
  icon?: string;
  iconColor?: number;
  label: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <View style={styles.cell}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={[styles.ring, selected && styles.selected]}
      >
        <View style={[styles.option, { backgroundColor: color }]}>
          {icon ? <CategoryIcon color={iconColor} name={icon} /> : null}
        </View>
      </Pressable>
    </View>
  );
}

export const optionGrid = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -2 },
});

const styles = StyleSheet.create((theme) => ({
  cell: { width: "16.66%" },
  option: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
  },
  ring: {
    borderColor: "transparent",
    borderCurve: "continuous",
    borderRadius: 18,
    borderWidth: 2,
    padding: 2,
  },
  selected: { borderColor: theme.colors.foreground },
}));
