import { useState } from "react";
import { errorMessage } from "./errors";

const newRequestId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Runs a save, blocks repeat taps, and reports a failure. `run` is true once
 * it saved. `requestId` lets the server spot a retry of the same save.
 * `isReady` is for a save that can't wait on the device: it would be lost if
 * the app closed. */
export function useSubmit(
  onError: (message: string) => void,
  isReady?: () => boolean
) {
  const [pending, setPending] = useState(false);
  const [requestId] = useState(newRequestId);
  const run = async (
    task: () => Promise<unknown>,
    failed = "Couldn't save. Try again."
  ) => {
    if (pending) {
      return false;
    }
    if (isReady?.() === false) {
      onError("You're offline. Connect to the internet and try again.");
      return false;
    }
    setPending(true);
    try {
      await task();
      return true;
    } catch (error) {
      onError(errorMessage(error, failed));
      return false;
    } finally {
      setPending(false);
    }
  };
  return { pending, requestId, run };
}
