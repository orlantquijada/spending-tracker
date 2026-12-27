import * as stylex from "@stylexjs/stylex";
import { ease } from "./motion.stylex";

/** Shrinks a control while it's held down, like mobile's PressableScale. */
export const press = stylex.create({
  scale: {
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
