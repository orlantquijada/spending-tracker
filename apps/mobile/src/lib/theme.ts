import { getItem, setItem } from "expo-secure-store";
import { Appearance } from "react-native";
import { UnistylesRuntime } from "react-native-unistyles";
import type { ThemeChoice } from "@/shared/tokens";

const KEY = "theme";

/** Whether this device follows the system, or stays light or dark. */
export function getTheme(): ThemeChoice {
  try {
    const saved = getItem(KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    // This runs before the first screen, so a failed read must not stop the app.
    return "system";
  }
}

/** Android's own parts, such as alerts and the status bar, follow too. */
export function showTheme(choice: ThemeChoice) {
  const system = choice === "system";
  Appearance.setColorScheme(system ? "auto" : choice);
  UnistylesRuntime.setAdaptiveThemes(system);
  if (!system) {
    UnistylesRuntime.setTheme(choice);
  }
}

export function setTheme(choice: ThemeChoice) {
  setItem(KEY, choice);
  showTheme(choice);
}
