import { useAuth } from "@clerk/expo";
import { File, Paths } from "expo-file-system";
import { addNetworkStateListener } from "expo-network";
import { updateId } from "expo-updates";
import { env } from "@/env";
import { OfflineClient } from "@/shared/offline-client";
import type { Storage } from "@/shared/outbox";

const cache = new Map<string, string | null>();

const storage: Storage = {
  get: (name) => {
    const cached = cache.get(name);
    if (cached !== undefined) {
      return cached;
    }
    // Moving deletes the old file first, so a crash can leave only the new one.
    const file = [`${name}.json`, `${name}.next.json`]
      .map((path) => new File(Paths.document, path))
      .find(({ exists }) => exists);
    const text = file?.textSync() ?? null;
    cache.set(name, text);
    return text;
  },
  set: (name, text) => {
    // Written beside the old one first, so a crash leaves one of them whole.
    const next = new File(Paths.document, `${name}.next.json`);
    next.create({ overwrite: true });
    next.writeSync(text);
    next.moveSync(new File(Paths.document, `${name}.json`), {
      overwrite: true,
    });
    cache.set(name, text);
  },
};

export const convex = new OfflineClient(env.EXPO_PUBLIC_CONVEX_URL, {
  storage,
  version: updateId ?? "none",
});

// It also fires when only the signal strength changed.
let network = "";
addNetworkStateListener(({ isInternetReachable, type }) => {
  const next = `${type} ${isInternetReachable}`;
  if (next !== network) {
    network = next;
    convex.reconnect();
  }
});

/** Clerk's sign-in, for Convex. */
export function useSession() {
  const auth = useAuth();
  return {
    ...auth,
    getToken: convex.patiently(auth.getToken, auth.userId),
  };
}
