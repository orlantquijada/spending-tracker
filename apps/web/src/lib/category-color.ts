import type { Shade } from "@/shared/tokens";
import { colors } from "@/styles/tokens.stylex";

/** One shade of an account's or a category's color. */
export const shadeOf = (shade: Shade, color = 11) =>
  // biome-ignore lint/nursery/noUnsafeTypeAssertion: every shade has the same colors, so any one has the right type.
  colors[`${shade}${color}` as `${Shade}11`] ?? colors[`${shade}11`];
