import * as stylex from "@stylexjs/stylex";

/** The built-in curves are too weak. Matches mobile's lib/motion.ts. */
export const ease = stylex.defineConsts({
  /** For something that appears, or answers a press. */
  out: "cubic-bezier(0.23, 1, 0.32, 1)",
  /** For something that moves across the screen. */
  inOut: "cubic-bezier(0.77, 0, 0.175, 1)",
});
