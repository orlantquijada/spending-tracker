import { useUnistyles } from "react-native-unistyles";

/** Looks up a category's color, at an opacity from 0 to 1. */
export function useCategoryColor() {
  const { theme } = useUnistyles();
  const { categories } = theme.colors;
  return (color: number, opacity = 1) =>
    (categories[color] ?? categories[11]) +
    Math.round(opacity * 255)
      .toString(16)
      .padStart(2, "0");
}
