import { useEffect, useRef, useState } from "react";
import { errorMessage } from "./errors";

const newRequestId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Runs a save, blocks repeat taps, and reports a failure. `run` is true once
 * it saved, unless the screen closed first. `requestId` lets the server spot a retry of the same save. */
export function useSubmit(onError: (message: string) => void) {
  const [pending, setPending] = useState(false);
  const [requestId] = useState(newRequestId);
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);
  const run = async (task: () => Promise<unknown>) => {
    if (pending) {
      return false;
    }
    setPending(true);
    try {
      await task();
      return open.current;
    } catch (error) {
      onError(errorMessage(error, "Couldn't save. Try again."));
      return false;
    } finally {
      setPending(false);
    }
  };
  return { pending, requestId, run };
}
