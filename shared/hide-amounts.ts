import type { ReactNode } from "react";
import { Children, useSyncExternalStore } from "react";

// Every amount the apps write starts with ₱, inside sentences too. So hiding
// works on the text, and a new screen is covered without doing anything.
const MONEY = /₱\d+(?:,\d{3})*(?:\.\d+)?[KM]?/gu;

/** "₱800 was due Jan 15" → "₱••• was due Jan 15". */
export const hideMoney = (text: string) => text.replace(MONEY, "₱•••");

let hidden = false;
const listeners = new Set<() => void>();

/** Each app calls this with what the device saved, before the first screen. */
export function setHidden(next: boolean) {
  hidden = next;
  for (const listener of listeners) {
    listener();
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useHidden = () => useSyncExternalStore(subscribe, () => hidden);

/** Hides the money in a string while amounts are hidden. */
export function useHideMoney() {
  const hide = useHidden();
  return (text: string) => (hide ? hideMoney(text) : text);
}

/** The same, for the text directly inside an element. */
export function useHiddenText(children: ReactNode) {
  const hide = useHidden();
  return hide
    ? Children.map(children, (child) =>
        typeof child === "string" ? hideMoney(child) : child
      )
    : children;
}
