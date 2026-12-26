import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import { useCategoryColor } from "@/lib/category-color";
import { CategoryIcon } from "./category-icon";
import { PressableScale } from "./ui/pressable-scale";
import { Text } from "./ui/text";

type Category = Pick<Doc<"categories">, "color" | "icon" | "name">;

/** A category as a tile of its color. */
export function CategoryTile({
  category,
  onPress,
}: {
  category: Category;
  onPress: () => void;
}) {
  const colorOf = useCategoryColor();
  return (
    <View style={tileGrid.cell}>
      <PressableScale
        accessibilityLabel={category.name}
        accessibilityRole="button"
        onPress={onPress}
        style={[
          styles.tile,
          { backgroundColor: colorOf(category.color, 0.18) },
        ]}
      >
        <CategoryIcon name={category.icon} />
        <Text numberOfLines={1} style={styles.name} variant="caption">
          {category.name}
        </Text>
      </PressableScale>
    </View>
  );
}

/** The tile without its name, beside a row that shows it. */
export function CategoryBadge({
  category,
  size = 40,
}: {
  category: Pick<Category, "color" | "icon"> | undefined;
  size?: number;
}) {
  const colorOf = useCategoryColor();
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colorOf(category?.color ?? 11, 0.28),
          borderRadius: size * 0.3,
          height: size,
          width: size,
        },
      ]}
    >
      <CategoryIcon name={category?.icon} size={Math.round(size / 2)} />
    </View>
  );
}

// Percent widths with a gap overflow the row, so each cell pads its tile and
// the grid pulls its edges back out.
const HALF_GAP = 4;
export const tileGrid = StyleSheet.create({
  cell: { padding: HALF_GAP, width: "25%" },
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -HALF_GAP },
});

const styles = StyleSheet.create((theme) => ({
  badge: { alignItems: "center", justifyContent: "center" },
  name: { fontFamily: theme.typography.medium },
  tile: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 6,
    minHeight: 84,
    overflow: "hidden",
    paddingHorizontal: 4,
    paddingVertical: 12,
  },
}));
