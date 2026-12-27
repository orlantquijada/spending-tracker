import * as stylex from "@stylexjs/stylex";
import { ease } from "./motion.stylex";
import { colors } from "./tokens.stylex";

/** Shrinks a control while it's held down, like mobile's PressableScale,
 * and rings it for the keyboard. */
export const press = stylex.create({
  scale: {
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    transform: {
      ":active": {
        "@media (prefers-reduced-motion: reduce)": "none",
        default: "scale(0.97)",
      },
      default: "none",
    },
    transitionDuration: "120ms",
    transitionProperty: "background-color, border-color, color, transform",
    transitionTimingFunction: ease.out,
  },
});
