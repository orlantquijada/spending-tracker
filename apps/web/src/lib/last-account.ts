const KEY = "last-account";

/** The account this device used last, so the next entry starts with it. */
export const lastAccount = {
  get: () => localStorage.getItem(KEY),
  set: (id: string) => localStorage.setItem(KEY, id),
};
