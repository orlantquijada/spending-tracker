import { useSyncExternalStore } from "react";
import { today } from "./dates";

/** Today in Manila, read on each render and when the app comes back into view.
 * Keep `onResume` stable. */
export const useToday = (onResume: (refresh: () => void) => () => void) =>
  useSyncExternalStore(onResume, today);
