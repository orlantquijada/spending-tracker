import { useAuth } from "@clerk/react";
import { env } from "@/env";
import { OfflineClient } from "@/shared/offline-client";

export const convex = new OfflineClient(env.VITE_CONVEX_URL, {
  // Browsers take a minute to close a dead connection, but know this at once.
  network: {
    isDown: () => !navigator.onLine,
    subscribe: (listener) => {
      window.addEventListener("online", listener);
      window.addEventListener("offline", listener);
      return () => {
        window.removeEventListener("online", listener);
        window.removeEventListener("offline", listener);
      };
    },
  },
  storage: {
    get: (name) => localStorage.getItem(name),
    set: (name, text) => localStorage.setItem(name, text),
  },
  // Its name has a hash, so each build has its own.
  version: import.meta.url,
});

// Tabs share one queue.
window.addEventListener("storage", convex.outbox.refresh);

/** Clerk's sign-in, for Convex. */
export function useSession() {
  const auth = useAuth();
  return {
    ...auth,
    getToken: convex.patiently(auth.getToken, auth.userId),
  };
}
