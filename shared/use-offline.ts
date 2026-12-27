import { useSyncExternalStore } from "react";
import type { OfflineClient } from "./offline-client";

/** Whether there's no connection. */
export const useOffline = ({ isOffline, onStatus }: OfflineClient) =>
  useSyncExternalStore(onStatus, isOffline);

/** This person's entries that the server doesn't have yet, oldest first. */
export function useWaiting({ outbox, userId }: OfflineClient) {
  return useSyncExternalStore(outbox.subscribe, outbox.list).filter(
    (item) => item.userId === userId
  );
}
