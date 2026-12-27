import * as stylex from "@stylexjs/stylex";
import { layout } from "./tokens.stylex";

/** Children in a column, with the same gap between them. */
export const stack = stylex.create({
  small: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  medium: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceMedium,
  },
  large: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceLarge,
  },
});
