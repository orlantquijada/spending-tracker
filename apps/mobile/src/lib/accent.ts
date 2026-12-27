import { getItem, setItem } from "expo-secure-store";
import { UnistylesRuntime } from "react-native-unistyles";
import { accents, themes } from "@/shared/tokens";

const KEY = "accent";

function savedColor() {
  let saved: string | null = null;
  try {
    saved = getItem(KEY);
  } catch {
    // This runs before the first screen, so a failed read must not stop the app.
  }
  const known = accents.find(({ color }) => String(color) === saved);
  return (known ?? accents[0]).color;
}

const withAccent = (theme: typeof themes.light, color: number) => ({
  ...theme,
  colors: {
    ...theme.colors,
    accent: theme.colors.shades.icon[color] ?? theme.colors.accent,
  },
});

/** Both themes, in the accent color this device uses. */
export function savedThemes() {
  const color = savedColor();
  return {
    dark: withAccent(themes.dark, color),
    light: withAccent(themes.light, color),
  };
}

export function setAccent(color: number) {
  setItem(KEY, String(color));
  UnistylesRuntime.updateTheme("dark", (theme) => withAccent(theme, color));
  UnistylesRuntime.updateTheme("light", (theme) => withAccent(theme, color));
}
