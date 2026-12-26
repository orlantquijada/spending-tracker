import { useState } from "react";
import { errorMessage } from "./errors";

/** Runs a save, blocks repeat taps, and reports a failure. `run` is true once
 * it saved. */
export function useSubmit(onError: (message: string) => void) {
  const [pending, setPending] = useState(false);
  const run = async (task: () => Promise<unknown>) => {
    if (pending) {
      return false;
    }
    setPending(true);
    try {
      await task();
      return true;
    } catch (error) {
      onError(errorMessage(error, "Couldn't save. Try again."));
      return false;
    } finally {
      setPending(false);
    }
  };
  return { pending, run };
}
