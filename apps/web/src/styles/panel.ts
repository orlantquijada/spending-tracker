import * as stylex from "@stylexjs/stylex";
import { colors, layout } from "./tokens.stylex";

export const panel = stylex.create({
  base: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    overflowWrap: "anywhere",
    padding: layout.spaceMedium,
  },
});
