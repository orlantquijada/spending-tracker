import * as stylex from "@stylexjs/stylex";
import type { Doc } from "@/convex/_generated/dataModel";
import { categoryColor, tint } from "@/lib/category-color";
import { colors, layout, text } from "@/styles/tokens.stylex";
import { CategoryIcon } from "./category-icon";

type Category = Pick<Doc<"categories">, "color" | "icon" | "name">;

/** A category as a tile of its color. */
export function CategoryTile({
  category,
  onClick,
}: {
  category: Category;
  onClick: () => void;
}) {
  const color = categoryColor(category.color);
  return (
    <button
      onClick={onClick}
      type="button"
      {...stylex.props(styles.tile, styles.tint(tint(color, 18)))}
    >
      <CategoryIcon name={category.icon} />
      <span {...stylex.props(styles.name)}>{category.name}</span>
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
      <CategoryIcon name={category?.icon} size={Math.round(size / 2)} />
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
  badge: (size: number) => ({
    alignItems: "center",
    borderRadius: size * 0.3,
    display: "flex",
    flexShrink: 0,
    height: size,
    justifyContent: "center",
    width: size,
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
  tile: {
    alignItems: "center",
    borderRadius: layout.radiusTile,
    borderStyle: "none",
    color: colors.foreground,
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    minHeight: 84,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    overflow: "hidden",
    paddingBlock: 12,
    paddingInline: 4,
    position: "relative",
    touchAction: "manipulation",
    transform: { ":active": "scale(0.96)", default: "none" },
    transitionDuration: "140ms",
    transitionProperty: "transform",
    transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
  },
  tint: (backgroundColor: string) => ({ backgroundColor }),
});
