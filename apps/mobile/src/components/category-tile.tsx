import { View } from "react-native";
import Animated from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import { useShadeOf } from "@/lib/category-color";
import { useMove } from "@/lib/motion";
import { formatWhole } from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
import { CategoryIcon } from "./category-icon";
import { PressableScale } from "./ui/pressable-scale";
import { Text } from "./ui/text";

type Category = Pick<Doc<"categories">, "color" | "icon" | "name">;

/** A category as a tile of its color. With an amount, it fills up from the
 * bottom, so the grid reads as a chart. */
export function CategoryTile({
  amount,
  category,
  onPress,
  share = 0,
}: {
  /** Null while it loads, which holds its place. */
  amount?: number | null;
  category: Category;
  onPress: () => void;
  /** How full it is, from 0 to 1. */
  share?: number;
}) {
  const shadeOf = useShadeOf();
  const ink = { color: shadeOf("ink", category.color) };
  const move = useMove(300);
  const hide = useHideMoney();
  const money =
    typeof amount === "number" ? hide(formatWhole(amount)) : "\u00A0";
  return (
    <View style={tileGrid.cell}>
      <PressableScale
        accessibilityLabel={
          typeof amount === "number"
            ? `${category.name}, ${money}`
            : category.name
        }
        accessibilityRole="button"
        onPress={onPress}
        style={[
          styles.tile,
          {
            // Sheets are lighter than the page, so tiles there are too.
            backgroundColor: shadeOf(
              amount === undefined ? "card" : "tile",
              category.color
            ),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            move,
            {
              backgroundColor: shadeOf("fill", category.color),
              transform: [{ scaleY: share }],
            },
          ]}
        />
        <CategoryIcon color={category.color} name={category.icon} />
        <View style={styles.words}>
          <Text numberOfLines={1} style={[styles.name, ink]} variant="caption">
            {category.name}
          </Text>
          {amount === undefined ? null : (
            <Text
              numberOfLines={1}
              numeric
              style={[styles.amount, amount !== 0 && [styles.some, ink]]}
              tone="muted"
              // From ₱100,000 it's smaller, or narrow phones cut it off.
              variant={money.length > 7 ? "caption" : "small"}
            >
              {money}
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
  const shadeOf = useShadeOf();
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: shadeOf("card", category?.color),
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
  // With the name's 16, as tall as two captions and a gap.
  amount: { lineHeight: 18 },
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
  some: { fontFamily: theme.typography.numericSemibold },
  tile: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    justifyContent: "center",
    minHeight: 72,
    overflow: "hidden",
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  words: { alignItems: "center", maxWidth: "100%" },
}));
