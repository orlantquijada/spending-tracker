import { useUnistyles } from "react-native-unistyles";
import type { Shade } from "@/shared/tokens";

/** Looks up one shade of an account's or a category's color. */
export function useShadeOf() {
  const { shades } = useUnistyles().theme.colors;
  return (shade: Shade, color = 11) =>
    shades[shade][color] ?? shades[shade][11];
}
