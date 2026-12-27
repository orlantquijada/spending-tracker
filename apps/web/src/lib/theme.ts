import * as stylex from "@stylexjs/stylex";
import type { ThemeChoice } from "@/shared/tokens";
import { darkTheme, lightTheme } from "@/styles/themes";

// index.html reads this too, so the page never flashes the other theme.
const KEY = "theme";
const forced = { dark: darkTheme, light: lightTheme };

/** Whether this device follows the system, or stays light or dark. */
export const theme = {
  get: (): ThemeChoice => {
    const saved = localStorage.getItem(KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  },
  set: (choice: ThemeChoice) => {
    if (choice === "system") {
      localStorage.removeItem(KEY);
    } else {
      localStorage.setItem(KEY, choice);
    }
    theme.show(choice);
  },
  /** On the root element, so sheets and dialogs outside the app follow too. */
  show: (choice: ThemeChoice) => {
    const system = choice === "system";
    const root = document.documentElement;
    root.className = system
      ? ""
      : (stylex.props(forced[choice]).className ?? "");
    root.style.colorScheme = system ? "" : choice;
    // The browser's own bars take the first theme-color whose media matches.
    for (const scheme of ["light", "dark"]) {
      const media = choice === scheme ? "all" : "not all";
      document
        .querySelector(`meta[data-scheme="${scheme}"]`)
        ?.setAttribute(
          "media",
          system ? `(prefers-color-scheme: ${scheme})` : media
        );
    }
  },
};
