import { View } from "react-native";
import Animated from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import { useCategoryColor } from "@/lib/category-color";
import { useMove } from "@/lib/motion";
import { formatWhole } from "@/shared/format";
import { CategoryIcon } from "./category-icon";
import { PressableScale } from "./ui/pressable-scale";
import { Text } from "./ui/text";

type Category = Pick<Doc<"categories">, "color" | "icon" | "name">;

/** A category as a tile of its color. With an amount, it fills up from the
 * bottom, and fades at zero, so the grid reads as a chart. */
export function CategoryTile({
  amount,
  category,
  onPress,
  share = 0,
}: {
  amount?: number;
  category: Category;
  onPress: () => void;
  /** How full it is, from 0 to 1. */
  share?: number;
}) {
  const colorOf = useCategoryColor();
  const move = useMove(300);
  return (
    <View style={tileGrid.cell}>
      <PressableScale
        accessibilityLabel={
          amount === undefined
            ? category.name
            : `${category.name}, ${formatWhole(amount)}`
        }
        accessibilityRole="button"
        onPress={onPress}
        style={[
          styles.tile,
          {
            backgroundColor: colorOf(category.color, amount === 0 ? 0.1 : 0.18),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            move,
            {
              backgroundColor: colorOf(category.color, 0.26),
              transform: [{ scaleY: share }],
            },
          ]}
        />
        <CategoryIcon color={category.color} name={category.icon} />
        <View style={styles.words}>
          <Text numberOfLines={1} style={styles.name} variant="caption">
            {category.name}
          </Text>
          {amount === undefined ? null : (
            <Text
              numberOfLines={1}
              numeric
              tone={amount === 0 ? "muted" : "default"}
              variant="caption"
            >
              {formatWhole(amount)}
            </Text>
          )}
        </View>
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
      <CategoryIcon
        color={category?.color ?? 11}
        name={category?.icon}
        size={Math.round(size / 2)}
      />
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
  // Scaled, because a percent height leaves out the tile's padding.
  fill: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
    transformOrigin: "bottom",
  },
  name: { fontFamily: theme.typography.medium },
  tile: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    minHeight: 72,
    overflow: "hidden",
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  words: { alignItems: "center", gap: 2, maxWidth: "100%" },
}));
