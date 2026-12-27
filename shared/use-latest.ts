import { useState } from "react";

/** The last value that loaded, so a list doesn't blink while the next one does.
 * Pass `keep` as false when the next one may never load. */
export function useLatest<T>(value: T | undefined, keep = true) {
  const [last, setLast] = useState(value);
  if (value !== undefined && value !== last) {
    setLast(value);
  }
  return value ?? (keep ? last : undefined);
}
