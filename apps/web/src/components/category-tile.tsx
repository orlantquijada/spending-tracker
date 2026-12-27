import * as stylex from "@stylexjs/stylex";
import type { Doc } from "@/convex/_generated/dataModel";
import { shadeOf } from "@/lib/category-color";
import { formatWhole } from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
import { ease } from "@/styles/motion.stylex";
import { press } from "@/styles/press";
import { colors, fonts, layout, text } from "@/styles/tokens.stylex";
import { CategoryIcon } from "./category-icon";

type Category = Pick<Doc<"categories">, "color" | "icon" | "name">;

/** A category as a tile of its color. With an amount, it fills up from the
 * bottom, so the grid reads as a chart. */
export function CategoryTile({
  amount,
  category,
  onClick,
  share = 0,
}: {
  /** Null while it loads, which holds its place. */
  amount?: number | null;
  category: Category;
  onClick: () => void;
  /** How full it is, from 0 to 1. */
  share?: number;
}) {
  const { color } = category;
  const hide = useHideMoney();
  const money =
    typeof amount === "number" ? hide(formatWhole(amount)) : "\u00A0";
  return (
    <button
      onClick={onClick}
      type="button"
      {...stylex.props(
        styles.tile,
        press.scale,
        // Sheets are lighter than the page, so tiles there are too.
        styles.tint(
          shadeOf(amount === undefined ? "card" : "tile", color),
          shadeOf("ink", color)
        )
      )}
    >
      <span
        aria-hidden
        {...stylex.props(
          styles.fill(`scaleY(${share})`, shadeOf("fill", color))
        )}
      />
      <CategoryIcon color={category.color} name={category.icon} />
      <span {...stylex.props(styles.words)}>
        <span {...stylex.props(styles.name)}>{category.name}</span>
        {amount === undefined ? null : (
          <span
            {...stylex.props(
              styles.name,
              styles.amount,
              money.length > 7 && styles.long,
              amount === 0 && styles.none
            )}
          >
            {money}
          </span>
        )}
      </span>
    </button>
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
  return (
    <span
      {...stylex.props(
        styles.badge(size),
        styles.tint(
          shadeOf("card", category?.color),
          shadeOf("ink", category?.color)
        )
      )}
    >
      <CategoryIcon
        color={category?.color ?? 11}
        name={category?.icon}
        size={Math.round(size / 2)}
      />
    </span>
  );
}

export const tileGrid = stylex.create({
  grid: {
    display: "grid",
    gap: layout.spaceSmall,
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
});

const styles = stylex.create({
  amount: {
    fontFamily: fonts.numeric,
    fontSize: text.labelSize,
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
    // With the name's 16px, as tall as two captions and a gap.
    lineHeight: "18px",
  },
  badge: (size: number) => ({
    alignItems: "center",
    borderRadius: size * 0.3,
    display: "flex",
    flexShrink: 0,
    height: size,
    justifyContent: "center",
    width: size,
  }),
  fill: (transform: string, backgroundColor: string) => ({
    backgroundColor,
    inset: 0,
    position: "absolute",
    transform,
    transformOrigin: "bottom",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0ms",
      default: "300ms",
    },
    transitionProperty: "transform",
    transitionTimingFunction: ease.out,
    zIndex: -1,
  }),
  // From ₱100,000, or narrow phones cut it off.
  long: { fontSize: text.captionSize },
  name: {
    fontSize: text.captionSize,
    fontWeight: 500,
    lineHeight: text.captionLine,
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  none: { color: colors.mutedForeground, fontWeight: 500 },
  tile: {
    alignItems: "center",
    borderRadius: layout.radiusTile,
    borderStyle: "none",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    isolation: "isolate",
    justifyContent: "center",
    minHeight: 72,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    overflow: "hidden",
    paddingBlock: 8,
    paddingInline: 4,
    position: "relative",
  },
  tint: (backgroundColor: string, color: string) => ({
    backgroundColor,
    color,
  }),
  words: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    maxWidth: "100%",
  },
});
