import { setHidden } from "@/shared/hide-amounts";

const KEY = "hide-amounts";

/** Whether this device hides amounts. */
export const hideAmounts = {
  get: () => localStorage.getItem(KEY) === "yes",
  set: (hide: boolean) => {
    localStorage.setItem(KEY, hide ? "yes" : "no");
    setHidden(hide);
  },
};
