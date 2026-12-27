import * as stylex from "@stylexjs/stylex";
import type { Doc } from "@/convex/_generated/dataModel";
import { categoryColor, tint } from "@/lib/category-color";
import { formatWhole } from "@/shared/format";
import { colors, fonts, layout, text } from "@/styles/tokens.stylex";
import { CategoryIcon } from "./category-icon";

type Category = Pick<Doc<"categories">, "color" | "icon" | "name">;

/** A category as a tile of its color. With an amount, it fills up from the
 * bottom, and fades at zero, so the grid reads as a chart. */
export function CategoryTile({
  amount,
  category,
  onClick,
  share = 0,
}: {
  amount?: number;
  category: Category;
  onClick: () => void;
  /** How full it is, from 0 to 1. */
  share?: number;
}) {
  const color = categoryColor(category.color);
  return (
    <button
      onClick={onClick}
      type="button"
      {...stylex.props(
        styles.tile,
        styles.tint(tint(color, amount === 0 ? 10 : 18))
      )}
    >
      <span
        aria-hidden
        {...stylex.props(styles.fill(`scaleY(${share})`, tint(color, 26)))}
      />
      <CategoryIcon color={category.color} name={category.icon} />
      <span {...stylex.props(styles.words)}>
        <span {...stylex.props(styles.name)}>{category.name}</span>
        {amount === undefined ? null : (
          <span
            {...stylex.props(
              styles.name,
              styles.amount,
              amount === 0 && styles.none
            )}
          >
            {formatWhole(amount)}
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
        styles.tint(tint(categoryColor(category?.color ?? 11), 28))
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
  amount: { fontFamily: fonts.numeric, fontVariantNumeric: "tabular-nums" },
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
    transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
    zIndex: -1,
  }),
  name: {
    fontSize: text.captionSize,
    fontWeight: 500,
    lineHeight: text.captionLine,
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  none: { color: colors.mutedForeground },
  tile: {
    alignItems: "center",
    borderRadius: layout.radiusTile,
    borderStyle: "none",
    color: colors.foreground,
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    isolation: "isolate",
    minHeight: 72,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    overflow: "hidden",
    paddingBlock: 8,
    paddingInline: 4,
    position: "relative",
    touchAction: "manipulation",
    transform: { ":active": "scale(0.96)", default: "none" },
    transitionDuration: "140ms",
    transitionProperty: "transform",
    transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
  },
  tint: (backgroundColor: string) => ({ backgroundColor }),
  words: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    gap: 2,
    maxWidth: "100%",
  },
});
