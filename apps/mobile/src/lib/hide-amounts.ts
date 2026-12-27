import { getItem, setItem } from "expo-secure-store";
import { setHidden } from "@/shared/hide-amounts";

const KEY = "hide-amounts";

/** Whether this device hides amounts. */
export const hideAmounts = {
  get: () => {
    try {
      return getItem(KEY) === "yes";
    } catch {
      // This runs before the first screen, so a failed read must not stop the
      // app. Hiding is the safer guess.
      return true;
    }
  },
  set: (hide: boolean) => {
    setItem(KEY, hide ? "yes" : "no");
    setHidden(hide);
  },
};

// index.ts loads this first, so no screen shows an amount before it's hidden.
setHidden(hideAmounts.get());
