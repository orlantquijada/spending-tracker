import { getItem, setItem } from "expo-secure-store";

const KEY = "last-account";

/** The account this device used last, so the next entry starts with it. */
export const lastAccount = {
  get: () => getItem(KEY),
  set: (id: string) => setItem(KEY, id),
};
