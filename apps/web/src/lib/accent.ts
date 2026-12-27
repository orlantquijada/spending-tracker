import { shadeOf } from "@/lib/category-color";
import { accents } from "@/shared/tokens";
import { colors } from "@/styles/tokens.stylex";

const KEY = "accent";
const VARIABLE = colors.accent.slice("var(".length, -1);

/** The accent color this device uses, as a number from `accents`. */
export const accent = {
  get: () => {
    const saved = localStorage.getItem(KEY);
    const known = accents.find(({ color }) => String(color) === saved);
    return (known ?? accents[0]).color;
  },
  set: (color: number) => {
    localStorage.setItem(KEY, String(color));
    accent.show(color);
  },
  /** The shade is a variable too, so it still follows light and dark. */
  show: (color: number) =>
    document.documentElement.style.setProperty(
      VARIABLE,
      shadeOf("icon", color)
    ),
};
